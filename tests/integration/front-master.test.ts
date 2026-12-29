import { describe, expect, it, vi } from 'vitest';
import type { CouncilView, Order } from '@frontier/shared/frontline';
import { createBot } from '../bots/client.ts';
import { cleanup, createDatabase, ready, spawnServer, sql, until } from './support.ts';

/** The owner's desk and the game master of the second world: asked over the first server, decided on by a person, written down, and still there after a restart. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const TOKEN = 'a-token-for-the-front-master-test', both = { SECOND_WORLD: '1', START_ZONE: 'sandbox', DEV_COMMANDS: '1', ADMIN_TOKEN: TOKEN, /* this file asks the code of the second world as well, the server begins with the first */ WORLD: '' };
type Said = { status: number; body: CouncilView & { id: string | null; error?: { code: string; message: string } } };

describe('the game master of the second world', () => {
  it('does nothing before the owner has said yes, and remembers both', async () => {
    const db = await createDatabase('frontmaster'), a = spawnServer({ DATABASE_URL: db, ...both }), { http, api } = await ready(a);
    const desk = async (base: string, body?: object, token = TOKEN): Promise<Said> => { const r = await fetch(`${base}/api/admin/front`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: r.status, body: await r.json() as Said['body'] }; };
    await until('the second world to answer the desk', async () => (await desk(http)).status === 200, 90_000);
    // Nobody without the token, and nobody at all by the way players take: the other process has no such door.
    expect((await desk(http, undefined, 'something-else-entirely-wrong')).status).toBe(401);
    expect((await fetch(`${http}/frontline/api/admin/front`, { headers: { authorization: `Bearer ${TOKEN}` } })).status).toBe(404);
    expect((await desk(http, { do: 'propose', order: { type: 'win' } })).status).toBe(400);

    const { token } = await api.register('frontmaster'), made = await (await fetch(`${http}/frontline/api/characters`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Orla', classId: 'warrior' }) })).json() as { character: { id: string } };
    const bot = await createBot({ url: `${http.replace('http', 'ws')}/frontline/ws`, token, characterId: made.character.id, joinTimeoutMs: 30_000 }); cleanup(() => bot.close());
    bot.send({ t: 'dev', cmd: { k: 'node', do: 'phase', to: 'front', id: 'shore.1' } });
    await until('a place to be ours', async () => (await desk(http)).body.ours.some((n) => n.id === 'shore.1'), 30_000);
    const troubles = (): number => (bot.messages.filter((m) => m.t === 'trouble').at(-1) as { list: unknown[] } | undefined)?.list.length ?? 0, view = (await desk(http)).body, order: Order = { type: 'rift', place: view.grounds[0]!.id };
    expect(JSON.stringify(view)).not.toContain('Orla');

    const laid = await desk(http, { do: 'propose', order }); expect(laid.status).toBe(200); expect(laid.body.orders[0]).toMatchObject({ id: laid.body.id, status: 'waiting', by: 'hand', objections: [] });
    await until('the proposal to be written down', async () => (await sql(db, 'select status from frontline.front_orders'))[0]?.status === 'waiting', 20_000); expect(troubles()).toBe(0);
    const other = await desk(http, { do: 'yes', id: laid.body.id, order: { type: 'rift', place: view.grounds.at(-1)!.id + 'x' } }); expect(other.status).toBe(409); expect(troubles()).toBe(0);
    const yes = await desk(http, { do: 'yes', id: laid.body.id, order, note: 'Let us see.' }); expect(yes.status, JSON.stringify(yes.body.error)).toBe(200); expect(yes.body.orders[0]).toMatchObject({ status: 'running', note: 'Let us see.' });
    await until('the tear to be there', () => troubles() === 1, 20_000);
    expect((await desk(http, { do: 'yes', id: laid.body.id, order })).status).toBe(409);
    await until('all of it to be written down', async () => (await sql(db, "select state -> 'council' -> 'hours' as hours, jsonb_array_length(state -> 'list') as n from frontline.front_trouble"))[0]?.n === 1 && (await sql(db, 'select status from frontline.front_orders'))[0]?.status === 'running', 30_000);
    await until('the audit log to have it', async () => (await sql(db, "select action from admin_audit where action like 'front.%' and ok")).length === 2, 20_000);
    await bot.close(); a.process.kill('SIGTERM'); expect((await a.exited).code).toBe(0);

    const b = await ready(spawnServer({ DATABASE_URL: db, ...both }));
    await until('the desk to answer again', async () => (await desk(b.http)).status === 200, 90_000);
    const later = (await desk(b.http)).body; expect(later.orders).toHaveLength(1); expect(later.orders[0]).toMatchObject({ status: 'running', order, note: 'Let us see.' }); expect(later.snapshot.trouble).toHaveLength(1); expect(later.snapshot.people.minutes.h24).toBeGreaterThanOrEqual(0);
    expect((await sql(db, 'select count(*)::int as n from frontline.quarantine'))[0]!.n).toBe(0);
  }, 300_000);
  it('an emptied cache is written down for whoever has emptied it, once a week, and one who is gone holds nothing up', async () => {
    const { worldUrl, makeSchema } = await import('../../packages/server/src/db/worldSchema.ts'), { migrate } = await import('../../packages/server/src/db/migrate.ts'), { openDatabase } = await import('../../packages/server/src/db/database.ts'), { readFront, writeFront } = await import('../../packages/server/src/db/frontline.ts'), { FRONT_PLAN, newWar, weekOf } = await import('@frontier/shared/frontline'), { changeOf } = await import('../../packages/server/src/world/frontline/war/save.ts');
    const plain = await createDatabase('frontcache'), url = worldUrl(plain)!, { execFileSync } = await import('node:child_process');
    execFileSync(process.execPath, ['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { env: { ...process.env, WORLD: '', DATABASE_URL: plain }, stdio: 'pipe' });
    await makeSchema(url); await migrate(url);
    const db = openDatabase({ url, log: () => {} }); cleanup(() => db.close());
    const [who] = await sql<{ id: string }>(url, "with a as (insert into accounts (username, username_key, password_hash) values ('cache', 'cache', 'x') returning id) insert into characters (account_id, name, name_key, class_id, zone) select id, 'Orla', 'orla', 'ranger', 'continent' from a returning id"), week = weekOf(Date.now()), war = newWar(FRONT_PLAN, 5);
    const gone = '00000000-0000-4000-8000-000000000000', write = (w: number): Promise<void> => db.tx((q) => writeFront(q, { ...changeOf(war, null, []), caches: [{ character: who!.id, place: 'w_cache', week: w }, { character: gone, place: 'w_cache', week: w }] }));
    await write(week - 1); await write(week); const saved = (await db.tx((q) => readFront(q, () => {})))!;
    expect(saved.caches).toEqual([{ character: who!.id, place: 'w_cache', week }]);
  }, 120_000);
});
