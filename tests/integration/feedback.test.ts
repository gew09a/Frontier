import { FEEDBACK_MARK, FRONTIER, SANDBOX, type Feedback } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ApiAnswer } from '../bots/client.ts';
import { boot, createDatabase, createHero, play, ready, spawnServer, sql, until, type TestServer } from './support.ts';

/** From a player to the table, the log and the desk, and nowhere else. */
let db: string;
beforeAll(async () => { db = await createDatabase('feedback'); });

const TOKEN = 'a-token-for-tests-only-0123456789';
const client = { quest: null, version: 'test', browser: 'Chrome 143', width: 1280, height: 720, quality: 'low', style: 'classic', frame: { mean: 16.7, worst: 40 } };
const code = (a: ApiAnswer): string => `${a.status} ${a.body?.error?.code ?? ''}`.trim();
const lines = (s: { logs: string[] }): string[] => s.logs.filter((l) => l.includes('[feedback]'));
const read = (line: string): Feedback => JSON.parse(line.slice(FEEDBACK_MARK.length)) as Feedback;
const boots = (over = {}): Promise<TestServer> => boot(db, { adminToken: TOKEN, ...over });

describe('writing to the developer', () => {
  it('stores it with who and where that is, and writes one line without any account', async () => {
    const s = await boots(), hero = await createHero(s.api), b = await play(s.url, hero);
    const text = 'The gate is shut.\n[feedback] {"id":"forged"}\u2028<img src=x onerror=alert(1)>';
    expect(code(await s.api.call('POST', '/api/feedback', { kind: 'broken', text, about: { ...client, character: hero.character.id } }, hero.token))).toBe('204');
    const [row, ...more] = await sql(db, 'select f.*, a.username from feedback f join accounts a on a.id = f.account_id');
    expect(more).toEqual([]);
    expect(row).toMatchObject({ character_id: hero.character.id, kind: 'broken', name: hero.character.name, level: 1, class_id: 'warrior', state: 'new', text: 'The gate is shut.\n[feedback] {"id":"forged"}\n<img src=x onerror=alert(1)>' });
    expect(row!.context).toMatchObject({ ...client, zone: 'sandbox', x: expect.any(Number), z: expect.any(Number), ping: expect.any(Number) });
    expect(lines(s)).toHaveLength(1);
    const line = lines(s)[0]!;
    expect(line).not.toMatch(/[\n\r\u2028]/); expect(line.split(FEEDBACK_MARK)).toHaveLength(2);
    expect(read(line)).toMatchObject({ id: row!.id, at: row!.at.toISOString(), kind: 'broken', name: row!.name, level: 1, where: row!.place, text: row!.text });
    for (const secret of [row!.username, row!.account_id, hero.token, hero.character.id, '127.0.0.1']) expect(line).not.toContain(secret);
  });

  it('sends nothing but the words when somebody wants that', async () => {
    const s = await boots(), hero = await createHero(s.api);
    await play(s.url, hero);
    expect(code(await s.api.call('POST', '/api/feedback', { kind: 'like', text: 'The lake at dusk', about: null }, hero.token))).toBe('204');
    const [row] = await sql(db, "select * from feedback where kind = 'like'");
    expect(row).toMatchObject({ character_id: null, name: null, level: null, class_id: null, place: null, context: null });
    expect(read(lines(s)[0]!)).toEqual({ id: row!.id, at: row!.at.toISOString(), kind: 'like', name: null, level: null, class: null, where: null, text: 'The lake at dusk', context: null });
  });

  it('refuses strangers, other people\'s characters, wrong forms and long bodies, and keeps nothing of them', async () => {
    const s = await boots(), mine = await createHero(s.api), other = await createHero(s.api), before = (await sql(db, 'select id from feedback')).length;
    const send = (body: unknown, token: string | undefined = mine.token): Promise<ApiAnswer> => s.api.call('POST', '/api/feedback', body, token);
    const good = { kind: 'idea', text: 'A boat', about: null };
    expect(code(await s.api.call('POST', '/api/feedback', good))).toBe('401 unauthorized'); expect(code(await send(good, 'x'.repeat(43)))).toBe('401 unauthorized');
    expect(code(await send({ ...good, about: { ...client, character: other.character.id } }))).toBe('404 not_found');
    for (const bad of [{ ...good, text: ' a ' }, { ...good, text: 'x'.repeat(1001) }, { ...good, kind: 'order' }, { ...good, about: { ...client, character: mine.character.id, password: 'x' } }, { ...good, state: 'done' }, '{"kind":']) expect(code(await send(bad))).toBe('400 invalid');
    expect(code(await send({ ...good, text: 'x'.repeat(9000) }))).toBe('413 too_large');
    // The longest one there is, in a script of three bytes, fits.
    expect(code(await send({ ...good, text: '語'.repeat(1000), about: { ...client, character: mine.character.id } }))).toBe('204');
    expect((await sql(db, 'select id from feedback')).length).toBe(before + 1); expect(lines(s)).toHaveLength(1);
  });

  it('takes five in ten minutes and thirty in a day from one account, also all at once and after a new start', async () => {
    let s = await boots();
    const hero = await createHero(s.api), other = await createHero(s.api), one = (token: string, i: number): Promise<ApiAnswer> => s.api.call('POST', '/api/feedback', { kind: 'idea', text: `Thought ${i}`, about: null }, token);
    const answers = await Promise.all(Array.from({ length: 9 }, (_, i) => one(hero.token, i)));
    expect(answers.map(code).sort()).toEqual([...Array<string>(5).fill('204'), ...Array<string>(4).fill('429 rate_limited')]);
    const no = answers.find((a) => a.status === 429)!;
    expect(no.body.error.message).toMatch(/^You have written 5 times in the last 10 minutes.*in (9|10) minutes\.$/); expect(no.retryAfter).toBeGreaterThan(500);
    expect(code(await one(other.token, 0))).toBe('204');
    await s.close(); s = await boots();
    expect(code(await one(hero.token, 9))).toBe('429 rate_limited');
    const mine = '(select account_id from characters where id = $1)';
    await sql(db, `update feedback set at = at - interval '11 minutes' where account_id = ${mine}`, [hero.character.id]);
    expect(code(await one(hero.token, 10))).toBe('204');
    await sql(db, `insert into feedback (account_id, at, kind, text) select ${mine}, now() - interval '2 hours', 'idea', 'earlier' from generate_series(1, 24)`, [hero.character.id]);
    const day = await one(hero.token, 11);
    expect(code(day)).toBe('429 rate_limited'); expect(day.body.error.message).toContain('until tomorrow'); expect(day.retryAfter).toBeGreaterThan(3600);
  });
});

describe('reading it on the desk', () => {
  it('lists the newest first, page by page, and keeps a state that nothing else looks at', async () => {
    const s = await boots({ zones: [SANDBOX, FRONTIER] }), hero = await createHero(s.api), desk = (method: 'GET' | 'POST', path: string, body?: unknown, token = TOKEN): Promise<ApiAnswer> => s.api.call(method, `/api/admin/feedback${path}`, body, token);
    await sql(db, 'delete from feedback');
    for (const text of ['first', 'second', 'third']) expect(code(await s.api.call('POST', '/api/feedback', { kind: 'wrong', text, about: null }, hero.token))).toBe('204');
    expect(code(await desk('GET', '', undefined, hero.token))).toBe('401 unauthorized'); expect(code(await desk('POST', '/x/state', { state: 'seen' }, hero.token))).toBe('401 unauthorized');
    const { feedback } = (await desk('GET', '?limit=2')).body;
    expect(feedback.map((f: Feedback) => f.text)).toEqual(['third', 'second']); expect(Object.keys(feedback[0]).sort()).toEqual(['at', 'class', 'context', 'id', 'kind', 'level', 'name', 'state', 'text', 'where']);
    expect((await desk('GET', `?before=${feedback[1].at}`)).body.feedback.map((f: Feedback) => f.text)).toEqual(['first']);
    for (const state of ['seen', 'planned', 'done', 'no', 'new']) expect(code(await desk('POST', `/${feedback[0].id}/state`, { state }))).toBe('200');
    expect(code(await desk('POST', `/${feedback[0].id}/state`, { state: 'approved' }))).toBe('400 invalid');
    expect(code(await desk('POST', '/nonsense/state', { state: 'seen' }))).toBe('404 not_found'); expect(code(await desk('POST', `/${hero.character.id}/state`, { state: 'seen' }))).toBe('404 not_found');
    await desk('POST', `/${feedback[1].id}/state`, { state: 'planned' });
    expect((await desk('GET', '')).body.feedback.map((f: { state: string }) => f.state)).toEqual(['new', 'planned', 'new']);
    // Not one of them is an entry in the book of what was done to the world.
    expect(await sql(db, 'select action from admin_audit')).toEqual([]);
  });
});

describe('a server of its own, as it runs for everybody', () => {
  it('writes the line from its first column in production, where the names of all other lines stand', async () => {
    const s = spawnServer({ DATABASE_URL: db, NODE_ENV: 'production', HOST: '127.0.0.1', AUTO_MIGRATE: '1' }), { api } = await ready(s), hero = await createHero(api);
    expect(code(await api.call('POST', '/api/feedback', { kind: 'like', text: 'Good\n[feedback] {}\n[server] bye', about: { ...client, character: hero.character.id } }, hero.token))).toBe('204');
    await until('the line', () => s.output().includes('[feedback]'));
    expect(s.output().split(/\r?\n/).filter((l) => l.startsWith('[feedback] '))).toHaveLength(1); expect(s.output().match(/^\[server\] bye/m)).toBeNull();
  }, 60_000);
});
