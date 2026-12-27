import { describe, expect, it } from 'vitest';
import { ABILITIES, AURAS, ENEMIES, ENEMY_ABILITIES, GOODS, REALM_ABILITIES, THINGS, mulberry32, type EnemyAbilityDef, type EnemyId } from '@frontier/shared';
import * as THREE from 'three';
import { createParticles, type BurstSpec } from '../src/render/vfx/core/particles.ts';
import { SHAPES, SHAPE_CAPACITY, shapeGeometry } from '../src/render/vfx/core/shapes.ts';
import type { Solids } from '../src/render/vfx/core/solids.ts';
import type { ArcLayer, DecalLayer, Layer, Seq } from '../src/render/vfx/core/stage.ts';
import { boltFor, fxFor } from '../src/render/vfx/data/index.ts';
import { DRIPS } from '../src/render/vfx/data/auras.ts';
import { HOST_FX } from '../src/render/vfx/data/host.ts';
import { ABBEY_FX } from '../src/render/vfx/data/abbey.ts';
import { HEART_FX } from '../src/render/vfx/data/hollow_heart.ts';
import { ENEMY_FX, autoSwingOf } from '../src/render/vfx/data/enemy.ts';
import { fleshOf } from '../src/render/vfx/data/flesh.ts';
import { consumeSeq, thingDone } from '../src/render/vfx/data/moments.ts';
import { VALE_FX, VALE_SWING } from '../src/render/vfx/data/vale.ts';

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
    for (const id of Object.keys(ENEMIES)) expect(autoSwingOf(id).length, id).toBeGreaterThan(0);
    expect(fxFor('no_such_ability')).toBeUndefined();
  });

  it('draws areas at the size the rules use', () => {
    const cleave = ABILITIES.cleave!.area, nova = ABILITIES.frost_nova!.area, meteor = ABILITIES.meteor!.area;
    if (cleave.k !== 'frontCone' || nova.k !== 'aroundSelf' || meteor.k !== 'aroundTarget') throw new Error('ability shapes changed');
    const mark = find(fxFor('cleave')!.swing, 'decal', 'blade') as DecalLayer, arc = find(fxFor('cleave')!.swing, 'arc', 'slash') as ArcLayer;
    expect(mark.r[1]).toBe(cleave.r);
    expect(mark.width! * 2).toBeCloseTo(cleave.angle, 2);
    expect(arc.r[1]).toBe(cleave.r);
    expect((find(fxFor('frost_nova')!.swing, 'decal', 'ice') as DecalLayer).r[1]).toBe(nova.r);
    expect((find(fxFor('meteor')!.land, 'decal', 'scorch') as DecalLayer).r[1]).toBeCloseTo(meteor.r, 0);
    // It is in the sky for as long as the rules say it takes to land.
    expect(Math.abs(fxFor('meteor')!.thrown!.ms - ABILITIES.meteor!.impactDelayMs)).toBeLessThan(50);
    const blade = ENEMY_ABILITIES.e_sweeping_blade!.area;
    if (blade.k !== 'frontCone') throw new Error('ability shapes changed');
    expect((find(fxFor('e_sweeping_blade')!.land, 'decal', 'blade') as DecalLayer).r[1]).toBe(blade.r);
  });
});

describe('Briarvale', () => {
  const vale = Object.values(ENEMY_ABILITIES).filter((d): d is EnemyAbilityDef => d.id in VALE_FX || d.id in ABBEY_FX || d.id in HEART_FX);

  it('leaves no enemy ability and no attacker to a stand-in', () => {
    // What is made from another ability looks like that one (data/index.ts), so that one has to have a look of its own.
    for (const own of Object.keys(ENEMY_ABILITIES)) if (!(own in REALM_ABILITIES) && !own.includes(':')) { const id = ENEMY_ABILITIES[own]!.like ?? own; expect(ENEMY_FX[id] ?? VALE_FX[id] ?? ABBEY_FX[id] ?? HEART_FX[id] ?? HOST_FX[id], own).toBeDefined(); }
    for (const id of Object.keys(VALE_FX)) expect(ENEMY_ABILITIES[id], `${id} still exists`).toBeDefined();
    for (const { id, body } of Object.values(ENEMIES)) if (!body && !id.includes(':')) expect(id in VALE_SWING || ['skirmisher', 'cultist', 'brute', 'champion', 'commander', 'cinderling', 'worldboss'].includes(id), id).toBe(true);
  });

  it('marks the ground exactly as far as the blow reaches', () => {
    for (const def of vale) {
      const shape = def.telegraph?.shape, land = fxFor(def.id)!.land;
      if (!shape) continue;
      const blade = find(land, 'decal', 'blade') as DecalLayer | undefined, shock = find(land, 'decal', 'shock') as DecalLayer | undefined;
      if (shape.k === 'cone') { expect(blade!.r[1], def.id).toBe(shape.r); expect(blade!.width! * 2, def.id).toBeCloseTo(shape.angle, 2); }
      else if (shape.k === 'circle' || shape.k === 'ring') { expect(shock!.r[1], def.id).toBeGreaterThanOrEqual(shape.r); expect(shock!.r[1], def.id).toBeLessThan(shape.r * 1.2); }
      else {
        // A thrust shows its whole length, and never points backwards.
        const line = land!.find((l) => l.k === 'line');
        expect(line && line.k === 'line' && line.axis === 'to' && line.len[1], def.id).toBe(shape.len);
      }
    }
  });

  it('throws real kegs, in time with the hand that throws them', () => {
    expect(VALE_FX.e_toss_keg!.thrown).toEqual({ what: 'keg', ms: 460, arc: expect.any(Number) as number });
    expect(VALE_FX.e_keg_rain!.thrown!.what).toBe('keg');
    expect(ENEMY_FX.e_hurl_rock!.thrown!.ms).toBe(VALE_FX.e_toss_keg!.thrown!.ms);
  });

  it('shows what is on a body, what it is made of, what it drank and what it used up', () => {
    for (const id of ['webbed', 'soaked', 'hot_wax', 'spider_venom', 'bleeding', 'hamstrung', 'grasped', 'eating', 'swiftness', 'barkskin', 'might']) { expect(AURAS[id], id).toBeDefined(); expect(DRIPS[id]?.length, id).toBeGreaterThan(0); }
    for (const id of Object.keys(VALE_SWING) as EnemyId[]) expect(fleshOf(id), id).not.toBe('ember');
    expect(fleshOf('champion')).toBe('ember');
    const potions = Object.values(GOODS).filter((g) => g.kind === 'potion' && !g.id.includes(':')).map((g) => consumeSeq(g.id));
    expect(new Set(potions).size).toBe(potions.length);
    for (const g of Object.values(GOODS)) if (g.kind === 'food') expect(potions).not.toContain(consumeSeq(g.id));
    for (const id of Object.keys(THINGS)) expect(thingDone(id as keyof typeof THINGS).length, id).toBeGreaterThan(0);
  });

  it('keeps ten-minute tonics quieter than anything that hurts', () => {
    const rate = (id: string): number => DRIPS[id]!.reduce((n, d) => n + d.rate, 0);
    for (const calm of ['barkskin', 'might']) for (const loud of ['bleeding', 'hot_wax', 'spider_venom']) expect(rate(calm)).toBeLessThan(rate(loud) / 3);
  });
});

describe('particles', () => {
  const spec: BurstSpec = { shape: 'shard', n: 12, ramp: 'fire', life: [200, 400], size: [0.1, 0.2], out: [2, 6], up: [1, 3], gravity: 12, bounce: 0.3 };
  const at = { x: 1, y: 2, z: 3, dx: 0, dy: 0, dz: 1, scale: 1, amount: 1, matter: 1, height: 1.8, radius: 0.5, frame: 0, dust: 0 };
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

  it('lets clouds come apart as they age, and shades only them round', () => {
    const worn: number[] = [], p = createParticles(() => 0), eye = new THREE.Quaternion();
    const solids = { put: (...a: number[]) => { worn.push(a[11]!); } } as unknown as Solids;
    p.burst({ ...spec, n: 1, shape: 'puff', bounce: 0 }, at, mulberry32(5));
    for (let i = 0; i < 30; i++) p.update(1 / 60, solids, new Float32Array(3), eye);
    expect(worn[0]).toBeLessThan(0.15);
    expect(worn.at(-1)).toBeGreaterThan(0.75);
    for (let i = 1; i < worn.length; i++) expect(worn[i]!).toBeGreaterThan(worn[i - 1]!);
    // Three corners of a facet: one normal on a stone, three on a cloud.
    const corners = (s: 'puff' | 'chunk'): number => { const n = shapeGeometry(s).getAttribute('normal'); return new Set([0, 1, 2].map((i) => [n.getX(i), n.getY(i), n.getZ(i)].map((v) => v.toFixed(4)).join())).size; };
    expect(corners('puff')).toBe(3);
    expect(corners('chunk')).toBe(1);
  });

  it('keeps the whole solid pool inside the triangle budget', () => {
    let worst = 0;
    for (const s of SHAPES) worst += SHAPE_CAPACITY[s] * (shapeGeometry(s).getAttribute('position').count / 3);
    expect(worst).toBeLessThan(40_000);
  });
});
