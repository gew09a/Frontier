import { beforeAll, describe, expect, it } from 'vitest';
import { CELL_M, CONTINENT, CONTINENT_CLIMB, PLAYER_SPEED, cellGround, contHeight, contSlope, createMoveState, mulberry32, siteById, siteName, stepMovement, waterAt, waystoneSites, wildSpawns } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { beforeStone } from '../src/world/aldermark/ways.ts';
import { installRealLand } from '../src/world/land.ts';

/** The land players get, with everybody who has moved in. */
describe('the real ground', () => {
  let world: World;
  beforeAll(() => { installRealLand(); world = createWorld([CONTINENT], 11, 0, { start: 'continent' }); });

  it('is cheap to ask, and cells are planted a few milliseconds at a time', () => {
    const w = world.zones.get('continent')!.collision, rng = mulberry32(8), n = 200_000, town = siteById('hollowdown_town')!, at = Array.from({ length: 4000 }, () => [town.x + (rng() - 0.5) * 900, town.z + (rng() - 0.5) * 900] as const);
    const cells: number[] = [];
    for (let cx = -7; cx <= 7; cx++) for (let cz = -7; cz <= 7; cz++) { const t = performance.now(); cellGround(Math.floor(town.x / CELL_M) + cx, Math.floor(town.z / CELL_M) + cz); cells.push(performance.now() - t); }
    for (const [x, z] of at) w.query(x, z, 0);
    const time = (what: (x: number, z: number) => unknown): number => { const t = performance.now(); for (let i = 0; i < n; i++) { const [x, z] = at[i % at.length]!; what(x, z); } return ((performance.now() - t) / n) * 1e6; };
    const s = createMoveState(town.x, town.z, 0, w), c = { seq: 0, mx: 0.6, mz: 0.8, yaw: 0, jump: false }, t = performance.now();
    for (let i = 0; i < 60_000; i++) { if (i % 600 === 0) { const a = rng() * 6.28; c.mx = Math.sin(a); c.mz = Math.cos(a); } stepMovement(s, c, PLAYER_SPEED, w); }
    const step = ((performance.now() - t) / 60_000) * 1000, spawns = performance.now();
    let wild = 0;
    for (let i = 0; i < 400; i++) wild += wildSpawns(-60 + (i % 20), 10 + Math.floor(i / 20)).length;
    const wildMs = (performance.now() - spawns) / 400;
    cells.sort((a, b) => a - b);
    console.log(`query ${time((x, z) => w.query(x, z, 0)).toFixed(0)} ns, height ${time(contHeight).toFixed(0)} ns, water ${time(waterAt).toFixed(0)} ns, one movement step ${step.toFixed(1)} us, planting a cell ${cells[Math.floor(cells.length / 2)]!.toFixed(1)} ms (worst ${cells.at(-1)!.toFixed(1)}), wild cell ${wildMs.toFixed(2)} ms`);
    expect(step).toBeLessThan(80); expect(wild).toBeGreaterThan(200);
  });

  it('whoever comes out at a waystone stands on dry, gentle ground and can walk away in some direction', () => {
    const zone = world.zones.get('continent')!, p = spawnPlayer(zone, 'Una', 'warrior');
    p.god = true;
    let now = 0;
    for (const site of waystoneSites()) {
      const at = beforeStone(site), name = `${site.id} (${siteName(site)})`;
      expect(waterAt(at.x, at.z), name).toBeNull(); expect(contSlope(at.x, at.z), name).toBeLessThan(CONTINENT_CLIMB);
      let best = 0;
      for (let k = 0; k < 12 && best < 9; k++) {
        teleportPlayer(zone, p, at.x, at.z);
        const s = { ...p.move }, a = (k / 12) * Math.PI * 2;
        for (let i = 0; i < 100; i++) stepMovement(s, { seq: 0, mx: Math.sin(a), mz: Math.cos(a), yaw: 0, jump: false }, PLAYER_SPEED, zone.collision);
        best = Math.max(best, Math.hypot(s.x - at.x, s.z - at.z));
      }
      expect(best, `${name}: walled in`).toBeGreaterThan(9);
    }
    tickWorld(world, now += 50);
    expect(zone.faults).toEqual([]);
  });
});
