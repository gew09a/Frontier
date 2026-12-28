import { readFileSync } from 'node:fs';
import { BRIARVALE, FRONTIER, PEOPLE, SANDBOX, TALES, VALE_PERSON_IDS, enderOf, isOverHead, isPast, type ClassId, type PersonId, type TaleId } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { openPage } from '../../packages/client/src/ui/logic/tales.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { talesAt } from '../../packages/server/src/world/vale/tales.ts';
import { boot, createDatabase, createHero, play, sql, until, type Hero, type TestServer } from './support.ts';

/**
 * Characters as they were saved on the morning of 24 December, played with that morning's rules and written by that
 * morning's server. Since then the levels from one to ten and the way round have been laid anew. Somebody who logs in with
 * one of them has lost nothing he had, and is sent somewhere that is for him.
 */
interface Old {
  note: string; classId: ClassId; minute: string;
  character: { level: number; xp: number; x: number; z: number; coins: number; goods: Record<string, number>; skills: Record<string, number> | null; seen: string[]; finds: Record<string, number>; talents: unknown };
  items: Record<string, unknown>[]; tales: { tale_id: string; status: string; parts: number[] | null }[];
}
const OLD = JSON.parse(readFileSync(new URL('./morning.json', import.meta.url), 'utf8')) as Old[];
let db: string, s: TestServer;
beforeAll(async () => { db = await createDatabase('morning'); });
const entity = (h: Hero): PlayerEntity => [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((e) => e.characterId === h.character.id)!;

/** The row, the things and the quests, as they lie in the database of somebody who has not played since. */
async function put(h: Hero, o: Old): Promise<void> {
  const c = o.character;
  await sql(db, "update characters set zone = 'briarvale', level = $2, xp = $3, x = $4, z = $5, yaw = 0, coins = $6, goods = $7, skills = $8, seen = $9, finds = $10, talents = $11, hp = 100, resource = 0 where id = $1", [h.character.id, c.level, c.xp, c.x, c.z, c.coins, JSON.stringify(c.goods), c.skills && JSON.stringify(c.skills), c.seen, JSON.stringify(c.finds), JSON.stringify(c.talents)]);
  await sql(db, 'delete from character_items where character_id = $1', [h.character.id]);
  await sql(db, `insert into character_items (character_id, uid, base, name, slot, rarity, ilvl, req, stats, look, bind, bound, unique_id, location, bag_pos, gear_place)
    select $1, gen_random_uuid(), i.* from jsonb_to_recordset($2::jsonb) as i(base text, name text, slot text, rarity text, ilvl integer, req integer, stats jsonb, look text, bind text, bound boolean, unique_id text, location text, bag_pos integer, gear_place text)`, [h.character.id, JSON.stringify(o.items)]);
  for (const t of o.tales) await sql(db, 'insert into character_tales (character_id, tale_id, status, parts) values ($1, $2, $3, $4)', [h.character.id, t.tale_id, t.status, t.parts]);
}

describe('somebody from this morning', () => {
  it.each(OLD.map((o) => [`${o.note} (${o.classId}, level ${o.character.level})`, o] as const))('%s', async (_note, o) => {
    s = await boot(db, { zones: [SANDBOX, FRONTIER, BRIARVALE], startZone: 'briarvale', lingerMs: 0 });
    const hero = await createHero(s.api, o.classId);
    await put(hero, o);
    const b = await play(s.url, hero), p = entity(hero), level = o.character.level;
    // What he is and has.
    // On a slow machine he has looked round already, and has something for a place he had never seen.
    const xp = p.seen.length > o.character.seen.length ? Math.min(p.self.xp, o.character.xp) : p.self.xp;
    expect({ level: p.level, xp, coins: p.inv.coins }).toEqual({ level, xp: o.character.xp, coins: o.character.coins });
    expect(p.inv.bag.length + Object.values(p.inv.gear).filter(Boolean).length).toBe(o.items.length);
    // The log: only the old walk round is gone. What he has done he has done, and whatever still asks for the same is as far as it was.
    const had = o.tales.filter((t) => t.status === 'active').map((t) => t.tale_id), done = o.tales.filter((t) => t.status === 'done').map((t) => t.tale_id);
    expect(p.tales.active.map((t) => t.id).sort()).toEqual(had.filter((id) => id !== 'tale:bounds').sort()); expect([...p.tales.done].sort()).toEqual(done.filter((id) => id !== 'tale:bounds').sort());
    for (const t of p.tales.active) { const was = o.tales.find((x) => x.tale_id === t.id)!.parts!; if (was.length === TALES[t.id]!.goals.length) t.parts.forEach((n, i) => expect(n, `${t.id} ${i}`).toBeLessThanOrEqual(was[i]!)); else expect(t.parts.every((n) => n === 0)).toBe(true); }
    await b.waitFor('to be told', () => b.messages.some((m) => m.t === 'tales' && m.log.length === p.tales.active.length));
    // Where he stands: not among people two levels above him, whatever lived there when he went to sleep.
    expect(isOverHead(p.move.x, p.move.z, level), `at ${p.move.x.toFixed(0)}, ${p.move.z.toFixed(0)}`).toBe(false);
    // The marks: nobody shouts for him who has only work that is behind him.
    const offers = VALE_PERSON_IDS.flatMap((id) => talesAt(p, id as PersonId)), gold = offers.filter((q) => q.status === 'available').map((q) => TALES[q.id]!);
    for (const t of gold) expect(isPast(t, level, (id) => p.tales.done.includes(id)), `${t.name}, for level ${t.level}, at level ${level}`).toBe(false);
    // The arrow: there is work for him, or a page, and the page leads somewhere that is not behind him.
    const page = openPage({ done: new Set(p.tales.done), log: p.tales.active.map((t) => ({ id: t.id })) } as unknown as Parameters<typeof openPage>[0], level), mine = [...p.tales.active.map((t) => TALES[t.id]!), ...gold].filter((t) => !t.page && t.level >= level - 1);
    expect(mine.length > 0 || page !== null, 'something to do').toBe(true);
    if (page) {
      const giver = PEOPLE[page.giver], ender = PEOPLE[enderOf(page, o.classId)];
      b.send({ t: 'dev', cmd: { k: 'god', on: true } }); b.send({ t: 'dev', cmd: { k: 'teleport', x: giver.x + 1, z: giver.z + 1 } });
      await until('to stand there', () => Math.hypot(p.move.x - giver.x, p.move.z - giver.z) < 3);
      b.send({ t: 'quest', action: 'accept', questId: page.id as TaleId }); await b.waitFor(`page ${page.page}`, () => p.tales.active.some((t) => t.id === page.id));
      b.send({ t: 'dev', cmd: { k: 'tale', id: page.id as TaleId, state: 'ready' } }); b.send({ t: 'dev', cmd: { k: 'teleport', x: ender.x + 1, z: ender.z + 1 } }); await until('to be there', () => Math.hypot(p.move.x - ender.x, p.move.z - ender.z) < 3);
      b.send({ t: 'quest', action: 'turnin', questId: page.id as TaleId }); await b.waitFor('the signature', () => p.tales.done.includes(page.id));
    }
    // Once he has gone it is written down, and the next time he has all of it.
    await b.close();
    await until('the last save', async () => !page || (await sql(db, "select 1 from character_tales where character_id = $1 and tale_id = $2 and status = 'done'", [hero.character.id, page.id])).length === 1);
    await until('to be gone', () => entity(hero) === undefined);
    const again = await play(s.url, hero), q = entity(hero);
    expect(q.tales.active.map((t) => t.id).sort()).toEqual(p.tales.active.map((t) => t.id).sort()); expect([...q.tales.done].sort()).toEqual([...p.tales.done].sort());
    await again.close();
  }, 60_000);
});
