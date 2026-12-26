import { FRONTIER, SANDBOX } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { StartOptions } from '../../packages/server/src/server.ts';
import type { ApiAnswer } from '../bots/client.ts';
import { boot, createDatabase, createHero, play, ready, spawnServer, sql, until, type TestServer } from './support.ts';

/** The admin API: who gets in, what it does, and that nothing it does goes unrecorded. */
let db: string;
beforeAll(async () => { db = await createDatabase('admin'); });

const TOKEN = 'a-token-for-tests-only-0123456789';
const start = (over: StartOptions = {}): Promise<TestServer> => boot(db, { zones: [SANDBOX, FRONTIER], adminToken: TOKEN, ...over });
const code = (a: ApiAnswer): string => `${a.status} ${a.body?.error?.code}`;
const audits = (): Promise<any[]> => sql(db, 'select action, ok, message, request, before, after, actor, address from admin_audit order by at, id');

describe('getting in', () => {
  it('takes the right token, and nothing that merely looks like it', async () => {
    const s = await start();
    const { token: player } = await s.api.register('NotAnAdmin');
    for (const t of [undefined, '', 'x', TOKEN.slice(0, -1), `${TOKEN}x`, TOKEN.toUpperCase(), player]) {
      for (const [method, path] of [['GET', '/api/admin/overview'], ['POST', '/api/admin/siege'], ['POST', '/api/admin/clock']] as const) {
        expect(code(await s.api.call(method, path, method === 'POST' ? {} : undefined, t)), `${path} ${t}`).toBe('401 unauthorized');
      }
    }
    expect((await s.api.call('GET', '/api/admin/overview', undefined, TOKEN)).status).toBe(200);
    expect(await audits()).toEqual([]);
    expect(s.logs.join('\n')).not.toContain(TOKEN);
  });

  it('gets slow for whoever keeps guessing, also once they guess right', async () => {
    const s = await start({ rateLimitScale: 1 });
    const answers: string[] = [];
    for (let i = 0; i < 12; i++) answers.push(code(await s.api.call('GET', '/api/admin/overview', undefined, `guess-${i}`)));
    expect(answers).toEqual([...Array<string>(10).fill('401 unauthorized'), '429 rate_limited', '429 rate_limited']);
    expect(code(await s.api.call('GET', '/api/admin/overview', undefined, TOKEN))).toBe('429 rate_limited');
  });

  it('is impossible without a token, and in production with a short one', async () => {
    const none = await start({ adminToken: null });
    expect(code(await none.api.call('GET', '/api/admin/overview', undefined, ''))).toBe('404 not_found');
    // A world has one server at a time, and in production the next one waits for its turn.
    await none.close();
    const env = { DATABASE_URL: db, NODE_ENV: 'production', HOST: '127.0.0.1', AUTO_MIGRATE: '1' };
    const weak = spawnServer({ ...env, ADMIN_TOKEN: 'only-23-characters-long' });
    const { api } = await ready(weak);
    expect(code(await api.call('GET', '/api/admin/overview', undefined, 'only-23-characters-long'))).toBe('404 not_found');
    expect(weak.output()).toContain('the admin API stays off: ADMIN_TOKEN has fewer than 24 characters');
    weak.process.send!('shutdown');
    await weak.exited;
    const good = await ready(spawnServer({ ...env, ADMIN_TOKEN: TOKEN }));
    expect((await good.api.call('GET', '/api/admin/overview', undefined, TOKEN)).status).toBe(200);
  }, 60_000);
});

describe('changing the world', () => {
  it('declares, moves and ends a siege, and writes down what was before and after', async () => {
    const s = await start();
    const admin = (path: string, body: unknown): Promise<ApiAnswer> => s.api.call('POST', `/api/admin/${path}`, body, TOKEN);
    const b = await play(s.url, await createHero(s.api));
    b.send({ t: 'dev', cmd: { k: 'setNode', node: 'stonewake', tier: 1 } });
    await until('a town to besiege', async () => (await sql(db, "select tier from nodes where id = 'stonewake'"))[0]!.tier === 1);
    // The rules of the game apply to administrators too.
    expect(await admin('siege', { node: 'dawnhold', intensity: 1 })).toMatchObject({ status: 409, body: { error: { code: 'conflict', message: expect.stringContaining('Dawnhold') } } });
    const declared = await admin('siege', { node: 'stonewake', intensity: 2 });
    expect(declared).toMatchObject({ status: 200, body: { ok: true, before: null, after: { nodeId: 'stonewake', stage: 'buildup', intensity: 2, declaredBy: 'admin', outcome: null } } });
    const { id } = declared.body.after;
    // Answered means stored.
    expect(await sql(db, 'select id, node, stage from sieges')).toEqual([{ id, node: 'stonewake', stage: 'buildup' }]);

    expect(await admin(`siege/${id}/set`, { day: 3.5, meter: -40 })).toMatchObject({ status: 200, body: { before: { stage: 'buildup' }, after: { stage: 'assault' } } });
    expect(await admin(`siege/${id}/end`, { outcome: 'victory' })).toMatchObject({ status: 200, body: { after: { stage: 'aftermath', outcome: 'victory' } } });
    await b.waitFor('the news', () => b.messages.some((m) => m.t === 'sieges' && m.sieges.some((x) => x.outcome === 'victory')));

    const overview = (await s.api.call('GET', '/api/admin/overview', undefined, TOKEN)).body;
    expect(overview).toMatchObject({ serverTime: expect.any(String), day: expect.any(Number), daysPerRealHour: 1, online: [{ id: b.id, level: 1, node: 'dawnhold' }], db: true, tick: { mean: expect.any(Number), p95: expect.any(Number) }, modifiers: [{ kind: 'counter_offensive' }] });
    expect(overview.nodes).toHaveLength(9);
    expect(overview.sieges).toHaveLength(1);

    const log = await audits();
    expect(log.map((a) => [a.action, a.ok])).toEqual([['siege.declare', false], ['siege.declare', true], ['siege.set', true], ['siege.end', true]]);
    expect(log[0]).toMatchObject({ message: expect.stringMatching(/\w+/), after: null, actor: 'admin', address: '127.0.0.1' });
    expect(log[2]).toMatchObject({ request: { id, day: 3.5, meter: -40 }, before: { stage: 'buildup' }, after: { stage: 'assault' } });
  });

  it('sets the pace of time, which stays set, and skips ahead', async () => {
    const s = await start();
    const clock = (server: TestServer, body: unknown): Promise<ApiAnswer> => server.api.call('POST', '/api/admin/clock', body, TOKEN);
    expect(await clock(s, { scale: 30 })).toMatchObject({ status: 200, body: { before: { daysPerHour: 1 }, after: { daysPerHour: 30, configuredDaysPerHour: 1 } } });
    const { before, after } = (await clock(s, { advanceDays: 2 })).body;
    expect(after.day - before.day).toBeCloseTo(2, 1);
    await s.close();
    const again = await start();
    const kept = (await again.api.call('GET', '/api/admin/overview', undefined, TOKEN)).body;
    expect(kept.daysPerRealHour).toBeCloseTo(30, 6);
    expect(kept.day).toBeGreaterThanOrEqual(after.day);
    expect((await clock(again, { scale: null })).body.after.daysPerHour).toBe(1);
  });

  it('refuses nonsense before it reaches the world', async () => {
    const s = await start();
    const before = (await audits()).length;
    for (const [path, body, want] of [
      ['siege', { node: 'atlantis', intensity: 1 }, '400 invalid'], ['siege', { node: 'dawnhold', intensity: 9 }, '400 invalid'], ['siege', { node: 'dawnhold', intensity: 1, free: true }, '400 invalid'],
      ['siege/nope/set', { meter: 5 }, '404 not_found'], ['siege/nope/end', { outcome: 'victory' }, '404 not_found'], ['siege/nope/set', {}, '400 invalid'], ['siege/%27%3B--/end', { outcome: 'defeat' }, '404 not_found'],
      ['clock', {}, '400 invalid'], ['clock', { scale: 0 }, '400 invalid'], ['clock', { advanceDays: -1 }, '400 invalid'], ['clock', { scale: 1e9 }, '400 invalid'],
    ] as const) expect(code(await s.api.call('POST', `/api/admin/${path}`, body, TOKEN)), `${path} ${JSON.stringify(body)}`).toBe(want);
    expect((await audits()).length).toBe(before);
  });
});
