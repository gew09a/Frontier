import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CELL_M, cellGround, cellIsKnown, forgetCells, orderCell, siteById } from '@frontier/shared';
import { startPlanter } from '../src/world/aldermark/planter.ts';
import { installRealLand } from '../src/world/land.ts';

/**
 * The thread that plants trees has a land and modules of its own. If anything that decides what stands
 * in a cell is missing there, people run into trees nobody sees. So: the real land, a real thread, and
 * its answers next to ours.
 */
describe('the planter', () => {
  const said: string[] = [];
  let stop = (): void => undefined;
  beforeAll(() => { installRealLand(); stop = startPlanter((line) => { said.push(line); }); });
  afterAll(() => stop());

  it('grows exactly what the simulation would have grown, in towns and in the wild', async () => {
    const around = (x: number, z: number): [number, number][] => [[0, 0], [1, 0], [0, 1], [-1, -1]].map(([a, b]) => [Math.floor(x / CELL_M) + a!, Math.floor(z / CELL_M) + b!]);
    const cells = [...['dawnhold', 'briarvale_gate'].flatMap((id) => { const s = siteById(id)!; return around(s.x, s.z); }), ...around(-2850, 2300), ...around(1500, -1200)];
    const own = cells.map(([cx, cz]) => structuredClone(cellGround(cx, cz)));
    expect(own.reduce((n, c) => n + c.scatter.length + c.colliders.length, 0)).toBeGreaterThan(50);
    forgetCells();
    for (const [cx, cz] of cells) expect(orderCell(cx, cz)).toBe(true);
    await expect.poll(() => said.length > 0 || cells.every(([cx, cz]) => cellIsKnown(cx, cz)), { timeout: 30_000, interval: 25 }).toBe(true);
    expect(said).toEqual([]);
    expect(cells.map(([cx, cz]) => cellGround(cx, cz))).toEqual(own);
  }, 40_000);
});
