import { randomUUID } from 'node:crypto';
import { rollItem, exchange, type InventoryState, type ItemInstance, type NodeState, type Offer } from '@frontier/shared';
import pg from 'pg';
import { beforeAll, describe, expect, it } from 'vitest';
import type { NewTrade } from '../../packages/server/src/db/trades.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { copy, enter, open, type Rig } from './rig.ts';
import { cleanup, createDatabase, createProxy, sleep, sql, until } from './support.ts';

/** What the saver promises about an exchange: the database never shows a thing, or a coin, with both or with neither, whatever is under way at that moment. */
let db: string;
beforeAll(async () => { db = await createDatabase('barterstore'); });

const item = (): ItemInstance => rollItem('charm', 3, 'rare', Math.random, randomUUID());
const NOTHING: Offer = { things: [], coins: 0 };
const half = (p: PlayerEntity, coins = 0): NewTrade['a'] => ({ character: p.characterId!, name: p.name, level: 1, items: [], goods: {}, coins, worth: coins });
/** As net/barter.ts does it: bound first, then both bags in the same breath. */
function swap(r: Rig, a: PlayerEntity, gives: Offer, b: PlayerEntity, gets: Offer): NewTrade {
  const e = exchange(a.inv, gives, b.inv, gets), trade: NewTrade = { id: randomUUID(), zone: 'frontier', a: half(a, gives.coins), b: half(b, gets.coins) };
  if (!e.ok) throw new Error(e.why);
  if (!r.p.saver.bind(trade)) throw new Error('not bound');
  a.inv = e.a; b.inv = e.b;
  return trade;
}
const one = (i: ItemInstance): Offer => ({ things: [{ uid: i.uid }], coins: 0 });
const have = (p: PlayerEntity, bag: ItemInstance[], coins = 0): void => { p.inv = { ...p.inv, bag, coins }; };
const owners = async (uids: readonly string[]): Promise<Record<string, string>> => Object.fromEntries((await sql(db, 'select uid, character_id from character_items where uid = any($1::uuid[])', [uids])).map((r) => [r.uid, r.character_id]));
const coinsOf = async (...ps: PlayerEntity[]): Promise<number[]> => Promise.all(ps.map(async (p) => (await sql(db, 'select coins from characters where id = $1', [p.characterId]))[0]!.coins as number));
const settled = async (r: Rig, ...ps: PlayerEntity[]): Promise<void> => { r.p.saver.afterTick(); await Promise.all(ps.map((p) => r.p.saver.settled(p.characterId!))); };
const tradeRows = (ids: readonly string[]): Promise<any[]> => sql(db, 'select id from trades where id = any($1::uuid[])', [ids]);
/** Holds a row, as a slow transaction would, until told to let go. */
async function hold(p: PlayerEntity): Promise<() => Promise<void>> {
  const c = new pg.Client({ connectionString: db });
  await c.connect();
  await c.query('begin');
  await c.query('select 1 from characters where id = $1 for update', [p.characterId]);
  let held = true;
  const free = async (): Promise<void> => { if (held) { held = false; await c.query('rollback'); await c.end(); } };
  cleanup(free);
  return free;
}

describe('an exchange in the database', () => {
  it('is there with both, or not at all: one of the two rows is slow', async () => {
    const r = await open(db), a = (await enter(r.p, db)).player, b = (await enter(r.p, db)).player, [x, y] = [item(), item()];
    have(a, [x], 90); have(b, [y], 10);
    await settled(r, a, b);
    const free = await hold(b), t = swap(r, a, { ...one(x), coins: 40 }, b, one(y));
    r.p.saver.afterTick();
    await sleep(300);
    // The first of the two is written already, in there, where nobody can see it.
    expect(await owners([x.uid, y.uid])).toEqual({ [x.uid]: a.characterId, [y.uid]: b.characterId });
    expect(await coinsOf(a, b)).toEqual([90, 10]);
    expect(await tradeRows([t.id])).toEqual([]);
    expect(r.p.saver.unsaved).toBe(2);
    await free();
    await settled(r, a, b);
    expect(await owners([x.uid, y.uid])).toEqual({ [x.uid]: b.characterId, [y.uid]: a.characterId });
    expect(await coinsOf(a, b)).toEqual([50, 50]);
    expect(await tradeRows([t.id])).toHaveLength(1);
  });

  it('waits for saves that are under way, and no older picture is written over it', async () => {
    const r = await open(db), a = (await enter(r.p, db)).player, b = (await enter(r.p, db)).player, [x, y] = [item(), item()];
    have(a, [x], 5); have(b, [y], 5);
    await settled(r, a, b);
    // Both are being saved as they were a moment ago, and both are held up.
    const free = [await hold(a), await hold(b)];
    a.self.xp = 11; b.self.xp = 12; a.saveNow = b.saveNow = true;
    r.p.saver.afterTick();
    a.self.xp = 21; b.self.xp = 22; a.saveNow = b.saveNow = true;
    r.p.saver.afterTick();
    const t = swap(r, a, one(x), b, one(y));
    r.p.saver.afterTick();
    await sleep(150);
    for (const f of free) await f();
    await settled(r, a, b);
    expect(await owners([x.uid, y.uid])).toEqual({ [x.uid]: b.characterId, [y.uid]: a.characterId });
    expect(await tradeRows([t.id])).toHaveLength(1);
    expect((await sql(db, 'select xp from characters where id = any($1) order by xp', [[a.characterId, b.characterId]])).map((c) => c.xp)).toEqual([21, 22]);
    // Free again: from now on each for himself.
    a.self.xp = 31; a.saveNow = true;
    const hands = await hold(b);
    await settled(r, a);
    await hands();
    expect(r.logs.filter((l) => /refused/.test(l))).toEqual([]);
  });

  it('goes round in a circle of three while the first is still being written', async () => {
    const r = await open(db), [a, b, c] = [(await enter(r.p, db)).player, (await enter(r.p, db)).player, (await enter(r.p, db)).player], x = item();
    have(a, [x], 30); have(b, [], 20); have(c, [], 10);
    await settled(r, a, b, c);
    const free = await hold(a), trades = [swap(r, a, one(x), b, { things: [], coins: 20 })];
    r.p.saver.afterTick();
    await sleep(60);
    trades.push(swap(r, b, one(x), c, { things: [], coins: 10 }));
    r.p.saver.afterTick();
    await sleep(60);
    trades.push(swap(r, c, one(x), a, { things: [], coins: 1 }));
    r.p.saver.afterTick();
    expect(await owners([x.uid])).toEqual({ [x.uid]: a.characterId });
    await free();
    await settled(r, a, b, c);
    expect(await owners([x.uid])).toEqual({ [x.uid]: a.characterId });
    expect(await coinsOf(a, b, c)).toEqual([49, 10, 1]);
    expect(await tradeRows(trades.map((t) => t.id))).toHaveLength(3);
  });

  it('is stored with the last state of somebody who leaves in the very same moment, and is waited for when he comes back', async () => {
    const r = await open(db), one1 = await enter(r.p, db), a = one1.player, b = (await enter(r.p, db)).player, x = item();
    have(a, [x]); have(b, []);
    await settled(r, a, b);
    const free = await hold(b);
    swap(r, a, one(x), b, NOTHING);
    r.p.saver.detach(a);
    let back = false;
    const waiting = r.p.saver.settled(a.characterId!).then(() => { back = true; });
    await sleep(120);
    expect(back).toBe(false);
    await free();
    await waiting;
    const again = (await enter(r.p, db, a.characterId!, one1.account)).player;
    expect(again.inv.bag).toEqual([]);
    expect(await owners([x.uid])).toEqual({ [x.uid]: b.characterId });
  });

  it('goes with the world when one of them waits for it, and is in the same transaction', async () => {
    const r = await open(db), a = (await enter(r.p, db)).player, b = (await enter(r.p, db)).player, x = item();
    have(a, [x]); have(b, []);
    await settled(r, a, b);
    const town = r.nodes.dawnhold, xp = town.xp + 500, eye = new pg.Client({ connectionString: db });
    await eye.connect();
    cleanup(() => eye.end());
    // A turns in a quest in the same tick in which he gives something away.
    town.xp = xp; a.self.xp = 77;
    r.p.world.save({ day: 1, clockMs: 1000, nodes: [copy(town as NodeState)] }, [a.characterId!]);
    const t = swap(r, a, one(x), b, NOTHING);
    r.p.saver.afterTick();
    const seen = new Set<string>(), look = async (): Promise<boolean> => {
      const [s] = (await eye.query(`select (select xp from nodes where id = 'dawnhold') = $1 as town, (select xp from characters where id = $2) = 77 as paid, (select character_id from character_items where uid = $3) = $4 as given, exists (select 1 from trades where id = $5) as noted`, [xp, a.characterId, x.uid, b.characterId, t.id])).rows;
      seen.add(JSON.stringify(Object.values(s)));
      return s.town && s.given;
    };
    await until('all of it', look);
    for (const s of seen) expect(['[false,false,false,false]', '[true,true,true,true]']).toContain(s);
    await settled(r, a, b);
  });

  it('survives a database that comes and goes, with hundreds of trades between four people', async () => {
    const proxy = await createProxy(db), r = await open(proxy.url), people = await Promise.all([0, 1, 2, 3].map(async () => (await enter(r.p, db)).player));
    const items = Array.from({ length: 16 }, item);
    people.forEach((p, i) => have(p, items.slice(i * 4, i * 4 + 4), 1000));
    await settled(r, ...people);
    const ids = people.map((p) => p.characterId!), uids = items.map((i) => i.uid), trades: string[] = [], wrong: string[] = [];
    let watching = true, looks = 0;
    const eye = new pg.Client({ connectionString: db });
    await eye.connect();
    cleanup(() => eye.end());
    const watcher = (async () => {
      while (watching) {
        const [s] = (await eye.query('select (select count(*)::int from character_items where uid = any($1::uuid[])) as things, (select sum(coins)::int from characters where id = any($2::uuid[])) as coins', [uids, ids])).rows;
        looks++;
        if (s.things !== 16 || s.coins !== 4000) wrong.push(JSON.stringify(s));
      }
    })();
    const die = (n: number): number => Math.floor(Math.random() * n);
    for (let i = 0; i < 260; i++) {
      const a = people[die(4)]!, b = people.filter((p) => p !== a)[die(3)]!, some = (p: PlayerEntity): Offer => ({ things: p.inv.bag.filter(() => Math.random() < 0.3).slice(0, 3).map((x) => ({ uid: x.uid })), coins: die(p.inv.coins + 1) >> 2 });
      trades.push(swap(r, a, some(a), b, some(b)).id);
      if (Math.random() < 0.3) { a.self.xp++; a.saveNow = true; }
      r.p.saver.afterTick();
      if (i % 40 === 20) { await proxy.cut(i % 80 === 20 ? 'refuse' : 'silent'); await sleep(50); await proxy.restore(); }
      await sleep(die(12));
    }
    for (const end = Date.now() + 30_000; ;) { try { await settled(r, ...people); break; } catch (err) { if (Date.now() > end) throw err; await sleep(100); } }
    watching = false;
    await watcher;
    expect(wrong).toEqual([]);
    expect(looks).toBeGreaterThan(20);
    const who = await owners(uids);
    for (const p of people) for (const i of p.inv.bag) expect(who[i.uid]).toBe(p.characterId);
    expect(await coinsOf(...people)).toEqual(people.map((p) => p.inv.coins));
    // Every one of them once, however often it was tried.
    expect(await tradeRows(trades)).toHaveLength(260);
  }, 90_000);
});

describe('when one of them is no longer ours', () => {
  it('neither is written, both leave, and both find what was there before', async () => {
    const r = await open(db), one1 = await enter(r.p, db), one2 = await enter(r.p, db), [a, b] = [one1.player, one2.player], [x, y] = [item(), item()], gone: string[] = [];
    have(a, [x], 100); have(b, [y], 0);
    await settled(r, a, b);
    r.p.saver.onLost = (id, why) => { gone.push(`${id} ${why}`); };
    // Opened by another server, between the exchange and its save.
    const t = swap(r, a, { ...one(x), coins: 60 }, b, one(y));
    await sql(db, 'update characters set lease = $2 where id = $1', [b.characterId, randomUUID()]);
    r.p.saver.afterTick();
    await until('both to leave', () => gone.length === 2);
    expect(gone.sort()).toEqual([`${a.characterId} refused`, `${b.characterId} superseded`].sort());
    expect(await owners([x.uid, y.uid])).toEqual({ [x.uid]: a.characterId, [y.uid]: b.characterId });
    expect(await coinsOf(a, b)).toEqual([100, 0]);
    expect(await tradeRows([t.id])).toEqual([]);
    // Nothing of what they carried is stored later either.
    a.saveNow = true;
    r.p.saver.afterTick();
    r.p.saver.detach(a);
    await sleep(100);
    expect(await owners([x.uid])).toEqual({ [x.uid]: a.characterId });
    expect(r.p.saver.unsaved).toBe(0);
    const back = (await enter(r.p, db, a.characterId!, one1.account)).player;
    expect(back.inv.bag.map((i) => i.uid)).toEqual([x.uid]);
    expect(back.inv.coins).toBe(100);
  });

  it('the same together with the world, which is stored all the same', async () => {
    const r = await open(db), a = (await enter(r.p, db)).player, b = (await enter(r.p, db)).player, c = (await enter(r.p, db)).player, x = item(), gone: string[] = [];
    have(a, [x]); have(b, []);
    await settled(r, a, b, c);
    r.p.saver.onLost = (id) => { gone.push(id); };
    const town = r.nodes.millbrook;
    town.xp += 321; c.self.xp = 55;
    r.p.world.save({ day: 2, clockMs: 2000, nodes: [copy(town as NodeState)] }, [a.characterId!, c.characterId!]);
    swap(r, a, one(x), b, NOTHING);
    await sql(db, 'update characters set lease = $2 where id = $1', [b.characterId, randomUUID()]);
    r.p.saver.afterTick();
    await until('both to leave', () => gone.length === 2);
    await r.p.world.settled();
    expect(gone.sort()).toEqual([a.characterId, b.characterId].sort());
    expect(await owners([x.uid])).toEqual({ [x.uid]: a.characterId });
    expect((await sql(db, "select xp from nodes where id = 'millbrook'"))[0]!.xp).toBe(town.xp);
    expect((await sql(db, 'select xp from characters where id = $1', [c.characterId]))[0]!.xp).toBe(55);
  });

  it('nothing is bound to somebody who is not here, and nobody waits for ever', async () => {
    const r = await open(db), a = (await enter(r.p, db)).player, b = (await enter(r.p, db)).player, trade = { id: randomUUID(), zone: 'frontier', a: half(a), b: half(b) };
    r.p.saver.detach(b);
    expect(r.p.saver.bind(trade)).toBe(false);
    expect(r.p.saver.ready([a.characterId!, b.characterId!])).toBe(false);
    expect(r.p.saver.ready([a.characterId!])).toBe(true);
    expect(r.p.saver.bind({ ...trade, b: trade.a })).toBe(false);
    a.self.xp = 5; a.saveNow = true;
    await settled(r, a);
  });
});
