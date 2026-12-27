import { ACCOUNTS_A_PAGE, SANDBOX, type AccountQuestion, type DevAccounts, type ServerMsg } from '@frontier/shared';
import pg from 'pg';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { boot, cleanup, createDatabase, createHero, play, sleep, sql, until, type Hero, type TestServer } from './support.ts';

/** The page "Accounts" of the desk: every account there is, for the one who runs the game and for nobody else. */
type Msg<T extends ServerMsg['t']> = Extract<ServerMsg, { t: T }>;
const all = <T extends ServerMsg['t']>(b: Bot, t: T): Msg<T>[] => b.messages.filter((m): m is Msg<T> => m.t === t);
const USUAL: AccountQuestion = { q: '', sort: 'last', filter: 'all', page: 0 };
/** Asks, and waits for the answer to just this. */
async function ask(b: Bot, over: Partial<AccountQuestion> = {}, ms?: number): Promise<DevAccounts | null> {
  const n = all(b, 'devAccounts').length, to = { ...USUAL, ...over };
  b.send({ t: 'dev', cmd: { k: 'accounts', ...to } });
  await until('the accounts', () => all(b, 'devAccounts').length > n, ms);
  const m = all(b, 'devAccounts').at(-1)!;
  expect(m.to).toEqual(to);
  return m.list;
}
const names = (l: DevAccounts | null): string[] => l!.rows.map((r) => r.name);

interface Table { db: string; s: TestServer; owner: Hero; other: Hero; lines: string[] }
async function table(name: string, more: object = {}): Promise<Table> {
  const db = await createDatabase(name), lines: string[] = [], maker = await boot(db, { devCommands: false }), owner = await createHero(maker.api), other = await createHero(maker.api, 'mage');
  await maker.close();
  const s = await boot(db, { devCommands: false, devCharacters: [owner.character.name.toLowerCase()], zones: [SANDBOX], lingerMs: 0, friendGraceMs: 50, log: (l) => lines.push(l), ...more });
  return { db, s, owner, other, lines };
}
/** `n` accounts nobody plays, each with one character: made one hour after the other, played for as many minutes as their number, up to level 20. */
const crowd = (db: string, n: number): Promise<unknown> => sql(db, `with a as (
    insert into accounts (username, username_key, password_hash, created_at) select 'crowd_' || i, 'crowd_' || i, 'secret-hash-' || i, now() - interval '30 days' - i * interval '1 hour' from generate_series(1, $1::int) i returning id, username)
  insert into characters (account_id, name, name_key, class_id, level, zone, x, z, yaw, last_played_at, played_ms)
    select id, 'Extra' || translate(substr(username, 7), '0123456789', 'abcdefghij'), 'extra' || translate(substr(username, 7), '0123456789', 'abcdefghij'), 'ranger', 1 + substr(username, 7)::int % 20, 'sandbox', 1, 1, 0, now() - interval '10 days' - substr(username, 7)::int * interval '1 minute', substr(username, 7)::bigint * 60000 from a`, [n]);

describe('the accounts, for the one who runs the game', () => {
  it('are nobody else\'s: a stranger who sends the command gets no answer, no list and no notice', async () => {
    const { s, owner, other, lines } = await table('accounts_gate'), b = await play(s.url, other), before = b.messages.length;
    for (const filter of ['all', 'now', 'never'] as const) { b.send({ t: 'dev', cmd: { k: 'accounts', ...USUAL, filter } }); await sleep(80); }
    await sleep(800);
    expect(b.messages.slice(before).filter((m) => m.t !== 'friends')).toEqual([]);
    expect(lines.filter((l) => l.startsWith('[dev]'))).toEqual([]);
    // And while the owner has it on his screen, nothing of it goes to the other one.
    const a = await play(s.url, owner);
    await ask(a);
    await sleep(200);
    expect(all(b, 'devAccounts')).toEqual([]);
  });

  it('say who is here, who was, what they play, and nothing one could log in with or be found by', async () => {
    const { db, s, owner, other, lines } = await table('accounts_what'), third = await createHero(s.api, 'ranger'), a = await play(s.url, owner), b = await play(s.url, other);
    // One who has made an account and no more, and a character that was deleted.
    await s.api.register('onlymade');
    const old = await s.api.create(other.token, 'Goner', 'warrior');
    expect((await s.api.call('DELETE', `/api/characters/${old.id}`, { confirmName: 'Goner' }, other.token)).status).toBe(204);
    const list = (await ask(a))!;
    expect(list.counts).toEqual({ all: 4, now: 2, day: 2, week: 2, never: 2, made: 4 });
    expect(list.hits).toBe(4);
    const mine = list.rows.find((r) => r.me)!, his = list.rows.find((r) => r.here === b.id)!;
    expect(mine.here).toBe(a.id);
    expect(his.characters).toEqual([
      expect.objectContaining({ name: other.character.name, classId: 'mage', level: 1, gone: false, fresh: false, on: true }),
      { name: 'Goner', classId: 'warrior', level: 1, at: null, gone: true, fresh: true, on: false },
    ]);
    expect(his.characters[0]!.at).toBeTruthy();
    // Those who are here come first.
    expect(list.rows.slice(0, 2).every((r) => r.here !== null)).toBe(true);
    expect(list.rows.find((r) => r.name === 'onlymade')).toMatchObject({ last: null, here: null, played: 0, characters: [] });
    expect(list.since).toBeGreaterThan(Date.now() - 600_000);
    expect(Object.keys(his).sort()).toEqual(['characters', 'created', 'here', 'last', 'me', 'more', 'name', 'played']);
    expect(Object.keys(his.characters[0]!).sort()).toEqual(['at', 'classId', 'fresh', 'gone', 'level', 'name', 'on']);
    const text = JSON.stringify(all(a, 'devAccounts')), secrets = await sql<{ v: string }>(db, `select id::text as v from accounts union all select password_hash from accounts union all select id::text from characters union all select lease::text from characters where lease is not null union all select encode(token_hash, 'hex') from sessions`);
    expect(secrets.length).toBeGreaterThan(10);
    for (const { v } of secrets) expect(text).not.toContain(v);
    for (const t of [owner.token, other.token, third.token, '127.0.0.1', 'password', 'hash']) expect(text).not.toContain(t);
    // What was looked for is not in the log, and neither is what the page asks by itself.
    await ask(a, { q: 'onlymade' });
    a.send({ t: 'dev', cmd: { k: 'accounts', ...USUAL, again: true } });
    await sleep(300);
    const dev = lines.filter((l) => l.startsWith('[dev]'));
    expect(dev).toHaveLength(2);
    expect(dev[1]).toContain('accounts page=0 sort=last filter=all length=8');
    // He goes: from now on it says when that was.
    await b.close();
    await until('he has gone', async () => (await ask(a))!.counts.now === 1);
    const gone = (await ask(a, { q: other.character.name }))!.rows[0]!;
    expect(gone.here).toBeNull();
    expect(Math.abs(gone.last! - Date.now())).toBeLessThan(30_000);
  }, 60_000);

  it('come a page at a time, and are found, sorted and sifted by the database', async () => {
    const { db, s, owner } = await table('accounts_pages');
    await crowd(db, 230);
    const a = await play(s.url, owner), first = (await ask(a))!, second = (await ask(a, { page: 1 }))!, third = (await ask(a, { page: 2 }))!;
    expect([first.rows.length, second.rows.length, third.rows.length]).toEqual([ACCOUNTS_A_PAGE, ACCOUNTS_A_PAGE, 32]);
    expect(new Set([first, second, third].flatMap(names)).size).toBe(232);
    expect(first.hits).toBe(232); expect(first.counts).toMatchObject({ all: 232, now: 1, day: 1, week: 1, never: 1, made: 2 });
    expect((await ask(a, { page: 9 }))!.rows).toEqual([]);

    expect(names(await ask(a, { q: 'CROWD_22' }))).toHaveLength(11);
    // By the name of a character, whoever's it is; and a sign that means something to a database is only a sign.
    expect(names(await ask(a, { q: 'extracba' }))).toEqual(['crowd_210']);
    expect(names(await ask(a, { q: owner.character.name.toUpperCase() }))).toHaveLength(1);
    expect((await ask(a, { q: '%' }))!.hits).toBe(0);
    expect((await ask(a, { q: '_' }))!.hits).toBe(230);
    expect((await ask(a, { q: "' or 1=1 --" }))!.hits).toBe(0);

    expect(names(await ask(a, { sort: 'last' }))[1]).toBe('crowd_1');
    expect(names(await ask(a, { sort: 'played' })).slice(0, 3)).toEqual(['crowd_230', 'crowd_229', 'crowd_228']);
    expect((await ask(a, { sort: 'level' }))!.rows.slice(0, 11).map((r) => r.characters[0]!.level)).toEqual(Array(11).fill(20));
    const made = (await ask(a, { sort: 'created' }))!.rows.map((r) => r.created);
    expect(made).toEqual([...made].sort((x, y) => y - x));

    expect((await ask(a, { filter: 'now' }))!.rows.map((r) => r.me)).toEqual([true]);
    expect((await ask(a, { filter: 'never' }))!.rows.every((r) => r.last === null && r.here === null)).toBe(true);
    expect((await ask(a, { filter: 'week' }))!.hits).toBe(1);
    await sql(db, "update characters set last_played_at = now() - interval '3 days' where name_key = 'extrab'");
    expect((await ask(a, { filter: 'week' }))!.hits).toBe(2); expect((await ask(a, { filter: 'day' }))!.hits).toBe(1);
  }, 60_000);

  it('hold with twenty thousand of them', async () => {
    const { db, s, owner } = await table('accounts_many');
    await crowd(db, 20_000);
    await sql(db, 'analyze');
    const a = await play(s.url, owner);
    for (const over of [{}, { sort: 'played', page: 150 }, { q: 'extra' }, { q: 'nobody at all' }] as const) {
      const from = performance.now(), list = await ask(a, over);
      console.log(`20,000 accounts, ${JSON.stringify(over)}: ${Math.round(performance.now() - from)} ms, ${JSON.stringify(all(a, 'devAccounts').at(-1)).length} bytes`);
      expect(list).not.toBeNull();
      expect(list!.counts.all).toBe(20_002);
    }
  }, 120_000);

  it('are not worth waiting for: with the database stuck the page is told so, and playing and saving go on', async () => {
    const { db, s, owner, other, lines } = await table('accounts_stuck', { saveEveryMs: 200 }), a = await play(s.url, owner), b = await play(s.url, other);
    await ask(a);
    const jam = new pg.Client({ connectionString: db });
    await jam.connect(); cleanup(() => jam.end().catch(() => {}));
    await jam.query('begin'); await jam.query('lock table accounts in access exclusive mode');
    const from = performance.now(), ticks = b.lastSnap!.tick;
    // Ten at once are two for the database: the first, and the newest.
    const n = all(a, 'devAccounts').length;
    for (let i = 0; i < 9; i++) a.send({ t: 'dev', cmd: { k: 'accounts', ...USUAL, page: i } });
    a.send({ t: 'dev', cmd: { k: 'accounts', ...USUAL, q: 'newest' } });
    b.input.mx = 1; await sleep(1200); b.input.mx = 0;
    await until('told', () => all(a, 'devAccounts').length > n, 8000);
    expect(all(a, 'devAccounts').at(-1)).toMatchObject({ to: { page: 0, q: '' }, list: null });
    const waited = performance.now() - from;
    expect(waited).toBeLessThan(5000);
    // Steps have gone on at their pace, and his walk is in the database.
    expect(b.lastSnap!.tick - ticks).toBeGreaterThan((waited / 50) * 0.7);
    await until('saved all the same', async () => ((await sql<{ x: number | null }>(db, 'select x from characters where id = $1', [other.character.id]))[0]!.x ?? 0) > 1);
    await until('the newest one too', () => all(a, 'devAccounts').some((m) => m.to.q === 'newest'), 8000);
    expect(all(a, 'devAccounts').length).toBe(n + 2);
    expect(lines.filter((l) => /unreachable|database is back/.test(l))).toEqual([]);
    await jam.query('rollback');
    expect((await ask(a))!.counts.all).toBe(2);
  }, 60_000);
});

describe('time played', () => {
  let db: string;
  beforeAll(async () => { db = await createDatabase('played'); });
  const stored = async (id: string): Promise<number> => (await sql<{ ms: number }>(db, 'select played_ms::float8 as ms from characters where id = $1', [id]))[0]!.ms;

  it('is counted with the ordinary saves, goes on where it was, and is not made up for the time before', async () => {
    const s = await boot(db, { devCommands: false, saveEveryMs: 200, lingerMs: 0 }), hero = await createHero(s.api);
    expect(await stored(hero.character.id)).toBe(0);
    const from = performance.now(), b = await play(s.url, hero);
    b.input.mx = 1; await sleep(1500); b.input.mx = 0;
    await b.close();
    await until('written', async () => await stored(hero.character.id) > 1000);
    await sleep(300);
    const first = await stored(hero.character.id);
    expect(first).toBeLessThanOrEqual(performance.now() - from);
    // Time he is away does not count, and coming back begins where it was.
    await sleep(1500);
    const c = await play(s.url, hero), again = performance.now();
    // Where there is room to walk: whoever only stands there gives nothing to save, and is counted up to his last save.
    c.input.mz = -1; await sleep(1000); c.input.mz = 0;
    await c.close();
    await until('more', async () => await stored(hero.character.id) > first + 700);
    await sleep(300);
    expect(await stored(hero.character.id)).toBeLessThanOrEqual(first + performance.now() - again + 500);
  });

  it('does not trouble a server that knows nothing of it', async () => {
    const s = await boot(db, { devCommands: false }), hero = await createHero(s.api);
    // As the version before writes: without the column.
    await sql(db, "insert into characters (account_id, name, name_key, class_id, zone) select account_id, 'Before', 'before', 'mage', 'sandbox' from characters where id = $1", [hero.character.id]);
    await sql(db, 'update characters set level = 2, last_played_at = now() where name_key = $1', ['before']);
    expect((await sql<{ ms: number }>(db, "select played_ms::float8 as ms from characters where name_key = 'before'"))[0]!.ms).toBe(0);
  });
});
