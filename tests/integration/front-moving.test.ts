import { describe, expect, it } from 'vitest';
import type { OutpostServerMsg, WireOutpost } from '@frontier/shared/frontline';
import { createBot } from '../bots/client.ts';
import { cleanup, createDatabase, ready, sleep, spawnServer, sql, until } from './support.ts';

/** The front that moves (FRONT=1) outlives the process, also one that is shot; and on another land it begins anew. */
const ENV = { WORLD: '', SECOND_WORLD: '1', START_ZONE: 'sandbox', DEV_COMMANDS: '1', FRONT: '1' };
describe('the front that moves', () => {
  it('kill -9: whose every outpost is, what stands there and who is on the road are as they were; and with another net it begins anew', async () => {
    const db = await createDatabase('frontmoving'); let token = '', hero = '';
    const server = async () => {
      const s = spawnServer({ DATABASE_URL: db, ...ENV }), { http, api } = await ready(s), door = `${http}/frontline`; await until('the second world to answer', () => fetch(`${door}/api/config`).then((r) => r.status === 200, () => false), 90_000);
      if (!token) { token = (await api.register('frontmoving')).token; hero = ((await (await fetch(`${door}/api/characters`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Orla', classId: 'warrior' }) })).json()) as { character: { id: string } }).character.id; }
      const bot = await createBot({ url: `${door.replace('http', 'ws')}/ws`, token, characterId: hero, joinTimeoutMs: 30_000 }); cleanup(() => bot.close());
      const posts = (): Map<string, WireOutpost> => { let all = new Map<string, WireOutpost>(); for (const m of bot.messages as readonly { t: string }[]) if (m.t === 'outposts') { const q = m as OutpostServerMsg; if (q.full) all = new Map(); for (const w of q.list) all.set(w.id, w); } return all; };
      await until('the front', () => posts().size > 0, 30_000); return { s, bot, posts };
    };
    const saved = (): Promise<{ id: string; by: string | null; men: number; built: number }[]> => sql(db, "select id, state ->> 'by' as by, (state ->> 'men')::float8 as men, (state ->> 'built')::float8 as built from frontline.front_outposts order by id");
    const one = await server(); one.bot.send({ t: 'dev', cmd: { k: 'god', on: true } }); await until('the first morning to be written down', async () => (await saved()).length > 100, 30_000);
    // Far from where anybody begins: that it is ours, and a camp, nobody can have worked out anew.
    const said = (): string => (one.bot.messages as readonly { t: string; text?: string }[]).filter((q) => q.t === 'notice').at(-1)?.text ?? '';
    one.bot.send({ t: 'dev', cmd: { k: 'post', do: 'goto', n: 12 } }); await until('the way there', () => /\(o\d+, /.test(said()), 20_000); const mine = /\((o\d+), /.exec(said())![1]!;
    await until('him to be there', async () => { one.bot.send({ t: 'dev', cmd: { k: 'post', do: 'list' } }); await sleep(400); return said().includes(`(${mine}, 6`); }, 30_000);
    one.bot.send({ t: 'dev', cmd: { k: 'post', do: 'ours' } }); one.bot.send({ t: 'dev', cmd: { k: 'post', do: 'grow' } }); await until('it to be ours', () => { const w = one.posts().get(mine as WireOutpost['id']); return w?.by === 'ours' && w.lvl >= 12; }, 20_000);
    await until('it to be written down', async () => (await saved()).some((r) => r.id === mine && r.by === 'ours' && r.built >= 3), 20_000);
    one.s.process.kill('SIGKILL'); expect((await one.s.exited).signal).toBe('SIGKILL'); const was = await saved(), bands = (await sql(db, "select state -> 'bands' as bands, net from frontline.front_net"))[0] as { bands: { id: number }[]; net: string };
    const two = await server(), now = two.posts(); expect(now.get(mine as WireOutpost['id'])).toMatchObject({ by: 'ours' }); expect(now.get(mine as WireOutpost['id'])!.lvl).toBeGreaterThanOrEqual(12);
    // Whoever had men has them still; nobody has begun at the beginning.
    for (const r of was) { const w = now.get(r.id); if (r.by === 'ours') expect([r.id, w?.by]).toEqual([r.id, 'ours']); if (r.by === 'theirs' && r.men >= 2) expect([r.id, w?.by, Math.abs((w?.men ?? 0) - r.men) <= 3]).toEqual([r.id, 'theirs', true]); }
    expect((await sql(db, "select state -> 'bands' as bands from frontline.front_net"))[0]!.bands.length + 6).toBeGreaterThanOrEqual(bands.bands.length);
    two.s.process.kill('SIGKILL'); await two.s.exited; await sql(db, "update frontline.front_net set net = 'another land'");
    const three = await server(); expect(three.posts().get(mine as WireOutpost['id'])?.by).not.toBe('ours'); await until('the new one to be written down', async () => (await sql(db, 'select net from frontline.front_net'))[0]!.net === bands.net, 20_000); expect((await saved()).length).toBe(was.length);
    expect((await sql(db, 'select count(*)::int as n from frontline.quarantine'))[0]!.n).toBe(0);
  }, 300_000);
});
