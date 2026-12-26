import { randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rollItem, type ItemInstance } from '@frontier/shared';
import pg from 'pg';
import { describe, expect, it } from 'vitest';
import { createAccounts } from '../../packages/server/src/auth/accounts.ts';
import { createCharacterStore } from '../../packages/server/src/db/characters.ts';
import { openDatabase } from '../../packages/server/src/db/database.ts';
import { MIGRATIONS_DIR, migrate, pendingMigrations } from '../../packages/server/src/db/migrate.ts';
import { StoppedWaiting, takeWorld, type Ownership } from '../../packages/server/src/db/ownership.ts';
import { rehearse } from '../../packages/server/src/db/rehearsal.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { accountApi } from '../bots/client.ts';
import { boot, cleanup, createDatabase, createHero, createProxy, play, ready, sleep, spawnServer, sql, until, type Hero, type TestServer } from './support.ts';

/** A new version: for a while there are two servers, and one world. */

const item = (base: string, ilvl = 5): ItemInstance => rollItem(base, ilvl, 'rare', Math.random, randomUUID());
const entity = (s: TestServer, h: Hero): PlayerEntity => [...s.world.startZone.players.values()].find((e) => e.characterId === h.character.id)!;
/** A port nobody uses, for a server that has to be asked before it is ready. */
const freePort = async (): Promise<number> => { const s = (await import('node:net')).createServer(); const port = await new Promise<number>((resolve) => { s.listen(0, '127.0.0.1', () => resolve((s.address() as { port: number }).port)); }); await new Promise((resolve) => { s.close(resolve); }); return port; };
const take = async (url: string, over: Partial<Parameters<typeof takeWorld>[0]> = {}): Promise<Ownership> => { const o = await takeWorld({ url, wait: true, log: () => {}, ...over }); cleanup(() => o.release()); return o; };
const pending = async (p: Promise<unknown>, ms: number): Promise<boolean> => (await Promise.race([p.then(() => 'done'), sleep(ms).then(() => 'pending')])) === 'pending';

describe('a new server beside the old one', () => {
  it('says that it is waiting, touches nothing, and goes on exactly where the old one stopped', async () => {
    const db = await createDatabase('renewal');
    const old = await boot(db, { waitForWorld: true, lingerMs: 0 });
    const hero = await createHero(old.api, 'warrior');
    const b = await play(old.url, hero);
    const port = await freePort(), http = `http://127.0.0.1:${port}`;
    let there = false;
    const next = boot(db, { waitForWorld: true, port }).then((s) => { there = true; return s; });
    // At once, or the platform would never stop the old one.
    await until('the new one to answer', () => fetch(`${http}/api/health`).then((r) => r.ok, () => false));
    expect(await (await fetch(`${http}/api/health`)).json()).toMatchObject({ ok: true, waiting: true });
    const lease = (await sql(db, 'select lease from world_state'))[0]!.lease;
    for (const [method, path] of [['GET', '/api/config'], ['GET', '/api/characters'], ['POST', '/api/auth/login']] as const) {
      expect(await accountApi(http).call(method, path, method === 'POST' ? { username: 'a', password: 'b' } : undefined, hero.token)).toMatchObject({ status: 503, body: { error: { code: 'renewing' } } });
    }
    await expect(play(`${http.replace('http', 'ws')}/ws`, hero)).rejects.toThrow();

    // Meanwhile somebody plays: walks, earns, finds.
    b.input.mz = -1;
    const p = entity(old, hero), from = p.move.z;
    await b.waitFor('a few steps', () => Math.abs(p.move.z - from) > 3);
    expect(there).toBe(false);
    expect((await sql(db, 'select lease from world_state'))[0]!.lease).toBe(lease);
    p.lastCombatAt = Infinity;
    p.self.xp = 77;
    p.inv = { ...p.inv, bag: [...p.inv.bag, item('charm')], coins: 1234 };
    const stopping = old.close();
    const last = { x: p.move.x, z: p.move.z, yaw: p.move.yaw, inv: p.inv };
    expect(await stopping).toEqual([]);
    expect(b.closed).toMatchObject({ code: 1001, reason: 'renewing' });
    expect(b.messages.some((m) => m.t === 'notice' && /being renewed/.test(m.text))).toBe(true);

    const s = await next;
    expect(await (await fetch(`${http}/api/health`)).json()).not.toHaveProperty('waiting');
    // The same login, the same character, the same place, the last moment.
    const again = await play(s.url, hero), q = entity(s, hero);
    expect(again.messages[0]).toMatchObject({ t: 'welcome', you: { n: hero.character.name } });
    expect(q.self.xp).toBe(77);
    expect(q.inv).toEqual(last.inv);
    expect(Math.hypot(q.move.x - last.x, q.move.z - last.z)).toBeLessThan(0.01);
    expect(old.logs.join('\n')).not.toMatch(/taken this world over|NOT SAVED/);
  }, 60_000);

  it('leaves the schema alone until it has the world', async () => {
    const db = await createDatabase('renewal_schema');
    const owner = await take(db);
    const next = boot(db, { waitForWorld: true });
    await sleep(800);
    expect(await sql(db, "select to_regclass('accounts') as t")).toEqual([{ t: null }]);
    await owner.release();
    await next;
    expect(await sql(db, "select to_regclass('accounts') as t")).toEqual([{ t: 'accounts' }]);
  }, 30_000);

  it('can be told to stop while it waits, and the owner never hears of it', async () => {
    const db = await createDatabase('renewal_stop');
    await migrate(db);
    const owner = await take(db);
    const env = { DATABASE_URL: db, NODE_ENV: 'production', HOST: '127.0.0.1', START_ZONE: 'sandbox' };
    const child = spawnServer(env);
    await until('it to wait', () => /waiting until it lets go/.test(child.output()), 90_000);
    child.process.send!('shutdown');
    expect((await child.exited).code).toBe(0);
    await sleep(300);
    expect(owner.lost).toBe(false);
    expect((await sql(db, 'select lease from world_owner'))[0]!.lease).toBe(owner.lease);
  }, 120_000);

  it('ends as if nothing were wrong when another one has taken its world, so that nobody starts it again', async () => {
    const db = await createDatabase('renewal_loser');
    const child = spawnServer({ DATABASE_URL: db, NODE_ENV: 'production', HOST: '127.0.0.1', AUTO_MIGRATE: '1' });
    await ready(child);
    await boot(db);
    expect((await child.exited).code).toBe(0);
    expect(child.output()).toMatch(/another server plays this world now, bye/);
  }, 200_000);

  it('gets the world from a server that was killed, after a while; and what that one had said is there', async () => {
    const db = await createDatabase('renewal_kill');
    await migrate(db);
    const env = { DATABASE_URL: db, NODE_ENV: 'production', HOST: '127.0.0.1' };
    const child = spawnServer(env), old = await ready(child);
    const { token } = await old.api.register(`killed${process.pid}`);
    await old.api.create(token, 'Suddenly', 'mage');
    child.process.kill('SIGKILL');
    await child.exited;
    const at = Date.now(), s = await ready(spawnServer(env));
    expect(Date.now() - at).toBeLessThan(60_000);
    expect((await s.api.characters(token)).map((c) => c.name)).toEqual(['Suddenly']);
  }, 240_000);
});

describe('a version that could not do it', () => {
  /** The migrations of a version that brings one more. */
  const next = (text: string): string => { const dir = mkdtempSync(join(tmpdir(), 'frontier-steps-')); cleanup(() => rmSync(dir, { recursive: true, force: true })); cpSync(MIGRATIONS_DIR, dir, { recursive: true }); writeFileSync(join(dir, '900_next.sql'), text); return dir; };

  it('finds that out before anybody is asked to stop for it, and changes nothing', async () => {
    const db = await createDatabase('rehearsal'), old = await boot(db, { waitForWorld: true }), hero = await createHero(old.api), b = await play(old.url, hero), said: string[] = [], log = (l: string): void => { said.push(l); };
    const shape = (): Promise<object[]> => sql(db, "select table_name, column_name from information_schema.columns where table_schema = 'public' order by 1, 2"), before = await shape(), lease = await sql(db, 'select lease, save_version > 0 as saved from world_state');
    await expect(rehearse(db, log, next('create table more (id integer); alter table characters add column more integer; select 1 / 0;'))).rejects.toThrow(/cannot take the world over: 900_next\.sql failed \(division by zero/);
    // One that can: this is the world it would find.
    const good = next('create table more (id integer); alter table characters add column more integer;');
    expect((await rehearse(db, log, good))?.nodes.length).toBeGreaterThan(0);
    expect(await pendingMigrations(db, good)).toEqual(['900_next.sql']);
    expect(await shape()).toEqual(before);
    expect((await sql(db, 'select lease from world_state'))[0]).toEqual({ lease: (lease[0] as { lease: string }).lease });

    // Somebody is in the middle of something with that table: a player's save is never kept waiting for long, and nothing is concluded from it.
    const busy = new pg.Client({ connectionString: db });
    await busy.connect();
    cleanup(() => busy.end());
    await busy.query('begin'); await busy.query('select 1 from characters');
    const since = Date.now();
    expect(await rehearse(db, log, good)).toBeNull();
    expect(Date.now() - since).toBeLessThan(2000);
    expect(said.join()).toMatch(/could not try out taking over the world \(900_next\.sql/);
    await busy.query('rollback');

    // Nobody has noticed any of it.
    const p = entity(old, hero);
    p.self.xp = 55; p.saveNow = true;
    await until('a save', async () => (await sql(db, 'select xp from characters'))[0]!.xp === 55);
    expect(b.closed).toBeNull();
    expect(old.logs.join('\n')).not.toMatch(/taken this world over|unreachable|NOT SAVED/);
  }, 60_000);

  it('does not start, and never says that it is well', async () => {
    const db = await createDatabase('rehearsal_world'), old = await boot(db, { waitForWorld: true, saveEveryMs: 3_600_000 });
    await sql(db, "delete from nodes where id = (select min(id) from nodes)");
    const port = await freePort();
    let well = false;
    const child = spawnServer({ DATABASE_URL: db, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port) }), asking = setInterval(() => void fetch(`http://127.0.0.1:${port}/api/health`).then(() => { well = true; }, () => {}), 50);
    const { code } = await child.exited;
    clearInterval(asking);
    expect([code, well]).toEqual([1, false]);
    expect(child.output()).toMatch(/the world in the database is damaged/);
    expect((await (await fetch(`${old.http}/api/health`)).json())).toMatchObject({ ok: true });
  }, 200_000);
});

describe('whoever still has the page from before pages looked after themselves', () => {
  it('is told to load it anew, and nobody else is', async () => {
    const db = await createDatabase('old_page'), dir = mkdtempSync(join(tmpdir(), 'frontier-page-'));
    cleanup(() => rmSync(dir, { recursive: true, force: true }));
    writeFileSync(join(dir, 'index.html'), '<!doctype html>');
    const s = await boot(db, { staticDir: dir }), told = async (url: string): Promise<boolean> => { const b = await play(url, await createHero(s.api)); await b.waitFor('a picture', () => b.server !== null); return b.messages.some((m) => m.t === 'notice' && /press F5/i.test(m.text)); };
    expect([await told(s.url), await told(`${s.url}?renews=1`)]).toEqual([true, false]);
  }, 60_000);
});

describe('the world has one owner', () => {
  it('who is waited for as long as it lives, and no longer than that', async () => {
    const db = await createDatabase('owner');
    const a = await take(db, { staleMs: 1000, beatMs: 100 });
    const second = take(db, { staleMs: 1000, beatMs: 100 });
    expect(await pending(second, 2500)).toBe(true);
    await a.release();
    const b = await second;
    expect([a.lost, b.lost]).toEqual([false, false]);

    const impatient = new AbortController(), third = takeWorld({ url: db, wait: true, log: () => {}, stop: impatient.signal });
    void third.catch(() => {});
    impatient.abort();
    await expect(third).rejects.toBeInstanceOf(StoppedWaiting);

    // Its machine is gone: nothing says goodbye, and nothing closes the connection either.
    const line = await createProxy(db);
    await b.release();
    const c = await take(line.url, { staleMs: 1000, beatMs: 100 });
    await line.cut('silent');
    const since = Date.now(), d = await take(db, { staleMs: 1000, beatMs: 100 });
    expect(Date.now() - since).toBeGreaterThan(700);
    expect(Date.now() - since).toBeLessThan(10_000);
    await line.restore();
    await until('the old one to notice', () => c.lost, 15_000);
    expect(d.lost).toBe(false);
  }, 60_000);

  it('and keeps it when only its connection breaks', async () => {
    const db = await createDatabase('owner_line');
    const line = await createProxy(db), a = await take(line.url, { staleMs: 3000, beatMs: 100 });
    const second = take(db, { staleMs: 3000 });
    for (let i = 0; i < 3; i++) { await line.cut('refuse'); await sleep(500); await line.restore(); await sleep(500); }
    expect(a.lost).toBe(false);
    expect(await pending(second, 500)).toBe(true);
    await a.release();
    await second;
  }, 60_000);

  it('and nobody else writes: not a character, not a login, not a second later', async () => {
    const db = await createDatabase('fence');
    await migrate(db);
    // No sign of life in between, so that the old one cannot know.
    const a = await take(db, { beatMs: 3_600_000 }), pool = openDatabase({ url: db, log: () => {}, owner: a });
    cleanup(() => pool.close());
    const accounts = createAccounts(pool), store = createCharacterStore(pool);
    const { account, token } = await accounts.register('fenced', 'a long enough password'), c = await store.create(account.id, 'Fencer', 'warrior', 'sandbox'), open = (await store.open(account.id, c.id))!;
    const save = (version: number, xp: number) => store.save({ id: c.id, lease: open.lease, version, state: { ...open.state, xp }, items: { remove: [], put: [] }, quests: { remove: [], put: [] }, tales: { remove: [], put: [] }, claims: [] });
    expect(await save(1, 10)).toBe(true);

    // Whoever is in the middle of writing may finish, and is waited for.
    let finish = (): void => {};
    const writing = pool.tx(async (sql) => { await sql('update characters set xp = 20 where id = $1', [c.id]); await new Promise<void>((resolve) => { finish = resolve; }); });
    await sleep(100);
    const b = takeWorld({ url: db, wait: false, log: () => {} });
    expect(await pending(b, 400)).toBe(true);
    finish();
    await writing;
    const taken = await b;
    cleanup(() => taken.release());
    expect((await sql(db, 'select xp from characters'))[0]).toEqual({ xp: 20 });

    expect(a.lost).toBe(false);
    await expect(save(2, 30)).rejects.toThrow(/another server/);
    expect(a.lost).toBe(true);
    for (const late of [() => save(3, 40), () => accounts.register('late', 'a long enough password'), () => accounts.login('fenced', 'a long enough password'), () => accounts.logout(token), () => accounts.sweep(), () => store.create(account.id, 'Latecomer', 'mage', 'sandbox'), () => store.remove(account.id, c.id), () => store.open(account.id, c.id)]) await expect(late()).rejects.toThrow(/another server/);
    expect(await sql(db, 'select name, xp, deleted_at from characters')).toEqual([{ name: 'Fencer', xp: 20, deleted_at: null }]);
    expect(await sql(db, 'select username from accounts')).toEqual([{ username: 'fenced' }]);
    expect(await sql(db, 'select count(*)::int as n from sessions')).toEqual([{ n: 1 }]);
    // Asking is no harm.
    expect((await store.list(account.id)).length).toBe(1);
  }, 60_000);

  it('also when several ask in the same moment, on an empty database', async () => {
    const db = await createDatabase('owner_race');
    const all = Array.from({ length: 6 }, () => takeWorld({ url: db, wait: true, log: () => {} }));
    let have = 0;
    const order = all.map((p) => p.then(async (o) => { expect(++have).toBe(1); await sleep(50); have--; await o.release(); }));
    await Promise.all(order);
  }, 60_000);

  it('a build that knows nothing of owners is waited for as well, until its connections are silent or closed', async () => {
    const db = await createDatabase('owner_before'), as = async (): Promise<pg.Client> => { const c = new pg.Client({ connectionString: db, application_name: 'frontier' }); c.on('error', () => {}); await c.connect(); cleanup(() => c.end().catch(() => {})); return c; };
    // It asks for something every few seconds.
    const one = await as(), timer = setInterval(() => void one.query('select 1').catch(() => {}), 200);
    const next = take(db, { staleMs: 1500 });
    expect(await pending(next, 2500)).toBe(true);
    clearInterval(timer);
    let since = Date.now();
    await (await next).release();
    expect(Date.now() - since).toBeGreaterThan(1000);
    expect(Date.now() - since).toBeLessThan(6000);
    // Usually it ends, and its connections with it. Then nobody has to wait.
    const two = await as(), last = take(db, { staleMs: 60_000 });
    expect(await pending(last, 700)).toBe(true);
    since = Date.now();
    await one.end(); await two.end();
    await last;
    expect(Date.now() - since).toBeLessThan(3000);
  }, 60_000);

  it('and when it takes the world by force, the owner stores nothing more, and says so in a way that has it started again', async () => {
    const db = await createDatabase('owner_robbed');
    const child = spawnServer({ DATABASE_URL: db, NODE_ENV: 'production', HOST: '127.0.0.1', AUTO_MIGRATE: '1' });
    await ready(child);
    // What such a server does first of all.
    await sql(db, 'update world_state set lease = gen_random_uuid()');
    expect((await child.exited).code).toBe(1);
    expect(child.output()).toMatch(/knows nothing of owners has taken this world/);
    // It does not let go: whoever comes now has to look around first.
    expect((await sql(db, 'select lease from world_owner'))[0]!.lease).not.toBeNull();
  }, 200_000);

  it('the younger build goes first, however long the older one has been waiting', async () => {
    const db = await createDatabase('owner_age');
    const a = await take(db, { build: 200 });
    // Started again by the platform, although its place has been taken.
    const got: string[] = [], old = takeWorld({ url: db, wait: true, log: () => {}, build: 100 }).then((o) => { got.push('old'); return o; });
    await sleep(600);
    const young = take(db, { build: 300 }).then((o) => { got.push('young'); return o; });
    await sleep(600);
    await a.release();
    const b = await young;
    await sleep(4000);
    expect(got).toEqual(['young']);
    // Nobody younger is left: better an old one than none.
    await b.release();
    await (await old).release();
    expect(got).toEqual(['young', 'old']);
  }, 60_000);

  it('and an older owner makes room for a younger one that nobody else makes room for', async () => {
    const db = await createDatabase('owner_yields');
    let asked = 0;
    const a = await take(db, { build: 100, beatMs: 100, yieldMs: 800 });
    a.onOutlived(() => { asked++; void a.release(); });
    // One that is as old as itself is no reason.
    const stop = new AbortController(), same = takeWorld({ url: db, wait: true, log: () => {}, build: 100, stop: stop.signal });
    void same.catch(() => {});
    await sleep(1500);
    expect(asked).toBe(0);
    stop.abort();
    await take(db, { build: 200 });
    expect(asked).toBe(1);
  }, 60_000);
});
