import { randomUUID } from 'node:crypto';
import { BARTER_PAUSE_MS, INVENTORY_SIZE, rollItem, type BarterCommand, type ItemInstance, type Offered, type ServerMsg, type WireBarter } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import type { Bot } from '../bots/client.ts';
import { start } from './adventure.ts';
import { boot, createDatabase, createHero, play, sleep, sql, until, type Hero, type TestServer } from './support.ts';

/** Two players at a table, over real connections and on a real database: what they may, what they may not, and who has it in the end. */
let db: string;
beforeAll(async () => { db = await createDatabase('barter'); });
const world = (over = {}): Promise<TestServer> => boot(db, { devCommands: true, ...over });

type Told<T extends ServerMsg['t']> = Extract<ServerMsg, { t: T }>;
const all = <T extends ServerMsg['t']>(b: Bot, t: T): Told<T>[] => b.messages.filter((m): m is Told<T> => m.t === t);
const table = (b: Bot): WireBarter | null => all(b, 'barter').at(-1)?.barter ?? null;
const asked = (b: Bot): string | null => all(b, 'barterAsk').at(-1)?.from ?? null;
const notes = (b: Bot): string[] => all(b, 'notice').map((m) => m.text);
const lines = (b: Bot): string[] => all(b, 'chat').filter((m) => m.ch === 'system').map((m) => m.text);
const does = (b: Bot, cmd: BarterCommand): void => b.send({ t: 'barter', cmd });
const item = (o: Partial<ItemInstance> = {}): ItemInstance => ({ ...rollItem('charm', 4, 'rare', Math.random, randomUUID()), ...o });

interface Person { hero: Hero; bot: Bot; name: string; n: number; p(): PlayerEntity }
const everyone = (s: TestServer): PlayerEntity[] => [...s.world.zones.values()].flatMap((z) => [...z.players.values()]);
async function person(s: TestServer, bag: ItemInstance[] = [], coins = 0, goods: Record<string, number> = {}): Promise<Person> {
  const hero = await createHero(s.api), bot = await play(s.url, hero), { name } = hero.character;
  const p = (): PlayerEntity => { const e = everyone(s).find((x) => x.characterId === hero.character.id); if (!e) throw new Error(`${name} is not in the world`); return e; };
  p().inv = { ...p().inv, bag, coins, goods };
  // Before it is known whom somebody has blocked, he can be reached by nobody.
  await until('the list of friends', () => all(bot, 'friends').length > 0);
  return { hero, bot, name, n: 0, p };
}
const offer = (x: Person, things: Offered[], coins = 0): void => does(x.bot, { k: 'offer', n: ++x.n, things, coins });
/** Both at the table. */
async function seated(a: Person, b: Person): Promise<void> {
  a.n = b.n = 0;
  does(a.bot, { k: 'ask', name: b.name.toUpperCase() });
  await until('the question', () => asked(b.bot) === a.name).catch((err: Error) => { throw new Error(`${err.message}: ${notes(a.bot).join(' / ')}`); });
  does(b.bot, { k: 'yes' });
  await until('the table', () => table(a.bot)?.name === b.name && table(b.bot)?.name === a.name);
}
async function locked(a: Person, b: Person): Promise<void> {
  for (const x of [a, b]) does(x.bot, { k: 'lock', on: true });
  await until('both locks', () => [a, b].every((x) => table(x.bot)?.mine.locked && table(x.bot)?.theirs.locked));
}
const accept = (x: Person, rev = table(x.bot)!.rev): void => does(x.bot, { k: 'accept', rev });
const looked = (): Promise<void> => sleep(BARTER_PAUSE_MS + 60);
async function agreed(a: Person, b: Person): Promise<void> {
  await locked(a, b);
  await looked();
  accept(a); accept(b);
  await until('the end', () => table(a.bot) === null && table(b.bot) === null);
}
const has = (x: Person): object => ({ bag: x.p().inv.bag.map((i) => i.uid), coins: x.p().inv.coins, goods: x.p().inv.goods });
/** What the database says, once it has heard everything. */
async function stored(s: TestServer, x: Person): Promise<object> {
  await s.api.characters(x.hero.token);
  const [c] = await sql(db, 'select coins, goods from characters where id = $1', [x.hero.character.id]);
  return { bag: (await sql(db, "select uid from character_items where character_id = $1 and location = 'bag' order by bag_pos", [x.hero.character.id])).map((r) => r.uid), coins: c!.coins, goods: c!.goods };
}
const trades = (x: Person): Promise<any[]> => sql(db, 'select * from trades where a_character = $1 or b_character = $1 order by at', [x.hero.character.id]);

describe('a trade', () => {
  it('changes both bags, tells both, is written down, and survives a new login', async () => {
    const s = await world(), [x, y, z] = [item(), item(), item()], a = await person(s, [x, y], 300, { bread: 5 }), b = await person(s, [z], 40, { thin_hide: 12 });
    await seated(a, b);
    offer(a, [{ uid: x.uid }, { good: 'bread', n: 2 }], 120);
    offer(b, [{ uid: z.uid }, { good: 'thin_hide', n: 12 }]);
    await until('both halves', () => table(a.bot)!.theirs.things.length === 2 && table(b.bot)!.theirs.coins === 120);
    // The whole piece, not only its name.
    expect(table(b.bot)!.theirs.things[0]).toEqual({ item: x });
    expect(table(a.bot)!.mine).toEqual(table(b.bot)!.theirs);
    await agreed(a, b);
    expect(has(a)).toEqual({ bag: [y.uid, z.uid], coins: 180, goods: { bread: 3, thin_hide: 12 } });
    expect(has(b)).toEqual({ bag: [x.uid], coins: 160, goods: { bread: 2 } });
    await until('the word', () => lines(a.bot).includes(`You traded with ${b.name}.`) && lines(b.bot).includes(`You traded with ${a.name}.`));
    expect(a.bot.events.find((e) => e.e === 'loot' && e.from === 'barter')).toMatchObject({ items: [z], goods: { thin_hide: 12 } });
    for (const p of [a, b]) expect(await stored(s, p)).toEqual(has(p));
    const [t, ...more] = await trades(a);
    expect(more).toEqual([]);
    expect(t).toMatchObject({ a_character: a.hero.character.id, b_character: b.hero.character.id, a: { name: a.name, coins: 120, goods: { bread: 2 }, items: [{ uid: x.uid, rarity: 'rare', ilvl: 4 }] }, b: { name: b.name, items: [{ uid: z.uid }] } });
    expect(s.logs.filter((l) => l.includes(t.id))).toHaveLength(1);
    const want = [has(a), has(b)];
    await a.bot.close(); await b.bot.close(); await s.close();
    const again = await world(), back = [await play(again.url, a.hero), await play(again.url, b.hero)];
    expect(back.map((x) => { const { inv } = x.messages[0] as Told<'welcome'>; return { bag: inv.bag.map((i) => i.uid), coins: inv.coins, goods: inv.goods }; })).toEqual(want);
  });

  it('is off for both as soon as something changes, and an old yes counts for nothing', async () => {
    const s = await world(), [x, y] = [item(), item()], a = await person(s, [x, y], 100), b = await person(s, [], 500);
    await seated(a, b);
    offer(a, [{ uid: x.uid }]); offer(b, [], 200);
    await until('both halves', () => table(a.bot)!.theirs.coins === 200 && table(b.bot)!.theirs.things.length === 1);
    await locked(a, b);
    // Too soon: there was no time to look.
    accept(b);
    await until('the reason', () => notes(b.bot).some((t) => t.includes('just changed')));
    expect(table(b.bot)!.mine.accepted).toBe(false);
    await looked();
    accept(b);
    await until('one yes', () => table(a.bot)!.theirs.accepted);
    const old = table(b.bot)!.rev;
    // The last moment: the good piece goes and the other one comes.
    offer(a, [{ uid: y.uid }]);
    await until('no yes any more', () => table(b.bot)!.rev !== old);
    expect(table(b.bot)).toMatchObject({ mine: { accepted: false, locked: true }, theirs: { accepted: false, locked: false } });
    await locked(a, b);
    await looked();
    accept(a);
    accept(b, old);
    await until('the reason', () => notes(b.bot).some((t) => t.includes('Look at it once more')));
    expect(table(b.bot)).toMatchObject({ mine: { accepted: false } });
    // Opening one's half again takes back what both have said.
    does(b.bot, { k: 'lock', on: false });
    await until('nothing agreed', () => !table(a.bot)!.mine.accepted);
    expect([has(a), has(b)]).toMatchObject([{ bag: [x.uid, y.uid], coins: 100 }, { bag: [], coins: 500 }]);
    await locked(a, b);
    accept(a);
    // Twice, three times: the same yes.
    for (let i = 0; i < 4; i++) accept(b);
    await until('the end', () => table(a.bot) === null);
    for (let i = 0; i < 3; i++) { accept(b, old); accept(a, old); }
    await sleep(150);
    expect([has(a), has(b)]).toMatchObject([{ bag: [x.uid], coins: 300 }, { bag: [y.uid], coins: 300 }]);
    expect(await trades(a)).toHaveLength(1);
    // A yes from the last table does not count at the next one.
    await seated(a, b);
    await locked(a, b);
    accept(a, old); accept(b, old);
    await sleep(150);
    expect(table(a.bot)).toMatchObject({ mine: { accepted: false }, theirs: { accepted: false } });
  });

  it('does not believe what a client says about his things', async () => {
    const s = await world(), mine = item(), bound = item({ bound: true }), a = await person(s, [mine, bound], 100, { bread: 3, horse_brown: 1 }), theirs = item(), b = await person(s, [theirs], 50);
    b.p().inv = { ...b.p().inv, gear: { ...b.p().inv.gear, trinket1: item() } };
    await seated(a, b);
    const lies: [Offered[], number][] = [[[{ uid: theirs.uid }], 0], [[{ uid: randomUUID() }], 0], [[{ uid: bound.uid }], 0], [[{ uid: mine.uid }, { uid: mine.uid }], 0], [[{ good: 'bread', n: 4 }], 0], [[{ good: 'horse_brown', n: 1 }], 0], [[{ good: '__proto__', n: 1 }], 0], [[], 101]];
    for (const [things, coins] of lies) {
      const n = notes(a.bot).length;
      offer(a, things, coins);
      await until(`a no to ${JSON.stringify(things)} ${coins}`, () => notes(a.bot).length > n);
      expect(table(a.bot)).toMatchObject({ mine: { things: [], coins: 0 }, n: a.n });
    }
    // Not even a message.
    for (const bad of [{ things: [], coins: -5 }, { things: [], coins: 1.5 }, { things: [{ good: 'bread', n: -1 }], coins: 0 }, { things: [{ good: 'bread', n: 1e15 }], coins: 0 }, { things: [], coins: 1e300 }]) a.bot.send({ t: 'barter', cmd: { k: 'offer', n: ++a.n, ...bad } } as never);
    await until('it is refused', () => all(a.bot, 'error').some((e) => e.code === 'invalid_message'));
    expect(table(b.bot)!.theirs).toMatchObject({ things: [], coins: 0 });
    // Something worn from the bag of the other one.
    offer(b, [{ uid: b.p().inv.gear.trinket1!.uid }]);
    await until('a no', () => notes(b.bot).some((t) => t.includes('not in your bag')));
  });

  it('follows what happens to the things meanwhile: sold, worn, eaten', async () => {
    const s = await world(), x = item({ req: 1, bind: 'equip' }), a = await person(s, [x], 100, { bread: 5 }), b = await person(s, [], 80);
    await seated(a, b);
    offer(a, [{ uid: x.uid }, { good: 'bread', n: 5 }], 60);
    await until('the half', () => table(b.bot)!.theirs.things.length === 2);
    await locked(a, b); await looked();
    accept(b);
    await until('a yes', () => table(b.bot)!.mine.accepted);
    a.bot.send({ t: 'equip', uid: x.uid });
    await until('it is gone from the table', () => table(b.bot)!.theirs.things.length === 1);
    expect(table(b.bot)).toMatchObject({ mine: { accepted: false }, theirs: { locked: false, things: [{ good: 'bread', n: 5 }] } });
    a.p().inv = { ...a.p().inv, goods: { bread: 2 }, coins: 10 };
    await until('less of it', () => table(b.bot)!.theirs.coins === 10);
    expect(table(b.bot)!.theirs.things).toEqual([{ good: 'bread', n: 2 }]);
  });

  it('needs room in both bags, and says so while both can still do something about it', async () => {
    const s = await world(), full = Array.from({ length: INVENTORY_SIZE }, () => item()), x = item(), a = await person(s, full), b = await person(s, [x]);
    await seated(a, b);
    offer(b, [{ uid: x.uid }]);
    await until('the half', () => table(a.bot)!.theirs.things.length === 1);
    await locked(a, b); await looked();
    accept(a); accept(b);
    await until('the reason', () => notes(a.bot).some((t) => t.includes('no room')) && notes(b.bot).some((t) => t.includes('no room')));
    expect(table(a.bot)).toMatchObject({ mine: { locked: false, accepted: false }, theirs: { things: [{ item: { uid: x.uid } }] } });
    expect(b.p().inv.bag).toEqual([x]);
    offer(a, [{ uid: full[3]!.uid }]);
    await until('one for one', () => table(b.bot)!.theirs.things.length === 1);
    await agreed(a, b);
    expect(a.p().inv.bag).toHaveLength(INVENTORY_SIZE);
    expect(b.p().inv.bag.map((i) => i.uid)).toEqual([full[3]!.uid]);
  });
});

describe('asking', () => {
  it('takes two who stand near each other, live, and have their hands free', async () => {
    const s = await world(), a = await person(s), b = await person(s), c = await person(s), refused = async (x: Person, name: string, why: RegExp): Promise<void> => {
      const n = notes(x.bot).length;
      does(x.bot, { k: 'ask', name });
      await until(String(why), () => notes(x.bot).slice(n).some((t) => why.test(t)));
    };
    await refused(a, a.name, /cheat yourself/);
    await refused(a, 'Nobody', /Nobody called/);
    const { x, z } = b.p().move;
    b.bot.send({ t: 'dev', cmd: { k: 'teleport', x: x + 9, z } });
    await until('over there', () => Math.hypot(b.p().move.x - a.p().move.x, b.p().move.z - a.p().move.z) > 8);
    await refused(a, b.name, /too far away/);
    b.bot.send({ t: 'dev', cmd: { k: 'teleport', x, z } });
    await until('back', () => Math.hypot(b.p().move.x - a.p().move.x, b.p().move.z - a.p().move.z) < 6);
    b.p().engaged = true; b.p().self.combat = true; b.p().lastCombatAt = Infinity;
    await refused(a, b.name, /in a fight/);
    b.p().lastCombatAt = -Infinity; b.p().engaged = false; b.p().self.combat = false;
    await seated(a, b);
    await refused(c, b.name, /with somebody else/);
    await refused(a, c.name, /trading already/);
    // Somebody else's words change nothing at this table.
    does(c.bot, { k: 'accept', rev: table(a.bot)!.rev }); does(c.bot, { k: 'end' }); does(c.bot, { k: 'offer', n: 5, things: [], coins: 0 });
    await sleep(120);
    expect(table(a.bot)?.name).toBe(b.name);
  });

  it('may be refused, runs out, and is not asked again at once', async () => {
    const s = await boot(db, { devCommands: true, rateLimitScale: 1 }), a = await person(s), b = await person(s);
    does(a.bot, { k: 'ask', id: b.p().id });
    await until('the question', () => asked(b.bot) === a.name);
    does(b.bot, { k: 'no' });
    await until('the answer', () => notes(a.bot).includes(`${b.name} would rather not trade.`));
    expect(asked(b.bot)).toBeNull();
    does(a.bot, { k: 'ask', name: b.name });
    await until('patience', () => notes(a.bot).includes(`Give ${b.name} a moment before you ask again.`));
    expect(asked(b.bot)).toBeNull();
    // The other way round there is nothing to wait for.
    does(b.bot, { k: 'ask', name: a.name });
    await until('the question', () => asked(a.bot) === b.name);
    await b.bot.close();
    await until('it is off the table', () => asked(a.bot) === null);
  });

  it('by somebody who is blocked reaches nobody, and he does not notice', async () => {
    const s = await world(), a = await person(s), b = await person(s);
    await until('the lists', () => all(a.bot, 'friends').length > 0 && all(b.bot, 'friends').length > 0);
    b.bot.send({ t: 'friend', cmd: { k: 'block', name: a.name } });
    await until('blocked', () => all(b.bot, 'friends').at(-1)!.blocked.length === 1);
    does(a.bot, { k: 'ask', name: b.name });
    await until('as always', () => notes(a.bot).includes(`You have asked ${b.name} to trade.`));
    await sleep(200);
    expect(all(b.bot, 'barterAsk')).toEqual([]);
    does(b.bot, { k: 'yes' });
    await until('nobody has asked', () => notes(b.bot).includes('Nobody has asked you to trade.'));
    does(b.bot, { k: 'ask', name: a.name });
    await until('his own doing', () => notes(b.bot).includes(`You have blocked ${a.name}.`));
    expect([table(a.bot), table(b.bot)]).toEqual([null, null]);
  });
});

describe('the end of it', () => {
  const things = async (s: TestServer): Promise<{ a: Person; b: Person; safe(): void }> => {
    const x = item(), a = await person(s, [x], 100), b = await person(s, [], 70), before = [has(a), has(b)];
    await seated(a, b);
    offer(a, [{ uid: x.uid }], 30); offer(b, [], 70);
    await until('the halves', () => table(a.bot)!.theirs.coins === 70 && table(b.bot)!.theirs.coins === 30);
    await locked(a, b); await looked();
    accept(a);
    await until('one yes', () => table(b.bot)!.theirs.accepted);
    return { a, b, safe: () => expect([has(a), has(b)]).toEqual(before) };
  };
  it('is a word, a step too far, a blow, a counter, or somebody who goes: nothing has changed hands', async () => {
    const s = await world();
    const ways: [string, RegExp, (a: Person, b: Person) => void][] = [
      ['a word', /has ended the trade/, (a) => does(a.bot, { k: 'end' })],
      ['steps', /too far away/, (a) => a.bot.send({ t: 'dev', cmd: { k: 'teleport', x: a.p().move.x + 12, z: a.p().move.z } })],
      ['a fight', /in a fight/, (a) => { a.p().self.combat = true; a.p().engaged = true; a.p().lastCombatAt = Infinity; }],
      ['death', /is dead/, (a) => { a.p().state = 'dead'; }],
      ['a counter', /turned to something else/, (a) => { /* A chest that is really there would keep it open. */ Object.defineProperty(a.p(), 'bankOpen', { get: () => 1, set() {}, configurable: true }); }],
    ];
    for (const [what, why, happens] of ways) {
      const { a, b, safe } = await things(s);
      happens(a, b);
      await until(`the end by ${what}`, () => table(a.bot) === null && table(b.bot) === null && notes(b.bot).some((t) => why.test(t)));
      // Too late now.
      accept(b, 1);
      await sleep(80);
      safe();
      expect(await trades(a)).toEqual([]);
    }
  });
  it('is a line that breaks: the other one hears it, and whoever comes back has everything', async () => {
    const s = await world({ lingerMs: 0 }), { a, b } = await things(s), had = has(a);
    await a.bot.close();
    await until('the news', () => notes(b.bot).some((t) => t.includes('is gone')) && table(b.bot) === null);
    accept(b, 1);
    const back = await play(s.url, a.hero), { inv } = back.messages[0] as Told<'welcome'>;
    expect({ bag: inv.bag.map((i) => i.uid), coins: inv.coins, goods: inv.goods }).toEqual(had);
    expect(table(back)).toBeNull();
  });
  it('is another window of the same player: the table does not wait there for him', async () => {
    const s = await world(), { a, b, safe } = await things(s), second = await play(s.url, a.hero);
    await until('the news', () => table(b.bot) === null);
    expect(table(second)).toBeNull();
    safe();
  });
  it('is the server that closes, with a word', async () => {
    const s = await world(), { a, b } = await things(s), want = [has(a), has(b)];
    await s.close();
    await until('the last word', () => [a, b].every((x) => notes(x.bot).includes('The server is closing. Nothing has changed hands.')));
    const again = await world(), back = [await play(again.url, a.hero), await play(again.url, b.hero)];
    expect(back.map((x) => { const { inv } = x.messages[0] as Told<'welcome'>; return { bag: inv.bag.map((i) => i.uid), coins: inv.coins, goods: inv.goods }; })).toEqual(want);
  });
});

it('the desk sees who gave what to whom, and nothing about accounts', async () => {
  const adminToken = 'x'.repeat(32), s = await world({ adminToken, zones: undefined }), a = await person(s, [item()], 10), b = await person(s, [], 10);
  await seated(a, b);
  offer(a, [{ uid: a.p().inv.bag[0]!.uid }], 5);
  await until('the half', () => table(b.bot)!.theirs.coins === 5);
  await agreed(a, b);
  await s.api.characters(a.hero.token);
  const get = (path: string, token = adminToken): Promise<Response> => fetch(`${s.http}/api/admin/${path}`, { headers: { authorization: `Bearer ${token}` } });
  const { trades: list } = await (await get('trades?limit=5')).json() as { trades: { a: { name: string; worth: number }; b: { name: string }; own: boolean }[] };
  expect(list[0]).toMatchObject({ a: { name: a.name, coins: 5, items: [{ rarity: 'rare' }] }, b: { name: b.name, coins: 0, worth: 0 }, own: false });
  const users = (await sql(db, 'select username from accounts')).map((r) => r.username as string);
  for (const u of users) expect(JSON.stringify(list)).not.toContain(`"${u}"`);
  expect((await get('trades', 'wrong')).status).toBe(401);
}, 60_000);

describe('a server that is killed', () => {
  it('at any moment leaves everything with exactly one of the two', async () => {
    let s = await start(db);
    const heroes = [await createHero(s.api), await createHero(s.api)] as const;
    let bots = [await play(s.url, heroes[0]), await play(s.url, heroes[1])] as [Bot, Bot];
    const bag = (b: Bot): ItemInstance[] => (b.messages.filter((m) => m.t === 'inv' || m.t === 'welcome').at(-1) as Told<'inv'>).inv.bag;
    for (const b of bots) for (let i = 0; i < 3; i++) b.send({ t: 'dev', cmd: { k: 'giveItem', base: 'charm', ilvl: 4, rarity: 'uncommon' } });
    await until('six things', () => bots.every((b) => bag(b).length === 3));
    const uids = bots.flatMap((b) => bag(b).map((i) => i.uid)).sort();
    await sleep(500);
    let went = 0;
    // From before the last yes is sent to well after the exchange is stored.
    for (const wait of [0, 3, 8, 14, 22, 32, 48, 90]) {
      const people = bots.map((bot, i): Person => ({ hero: heroes[i]!, bot, name: heroes[i]!.character.name, n: 0, p: () => { throw new Error('in another process'); } })) as [Person, Person], [a, b] = people;
      await seated(a, b);
      const gives = people.map((x) => bag(x.bot)[0]?.uid);
      people.forEach((x, i) => { if (gives[i]) offer(x, [{ uid: gives[i]! }]); });
      await until('both halves', () => people.every((x, i) => table(x.bot)!.theirs.things.length === (gives[1 - i] ? 1 : 0)));
      await locked(a, b); await looked();
      const before = bag(a.bot).map((i) => i.uid);
      accept(a); accept(b);
      await sleep(wait);
      s.child.process.kill('SIGKILL');
      await s.child.exited;
      const rows = await sql(db, 'select uid, character_id from character_items where uid = any($1::uuid[]) order by uid', [uids]);
      expect(rows.map((r) => r.uid)).toEqual(uids);
      s = await start(db);
      bots = [await play(s.url, heroes[0]), await play(s.url, heroes[1])];
      expect(bots.flatMap((x) => bag(x).map((i) => i.uid)).sort()).toEqual(uids);
      // Both halves or none.
      const now = bag(bots[0]).map((i) => i.uid), moved = !now.includes(gives[0]!);
      expect(now.includes(gives[1]!)).toBe(moved);
      if (!moved) expect(now).toEqual(before);
      else went++;
      expect(await sql(db, 'select id from trades where a_character = $1', [heroes[0].character.id])).toHaveLength(went);
    }
    console.log(`killed eight times around the last yes: ${went} exchanges were stored, ${8 - went} had never been`);
  }, 240_000);
});

describe('a new server that takes the world over in the moment of the last yes', () => {
  it.each([['is let in by the old one', true], ['takes it by force', false]] as const)('%s: both halves are there, or none', async (_how, waits) => {
    const url = await createDatabase(`barter_next_${waits ? 'asked' : 'forced'}`), open = (): Promise<TestServer> => boot(url, { devCommands: true, waitForWorld: waits });
    let s = await open();
    const x = item(), y = item(), a = await person(s, [x], 100), b = await person(s, [y], 10), heroes = [a.hero, b.hero];
    let went = 0;
    for (const wait of [0, 2, 6, 15, 40, 90]) {
      const people = [a, b], gives = people.map((p) => p.p().inv.bag[0]!.uid), coins = people.map((p) => p.p().inv.coins);
      // Whatever it was called before: this is where this round begins.
      for (const p of people) p.p().saveNow = true;
      await seated(a, b);
      offer(a, [{ uid: gives[0]! }], 5); offer(b, [{ uid: gives[1]! }]);
      await until('both halves', () => table(a.bot)!.theirs.things.length === 1 && table(b.bot)!.theirs.coins === 5);
      await locked(a, b); await looked();
      const old = s, next = waits ? open() : null;
      accept(a); accept(b);
      await sleep(wait);
      if (waits) expect(await old.close()).toEqual([]);
      s = await (next ?? open());
      const bots = [await play(s.url, heroes[0]!), await play(s.url, heroes[1]!)] as const;
      a.bot = bots[0]; b.bot = bots[1];
      const here = everyone(s), of = (p: Person): PlayerEntity => here.find((e) => e.characterId === p.hero.character.id)!;
      a.p = () => of(a); b.p = () => of(b);
      const bags = people.map((p) => p.p().inv.bag.map((i) => i.uid)), moved = bags[0]![0] === gives[1];
      expect(bags, `after ${wait} ms`).toEqual(moved ? [[gives[1]], [gives[0]]] : [[gives[0]], [gives[1]]]);
      expect(people.map((p) => p.p().inv.coins)).toEqual(moved ? [coins[0]! - 5, coins[1]! + 5] : coins);
      if (moved) went++;
      expect(await sql(url, 'select id from trades')).toHaveLength(went);
      await until('the list of friends', () => people.every((p) => all(p.bot, 'friends').length > 0));
    }
    // Otherwise it has not been tried.
    expect(went).toBeGreaterThan(0);
    console.log(`${waits ? 'asked' : 'forced'} six times around the last yes: ${went} exchanges were stored`);
  }, 120_000);
});
