import { describe, expect, it } from 'vitest';
import { CRAG_SIZES, cragStands, cragWall, STACK_SIZES } from '@frontier/shared/frontline';
import type { CragRun } from '../../shared/src/frontline/crags.ts';
import { createCollisionWorld, resolveCollisions } from '@frontier/shared';
import { createCrags } from '../src/render/env/continent/crags.ts';
import { finish } from '../src/steps.ts';
import { shape } from '../src/render/env/continent/foundry.ts';

/** A face of the land along x, sixty metres high, as steep as wanted, that looks to +z: the rock is on the side of -z. */
const face = (steep: number) => (_x: number, z: number): number => Math.min(60, Math.max(0, -z * Math.tan((steep * Math.PI) / 180)));
/** Walking along +x the rock is at (0, -1): the left. */
const run = (z: number, more: Partial<CragRun> = {}): CragRun => ({ p: [[0, z], [40, z], [90, z]], ...more });

describe('pieces of cliff', () => {
  for (const steep of [50, 60, 70]) it(`are let into a slope of ${steep} degrees: nothing to fall into behind them, no light under them`, () => {
    const height = face(steep), all = cragStands([run(-20)], [], height); expect(all.length).toBeGreaterThan(6);
    for (const c of all) {
      const d = CRAG_SIZES[c.kind as 'cliff_low']; expect(Math.cos(c.yaw)).toBeCloseTo(1, 5);
      expect(height(c.x, c.z - d.hz)).toBeGreaterThanOrEqual(c.y + d.h - 1e-6); expect(height(c.x, c.z + d.hz + d.front)).toBeGreaterThan(c.y); expect(c.y + d.h - height(c.x, c.z + d.hz + d.front)).toBeGreaterThan(1.5);
    }
  });
  it('stand in a row without a hole, low at both ends and high in between', () => {
    const all = cragStands([run(-20)], [], face(60)), kinds = all.map((c) => c.kind); expect(kinds[0]).toBe('cliff_low'); expect(kinds.at(-1)).toBe('cliff_low'); expect(kinds).toContain('cliff_high');
    for (let i = 1; i < all.length; i++) expect(all[i]!.x - all[i - 1]!.x).toBeCloseTo((CRAG_SIZES[all[i]!.kind as 'cliff_low'].step + CRAG_SIZES[all[i - 1]!.kind as 'cliff_low'].step) / 2, 5);
    expect(cragStands([run(-20, { kind: 'cliff_mid', s: 1.25 })], [], face(60)).map((c) => c.kind)).toEqual(Array.from({ length: 9 }, () => 'cliff_mid'));
    expect(cragStands([run(-20)], [], () => 5)).toEqual([]);
  });
  it('nobody walks through the front, and from behind one walks out on top', () => {
    const height = face(60), all = cragStands([run(-20)], [], height), world = createCollisionWorld({ minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, all.map((c) => cragWall(c, height)), height), c = all.find((q) => q.kind === 'cliff_high')!, d = CRAG_SIZES.cliff_high;
    const front = resolveCollisions(world, c.x, c.z + d.hz + 0.2, 0.4, -Infinity, height(c.x, c.z + d.hz) + 0.6); expect(front.z).toBeCloseTo(c.z + d.hz + 0.4, 3);
    const behind = resolveCollisions(world, c.x, c.z, 0.4, -Infinity, c.y + d.h + 0.1); expect([behind.x, behind.z]).toEqual([c.x, c.z]);
    // Every joint is shut, at whatever height one comes.
    for (let i = 1; i < all.length; i++) { const a = all[i - 1]!, b = all[i]!, x = a.x + CRAG_SIZES[a.kind as 'cliff_low'].hx, z = Math.max(...[a, b].map((q) => q.z + CRAG_SIZES[q.kind as 'cliff_low'].hz)) - 0.1; const { x: px, z: pz } = resolveCollisions(world, x, z, 0.4, -Infinity, height(x, z)); expect([px, pz]).not.toEqual([x, z]); }
  });
  it('a rock in the sea is not mostly under water', () => {
    const [c] = cragStands([], [{ kind: 'sea_stack', x: 3, z: 4, yaw: 1 }], () => -9); expect(c!.y).toBe(-3); const w = cragWall(c!, () => -9); expect(w.h).toBeCloseTo(STACK_SIZES[c!.look]!.h + 6, 6);
  });
  it('are drawn from afar, once, and taken away when one has gone', () => {
    const all = cragStands([run(-20)], [], face(60)), there = new Set<object>(); let n = 0; const c = createCrags({ add: ((..._: unknown[]) => { n++; const t = {}; there.add(t); return t; }) as never, remove: (t) => { there.delete(t); } }, () => all), at = (x: number): void => { c.look({ x, y: 0, z: 0 } as never); };
    at(700); expect(there.size).toBe(all.length); at(705); at(740); expect(n).toBe(all.length); at(1200); expect(there.size).toBe(0);
  });
  it('have shapes of our own as large as what one bumps into', () => {
    for (const k of ['cliff_low', 'cliff_mid', 'cliff_high'] as const) for (const v of [0, 1]) for (const d of [0, 1] as const) { const g = finish(shape(k, v, d)), b = (g.computeBoundingBox(), g.boundingBox!), s = CRAG_SIZES[k]; expect(b.max.y, k).toBeGreaterThan(s.h * 0.85); expect(b.max.y, k).toBeLessThan(s.h * 1.2); expect(b.max.x - b.min.x, k).toBeGreaterThan(s.hx * 1.8); expect(b.min.y, k).toBeLessThan(0); expect(g.index!.count / 3).toBeLessThan(d ? 700 : 3500); }
  });
});
