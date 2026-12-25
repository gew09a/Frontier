import { BRIARVALE, FRONTIER, GOODS, HORSES, PEOPLE, PLAYER_SPEED, RIDE, SANDBOX, STEEDS } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { boot, createDatabase, createHero, play, sleep, sql, until, type Hero, type TestServer } from './support.ts';

/**
 * A horse over a real line and a real database: bought, ridden, and still there the next day. It is a good like a loaf of
 * bread, so it lies in a column every character has had for weeks, and nothing had to be migrated for it.
 */
const [BROWN] = STEEDS as [typeof STEEDS[number]], LAND = { zones: [SANDBOX, FRONTIER, BRIARVALE], startZone: 'briarvale' as const, lingerMs: 0 };
const entity = (s: TestServer, h: Hero): PlayerEntity => [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((e) => e.characterId === h.character.id)!;
/** A long straight piece of the road out of Larkwell to the south-west. */
const ROAD = { from: { x: -80.2, z: 108.8 }, to: { x: -175, z: 54.8 } };

describe.runIf(HORSES)('a horse', () => {
  it.each([0, 120])('is bought, ridden without a visible correction, and still there after the server has slept (%i ms round trip)', async (rtt) => {
    const db = await createDatabase('riding'); let s = await boot(db, { ...LAND, simLatencyMs: rtt, simJitterMs: rtt > 0 ? 8 : 0 });
    const hero = await createHero(s.api, 'ranger');
    // As a character lies there that was last played before there were horses.
    await sql(db, "update characters set zone = 'briarvale', level = 10, xp = 0, coins = 9000, goods = $2, x = $3, z = $4, yaw = 0 where id = $1", [hero.character.id, { bread: 3 }, PEOPLE.hettie.x + Math.sin(PEOPLE.hettie.yaw) * 2, PEOPLE.hettie.z + Math.cos(PEOPLE.hettie.yaw) * 2]);
    let b = await play(s.url, hero), p = entity(s, hero);
    expect(p.level).toBe(10); expect(p.inv.goods).toEqual({ bread: 3 });
    const hettie = [...b.entities.values()].find((e) => e.k === 'npc' && e.n === PEOPLE.hettie.name)!; expect(hettie, 'Hettie Strang').toBeDefined();
    b.send({ t: 'interact', id: hettie.id }); await b.waitFor('a word with her', () => b.messages.some((m) => m.t === 'talk'));
    b.send({ t: 'service', npc: hettie.id, what: 'trade' }); await b.waitFor('her stables', () => b.messages.some((m) => m.t === 'shop' && m.vendor === 'stables'));
    b.send({ t: 'trade', action: 'buy', id: BROWN.good, n: 1 }); await until('Porridge to be his', () => p.inv.goods[BROWN.good] === 1); expect(p.inv.coins).toBe(9000 - BROWN.price);

    // Down the road, twice as far as anybody runs in that time, and over a hop in the middle.
    b.send({ t: 'dev', cmd: { k: 'teleport', ...ROAD.from } }); await until('to stand on the road', () => Math.hypot(p.move.x - ROAD.from.x, p.move.z - ROAD.from.z) < 2); await sleep(600 + rtt);
    b.send({ t: 'useGood', id: BROWN.good }); await until('to sit', () => p.mount === BROWN.body, 4000); await b.waitFor('to see it', () => b.me.meta?.mount === BROWN.body); await sleep(200 + rtt); b.resetStats();
    const from = { ...p.move }, at = performance.now();
    for (let i = 0; i < 30; i++) { b.moveToward(ROAD.to.x, ROAD.to.z); if (i === 12) b.input.jump = true; await sleep(200); }
    const s6 = (performance.now() - at) / 1000, pace = Math.hypot(p.move.x - from.x, p.move.z - from.z) / s6;
    expect(pace, 'metres a second').toBeGreaterThan(PLAYER_SPEED * (RIDE.pace - 0.12)); expect(pace).toBeLessThan(PLAYER_SPEED * RIDE.pace * 1.03);
    const seen = b.reconcileStats(); expect(seen.count).toBeGreaterThan(60); expect(seen.max, 'largest correction in metres').toBeLessThan(0.03);
    // Off at a run: the speed changes on the same step here and there.
    b.send({ t: 'useGood', id: BROWN.good }); await until('to stand', () => p.mount === null, 2000); for (let i = 0; i < 6; i++) { b.moveToward(ROAD.to.x, ROAD.to.z); await sleep(120); } b.stop(); expect(b.reconcileStats().max, 'getting off').toBeLessThan(0.03);

    // He logs out in the saddle.
    await sleep(300 + rtt); b.send({ t: 'useGood', id: BROWN.good }); await until('to sit again', () => p.mount !== null, 4000);
    await b.close(); await until('to be gone', () => entity(s, hero) === undefined); await s.close();
    const [row] = await sql<{ goods: Record<string, number>; coins: number }>(db, 'select goods, coins from characters where id = $1', [hero.character.id]); expect(row).toMatchObject({ goods: { bread: 3, [BROWN.good]: 1 }, coins: 9000 - BROWN.price });

    s = await boot(db, LAND); b = await play(s.url, hero); p = entity(s, hero);
    expect(p.inv.goods).toEqual({ bread: 3, [BROWN.good]: 1 }); expect(p.mount, 'he wakes up on his own feet').toBeNull();
    b.send({ t: 'useGood', id: BROWN.good }); await until('to sit the next day', () => p.mount === BROWN.body, 4000); expect(b.violations).toEqual([]);
  }, 60_000);

  it('that nobody knows any more is left in the stables, and its rider keeps the rest', async () => {
    const db = await createDatabase('noride'), s = await boot(db, LAND), hero = await createHero(s.api);
    await sql(db, "update characters set zone = 'briarvale', level = 10, goods = $2 where id = $1", [hero.character.id, { bread: 2, horse_of_another_build: 1 }]);
    await play(s.url, hero); expect(entity(s, hero).inv.goods).toEqual({ bread: 2 }); expect(GOODS.horse_of_another_build).toBeUndefined();
  });
});
