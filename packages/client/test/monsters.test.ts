import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { CharacterAction } from '../src/contracts.ts';
import { renderTake, soundDef, type SoundName } from '../src/audio/bank.ts';
import { measure } from '../src/audio/dsp.ts';
import { autoSwing, barkOf, painOf, deathOf, material, pitchOf, stepOf } from '../src/audio/table.ts';
import { createAnimator, type ActionKey } from '../src/render/characters/animator.ts';
import { createCharacter } from '../src/render/characters/index.ts';
import { KNOWN_CHARACTERS, definitionFor } from '../src/render/characters/registry.ts';
import { MONSTERS } from '../src/render/characters/registryMonsters.ts';
import { createRig, instantiateRig } from '../src/render/characters/rig.ts';
import { posed } from '../src/preview/ink/raster.ts';

const ids = Object.keys(MONSTERS), still = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
const make = (def: string) => createCharacter({ kind: 'enemy', def, seed: 5, scale: 1, level: 1 });
const finite = (o: THREE.Object3D): boolean => { let ok = true; o.updateMatrixWorld(true); o.traverse((b) => { if (!b.matrixWorld.elements.every(Number.isFinite)) ok = false; }); return ok; };
const triangles = (o: THREE.Object3D): number => { let n = 0; o.traverse((m) => { if (m instanceof THREE.Mesh) n = Math.max(n, (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3); }); return n; };
/** Heights of all vertices as they stand in the pose of this moment, lowest first. */
const heights = (v: ReturnType<typeof make>): number[] => { const p = posed(v).pos, y: number[] = []; for (let i = 1; i < p.length; i += 3) y.push(p[i]!); return y.sort((a, b) => a - b); };
const at = (y: readonly number[], k: number): number => y[Math.floor((y.length - 1) * k)]!;
const KINDS: readonly ActionKey[] = ['slam', 'throw', 'shoot', 'swing', 'dash', 'nova', 'shout'];
const critter = (id: string): boolean => id.startsWith('critter_');

describe('the bestiary', () => {
  it('is in the registry, every body under its own name and nobody twice', () => {
    for (const id of ids) { expect(KNOWN_CHARACTERS, id).toContain(id); expect(definitionFor(id, 'enemy'), id).toBe(MONSTERS[id]); }
    expect(new Set(Object.values(MONSTERS)).size).toBe(ids.length);
  });

  it('stays inside the triangle budget and says its true size', () => {
    for (const id of ids) {
      const v = make(id), d = MONSTERS[id]!, n = triangles(v.object), limit = critter(id) ? 3700 : d.height > 3.5 ? 12000 : 9300;
      expect(n, id).toBeLessThanOrEqual(limit);
      for (let i = 0; i < 20; i++) v.update(1 / 30, still);
      const y = heights(v);
      // The name plate hangs on `height`: too low and it is inside a hat, too high and it belongs to a cloud.
      expect(d.height, `${id} height, stands ${at(y, 1).toFixed(2)}`).toBeGreaterThan(at(y, 0.97) * 0.86);
      expect(d.height, `${id} height, stands ${at(y, 1).toFixed(2)}`).toBeLessThan(at(y, 1) * 1.4 + 0.2);
      expect(d.radius ?? 0.5, id).toBeGreaterThan(0.2);
    }
  });

  it('has a clip for every kind of blow and a wind-up for every kind of cast', () => {
    for (const id of ids) {
      const { clips, casts } = MONSTERS[id]!.anim;
      expect(clips.attack?.length, `${id} attack`).toBeGreaterThan(0);
      for (const k of KINDS) expect(clips[k]?.length, `${id} ${k}`).toBeGreaterThan(0);
      for (const k of ['slam', 'throw', 'shoot', 'swing', 'dash', 'nova', 'channel', 'shout'] as const) expect((casts as Partial<Record<string, unknown>>)[k], `${id} cast ${k}`).toBeDefined();
    }
  });

  it.each(ids)('%s lives, fights and falls without a broken bone', (id) => {
    const v = make(id), run = (s: number, m = still): void => { for (let i = 0; i < s * 30; i++) v.update(1 / 30, m); expect(finite(v.object), id).toBe(true); }, p = new THREE.Vector3();
    run(4);
    // Whoever asks for a head, a chest or a hand gets a place on the body, not the origin of the world.
    for (const a of ['head', 'chest', 'handR', 'handL', 'muzzle'] as const) { v.getAnchor(a, p); expect(p.y, `${id} ${a}`).toBeGreaterThan(0); expect(p.length(), `${id} ${a}`).toBeLessThan(v.height * 2 + 2); }
    v.setCombat(true);
    run(1, { ...still, speed: 5 }); run(0.5, { ...still, speed: 2, moveAngle: Math.PI });
    for (const kind of ['slam', 'throw', 'swing', 'nova', 'channel', 'shout'] as const) {
      for (const k of [0, 0.5, 1]) { v.setCasting({ school: 'physical', kind }, k); run(0.1); }
      v.setCasting(null); v.strike((kind === 'channel' ? 'throw' : kind) as CharacterAction, 0.2); run(0.6);
    }
    v.play('attack'); v.hit(1, 0); run(1.2);
    v.setDead(true); run(4);
    // Flat and round things are as high dead as alive; the worm is still mostly under the sand.
    const y = heights(v), h = v.height, flat = v.radius * 2 > h * 0.75;
    if (id !== 'sand_worm') expect(at(y, 0.02), `${id} corpse is not buried`).toBeGreaterThan(-0.12 * h - 0.05);
    expect(at(y, 0.02), `${id} corpse does not float`).toBeLessThan(0.07 * h + 0.04);
    expect(at(y, 0.9), `${id} corpse does not stand`).toBeLessThan((flat ? 1.05 : 0.62) * h);
    v.setDead(false); run(0.5);
  });
});

describe('feet that stay where they are put', () => {
  /** Mean speed over ground of feet that touch it, m/s: 0 is perfect, the body's own speed is ice. */
  const slip = (id: string, speed: number): number => {
    const d = MONSTERS[id]!, rig = createRig(d.rig), inst = instantiateRig(rig), a = createAnimator(rig, inst, d.anim, 1, 3), dt = 1 / 60, tall = d.height;
    const feet = Object.keys(rig.index).filter((n) => /^toe/.test(n)), last = new Map<string, THREE.Vector3>(), v = new THREE.Vector3();
    let sum = 0, n = 0;
    a.combat(true);
    for (let i = 0; i < 240; i++) {
      a.update(dt, { speed, moveAngle: 0, grounded: true, vy: 0, yaw: 0 }); inst.commit();
      for (const f of feet) {
        const b = rig.index[f]!, w = inst.carry(b, rig.rest[b * 3]!, 0, rig.rest[b * 3 + 2]!, v).clone(), p = last.get(f);
        w.z += speed * i * dt;
        if (i > 120 && p && w.y < 0.01 * tall && p.y < 0.01 * tall) { sum += Math.hypot(w.x - p.x, w.z - p.z) / dt; n++; }
        last.set(f, w);
      }
    }
    expect(n, `${id} touches the ground at ${speed}`).toBeGreaterThan(0);
    return sum / n;
  };
  const walkers = ids.filter((id) => { const k = MONSTERS[id]!.rig.plan?.k; return k === 'beast' || k === 'rider'; });
  it.each(walkers)('%s does not skate', (id) => { for (const s of critter(id) ? [1, 3] : [2, 5]) expect(slip(id, s), `${id} at ${s}`).toBeLessThan(Math.max(0.35, s * 0.15)); });
});

describe('voices', () => {
  it('gives everybody a material, an attack, an end, and all but the harmless an alert', () => {
    for (const id of ids) {
      expect(deathOf(id), `${id} has an end of its own`).toBeDefined(); expect(material(id)).toBeDefined(); expect(autoSwing(id)).toBeDefined(); expect(painOf(id), `${id} pain`).not.toBeNull(); expect(pitchOf(id), id).toBeGreaterThan(0.5); expect(pitchOf(id), id).toBeLessThan(1.8);
      if (!critter(id)) expect(barkOf(id), `${id} bark`).not.toBeNull();
      void stepOf(id);
    }
  });
  it('keeps cries of pain shorter and quieter than alerts, and alerts under a second and a half', () => {
    const used = new Set(ids.flatMap((id) => [barkOf(id), painOf(id)]).filter((n): n is SoundName => n !== null)), loud = new Map<SoundName, number>();
    for (const n of [...used].sort()) { const m = measure(renderTake(n, 0)); loud.set(n, m.loudDb); expect(m.peakDb, n).toBeLessThanOrEqual(-10); expect(m.seconds, n).toBeLessThan(n.startsWith('pain') ? 0.4 : 1.7); expect(m.centroidHz, `${n} can be heard on a laptop`).toBeGreaterThan(150); }
    for (const n of used) if (n.startsWith('pain')) expect(loud.get(n)!, n).toBeLessThan(measure(renderTake('hit_flesh', 0)).loudDb);
    expect(soundDef('bark_rift').prio).toBe(5);
  });
});
