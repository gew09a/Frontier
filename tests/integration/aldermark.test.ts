import { beforeAll, describe, expect, it } from 'vitest';
import { BRIARVALE, CONTINENT, FRONTIER, REGION_IDS, SANDBOX, contHeight, contSites, planOf, regionAt } from '@frontier/shared';
import { runDevCommand } from '../../packages/server/src/dev/commands.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import type { StartOptions } from '../../packages/server/src/server.ts';
import { boot, createDatabase, createHero, play, sql, until, type Hero, type TestServer } from './support.ts';

/** What the continent adds to a saved character: a place ten kilometres wide, and the waystones they know. */
const ALL: StartOptions = { zones: [SANDBOX, FRONTIER, BRIARVALE, CONTINENT], startZone: 'briarvale', lingerMs: 0, devCommands: true };
let db = '';
beforeAll(async () => { db = await createDatabase('aldermark'); });
const entity = (s: TestServer, h: Hero): PlayerEntity => [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((e) => e.characterId === h.character.id)!;
const row = async (h: Hero): Promise<Record<string, any>> => (await sql(db, 'select zone, x, z, ways from characters where id = $1', [h.character.id]))[0]!;

describe('a character on the continent', () => {
  it('is back where they were after a restart, at the far end of the land, and knows the same stones', async () => {
    const s = await boot(db, ALL), hero = await createHero(s.api), b = await play(s.url, hero), p = entity(s, hero);
    expect(p.ways).toEqual([]);
    for (const [i, r] of [REGION_IDS[0]!, 'dawnhold'].entries()) { runDevCommand(s.world, p, { k: 'goto', to: r }); await until(`the stone of ${r}`, () => p.ways.length > i && p.zoneId === 'continent'); }
    const known = [...p.ways];
    expect(known).toContain('dawnhold'); expect(known.length).toBeGreaterThanOrEqual(2);
    b.send({ t: 'dev', cmd: { k: 'teleport', x: 4630, z: -4410 } });
    await b.waitFor('the far corner', () => Math.hypot(b.predicted.x - 4630, b.predicted.z + 4410) < 8);
    const at = { x: p.move.x, z: p.move.z };
    await b.close(); await s.close();
    expect(await row(hero)).toMatchObject({ zone: 'continent', ways: known });
    const again = await boot(db, ALL), c = await play(again.url, hero), q = entity(again, hero);
    expect(q.zoneId).toBe('continent'); expect(Math.hypot(q.move.x - at.x, q.move.z - at.z)).toBeLessThan(0.02);
    expect(c.messages).toContainEqual({ t: 'ways', known });
  });

  it('who leaves in the middle of a flight stands on the ground below when they come back', async () => {
    const s = await boot(db, ALL), hero = await createHero(s.api), b = await play(s.url, hero), p = entity(s, hero);
    runDevCommand(s.world, p, { k: 'goto', to: 'hollowdown' });
    await b.waitFor('the continent', () => p.zoneId === 'continent' && Math.hypot(b.predicted.x - p.move.x, b.predicted.z - p.move.z) < 3);
    b.fly(true); Object.assign(b.input, { my: 1, mx: 0.3 });
    await until('up in the air', () => p.wire.h > 40, 20_000);
    expect(b.reconcileStats().max).toBeLessThan(0.05);
    await b.close();
    await until('they are gone', () => entity(s, hero) === undefined);
    await play(s.url, hero);
    const q = entity(s, hero);
    expect(q.mount).toBeNull(); expect(q.move.grounded).toBe(true); expect(Math.abs(q.move.y - contHeight(q.move.x, q.move.z))).toBeLessThan(1.5);
  });

  it('a character from before there was a continent knows no stones, and wakes up by the nearest fire if they die there', async () => {
    const s = await boot(db, ALL), hero = await createHero(s.api), nowhere = contSites().find((o) => o.kind === 'landmark')!;
    await sql(db, "update characters set zone = 'continent', x = $2, z = $3, yaw = 0, hp = 0 where id = $1", [hero.character.id, nowhere.x, nowhere.z]);
    expect((await row(hero)).ways).toEqual([]);
    await play(s.url, hero);
    const p = entity(s, hero), land = s.world.zones.get('continent')!, fires = [...planOf(regionAt(nowhere.x, nowhere.z)!)!.wakes, ...[...land.towns!.all.values()].map((t) => t.s)];
    expect(p.zoneId).toBe('continent'); expect(p.hp).toBeGreaterThan(0);
    expect(Math.min(...fires.map((f) => Math.hypot(p.move.x - f.x, p.move.z - f.z)))).toBeLessThan(14);
    await expect(sql(db, "update characters set ways = array['a', null] where id = $1", [hero.character.id])).rejects.toThrow(/check/);
  });
});
