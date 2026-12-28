import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CONTINENT, layTownsAt, planOf, CELL_M, cellGround, cellIsKnown, forgetCells, orderCell, settleRealm, siteById } from '@frontier/shared';
import { CROWD, startPlanter } from '../src/world/aldermark/planter.ts';
import { createWorld, makeReady, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import { setOut } from '../src/sim/zone.ts';
import { installRealLand } from '../src/world/land.ts';

/**
 * The thread that plants trees has a land and modules of its own. If anything that decides what stands
 * in a cell is missing there, people run into trees nobody sees. So: the real land, a real thread, and
 * its answers next to ours.
 */
describe('the planter', () => {
  const said: string[] = [];
  let stop = (): void => undefined;
  beforeAll(() => { installRealLand(); settleRealm(); stop = startPlanter((line) => { said.push(line); }); });
  afterAll(() => stop());

  it('grows exactly what the simulation would have grown, in towns and in the wild', async () => {
    const around = (x: number, z: number): [number, number][] => [[0, 0], [1, 0], [0, 1], [-1, -1]].map(([a, b]) => [Math.floor(x / CELL_M) + a!, Math.floor(z / CELL_M) + b!]);
    const towns = (['hollowdown', 'sunscar'] as const).flatMap((id) => [...planOf(id)!.places.values()].flatMap((q) => (q.hub ? [q.hub.square] : [])));
    const cells = [...towns.flatMap((t) => around(t.x, t.z)), ...['dawnhold', 'briarvale_gate'].flatMap((id) => { const s = siteById(id)!; return around(s.x, s.z); }), ...around(-2850, 2300), ...around(1500, -1200)];
    const own = cells.map(([cx, cz]) => structuredClone(cellGround(cx, cz)));
    expect(own.reduce((n, c) => n + c.scatter.length + c.colliders.length, 0)).toBeGreaterThan(50);
    forgetCells();
    for (const [cx, cz] of cells) expect(orderCell(cx, cz)).toBe(true);
    await expect.poll(() => said.length > 0 || cells.every(([cx, cz]) => cellIsKnown(cx, cz)), { timeout: 30_000, interval: 25 }).toBe(true);
    expect(said).toEqual([]);
    expect(cells.map(([cx, cz]) => cellGround(cx, cz))).toEqual(own);
  }, 40_000);
});

describe('for a handful of people', () => {
  it('nobody is hired; a crowd gets one, and it goes when they have gone', async () => {
    const said: string[] = [];
    let there = 5;
    const stop = startPlanter((line) => { said.push(line); }, () => there, 1000);
    try {
      forgetCells();
      expect(orderCell(3, 3)).toBe(false);
      there = CROWD;
      expect(orderCell(3, 3)).toBe(true);
      await expect.poll(() => cellIsKnown(3, 3), { timeout: 30_000, interval: 25 }).toBe(true);
      // Between the two numbers it stays, so that one who comes and goes does not hire and fire.
      there = CROWD - 2; expect(orderCell(4, 3)).toBe(true);
      there = 2;
      await expect.poll(() => { forgetCells(); return orderCell(5, 3); }, { timeout: 20_000, interval: 200 }).toBe(false);
      expect(said).toEqual([]);
    } finally { stop(); }
  }, 60_000);
});

describe('a town nobody has been to since the server started', () => {
  it('is laid out while the traveller waits at the stone, a slice in every tick, and not all at once under everybody\'s feet', () => {
    installRealLand();
    const w = createWorld([CONTINENT], 5, 0, { start: 'continent' }), zone = w.zones.get('continent')!, p = spawnPlayer(zone, 'Una', 'warrior'), at = { ...[...planOf('jadewater')!.places.values()].find((q) => (q.hub?.r ?? 0) > 80)!.hub!.square, yaw: 0 }, ready = (): boolean => layTownsAt(at.x, at.z, 60, () => true);
    expect(ready()).toBe(false);
    setOut(zone, { player: p, to: 'continent', at });
    let n = 0; const there = (): boolean => Math.hypot(p.move.x - at.x, p.move.z - at.z) < 20;
    while (!there() && n < 400) { tickWorld(w, w.now + 50); n++; }
    // Not in the very first one, and never for longer than anybody would believe in.
    expect(n).toBeGreaterThan(2); expect(n).toBeLessThan(165); expect(ready()).toBe(true);
  }, 60_000);

  it('is laid out before somebody comes in who was there when the server went down, and meanwhile the others play on', async () => {
    installRealLand();
    const w = createWorld([CONTINENT], 5, 0, { start: 'continent' }), towns = (['skerrow', 'stormcrown'] as const).map((id) => [...planOf(id)!.places.values()].find((q) => (q.hub?.r ?? 0) > 60)!.hub!.square), ready = (at: { x: number; z: number }): boolean => layTownsAt(at.x, at.z, 60, () => true);
    expect(towns.map(ready)).toEqual([false, false]);
    // Two at once, and one who has never been anywhere. The rest of the server gets its turn between any two pieces.
    let turns = 0; const beat = setInterval(() => { turns++; }, 1);
    try { await Promise.all([...towns.map((at) => makeReady(w, 'continent', at, 50_000)), makeReady(w, 'continent', null), makeReady(w, 'briarvale', towns[0]!)]); } finally { clearInterval(beat); }
    expect(towns.map(ready)).toEqual([true, true]); expect(turns).toBeGreaterThan(5);
    // Nobody stands at the door for ever: then it is as it was, and the rest is laid out in one go.
    const from = performance.now(); await makeReady(w, 'continent', [...planOf('riven')!.places.values()].find((q) => (q.hub?.r ?? 0) > 60)!.hub!.square, 100); expect(performance.now() - from).toBeLessThan(5000);
    // And something wrong with one town shuts the door on nobody, neither on him nor on whoever comes next.
    await makeReady(w, 'continent', { get x(): number { throw new Error('no such town'); }, z: 0 }); await makeReady(w, 'continent', towns[0]!);
  }, 90_000);
});
