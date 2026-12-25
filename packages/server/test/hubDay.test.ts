import { BOOKS, CONTINENT, HUB_BODIES, PEOPLE, SKY_DAY_MS, hubErrands, hubFolk, planOf, resolveCollisions } from '@frontier/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import { installRealLand } from '../src/world/land.ts';
import { townForTests } from '../src/world/realm/day.ts';
import { pickErrand } from '../src/world/day/walkers.ts';
import { wallClock } from '../src/world/vale/night.ts';

let world: World, zone: Zone, p: PlayerEntity, share = 0.5;
const step = (n: number): void => { for (let i = 0; i < n; i++) tickWorld(world, world.now + 50); };
const hub = () => planOf('hollowdown')!.places.get('hollowdown:wethercross')!.hub!;
const folk = (): NpcEntity[] => { const h = hub(); return [...zone.npcs.values()].filter((e) => e.role === 'villager' && Math.hypot(e.move.x - h.square.x, e.move.z - h.square.z) < h.r + 15); };
beforeAll(() => {
  installRealLand(); wallClock.now = () => share * SKY_DAY_MS;
  world = createWorld([CONTINENT], 3, 0, { start: 'continent' }); zone = [...world.zones.values()][0]!; p = spawnPlayer(zone, 'Una', 'ranger'); p.god = true; p.mods = { ...p.mods, taken: 0 };
  teleportPlayer(zone, p, hub().square.x + 3, hub().square.z + 3);
}, 120_000);
afterAll(() => { wallClock.now = () => Date.now(); });

describe('every town of the continent', () => {
  it('has people, and places for them to go to', () => {
    for (const b of BOOKS) for (const [id, pl] of planOf(b.id)!.places) if (pl.hub) {
      const who = hubFolk(id, b.id, pl.hub), to = hubErrands(pl.hub);
      expect(who.length, id).toBeGreaterThan(2); expect(to.length, id).toBeGreaterThan(who.length * 0.7); expect(new Set(who.map((w) => w.key)).size).toBe(who.length);
      for (const w of who) expect(HUB_BODIES, `${id} ${w.body}`).toContain(w.body);
    }
  });
});

describe('an errand', () => {
  const q = (x: number) => ({ x, z: 0, yaw: 0, doing: 'talk' as const, early: 1, day: 1, late: 1 }), all = [q(0), q(1), q(2)];
  it('is never one that does not suit at all: nobody walks to where he does not know the way', () => {
    for (const dice of [0, 0.5, 0.999999]) { expect(pickErrand(all, [], () => 0, () => dice)).toBeNull(); expect(pickErrand(all, [], (o) => (o === all[1] ? 3 : 0), () => dice)).toBe(all[1]); }
  });
});

describe('Wethercross', () => {
  it('is up and about at noon, in the streets and not in the walls', () => {
    step(500); const was = new Map(folk().map((e) => [e.id, { ...e.move }]));
    expect(was.size).toBeGreaterThan(15); step(2400);
    const now = folk().filter((e) => was.has(e.id));
    expect(now.filter((e) => Math.hypot(e.move.x - was.get(e.id)!.x, e.move.z - was.get(e.id)!.z) > 2).length).toBeGreaterThan(now.length * 0.6);
    expect(now.filter((e) => e.doing || e.spd > 0).length).toBeGreaterThanOrEqual(now.length * 0.65);
    for (const e of now) { const q = resolveCollisions(zone.collision, e.move.x, e.move.z, 0.25); expect(Math.hypot(q.x - e.move.x, q.z - e.move.z), `${e.move.x.toFixed(1)}, ${e.move.z.toFixed(1)}`).toBeLessThan(0.3); }
    expect(zone.faults).toEqual([]);
  }, 60_000);
  it('has a way from everybody to every place, whatever has been built between the houses', () => {
    // One man behind a bench once struck every door in town off the list, one after the other.
    const t = townForTests(zone, 'hollowdown:wethercross')!;
    expect(t.learning).toBe(t.errands.length); expect(t.lost.size).toBeLessThan(t.errands.length * 0.1);
    for (const w of t.folk.values()) if (w.home && !w.to) expect(t.streets.next(w.e.move.x, w.e.move.z, w.home.x, w.home.z) ?? t.streets.exit(w.e.move.x, w.e.move.z, w.home.x, w.home.z, 3), `${w.who.key} at ${w.e.move.x.toFixed(1)}, ${w.e.move.z.toFixed(1)}`).not.toBeNull();
  });
  it('has its smith at work, until somebody comes', () => {
    const smith = [...zone.npcs.values()].find((e) => e.person?.look === 'folk_smith' && Math.hypot(e.move.x - hub().square.x, e.move.z - hub().square.z) < hub().r)!;
    expect(smith, Object.values(PEOPLE).filter((q) => q.id.startsWith('hollowdown') && q.look === 'folk_smith').map((q) => q.area).join()).toBeDefined();
    // From down the street one hears him; the town is wider than that by now.
    teleportPlayer(zone, p, smith.move.x + Math.sin(smith.person!.yaw) * 24, smith.move.z + Math.cos(smith.person!.yaw) * 24); step(12); expect(smith.doing).toBe('hammer');
    teleportPlayer(zone, p, smith.move.x + 2, smith.move.z + 1); step(12); expect(smith.doing).toBeNull(); teleportPlayer(zone, p, hub().square.x + 3, hub().square.z + 3); step(12);
  });
  it('goes home after dark, all but a few, and comes out again in the morning', () => {
    const all = folk().length; share = 0.95; step(3600); expect(folk().length).toBeLessThan(all * 0.65); expect(folk().length).toBeGreaterThan(2);
    share = 0.3; step(2400); expect(folk().length).toBe(all); expect(zone.faults).toEqual([]);
  }, 60_000);
  it('is forgotten, all its ways, when nobody has been there for a while, and learned again', () => {
    const t = townForTests(zone, 'hollowdown:wethercross')!, { lost, streets } = t, n = lost.size;
    expect(t.learning).toBe(t.errands.length);
    teleportPlayer(zone, p, hub().square.x + 900, hub().square.z); step(5000); expect(t.streets).toBe(streets);
    step(1100); expect(t.streets).not.toBe(streets); expect(t.learning).toBe(0);
    teleportPlayer(zone, p, hub().square.x + 3, hub().square.z + 3); step(2400);
    expect(t.learning).toBe(t.errands.length); expect(t.lost.size).toBe(n); expect(folk().some((e) => e.spd > 0)).toBe(true); expect(zone.faults).toEqual([]);
  }, 60_000);
});
