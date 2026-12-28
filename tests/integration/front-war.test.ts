import { describe, expect, it } from 'vitest';
import type { WireNode } from '@frontier/shared/frontline';
import { createBot } from '../bots/client.ts';
import { cleanup, createDatabase, ready, spawnServer, sql, until } from './support.ts';

/** The war for the Far Shore outlives the server: who has what, wagons on the road, and what has happened. */
const both = { SECOND_WORLD: '1', START_ZONE: 'sandbox', DEV_COMMANDS: '1' };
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
    await until('the nine of them', () => one.known() === 9);
    expect(one.node('n0')!.phase).toBe('front'); expect(one.node('n1')!.phase).toBe('enemy');
    one.bot.send({ t: 'dev', cmd: { k: 'node', do: 'phase', to: 'front', id: 'n1' } });
    one.bot.send({ t: 'dev', cmd: { k: 'war', do: 'attack', id: 'n1', n: 7 } });
    await until('them to march', () => one.node('n1')!.phase === 'front' && one.roads().includes('warband'));
    await until('it to be written down', async () => (await sql(db, "select state ->> 'phase' as phase from frontline.front_nodes where id = 'n1'"))[0]?.phase === 'front' && (await sql(db, 'select id from frontline.front_convoys')).length === 1, 30_000);
    expect((await sql(db, "select text from frontline.front_history where kind = 'front'")).length).toBe(1);
    // Somebody has been asked for something, and has said yes.
    const log = (m: readonly { t: string }[]): string => JSON.stringify((m.filter((o) => o.t === 'tales').at(-1) as { log?: { id: string }[] } | undefined)?.log?.map((o) => o.id) ?? []);
    one.bot.send({ t: 'dev', cmd: { k: 'teleport', x: -1359.6, z: 356.6 } });
    const merrow = () => [...one.bot.entities.values()].find((e) => e.meta?.who === 'front:captain');
    await until('Captain Merrow to be there', () => merrow() !== undefined && Math.hypot(one.bot.me.x + 1359.6, one.bot.me.z - 356.6) < 2, 30_000);
    one.bot.send({ t: 'interact', id: merrow()!.id }); one.bot.send({ t: 'quest', action: 'accept', questId: 'tale:shore:muster' });
    await until('the quest to be in the log', () => log(one.bot.messages).includes('tale:shore:muster'));
    await one.bot.close();
    a.process.kill('SIGTERM'); expect((await a.exited).code).toBe(0);
    const b = await ready(spawnServer({ DATABASE_URL: db, ...both }));
    await until('the second world to answer again', () => fetch(`${b.http}/frontline/api/config`).then((r) => r.status === 200, () => false), 90_000);
    const two = await join(b.http);
    await until('the nine of them again', () => two.known() === 9);
    expect(two.node('n1')).toMatchObject({ phase: 'front', gro: 1 }); expect(two.roads()).toContain('warband');
    await until('the quest to be there still', () => log(two.bot.messages).includes('tale:shore:muster'));
    expect((await sql(db, "select count(*)::int as n from frontline.quarantine"))[0]!.n).toBe(0);
  }, 240_000);
});
