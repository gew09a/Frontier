import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import type { GameContext } from '../../contracts.ts';
import { DecalStyle } from './core/decals.ts';
import { clamp01 } from './core/ease.ts';
import type { BurstSpec } from './core/particles.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import type { FireEvent } from './director.ts';
import type { Place } from './place.ts';

/** Arrows that really fall: each has its own landing time and spot inside the ability's circle. */
export interface Volleys {
  start(ev: FireEvent, radius: number): void;
  /** Refused by the server: whatever has not come down yet never will. */
  stop(ev: FireEvent): void;
  update(): void;
  clear(): void;
}

const ARROWS = 36, FALL_MS = 250, STUCK_MS = 520, SHRINK_MS = 160, FROM_HEIGHT = 9.5;
/** The first arrow needs time to come down after the bow has sung; the last lands just after the damage. */
const FIRST_MS = 210, AFTER_MS = 70;
const POOL = 4;
const PUFF: BurstSpec = { shape: 'puff', n: 2, ramp: 'haze', stage: [0.4, 2.6], life: [200, 360], size: [0.09, 0.19], curve: 'puff', from: { k: 'rim', r: 0.08 }, out: [0.5, 1.3], up: [0.4, 1.1], drag: 4, align: 'tumble', spin: [1, 3] };

interface Rain { ev: FireEvent | null; start: number; r: number; x: number; z: number; slot: number; /** when (0..1), dx, dz, landed */ a: Float32Array }

export function createVolleys(ctx: GameContext, stage: Stage, place: Place, rng: Rng): Volleys {
  const pool: Rain[] = Array.from({ length: POOL }, () => ({ ev: null, start: 0, r: 5, x: 0, z: 0, slot: -1, a: new Float32Array(ARROWS * 4) }));
  const q = new THREE.Quaternion(), dir = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, 1);
  const end = (v: Rain) => { stage.decals.release(v.slot); v.slot = -1; v.ev = null; };

  return {
    start(ev, radius) {
      const v = pool.find((p) => !p.ev) ?? pool[0]!;
      if (v.ev) end(v);
      const t = place.entity(ev.target);
      v.ev = ev; v.r = radius; v.start = ctx.state.serverNow();
      v.x = t?.x ?? ev.x; v.z = t?.z ?? ev.z;
      v.slot = stage.decals.claim();
      if (v.slot >= 0) stage.decals.settle(v.slot, v.x, v.z, 0, radius + 0.2, radius + 0.2, 0);
      for (let i = 0; i < ARROWS; i++) {
        // Golden-angle spread fills the disc evenly; time is ordered so the rain thickens toward the hit.
        const rr = Math.sqrt((i + 0.5) / ARROWS) * (radius - 0.25), a = i * 2.39996 + rng() * 0.5, j = i * 4;
        v.a[j] = Math.sqrt(((i * 23) % ARROWS + rng()) / ARROWS); v.a[j + 1] = Math.sin(a) * rr; v.a[j + 2] = Math.cos(a) * rr; v.a[j + 3] = 0;
      }
    },
    stop(ev) { for (const v of pool) if (v.ev === ev) end(v); },
    update() {
      const now = ctx.state.serverNow();
      for (const v of pool) {
        const ev = v.ev;
        if (!ev) continue;
        const first = Math.min(v.start + FIRST_MS, ev.hitAt - 60), last = ev.hitAt + AFTER_MS;
        if (now > last + STUCK_MS + SHRINK_MS) { end(v); continue; }
        // The archer's side of the slant: arrows come over the shooter's shoulder.
        const src = place.entity(ev.src), sx = (src?.x ?? ev.x) - v.x, sz = (src?.z ?? ev.z) - v.z, sl = Math.hypot(sx, sz) || 1;
        dir.set((-sx / sl) * 0.42, -1, (-sz / sl) * 0.42).normalize();
        const gone = clamp01((now - ev.hitAt - 120) / 420);
        if (v.slot >= 0 && gone < 1) stage.decals.put(v.slot, DecalStyle.bless, v.r, 0.09, now * 0.0004, RAMP_ID.brass, 0, 1, gone, 0, 0.9 * clamp01((now - v.start) / 90), 3, 0.1);
        for (let i = 0; i < ARROWS; i++) {
          const j = i * 4, landAt = first + (last - first) * v.a[j]!, left = landAt - now;
          if (left > FALL_MS || now > landAt + STUCK_MS + SHRINK_MS) continue;
          const x = v.x + v.a[j + 1]!, z = v.z + v.a[j + 2]!, g = ctx.groundHeight(x, z);
          let d = 0, s = 1.65;
          if (left > 0) d = (left / FALL_MS) * FROM_HEIGHT;
          else {
            if (v.a[j + 3] === 0) { v.a[j + 3] = 1; stage.particles.burst(PUFF, stage.aim(x, g, z), rng); }
            const age = -left;
            // Buried to a third, quivering for a moment.
            d = -0.4;
            if (age > STUCK_MS) s *= 1 - (age - STUCK_MS) / SHRINK_MS;
          }
          q.setFromUnitVectors(FWD, dir);
          stage.solids.put('arrow', x - dir.x * d, g - dir.y * d, z - dir.z * d, q, s, s, s, RAMP_ID.leaf, left > 0 ? 0.2 : 0.8, 0.15);
          if (left > 0) stage.glyphs.line(3, x - dir.x * (d + 2.6), g - dir.y * (d + 2.6), z - dir.z * (d + 2.6), dir.x * 2.4, dir.y * 2.4, dir.z * 2.4, 0.14, RAMP_ID.wind, 0.2, 0, 0.75, 0.3, i);
        }
      }
    },
    clear() { for (const v of pool) if (v.ev) end(v); },
  };
}
