import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const g = globalThis as { frontierWorld?: string }, was = g.frontierWorld; g.frontierWorld = 'frontline'; return was; });
afterAll(() => { (globalThis as { frontierWorld?: string }).frontierWorld = before; });

import { FOOTPRINTS, PEOPLE, contSlope, waterAt, type PersonId, type Structure } from '@frontier/shared';
import { CRAFT_NODES } from '@frontier/shared/crafts';
import { FRONT_HOME, FRONT_PLAN, SMITHY_GROUND, atSmithy, behindWall, benchSpot, layout, newWar, smithyAt, type NodeState } from '@frontier/shared/frontline';
import { installRealLand } from '../src/world/land.ts';

/** The crafting bench of the camp is what somebody new has to find by himself (the owner, 2 January). Whoever builds in the camp, or moves its wall, hears of it here. */
describe('the smithy of the camp at the portal', () => {
  beforeAll(() => { installRealLand(); });
  const house = smithyAt(FRONT_HOME)!, bench = benchSpot(FRONT_HOME)!, far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
  it('stands on ground of its own, however large the camp is and whatever has been built there', () => {
    const at = atSmithy(house, 0, SMITHY_GROUND.ahead), c = Math.cos(at.yaw), s = Math.sin(at.yaw), now = newWar(FRONT_PLAN, 0).nodes[FRONT_HOME.id], bad = new Set<string>();
    for (const growth of [1, 2, 3] as const) for (const age of [0, 3, 9, 30]) for (const share of [0, 0.2, 0.7, 1]) {
      const state = { ...now, growth, plots: Object.fromEntries(FRONT_HOME.plots.map((p) => [p.kind, share])) } as NodeState;
      for (const q of layout(FRONT_HOME, state, { age }).structures as readonly Structure[]) {
        const f = FOOTPRINTS[q.kind]; if (f.k === 'none') continue;
        const dx = q.x - at.x, dz = q.z - at.z, x = Math.abs(dx * c - dz * s), z = Math.abs(dx * s + dz * c), r = f.k === 'circle' ? f.r : Math.min(f.hx, f.hz);
        if (x < SMITHY_GROUND.hx - 0.6 + r && z < SMITHY_GROUND.hz - 0.6 + r) bad.add(`${q.kind} at ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`);
      }
    }
    expect([...bad]).toEqual([]); expect(contSlope(house.x, house.z, 6)).toBeLessThan(0.1); expect(waterAt(house.x, house.z)).toBeFalsy();
  });
  it('is a few steps from where one arrives, within the wall, and the smith stands beside it', () => {
    expect(far(bench, FRONT_PLAN.start)).toBeLessThan(40); expect(behindWall(FRONT_HOME, bench)).toBe(true);
    const smith = PEOPLE['front:smith' as PersonId]; expect(far(bench, smith)).toBeLessThan(5); expect(far(bench, smith)).toBeGreaterThan(2);
    for (const [id, p] of Object.entries(PEOPLE)) if (id !== 'front:smith' && id.includes(':')) expect(far(bench, p), id).toBeGreaterThan(3);
  });
  it('has ore and beech for the first weapon near by, before the wall: two lumps and four trunks at least within 110 m', () => {
    const near = (id: string) => CRAFT_NODES.filter((n) => n.material.id === id && far(n, bench) < 110);
    expect(near('strand_iron').length).toBeGreaterThanOrEqual(2); expect(near('wreck_oak').length).toBeGreaterThanOrEqual(4);
    for (const n of [...near('strand_iron'), ...near('wreck_oak')]) expect(behindWall(FRONT_HOME, n), n.id).toBe(false);
  });
});
