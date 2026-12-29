import { describe, expect, it } from 'vitest';
import { installLand, type Land } from '@frontier/shared';
import { FRONT_PLAN, bordersOf, groundOf, type NodeId, type Phases } from '@frontier/shared/frontline';
import { frontNear } from '../src/ui/frontline/behind.ts';
import { boxOf, frontRuns, groundsOf, type Grid } from '../src/ui/frontline/theatre.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { readLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { readLand(dir: URL): Land };
installLand(readLand(new URL('../../shared/assets/frontline/', import.meta.url)));
const grid: Grid = { n: 257, lo: -5120, step: 40 }, second = FRONT_PLAN.lands[1]!, home = FRONT_PLAN.nodes[0]!.id, ours = (...ids: NodeId[]): Phases => (id) => ({ phase: ids.includes(id) ? 'front' : 'enemy' });

describe('the front on the map', () => {
  it('gives every point to the place whose ground it is', () => {
    const owner = groundsOf(grid); let n = 0;
    for (let i = 0; i < owner.length; i += 5) { if (owner[i]! < 0) continue; n++; expect(FRONT_PLAN.nodes[owner[i]!]!.id).toBe(groundOf(FRONT_PLAN, grid.lo + (i % grid.n) * grid.step, grid.lo + Math.floor(i / grid.n) * grid.step)); }
    expect(n).toBeGreaterThan(500);
  });
  it('runs where they hold a line, and nowhere when all is ours', () => {
    expect(frontRuns(() => ({ phase: 'front' }))).toEqual([]);
    const first = frontRuns(ours(home)); expect(first.length).toBeGreaterThan(0);
    const b = bordersOf(FRONT_PLAN).find((q) => q.a === home)!; for (const r of b.runs) expect(first).not.toContain(r);
  });
  it('knows what of it is near', () => { const runs = frontRuns(ours(home)), [x, z] = runs[0]![3]!, near = frontNear(runs, x, z, 60); expect(near.length).toBeGreaterThan(0); expect(near.flat().every(([a, c]) => Math.abs(a - x) < 90 && Math.abs(c - z) < 90)).toBe(true); expect(frontNear(runs, 9000, 9000, 60)).toEqual([]); });
  it('knows how much room a land takes', () => { const b = boxOf([second.id]); for (const n of second.nodes) expect(Math.abs(n.x - b.x) <= b.w / 2 && Math.abs(n.z - b.z) <= b.h / 2).toBe(true); expect(b.w).toBeLessThan(4000); });
});
