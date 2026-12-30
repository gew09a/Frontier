import { beforeAll, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
import { CELL_M, cellGround } from '@frontier/shared';
import { nodeById, nodesNear } from '@frontier/shared/crafts';
import { FRONT_PLAN, TREES, stoutness, treesInCell } from '@frontier/shared/frontline';
import { installRealLand } from '../src/world/land.ts';

describe('trees that are felled where they stand', () => {
  beforeAll(() => { installRealLand(); });
  const P = FRONT_PLAN.portal, near = () => nodesNear('continent', P.x, P.z, 260).filter((n) => n.tree);
  it('stand in the wood round the portal, enough for everybody, at the very trunk that is drawn and bumped into', () => {
    const all = near(); expect(all.length).toBeGreaterThan(60);
    for (const n of all) { const cell = cellGround(Math.floor(n.x / CELL_M), Math.floor(n.z / CELL_M)), p = cell.scatter.find((q) => q.x === n.x && q.z === n.z)!; expect(p, n.id).toBeDefined(); expect(stoutness(p), n.id).toBe(n.tree!.gives); expect(p.r).toBeLessThanOrEqual(TREES.broad[1]); }
  });
  it('have a name each that says which one it is, also to somebody who has never been there', () => {
    const all = near(); expect(new Set(all.map((n) => n.id)).size).toBe(all.length); for (const n of all) expect(nodeById(n.id)).toBe(n);
    expect(nodeById('f_strand:wreck_oak_t0.0.9999')).toBeUndefined(); expect(nodeById('nonsense_t1.1')).toBeUndefined();
  });
  it('are not all of them, and never the thick ones', () => { for (let x = -36; x < -26; x++) for (let z = 4; z < 14; z++) expect(treesInCell(x, z).length).toBeLessThanOrEqual(TREES.most); expect(stoutness({ kind: 'spruce', r: 0.7 })).toBe(0); expect(stoutness({ kind: 'boulder', r: 0.4 })).toBe(0); expect(stoutness({ kind: 'fir', r: 0.4 })).toBe(1); expect(stoutness({ kind: 'fir', r: 0.55 })).toBe(2); });
});
