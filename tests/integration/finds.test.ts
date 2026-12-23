import { beforeAll, describe, expect, it } from 'vitest';
import { BRIARVALE, CONTINENT, FRONTIER, SANDBOX, FIND_LIST, choicesOf, foundXp, standOf } from '@frontier/shared';
import { runDevCommand } from '../../packages/server/src/dev/commands.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import type { StartOptions } from '../../packages/server/src/server.ts';
import { boot, createDatabase, createHero, play, sql, until, type Hero, type TestServer } from './support.ts';

/** What somebody has found is still found tomorrow, over a real socket and through a real database. */
const ALL: StartOptions = { zones: [SANDBOX, FRONTIER, BRIARVALE, CONTINENT], startZone: 'briarvale', lingerMs: 0, devCommands: true };
let db = '';
beforeAll(async () => { db = await createDatabase('finds'); });
const entity = (s: TestServer, h: Hero): PlayerEntity => [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((e) => e.characterId === h.character.id)!;
const row = async (h: Hero): Promise<Record<string, number>> => (await sql(db, 'select finds from characters where id = $1', [h.character.id]))[0]!.finds as Record<string, number>;

describe('finds of a saved character', () => {
  it('are there again after a restart, with what was chosen and until when', async () => {
    const s = await boot(db, ALL), hero = await createHero(s.api), b = await play(s.url, hero), p = entity(s, hero), f = FIND_LIST.find((x) => x.kind === 'hermit' && choicesOf(x)[0]!.again && !choicesOf(x)[0]!.costs)!;
    expect(p.finds).toEqual({});
    runDevCommand(s.world, p, { k: 'god', on: true });
    b.send({ t: 'dev', cmd: { k: 'find', id: f.id } });
    await until('they stand before it', () => p.zoneId === 'continent' && p.finds[f.id] === 1);
    await until('and are told', () => b.messages.some((m) => m.t === 'finds' && !m.full && m.known[f.id] === 1));
    const at = standOf(f), npc = [...s.world.zones.get('continent')!.npcs.values()].find((e) => e.find?.id === f.id)!;
    expect(Math.hypot(npc.move.x - at.x, npc.move.z - at.z)).toBeLessThan(1);
    b.send({ t: 'interact', id: npc.id });
    await until('somebody answers', () => b.messages.some((m) => m.t === 'meet' && m.id === f.id && m.open.includes(0)));
    b.send({ t: 'find', npc: npc.id, pick: 0 });
    await until('it is settled', () => (p.finds[f.id] ?? 0) >= 2);
    const known = { ...p.finds };
    expect(known[`${f.id}#0`]).toBeGreaterThan(Date.now());
    await b.close(); await s.close();
    expect(await row(hero)).toEqual(known);
    const again = await boot(db, ALL), c = await play(again.url, hero), q = entity(again, hero);
    expect(q.finds).toEqual(known); expect(c.messages).toContainEqual({ t: 'finds', full: true, known: Object.fromEntries(Object.keys(known).filter((k) => !k.includes('#')).map((k) => [k, k === f.id ? 2 : known[k]])) });
    expect(foundXp(f)).toBeGreaterThan(0);
    await c.close(); await again.close();
  });
  it('are none for a character from before, and nothing but an object is taken', async () => {
    const s = await boot(db, ALL), hero = await createHero(s.api);
    expect(await row(hero)).toEqual({});
    await expect(sql(db, "update characters set finds = '[1]' where id = $1", [hero.character.id])).rejects.toThrow(/check/);
    await s.close();
  });
});
