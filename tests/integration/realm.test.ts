import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BOOKS, CONTINENT, PEOPLE, SANDBOX, TALES, planOf, type PersonId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR, migrate } from '../../packages/server/src/db/migrate.ts';
import type { StartOptions } from '../../packages/server/src/server.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { boot, cleanup, createDatabase, createHero, play, sql, until, type Hero, type TestServer } from './support.ts';

const REALM: StartOptions = { zones: [SANDBOX, CONTINENT], startZone: 'continent', lingerMs: 0 };
const book = BOOKS[0]!, first = book.tales.find((t) => t.after.length === 0 && !t.classId && !t.repeat)!, work = book.tales.find((t) => t.repeat)!;
const entity = (s: TestServer, h: Hero): PlayerEntity => [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((e) => e.characterId === h.character.id)!;

describe('the regions are saved', () => {
  it('brings back a quest under way, work that rests, and the places one has found', async () => {
    const db = await createDatabase('realm'), s = await boot(db, REALM), hero = await createHero(s.api, 'ranger');
    let b = await play(s.url, hero), p = entity(s, hero);
    const stand = (who: PersonId): void => b.send({ t: 'dev', cmd: { k: 'teleport', x: PEOPLE[who].x + 0.9, z: PEOPLE[who].z + 0.9 } });
    b.send({ t: 'dev', cmd: { k: 'level', level: Math.max(first.minLevel, work.minLevel) } });
    stand(first.giver);
    await until('the town to come alive', () => [...s.world.zones.get('continent')!.npcs.values()].some((e) => e.person?.id === first.giver));
    b.send({ t: 'quest', action: 'accept', questId: first.id });
    await b.waitFor('the quest', () => p.tales.active.some((t) => t.id === first.id));
    // Done a moment ago, as finishTale leaves it.
    const again = Date.now() + work.repeat! * 60_000;
    p.tales = { ...p.tales, resting: { [work.id]: again } };
    await until('both rows to be stored', async () => (await sql(db, 'select 1 from character_tales where character_id = $1', [hero.character.id])).length === 2);
    const rows = await sql<{ tale_id: string; status: string; again_at: Date | null }>(db, 'select tale_id, status, again_at from character_tales where character_id = $1 order by status', [hero.character.id]);
    expect(rows).toMatchObject([{ tale_id: first.id, status: 'active', again_at: null }, { tale_id: work.id, status: 'resting' }]);
    expect(Math.abs(rows[1]!.again_at!.getTime() - again)).toBeLessThan(5);
    await until('the place to be noticed', () => p.seen.some((id) => id.startsWith(`${book.id}:`)));
    const seen = [...p.seen];
    expect(seen.some((id) => id.startsWith(`${book.id}:`))).toBe(true);
    b.close();
    await until('them to have left', () => entity(s, hero) === undefined);

    b = await play(s.url, hero); p = entity(s, hero);
    expect(p.tales.active).toEqual([{ id: first.id, parts: first.goals.map(() => 0) }]);
    expect(p.tales.resting?.[work.id]).toBeGreaterThan(Date.now());
    expect(p.seen).toEqual(expect.arrayContaining(seen));
    b.close();
  });

  it('takes a database from before the regions as it is, and loses nothing of Briarvale', async () => {
    const db = await createDatabase('realmold'), dir = await mkdtemp(join(tmpdir(), 'frontier-old-'));
    cleanup(() => rm(dir, { recursive: true }));
    for (const f of (await readdir(MIGRATIONS_DIR)).filter((n) => Number(n.slice(0, 3)) <= 7)) await cp(join(MIGRATIONS_DIR, f), join(dir, f));
    await migrate(db, { dir });
    await sql(db, "insert into accounts (id, username, password_hash) values ('00000000-0000-4000-8000-000000000001', 'oldhand', 'x')").catch(() => sql(db, 'select 1'));
    const s = await boot(db, { ...REALM, autoMigrate: true }), hero = await createHero(s.api, 'warrior');
    // Rows as the old build wrote them: it knew two kinds, and no date.
    await sql(db, "insert into character_tales (character_id, tale_id, status, parts) values ($1, 'tale:welcome', 'done', null), ($1, 'tale:boars', 'active', '{3}')", [hero.character.id]);
    const b = await play(s.url, hero), p = entity(s, hero);
    expect(p.tales.done).toEqual(['tale:welcome']);
    expect(p.tales.active).toEqual([{ id: 'tale:boars', parts: [3] }]);
    expect(TALES['tale:boars']).toBeDefined();
    b.close();
  });

  it('refuses rows that make no sense', async () => {
    const db = await createDatabase('realmrows'), s = await boot(db, REALM), hero = await createHero(s.api, 'mage'), put = (values: string): Promise<unknown> => sql(db, `insert into character_tales (character_id, tale_id, status, parts, again_at) values ('${hero.character.id}', ${values})`);
    await expect(put("'tale:a', 'resting', null, null")).rejects.toThrow(/character_tales_shape/);
    await expect(put("'tale:b', 'active', '{1}', now()")).rejects.toThrow(/character_tales_shape/);
    await expect(put("'tale:c', 'asleep', null, null")).rejects.toThrow(/character_tales/);
    await put("'tale:d', 'resting', null, now()");
    expect(planOf(book.id)).toBeTruthy();
  });
});
