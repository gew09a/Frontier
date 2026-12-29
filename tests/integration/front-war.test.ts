import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createBot } from '../bots/client.ts';
import { cleanup, createDatabase, ready, spawnServer, sql, until } from './support.ts';
import { FRONT_PLAN, idsOf, settleFrontline, type WireNode, type WireTrouble } from '@frontier/shared/frontline';

const ALL = idsOf(FRONT_PLAN).length;

/** The war for the Far Shore outlives the server: who has what, wagons on the road, and what has happened. */
// The bot walks about in this process, so it has to be told which land it is on: else it would plant all of the Aldermark first, a quarter of a minute in which it hears nothing. The first server is still that one.
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const both = { WORLD: '', SECOND_WORLD: '1', START_ZONE: 'sandbox', DEV_COMMANDS: '1' };
beforeAll(async () => { (await import('../../packages/server/src/world/land.ts')).installRealLand(); settleFrontline(); });
describe('the war for the Far Shore', () => {
  it('is as it was when the server comes back', async () => {
    const db = await createDatabase('frontwar'), a = spawnServer({ DATABASE_URL: db, ...both }), { http, api } = await ready(a), door = `${http}/frontline`;
    await until('the second world to answer', () => fetch(`${door}/api/config`).then((r) => r.status === 200, () => false), 90_000);
    const { token } = await api.register('frontwar'), made = await (await fetch(`${door}/api/characters`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Orla', classId: 'warrior' }) })).json() as { character: { id: string } };
    const join = async (base: string): Promise<{ bot: Awaited<ReturnType<typeof createBot>>; node(id: string): WireNode | undefined; known(): number; roads(): string[] }> => {
      const bot = await createBot({ url: `${base.replace('http', 'ws')}/frontline/ws`, token, characterId: made.character.id, joinTimeoutMs: 30_000 });
      cleanup(() => bot.close());
      const nodes = (): Map<string, WireNode> => { const all = new Map<string, WireNode>(); for (const m of bot.messages) if (m.t === 'front') for (const n of m.nodes) all.set(n.id, n); return all; };
      return { bot, node: (id) => nodes().get(id), known: () => nodes().size, roads: () => bot.messages.filter((m) => m.t === 'convoys').at(-1)?.list.map((c) => c.kind) ?? [] };
    };
    const one = await join(http);
    await until('all of them', () => one.known() === ALL);
    expect(one.node('shore.0')!.phase).toBe('front'); expect(one.node('shore.1')!.phase).toBe('enemy');
    one.bot.send({ t: 'dev', cmd: { k: 'node', do: 'phase', to: 'front', id: 'shore.1' } });
    one.bot.send({ t: 'dev', cmd: { k: 'war', do: 'attack', id: 'shore.1', n: 7 } });
    await until('them to march', () => one.node('shore.1')!.phase === 'front' && one.roads().includes('warband'));
    await until('it to be written down', async () => (await sql(db, "select state ->> 'phase' as phase from frontline.front_nodes where id = 'shore.1'"))[0]?.phase === 'front' && (await sql(db, 'select id from frontline.front_convoys')).length === 1, 30_000);
    expect((await sql(db, "select text from frontline.front_history where kind = 'front'")).length).toBe(1);
    // Trouble behind the lines is written down with it.
    const ills = (m: readonly { t: string }[]): readonly WireTrouble[] => (m.filter((o) => o.t === 'trouble').at(-1) as { list?: WireTrouble[] } | undefined)?.list ?? [];
    one.bot.send({ t: 'dev', cmd: { k: 'trouble', do: 'open', id: 'rift', n: 1 } });
    await until('a tear to be there', () => ills(one.bot.messages).length === 1);
    await until('the tear to be written down', async () => (await sql(db, "select jsonb_array_length(state -> 'list') as n from frontline.front_trouble"))[0]?.n === 1, 30_000);
    // Somebody has been asked for something, and has said yes.
    const log = (m: readonly { t: string }[]): string => JSON.stringify((m.filter((o) => o.t === 'tales').at(-1) as { log?: { id: string }[] } | undefined)?.log?.map((o) => o.id) ?? []);
    one.bot.send({ t: 'dev', cmd: { k: 'tale', id: 'tale:shore:muster', state: 'active' } });
    await until('the quest to be in the log', () => log(one.bot.messages).includes('tale:shore:muster'));
    await one.bot.close();
    a.process.kill('SIGTERM'); expect((await a.exited).code).toBe(0);
    const b = await ready(spawnServer({ DATABASE_URL: db, ...both }));
    await until('the second world to answer again', () => fetch(`${b.http}/frontline/api/config`).then((r) => r.status === 200, () => false), 90_000);
    const two = await join(b.http);
    await until('all of them again', () => two.known() === ALL);
    expect(two.node('shore.1')).toMatchObject({ phase: 'front', gro: 1 }); expect(two.roads()).toContain('warband');
    await until('the tear to be there still', () => ills(two.bot.messages).length === 1); expect(ills(two.bot.messages)[0]).toMatchObject({ kind: 'rift', stage: 1 });
    await until('the quest to be there still', () => log(two.bot.messages).includes('tale:shore:muster'));
    expect((await sql(db, "select count(*)::int as n from frontline.quarantine"))[0]!.n).toBe(0);
  }, 240_000);
});
