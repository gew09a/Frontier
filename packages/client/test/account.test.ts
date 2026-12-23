import { describe, expect, it } from 'vitest';
import { emptyGear, type InventoryState, type ItemInstance } from '@frontier/shared';
import { ApiError, createAccountApi, type Character } from '../src/game/account/api.ts';
import { createSessionStore } from '../src/game/account/store.ts';
import { explain, isCharacterName, isUsername, lastPlayed, preselect, sameName } from '../src/game/account/text.ts';
import { whereIs } from '../src/ui/logic/loot.ts';

interface Sent { url: string; init: RequestInit }
function fakeServer(answer: () => Response | Promise<Response>) {
  const sent: Sent[] = [];
  return { sent, api: createAccountApi((url, init) => { sent.push({ url, init }); return Promise.resolve(answer()); }) };
}
const json = (status: number, body: unknown) => () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const codeOf = (p: Promise<unknown>) => p.then(() => 'ok', (e: unknown) => (e as ApiError).code);

describe('account API', () => {
  it('sends the token as a header and never in the address', async () => {
    const s = fakeServer(json(200, { characters: [], max: 6 }));
    await s.api.characters('secret');
    expect(s.sent[0]!.url).toBe('/api/characters');
    expect(s.sent[0]!.init.headers).toMatchObject({ authorization: 'Bearer secret' });
  });
  it('sends credentials in the body only', async () => {
    const s = fakeServer(json(200, { token: 't', account: { id: '1', username: 'u' } }));
    await s.api.login('u', 'p&?');
    expect(s.sent[0]!.url).toBe('/api/auth/login');
    expect(JSON.parse(String(s.sent[0]!.init.body))).toEqual({ username: 'u', password: 'p&?' });
  });
  it('passes the server\'s own error codes on', async () => {
    expect(await codeOf(fakeServer(json(409, { error: { code: 'name_taken', message: 'x' } })).api.create('t', 'A', 'mage'))).toBe('name_taken');
    expect(await codeOf(fakeServer(json(429, { error: { code: 'rate_limited', message: 'x' } })).api.login('u', 'p'))).toBe('rate_limited');
  });
  it('calls everything that is not a proper answer unavailable', async () => {
    expect(await codeOf(fakeServer(() => { throw new TypeError('refused'); }).api.config())).toBe('unavailable');
    expect(await codeOf(fakeServer(() => new Response('<h1>Bad Gateway</h1>', { status: 502 })).api.config())).toBe('unavailable');
    expect(await codeOf(fakeServer(() => new Response('<html>', { status: 200 })).api.config())).toBe('unavailable');
    expect(await codeOf(fakeServer(json(500, { error: 'internal' })).api.config())).toBe('unavailable');
  });
  it('understands an empty 204 and escapes ids', async () => {
    const s = fakeServer(() => new Response(null, { status: 204 }));
    await s.api.remove('t', 'a/b', 'Rowan');
    expect(s.sent[0]!.url).toBe('/api/characters/a%2Fb');
  });
  it('leaves out characters of a class this build does not know', async () => {
    const r = await fakeServer(json(200, { characters: [{ id: '1', classId: 'bard' }, { id: '2', classId: 'mage' }], max: 6 })).api.characters('t');
    expect(r.characters.map((c) => c.id)).toEqual(['2']);
  });
});

describe('remembered login', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
  };
  it('survives a reload and is gone after logging out', () => {
    const disk = memory();
    createSessionStore(() => disk).save({ token: 'a', username: 'u' });
    const next = createSessionStore(() => disk);
    expect(next.load()).toEqual({ token: 'a', username: 'u' });
    next.clear('a');
    expect(next.load()).toBeNull();
  });
  it('does not wipe a newer login from another tab', () => {
    const disk = memory();
    const one = createSessionStore(() => disk), two = createSessionStore(() => disk);
    one.save({ token: 'old', username: 'u' });
    two.save({ token: 'new', username: 'u' });
    one.clear('old');
    expect(one.load()?.token).toBe('new');
  });
  it('lasts for the visit when storage refuses, and ignores rubbish', () => {
    const s = createSessionStore(() => { throw new Error('denied'); });
    s.save({ token: 'a', username: 'u' });
    s.rememberCharacter('c1');
    expect([s.load()?.token, s.lastCharacter()]).toEqual(['a', 'c1']);
    const disk = memory();
    disk.setItem('frontier.session', '{oops');
    expect(createSessionStore(() => disk).load()).toBeNull();
  });
});

describe('account wording', () => {
  it('points at the field that has to change', () => {
    expect(explain(new ApiError('username_taken', ''), 'register', 'rowan')).toMatchObject({ field: 'username', text: expect.stringContaining('"rowan"') });
    expect(explain(new ApiError('bad_credentials', ''), 'login').field).toBe('password');
    expect(explain(new ApiError('name_taken', ''), 'create', 'Rowan').field).toBe('name');
    expect(explain(new TypeError('boom'), 'load').text).toMatch(/not answering/);
  });
  it('knows the server\'s naming rules', () => {
    expect(['Rowan', "Wren O'Dell", 'Émile'].every(isCharacterName)).toBe(true);
    expect(['R', '7up', '-x', 'Abcdefghijklmnopq'].some(isCharacterName)).toBe(false);
    expect(['abc', '7.of_nine-x'].every(isUsername)).toBe(true);
    expect(['ab', '.abc', 'with space', 'a'.repeat(33)].some(isUsername)).toBe(false);
  });
  it('does not quibble about case when a name is typed to confirm', () => {
    expect(sameName(" wren  o'dell ", "Wren O'Dell")).toBe(true);
    expect(sameName('Wren', "Wren O'Dell")).toBe(false);
    expect(sameName('', 'Rowan')).toBe(false);
  });
  it('says when a character was last played', () => {
    const now = Date.parse('2026-12-21T12:00:00Z'), ago = (min: number) => lastPlayed(new Date(now - min * 60_000).toISOString(), now);
    expect([ago(-1), ago(1), ago(5), ago(60), ago(60 * 23), ago(60 * 24), ago(60 * 24 * 9)]).toEqual(['Just now', 'Just now', '5 minutes ago', '1 hour ago', '23 hours ago', '1 day ago', '9 days ago']);
    expect(lastPlayed(null, now)).toBe('New');
  });
  it('has the right character ready', () => {
    const c = (id: string, lastPlayedAt: string | null) => ({ id, lastPlayedAt }) as Character;
    const list = [c('a', null), c('b', '2026-01-02T00:00:00Z'), c('c', '2026-01-01T00:00:00Z')];
    expect(preselect(list, 'c')?.id).toBe('c');
    expect(preselect(list, 'deleted')?.id).toBe('b');
    expect(preselect([c('a', null)], null)?.id).toBe('a');
    expect(preselect([], 'a')).toBeNull();
  });
});

describe('loot window', () => {
  const item = { uid: 'x', slot: 'mainhand' } as ItemInstance;
  const inv = (bag: ItemInstance[], weapon: ItemInstance | null): InventoryState => ({ bag, gear: { ...emptyGear(), mainhand: weapon }, total: {}, coins: 0, goods: {} });
  it('follows the item wherever it goes', () => {
    expect(whereIs('x', inv([], null), 'coming')).toBe('coming');
    expect(whereIs('x', inv([item], null), 'coming')).toBe('bag');
    expect(whereIs('x', inv([], item), 'bag')).toBe('worn');
    expect(whereIs('x', inv([item], null), 'worn')).toBe('bag');
    expect(whereIs('x', inv([], null), 'bag')).toBe('gone');
  });
});
