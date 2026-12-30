import { connect } from 'node:net';
import { describe, expect, it } from 'vitest';
import { createBot } from '../bots/client.ts';
import { LAID } from '../../packages/shared/src/frontline/laid.ts';
import { cleanup, createDatabase, ready, spawnServer, sql, until } from './support.ts';

/** Both worlds behind one address: the server starts the second one by itself, and one database holds them apart. */
const both = { SECOND_WORLD: '1', START_ZONE: 'sandbox' };
const atPortal = (p: { x: number; z: number }): boolean => Math.hypot(p.x - LAID.threshold.x, p.z - LAID.threshold.z) < LAID.threshold.r;
const next = async (http: string, path: string, token?: string, body?: unknown): Promise<{ status: number; data: any }> => {
  const r = await fetch(`${http}/frontline${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  return { status: r.status, data: await r.json().catch(() => null) };
};
const up = (http: string): Promise<void> => until('the second world to answer', () => next(http, '/api/config').then((r) => r.status === 200, () => false), 90_000);

describe('two worlds', () => {
  it('one account, characters apart, saved apart, and the first one goes on without the second', async () => {
    const db = await createDatabase('worlds'), a = spawnServer({ DATABASE_URL: db, ...both }), { http, api } = await ready(a);
    expect(await (await fetch(`${http}/api/config`)).json()).toMatchObject({ startZone: 'sandbox', worlds: ['aldermark', 'frontline'] });
    await up(http);
    expect((await next(http, '/api/config')).data).toMatchObject({ startZone: 'continent', ephemeral: false });
    // Nobody gets to the second world's desk from outside, and whoever slams its door ends nothing.
    expect((await next(http, '/api/admin/front', 'anything')).status).toBe(404);
    const { port } = new URL(http);
    for (const path of ['/frontline/ws', '/frontline/nothing', '/frontline/wsx']) for (let i = 0; i < 4; i++) await new Promise<void>((done) => { const s = connect(Number(port), '127.0.0.1', () => { s.write(`GET ${path} HTTP/1.1\r\nhost: x\r\nconnection: Upgrade\r\nupgrade: websocket\r\n\r\n`); setTimeout(() => { s.resetAndDestroy(); }, i * 5); }); s.on('error', () => {}); s.on('close', () => { done(); }); });
    expect((await next(http, '/api/config')).status).toBe(200); expect(a.process.exitCode).toBeNull();
    const { token } = await api.register('twoworlds');
    const old = await api.create(token, 'Halda', 'warrior');
    // The same login, and the same name is free over there.
    expect((await next(http, '/api/characters', token)).data.characters).toEqual([]);
    const made = await next(http, '/api/characters', token, { name: 'Halda', classId: 'ranger' });
    expect(made.status).toBe(201);
    expect(made.data.character).toMatchObject({ name: 'Halda', zone: 'continent' });
    const names = async (path: '' | '/frontline'): Promise<string[]> => ((await (await fetch(`${http}${path}/api/characters`, { headers: { authorization: `Bearer ${token}` } })).json()) as { characters: { id: string }[] }).characters.map((c) => c.id);
    expect(await names('')).toEqual([old.id]);
    expect(await names('/frontline')).toEqual([made.data.character.id]);
    expect((await next(http, '/api/characters')).status).toBe(401);

    // Through the first one's door into the second world, in his kit, at the portal.
    const url = `${http.replace('http', 'ws')}/frontline/ws`, bot = await createBot({ url, token, characterId: made.data.character.id });
    cleanup(() => bot.close());
    await until('him to stand there', () => atPortal(bot.me));
    expect(bot.me.lvl).toBe(12);
    await bot.close();
    await until('him to be saved', async () => (await sql(db, 'select level, x, z from frontline.characters')).some((r) => r.level === 12 && atPortal({ x: r.x, z: r.z })), 20_000);
    expect(await sql(db, 'select learned from frontline.front_people')).toEqual([{ learned: [] }]);
    // Nothing of it in the old world's tables, and what the second one keeps of accounts are the old one's.
    expect(await sql(db, 'select name, zone from public.characters')).toEqual([{ name: 'Halda', zone: 'sandbox' }]);
    expect(await sql(db, "select tablename from pg_tables where schemaname = 'public' and tablename like 'front\\_%'")).toEqual([]);
    expect(await sql(db, "select tablename from pg_tables where schemaname = 'frontline' and tablename in ('accounts', 'sessions')")).toEqual([]);

    a.process.kill('SIGTERM');
    expect((await a.exited).code).toBe(0);
    // Once more, on tables that are there already.
    const b = spawnServer({ DATABASE_URL: db, ...both }), again = await ready(b);
    await up(again.http);
    expect((await next(again.http, '/api/characters', token)).data.characters).toMatchObject([{ name: 'Halda', level: 12 }]);
    await next(again.http, '/api/auth/logout', token, {});
    expect((await fetch(`${again.http}/api/characters`, { headers: { authorization: `Bearer ${token}` } })).status).toBe(401);
  }, 240_000);

  it('is not there unless somebody asks for it', async () => {
    const s = await ready(spawnServer({ START_ZONE: 'sandbox', REQUIRE_PERSISTENCE: '' }, ['--ephemeral']));
    expect(await (await fetch(`${s.http}/api/config`)).json()).not.toHaveProperty('worlds');
    expect((await next(s.http, '/api/config')).status).toBe(404);
  }, 120_000);
});
