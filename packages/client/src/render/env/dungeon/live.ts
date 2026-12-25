import * as THREE from 'three';
import type { LightRig } from '../lights.ts';
import type { Lamp, LightAt } from './light.ts';
import { LAMPS, lampUniforms } from './material.ts';

/**
 * The few lamps around the player that are lights and not paint: walls and water see them tremble, and
 * three of them shine on people. How bright people are otherwise follows from the painted light of the
 * place they stand in, but never less than what one needs to see an enemy by.
 */
const SHINERS = 3, ASK_MS = 0.3;
/** Nobody is darker than this, whatever the crypt is like. From PLENTY on, more light makes him only a little brighter, and never by more than MORE: steel is nearly white already. */
const LEAST = 0.46, PLENTY = 0.5, MORE = 0.14;
/** Nearer than this a lamp gets no brighter, metres: a ray of daylight has its lamp in the middle, and who stood in it had it in his chest and was burnt white. */
const NEAREST = { flame: 2.4, day: 4 }, DECAY = 1.4;

interface Slot { lamp: Lamp | null; want: Lamp | null; k: number }

export interface LiveLamps { readonly object: THREE.Group; update(dt: number, time: number, x: number, y: number, z: number, room: string, rooms: ReadonlySet<string>): void; dispose(): void }

export function createLiveLamps(lamps: readonly Lamp[], light: LightAt, rig: LightRig): LiveLamps {
  const object = new THREE.Group(), slots: Slot[] = Array.from({ length: LAMPS }, () => ({ lamp: null, want: null, k: 0 })), shine = Array.from({ length: SHINERS }, () => new THREE.PointLight('#ffffff', 0, 12, DECAY));
  object.add(...shine);
  const here = new THREE.Color(0.4, 0.4, 0.4), want = new THREE.Color(0.4, 0.4, 0.4), out = new Float32Array(3), best: { lamp: Lamp; d: number }[] = [];
  let since = Infinity, started = false;

  const choose = (x: number, y: number, z: number, rooms: ReadonlySet<string>): void => {
    best.length = 0;
    for (const lamp of lamps) { if (!rooms.has(lamp.room)) continue; const d = Math.hypot(lamp.x - x, (lamp.y - y) * 0.5, lamp.z - z) - lamp.reach * 0.3; if (d < 20) best.push({ lamp, d }); }
    best.sort((a, b) => a.d - b.d); best.length = Math.min(best.length, LAMPS);
    // Those that stay keep their slot, or the light would jump.
    for (const s of slots) { s.want = best.some((b) => b.lamp === s.lamp) ? s.lamp : null; }
    for (const b of best) if (!slots.some((s) => s.want === b.lamp)) { const free = slots.find((s) => !s.want); if (free) free.want = b.lamp; }
  };

  return {
    object,
    update(dt, time, x, y, z, room, rooms) {
      since += dt;
      if (since > ASK_MS) {
        since = 0;
        choose(x, y, z, rooms);
        want.setRGB(0, 0, 0);
        for (let i = 0; i < 4; i++) { light(x, y + 1.1, z, i === 0 ? 1 : i === 1 ? -1 : 0, 0.3, i === 2 ? 1 : i === 3 ? -1 : 0, room, out); want.r += out[0]! / 4; want.g += out[1]! / 4; want.b += out[2]! / 4; }
        const bright = want.r * 0.3 + want.g * 0.56 + want.b * 0.14;
        if (bright < LEAST) want.multiplyScalar(LEAST / Math.max(0.05, bright)); else if (bright > PLENTY) want.multiplyScalar((PLENTY + MORE * (1 - Math.exp((PLENTY - bright) / MORE / 3))) / bright);
      }
      here.lerp(want, started ? 1 - Math.exp(-dt * 3) : 1);
      started = true;
      for (const [i, s] of slots.entries()) {
        if (s.want !== s.lamp) { s.k = Math.max(0, s.k - dt * 4); if (s.k === 0) s.lamp = s.want; } else if (s.lamp) s.k = Math.min(1, s.k + dt * 3);
        const at = lampUniforms.uLampAt.value[i]!, hue = lampUniforms.uLampHue.value[i]!, l = s.lamp;
        if (!l) { at.set(0, -100, 0, 1); hue.set(0, 0, 0, 0); continue; }
        // Fire is never still, daylight hardly moves.
        const f = l.flame > 0 ? 0.16 * Math.sin(time * 9.1 + l.x * 3) + 0.11 * Math.sin(time * 14.3 + l.z * 5) + 0.08 * Math.sin(time * 23.7 + l.x) : 0.03 * Math.sin(time * 0.9 + l.x);
        at.set(l.x, l.y, l.z, l.reach); hue.set(l.r * s.k, l.g * s.k, l.b * s.k, f * 0.55);
        const p = shine[i];
        if (p) { p.position.set(l.x, l.y, l.z); p.color.setRGB(l.r, l.g, l.b); p.distance = l.reach * 1.15; p.intensity = s.k * 5.2 * (1 + f * 0.8) * Math.min(1, Math.hypot(l.x - x, l.y - y - 1.2, l.z - z) / (l.flame > 0 ? NEAREST.flame : NEAREST.day)) ** DECAY; }
      }
      for (let i = slots.length; i < SHINERS; i++) shine[i]!.intensity = 0;
      rig.hemi.color.copy(here).multiplyScalar(1.12); rig.hemi.groundColor.copy(here).multiplyScalar(0.62); rig.hemi.intensity = Math.PI * 1.05;
      rig.sun.color.copy(here).lerp(rig.hemi.color, 0.5); rig.sun.intensity = Math.PI * 0.62;
    },
    dispose() { for (const p of shine) p.dispose(); object.removeFromParent(); },
  };
}
