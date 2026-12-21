import { describe, expect, it } from 'vitest';
import { ABILITIES, ENEMIES, ENEMY_ABILITIES, mulberry32 } from '@frontier/shared';
import * as THREE from 'three';
import { createParticles, type BurstSpec } from '../src/render/vfx/core/particles.ts';
import { SHAPES, SHAPE_CAPACITY, shapeGeometry } from '../src/render/vfx/core/shapes.ts';
import type { Solids } from '../src/render/vfx/core/solids.ts';
import type { ArcLayer, DecalLayer, Layer, Seq } from '../src/render/vfx/core/stage.ts';
import { boltFor, fxFor } from '../src/render/vfx/data/index.ts';
import { AUTO_SWING } from '../src/render/vfx/data/enemy.ts';

const find = <K extends Layer['k']>(seq: Seq | undefined, k: K, style: string) => (seq ?? []).find((l) => l.k === k && 'style' in l && l.style === style) as Extract<Layer, { k: K }> | undefined;

describe('effect table', () => {
  it('has something to show for every ability and every attacker', () => {
    for (const def of [...Object.values(ABILITIES), ...Object.values(ENEMY_ABILITIES)]) {
      const fx = fxFor(def.id);
      expect(fx, def.id).toBeDefined();
      if (def.castMs > 0) expect(fx!.cast, `${def.id} cast`).toBeDefined();
      if (def.projectileSpeed > 0) expect(boltFor(def.id, null), `${def.id} bolt`).toBe(fx!.bolt);
      if ('telegraph' in def) expect(fx!.land, `${def.id} land`).toBeDefined();
    }
    for (const id of Object.keys(ENEMIES)) expect(AUTO_SWING[id], id).toBeDefined();
    expect(fxFor('no_such_ability')).toBeUndefined();
  });

  it('draws areas at the size the rules use', () => {
    const cleave = ABILITIES.cleave!.area, nova = ABILITIES.frost_nova!.area, mend = ABILITIES.group_mend!.area;
    if (cleave.k !== 'frontCone' || nova.k !== 'aroundSelf' || mend.k !== 'party') throw new Error('ability shapes changed');
    const mark = find(fxFor('cleave')!.swing, 'decal', 'blade') as DecalLayer, arc = find(fxFor('cleave')!.swing, 'arc', 'slash') as ArcLayer;
    expect(mark.r[1]).toBe(cleave.r);
    expect(mark.width! * 2).toBeCloseTo(cleave.angle, 2);
    expect(arc.r[1]).toBe(cleave.r);
    expect((find(fxFor('frost_nova')!.swing, 'decal', 'ice') as DecalLayer).r[1]).toBe(nova.r);
    expect((find(fxFor('group_mend')!.contact, 'decal', 'bless') as DecalLayer).r[1]).toBe(mend.r);
    const blade = ENEMY_ABILITIES.e_sweeping_blade!.area;
    if (blade.k !== 'frontCone') throw new Error('ability shapes changed');
    expect((find(fxFor('e_sweeping_blade')!.land, 'decal', 'blade') as DecalLayer).r[1]).toBe(blade.r);
  });
});

describe('particles', () => {
  const spec: BurstSpec = { shape: 'shard', n: 12, ramp: 'fire', life: [200, 400], size: [0.1, 0.2], out: [2, 6], up: [1, 3], gravity: 12, bounce: 0.3 };
  const at = { x: 1, y: 2, z: 3, dx: 0, dy: 0, dz: 1, scale: 1, amount: 1, height: 1.8, radius: 0.5, frame: 0, dust: 0 };
  const run = (seed: number) => {
    const out: number[] = [], p = createParticles(() => 0), eye = new THREE.Quaternion();
    const solids = { put: (_s: string, x: number, y: number, z: number) => { out.push(x, y, z); } } as unknown as Solids;
    p.burst(spec, at, mulberry32(seed));
    for (let i = 0; i < 30; i++) p.update(1 / 60, solids, new Float32Array(3), eye);
    return { out, alive: p.alive };
  };

  it('replays exactly from the same seed, dies on time and stays above ground', () => {
    const a = run(5), b = run(5), c = run(6);
    expect(a.out).toEqual(b.out);
    expect(a.out).not.toEqual(c.out);
    expect(a.alive).toBe(0);
    for (let i = 1; i < a.out.length; i += 3) expect(a.out[i]!).toBeGreaterThan(-0.001);
    expect(a.out.every(Number.isFinite)).toBe(true);
  });

  it('keeps the whole solid pool inside the triangle budget', () => {
    let worst = 0;
    for (const s of SHAPES) worst += SHAPE_CAPACITY[s] * (shapeGeometry(s).getAttribute('position').count / 3);
    expect(worst).toBeLessThan(40_000);
  });
});
