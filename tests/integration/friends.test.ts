import type { FriendCommand, ServerMsg, WireFriend } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { boot, createDatabase, createHero, freshName, play, sleep, sql, until, type Hero, type TestServer } from './support.ts';

/** Two and three accounts on a real database: who may ask whom, who hears of whom, and what nobody must be told. */
let db: string;
beforeAll(async () => { db = await createDatabase('friends'); });
const GRACE = 250;
const world = (over = {}): Promise<TestServer> => boot(db, { devCommands: true, friendGraceMs: GRACE, ...over });

type Told<T extends ServerMsg['t']> = Extract<ServerMsg, { t: T }>;
const all = <T extends ServerMsg['t']>(b: Bot, t: T): Told<T>[] => b.messages.filter((m): m is Told<T> => m.t === t);
const last = <T extends ServerMsg['t']>(b: Bot, t: T): Told<T> | undefined => all(b, t).at(-1);
const friendsOf = (b: Bot): readonly WireFriend[] => last(b, 'friends')?.friends ?? [];
const lines = (b: Bot): string[] => all(b, 'chat').filter((m) => m.ch === 'system').map((m) => m.text);
const words = (b: Bot): string[] => all(b, 'friendWord').map((m) => m.text);
const errors = (b: Bot): string[] => all(b, 'notice').filter((m) => m.kind === 'error').map((m) => m.text);
const ready = (b: Bot): Promise<void> => until('the first list', () => last(b, 'friends') !== undefined);

/** Sends a command and waits for its answer. */
async function does(b: Bot, cmd: FriendCommand): Promise<Told<'friendWord'>> {
  const n = all(b, 'friendWord').length;
  b.send({ t: 'friend', cmd });
  await until(`an answer to ${cmd.k}`, () => all(b, 'friendWord').length > n);
  return last(b, 'friendWord')!;
}
async function enters(s: TestServer, h: Hero): Promise<Bot> { const b = await play(s.url, h); await ready(b); return b; }
async function pair(s: TestServer): Promise<{ a: Hero; b: Hero; one: Bot; two: Bot }> {
  const a = await createHero(s.api), b = await createHero(s.api, 'mage'), one = await enters(s, a), two = await enters(s, b);
  return { a, b, one, two };
}
async function befriended(s: TestServer): Promise<{ a: Hero; b: Hero; one: Bot; two: Bot }> {
  const p = await pair(s);
  expect(await does(p.one, { k: 'ask', name: p.b.character.name.toUpperCase() })).toMatchObject({ ok: true });
  await until('the request', () => last(p.two, 'friends')!.asks.length === 1);
  expect(await does(p.two, { k: 'accept', who: last(p.two, 'friends')!.asks[0]!.who })).toMatchObject({ ok: true });
  await until('both lists', () => friendsOf(p.one).length === 1 && friendsOf(p.two).length === 1);
  return p;
}
const whispers = (b: Bot): string[] => all(b, 'whisper').map((m) => `${m.out ? 'to' : 'from'} ${m.name}: ${m.text}`);

describe('friends', () => {
  it('are asked, accept, and see each other: who, what, where', async () => {
    const s = await world(), { a, b, one, two } = await befriended(s);
    expect(friendsOf(one)[0]).toMatchObject({ name: b.character.name, classId: 'mage', level: 1, at: 'Proving Field', gone: null });
    expect(friendsOf(two)[0]).toMatchObject({ name: a.character.name, classId: 'warrior', at: 'Proving Field' });
    expect(last(two, 'friends')!.asks).toEqual([]);
    expect(last(one, 'friends')!.asked).toEqual([]);
    expect(lines(one)).toContain(`${b.character.name} is your friend now.`);
    expect(await does(one, { k: 'ask', name: b.character.name })).toMatchObject({ ok: false, text: `${b.character.name} is your friend already.` });
  });

  it('hear when the other comes and goes, but not of a line that was only lost for a moment', async () => {
    const s = await world(), { b, one, two } = await befriended(s), { name } = b.character;
    await two.close();
    const back = await enters(s, b);
    await sleep(GRACE * 2);
    expect(lines(one).filter((l) => l.includes(name))).toEqual([`${name} is your friend now.`]);
    await back.close();
    await until('the news', () => lines(one).includes(`${name} has gone.`));
    expect(friendsOf(one)[0]).toMatchObject({ name, at: null, gone: 0 });
    await enters(s, b);
    await until('the other news', () => lines(one).includes(`${name} has come on.`));
    expect(friendsOf(one)[0]).toMatchObject({ name, at: 'Proving Field', gone: null });
  });

  it('are friends with every character of the other, and see the one that is played', async () => {
    const s = await world(), { b, one, two } = await befriended(s), other = await s.api.create(b.token, freshName('Alt'), 'ranger');
    await two.close();
    await until('gone', () => friendsOf(one)[0]!.at === null);
    await enters(s, { token: b.token, character: other });
    await until('the other one', () => friendsOf(one)[0]!.name === other.name);
    expect(friendsOf(one)[0]).toMatchObject({ classId: 'ranger', at: 'Proving Field' });
    expect(lines(one)).toContain(`${other.name} has come on.`);
  });

  it('may refuse, and take back, without anybody being told', async () => {
    const s = await world(), { a, b, one, two } = await pair(s);
    await does(one, { k: 'ask', name: b.character.name });
    await until('the request', () => last(two, 'friends')!.asks.length === 1);
    expect(last(two, 'friends')!.asks[0]).toMatchObject({ name: a.character.name, classId: 'warrior', level: 1 });
    expect(await does(one, { k: 'ask', name: b.character.name })).toMatchObject({ ok: false });
    const said = words(one).length;
    await does(two, { k: 'refuse', who: last(two, 'friends')!.asks[0]!.who });
    await until('it is off the list', () => last(one, 'friends')!.asked.length === 0);
    expect(words(one)).toHaveLength(said);
    expect(friendsOf(one)).toEqual([]);
    await does(two, { k: 'ask', name: a.character.name });
    await does(two, { k: 'withdraw', who: last(two, 'friends')!.asked[0]!.who });
    await until('nothing is left', () => last(one, 'friends')!.asks.length === 0);
    expect((await sql(db, 'select 1 from friend_requests r join characters c on c.id = r.from_character where c.name = any($1)', [[a.character.name, b.character.name]]))).toHaveLength(0);
  });

  it('are friends at once when both ask in the same moment', async () => {
    const s = await world();
    for (let i = 0; i < 4; i++) {
      const { a, b, one, two } = await pair(s);
      await Promise.all([does(one, { k: 'ask', name: b.character.name }), does(two, { k: 'ask', name: a.character.name })]);
      await until('two friends', () => friendsOf(one).length === 1 && friendsOf(two).length === 1);
      expect([last(one, 'friends')!, last(two, 'friends')!].map((f) => f.asks.length + f.asked.length)).toEqual([0, 0]);
    }
  });

  it('are asked while they are away, and find the request when they come, also after the server has started again', async () => {
    let s = await world();
    const a = await createHero(s.api), b = await createHero(s.api, 'mage'), one = await enters(s, a);
    expect(await does(one, { k: 'ask', name: b.character.name })).toMatchObject({ ok: true });
    await s.close();
    s = await world();
    const two = await enters(s, b);
    expect(last(two, 'friends')!.asks.map((x) => x.name)).toEqual([a.character.name]);
    await does(two, { k: 'accept', who: last(two, 'friends')!.asks[0]!.who });
    expect(friendsOf(two)[0]).toMatchObject({ name: a.character.name, at: null });
    expect(friendsOf(two)[0]!.gone).toBeLessThan(60);
  });

  it('are not announced again when only the server has started anew', async () => {
    let s = await world();
    const { a, b } = await befriended(s);
    await s.close();
    s = await world();
    const one = await enters(s, a);
    await enters(s, b);
    await until('both are back', () => friendsOf(one)[0]?.at === 'Proving Field');
    expect(lines(one)).toEqual([]);
  });

  it('are taken off both lists', async () => {
    const s = await world(), { one, two } = await befriended(s);
    await does(one, { k: 'remove', who: friendsOf(one)[0]!.who });
    await until('both lists are empty', () => friendsOf(one).length === 0 && friendsOf(two).length === 0);
    expect(words(two).at(-1)).not.toMatch(/off/);
  });

  it('do not hear of a block, and reach nobody with it: no request, no whisper, no invitation', async () => {
    const s = await world(), { a, b, one, two } = await befriended(s), [x, y] = [a.character.name, b.character.name];
    expect(await does(one, { k: 'block', who: friendsOf(one)[0]!.who })).toMatchObject({ ok: true });
    await until('no friends any more', () => friendsOf(two).length === 0);
    expect(last(one, 'friends')!.blocked.map((f) => f.name)).toEqual([y]);
    expect(last(two, 'friends')!.blocked).toEqual([]);
    // What he sees is what everybody sees whom nobody answers.
    expect(await does(two, { k: 'ask', name: x })).toEqual({ t: 'friendWord', ok: true, text: `You have asked ${x} to be your friend.` });
    expect(last(two, 'friends')!.asked.map((f) => f.name)).toEqual([x]);
    two.send({ t: 'whisper', to: null, text: `${x} are you there` });
    two.send({ t: 'party', cmd: { k: 'invite', name: x } });
    await until('his own words', () => whispers(two).includes(`to ${x}: are you there`) && all(two, 'notice').some((m) => m.text === `You have asked ${x} to join you.`));
    await sleep(150);
    expect(whispers(one)).toEqual([]);
    expect(all(one, 'partyInvite')).toEqual([]);
    expect(last(one, 'friends')!.asks).toEqual([]);
    // Asked again, the party answers as it does while somebody thinks about it.
    two.send({ t: 'party', cmd: { k: 'invite', name: x } });
    await until('the same answer', () => errors(two).includes(`${x} has been asked by somebody else just now.`));
    // And whoever has blocked somebody has to take that back before he can ask.
    expect(await does(one, { k: 'ask', name: y })).toMatchObject({ ok: false });
    await does(one, { k: 'unblock', who: last(one, 'friends')!.blocked[0]!.who });
    await until('the request has waited', () => last(one, 'friends')!.asks.length === 1);
    two.send({ t: 'whisper', to: x, text: 'and now?' });
    await until('it arrives', () => whispers(one).includes(`from ${y}: and now?`));
  });

  it('do not hear what somebody they have blocked says to all or to the party, and he does not notice', async () => {
    const s = await world(), { a, b, one, two } = await befriended(s), [x, y] = [a.character.name, b.character.name], third = await enters(s, await createHero(s.api, 'ranger'));
    const said = (who: Bot, ch: 'say' | 'party'): string[] => all(who, 'chat').filter((m) => m.ch === ch && m.from === y).map((m) => m.text);
    two.send({ t: 'party', cmd: { k: 'invite', name: x } }); await until('asked', () => !!last(one, 'partyInvite')?.from);
    one.send({ t: 'party', cmd: { k: 'accept' } }); await until('a party', () => (last(two, 'party')?.party?.members.length ?? 0) === 2);
    const { x: px, z: pz } = two.predicted, zone = 'sandbox' as const, points = (): number => all(one, 'partyPing').length, over = (who: Bot): string[] => who.events.flatMap((e) => (e.e === 'say' && e.id === two.id ? [e.text] : [])), point = (): void => two.send({ t: 'partyMark', cmd: { k: 'ping', zone, x: px, z: pz } });
    two.send({ t: 'chat', text: 'before' }); point(); await until('heard', () => said(one, 'say').includes('before') && points() === 1 && over(one).includes('before'));
    await does(one, { k: 'block', who: friendsOf(one)[0]!.who });
    two.send({ t: 'chat', text: 'to all' }); two.send({ t: 'party', cmd: { k: 'say', text: 'to the party' } }); point();
    await until('he and the others hear it', () => said(two, 'say').includes('to all') && said(two, 'party').includes('to the party') && said(third, 'say').includes('to all') && over(third).includes('to all')); await sleep(150);
    expect([said(one, 'say'), said(one, 'party'), points(), over(one)]).toEqual([['before'], [], 1, ['before']]);
    one.send({ t: 'chat', text: 'and I?' }); await until('the other way it goes on', () => all(two, 'chat').some((m) => m.from === x && m.text === 'and I?'));
  });

  it('are limited: ten requests in ten minutes, whether they find anybody or not', async () => {
    const s = await world({ rateLimitScale: 1 }), { b, one } = await pair(s);
    for (let i = 0; i < 9; i++) { expect((await does(one, { k: 'ask', name: `Nobodyknows${'abcdefghi'[i]}` })).text).toMatch(/^Nobody goes by the name/); await sleep(180); }
    expect(await does(one, { k: 'ask', name: b.character.name })).toMatchObject({ ok: true });
    await sleep(350);
    expect(await does(one, { k: 'ask', name: b.character.name })).toMatchObject({ ok: false, text: expect.stringMatching(/Try again in \d+ minutes/) });
  });

  it('are a hundred at most', async () => {
    const s = await world(), { a, b, one, two } = await pair(s);
    const account = async (h: Hero): Promise<string> => (await sql<{ account_id: string }>(db, 'select account_id from characters where id = $1', [h.character.id]))[0]!.account_id;
    const me = await account(a);
    await sql(db, `with n as (insert into accounts (username, username_key, password_hash) select 'full' || i, 'full' || i, 'x' from generate_series(1, 100) i returning id)
      insert into friendships (a, b) select least(id, $1::uuid), greatest(id, $1::uuid) from n`, [me]);
    expect(await does(one, { k: 'ask', name: b.character.name })).toMatchObject({ ok: false, text: expect.stringMatching(/full/) });
    expect(await does(two, { k: 'ask', name: a.character.name })).toMatchObject({ ok: true });
    await until('the request', () => last(one, 'friends')!.asks.length === 1);
    expect(await does(one, { k: 'accept', who: last(one, 'friends')!.asks[0]!.who })).toMatchObject({ ok: false });
    expect(friendsOf(two)).toEqual([]);
  });

  it('are never told anything about the account', async () => {
    const s = await world(), { a, b, one, two } = await befriended(s), third = await enters(s, await createHero(s.api));
    third.send({ t: 'friend', cmd: { k: 'look', at: 'world' } });
    two.send({ t: 'friend', cmd: { k: 'look', at: 'world' } });
    await until('the crowd', () => last(third, 'around') !== undefined && last(two, 'around') !== undefined);
    const accounts = await sql<{ id: string; username: string }>(db, 'select a.id, a.username from accounts a join characters c on c.account_id = a.id where c.id = any($1)', [[a.character.id, b.character.id]]);
    const heard = JSON.stringify([one, two, third].flatMap((x) => x.messages.filter((m) => ['friends', 'around', 'friendWord', 'whisper', 'chat'].includes(m.t))));
    for (const { id, username } of accounts) { expect(heard).not.toContain(id); expect(heard).not.toContain(username); }
    // What names a friend in commands is worth nothing to anybody else.
    expect(await does(third, { k: 'remove', who: friendsOf(one)[0]!.who })).toMatchObject({ ok: false });
    expect(friendsOf(one)).toHaveLength(1);
  });
});

describe('who is in the world', () => {
  it('is shown to whoever looks, without those who do not want to be seen by strangers', async () => {
    const s = await world(), { a, b, one, two } = await befriended(s), c = await createHero(s.api, 'ranger'), third = await enters(s, c), [x, y] = [a.character.name, b.character.name];
    const around = (bot: Bot): string[] => (last(bot, 'around')?.people ?? []).map((p) => p.name).sort();
    expect(last(third, 'around')).toBeUndefined();
    for (const bot of [one, third]) bot.send({ t: 'friend', cmd: { k: 'look', at: 'world' } });
    await until('both', () => around(third).length === 2);
    expect(around(third)).toEqual([x, y].sort());
    expect(last(third, 'around')!.people.find((p) => p.name === x)).toEqual({ name: x, classId: 'warrior', level: 1, at: 'Proving Field', is: null });
    await until('the friend among them', () => last(one, 'around')?.people.find((p) => p.name === y)?.is === 'friend');
    two.send({ t: 'friend', cmd: { k: 'listed', on: false } });
    await until('he is off it', () => around(third).join() === x);
    expect(around(one)).toEqual([c.character.name]);
    expect(friendsOf(one)[0]!.at).toBe('Proving Field');
    // A stranger is told what he would be told if nobody of that name were here.
    third.send({ t: 'whisper', to: null, text: `${y} hello` });
    third.send({ t: 'party', cmd: { k: 'invite', name: y } });
    await until('nobody', () => words(third).includes(`Nobody called ${y} is here at the moment.`) && errors(third).includes(`Nobody called ${y} is here at the moment.`));
    one.send({ t: 'whisper', to: y, text: 'hello' });
    await until('the friend gets through', () => whispers(two).includes(`from ${x}: hello`));
    // Whoever is spoken to may answer.
    two.send({ t: 'whisper', to: c.character.name, text: 'psst' });
    await until('it arrives', () => whispers(third).includes(`from ${y}: psst`));
    third.send({ t: 'whisper', to: y, text: 'yes?' });
    await until('the answer', () => whispers(two).includes(`from ${c.character.name}: yes?`));
    await two.close();
    const again = await enters(s, b);
    expect(last(again, 'friends')!.listed).toBe(false);
  });
});

describe('whispers', () => {
  it('reach one, by the longest name that fits, and say so when somebody is not here', async () => {
    const s = await world(), base = freshName('Una'), make = async (name: string): Promise<Hero> => { const { token } = await s.api.register(`w${process.pid}${name.toLowerCase().replace(/[^a-z]/g, '')}`); return { token, character: await s.api.create(token, name, 'warrior') }; };
    const una = await make(base), mae = await make(`${base} Mae`), me = await createHero(s.api);
    const [u, m, one] = [await enters(s, una), await enters(s, mae), await enters(s, me)];
    one.send({ t: 'whisper', to: null, text: `${base.toLowerCase()} mae  come here` });
    one.send({ t: 'whisper', to: null, text: `${base} maybe later` });
    await until('both', () => whispers(u).length === 1 && whispers(m).length === 1);
    expect(whispers(m)).toEqual([`from ${me.character.name}: come here`]);
    expect(whispers(u)).toEqual([`from ${me.character.name}: maybe later`]);
    expect(whispers(one)).toEqual([`to ${base} Mae: come here`, `to ${base}: maybe later`]);
    await u.close();
    one.send({ t: 'whisper', to: base, text: 'still there?' });
    one.send({ t: 'whisper', to: null, text: me.character.name });
    await until('plain words', () => words(one).length === 2);
    expect(words(one)).toEqual([`Nobody called ${base} is here at the moment.`, 'You are talking to yourself.']);
    // As chat: a handful at once, then one a second.
    const n = whispers(m).length;
    await sleep(3000);
    for (let i = 0; i < 20; i++) one.send({ t: 'whisper', to: `${base} Mae`, text: `n${i}` });
    await sleep(400);
    expect(whispers(m).length - n).toBeGreaterThanOrEqual(3);
    expect(whispers(m).length - n).toBeLessThanOrEqual(6);
  });

  it('work without accounts, where there are no friends', async () => {
    const s = await boot(db, { ephemeral: true, databaseUrl: null }), one = await play(s.url, { token: '', character: { id: '' } } as unknown as Hero, { token: undefined, characterId: undefined, name: 'Anna' }), two = await play(s.url, { token: '', character: { id: '' } } as unknown as Hero, { token: undefined, characterId: undefined, name: 'Bert' });
    await ready(one);
    expect(last(one, 'friends')).toMatchObject({ kept: false, friends: [] });
    one.send({ t: 'whisper', to: 'bert', text: 'hello' });
    await until('it', () => whispers(two).includes('from Anna: hello'));
    expect(await does(one, { k: 'ask', name: 'Bert' })).toMatchObject({ ok: false });
  });
});
