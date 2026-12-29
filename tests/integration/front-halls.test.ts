import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createBot } from '../bots/client.ts';
import { cleanup, createDatabase, ready, spawnServer, sql, until } from './support.ts';
import { HALLS, settleFrontline, type WireHall } from '@frontier/shared/frontline';

/** How it stands with the halls outlives the server, and so does who has been about; and whoever leaves the game inside one stands before its door the next day. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const both = { WORLD: '', SECOND_WORLD: '1', START_ZONE: 'sandbox', DEV_COMMANDS: '1' };
beforeAll(async () => { (await import('../../packages/server/src/world/land.ts')).installRealLand(); settleFrontline(); });
describe('the halls', () => {
  it('are as they were when the server comes back', async () => {
    const db = await createDatabase('fronthalls'), a = spawnServer({ DATABASE_URL: db, ...both }), { http, api } = await ready(a), door = `${http}/frontline`, d = HALLS[0]!;
    await until('the second world to answer', () => fetch(`${door}/api/config`).then((r) => r.status === 200, () => false), 90_000);
    const { token } = await api.register('fronthalls'), made = await (await fetch(`${door}/api/characters`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Orla', classId: 'warrior' }) })).json() as { character: { id: string } };
    const join = async (base: string) => { const bot = await createBot({ url: `${base.replace('http', 'ws')}/frontline/ws`, token, characterId: made.character.id, joinTimeoutMs: 30_000 }); cleanup(() => bot.close()); return { bot, hall: (): WireHall | undefined => (bot.messages.filter((m) => m.t === 'halls').at(-1) as { list: WireHall[] } | undefined)?.list.find((h) => h.id === d.id), inside: (): boolean => { const m = bot.messages.filter((o) => o.t === 'dungeon').at(-1) as { state: unknown } | undefined; return !!m?.state; } }; };
    const one = await join(http);
    await until('the halls to be told', () => one.hall() !== undefined); expect(one.hall()).toMatchObject({ done: 0, of: 2 });
    one.bot.send({ t: 'dev', cmd: { k: 'hall', do: 'clear', id: d.id } });
    await until('a clear to count', () => one.hall()?.done === 1 && one.hall()!.cold !== undefined);
    await until('it to be written down', async () => (await sql(db, `select state -> '${d.id}' ->> 'done' as done from frontline.front_halls`))[0]?.done === '1', 30_000);
    await until('that he has been here', async () => (await sql(db, 'select day from frontline.front_about')).length === 1, 30_000);
    expect((await sql(db, "select text from frontline.front_history where kind = 'hall.cleared'")).length).toBe(1);
    one.bot.send({ t: 'dev', cmd: { k: 'hall', do: 'in', id: d.id } }); await until('him to be inside', () => one.inside());
    await one.bot.close();
    a.process.kill('SIGTERM'); expect((await a.exited).code).toBe(0);
    const at = (await sql(db, `select x, z from frontline.characters where id = '${made.character.id}'`))[0] as { x: number; z: number }; expect(Math.hypot(at.x - d.at.x, at.z - d.at.z)).toBeLessThan(12);
    const b = await ready(spawnServer({ DATABASE_URL: db, ...both }));
    await until('the second world to answer again', () => fetch(`${b.http}/frontline/api/config`).then((r) => r.status === 200, () => false), 90_000);
    const two = await join(b.http);
    await until('the halls to be told again', () => two.hall() !== undefined); expect(two.hall()).toMatchObject({ done: 1, of: 2 }); expect(two.hall()!.cold).toBeGreaterThan(2 * 3_600_000);
    // Not the same one again: it counts for others only.
    two.bot.send({ t: 'dev', cmd: { k: 'hall', do: 'clear', id: d.id } }); await until('it to be broken', () => two.hall()?.broken === true);
    await until('that to be written down', async () => (await sql(db, `select state -> '${d.id}' ->> 'brokenAt' as at from frontline.front_halls`))[0]?.at != null, 30_000);
    expect((await sql(db, 'select count(*)::int as n from frontline.quarantine'))[0]!.n).toBe(0);
  }, 240_000);
});
