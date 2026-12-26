import { describe, expect, it } from 'vitest';
import {
  BARTER_PLACES, INVENTORY_SIZE, MAX_COINS, NOTHING, STEEDS, emptyGear, exchange, isLopsided, itemWorth, keepsGood, keepsItem, mulberry32, offerProblem, rollItem, sameOffer, shown, stackOf, stillThere, worthOfHalf,
  type Goods, type InventoryState, type ItemInstance, type Offer,
} from '../src/index.ts';
import { clientMsgSchema } from '../src/validation.ts';

const rng = mulberry32(5);
const item = (uid: string, o: Partial<ItemInstance> = {}): ItemInstance => ({ ...rollItem('charm', 6, 'rare', rng, uid), ...o });
const inv = (bag: ItemInstance[] = [], coins = 0, goods: Goods = {}): InventoryState => ({ bag, gear: emptyGear(), total: {}, coins, goods });
const things = (...t: Offer['things'][number][]): Offer => ({ things: t, coins: 0 });

describe('what may be given', () => {
  const me = inv([item('a'), item('b', { bound: true })], 500, { bread: 5, horse_brown: 1, thin_hide: 120 });
  it('is what lies in the bag and belongs to nobody for good', () => {
    expect(offerProblem(me, { things: [{ uid: 'a' }, { good: 'bread', n: 5 }, { good: 'thin_hide', n: 120 }], coins: 500 })).toBeNull();
    expect(offerProblem(me, NOTHING)).toBeNull();
    expect(keepsItem(me.bag[1]!)).toMatch(/yours alone/);
    expect(offerProblem(me, things({ uid: 'b' }))).toMatch(/yours alone/);
    for (const s of STEEDS) expect(keepsGood(s.good)).toMatch(/horse/);
    expect(offerProblem(me, things({ good: 'horse_brown', n: 1 }))).toMatch(/horse/);
  });
  it('does not include what is worn, what is elsewhere, and what does not exist', () => {
    const worn = item('w'), dressed = { ...me, gear: { ...emptyGear(), trinket1: worn } };
    expect(offerProblem(dressed, things({ uid: 'w' }))).toMatch(/not in your bag/);
    expect(offerProblem(me, things({ uid: 'nobody' }))).toMatch(/not in your bag/);
    for (const good of ['gold', '__proto__', 'constructor', 'toString']) expect(offerProblem(me, things({ good, n: 1 })), good).toMatch(/Nobody knows/);
  });
  it.each([0, -1, 1.5, NaN, Infinity, 6, 1e12, 2 ** 53])('is a whole number of things one has: not %s of five', (n) => {
    expect(offerProblem(me, things({ good: 'bread', n }))).not.toBeNull();
  });
  it.each([-1, 0.5, NaN, Infinity, 501, 2 ** 53])('is money one has: not %s of 500', (coins) => {
    expect(offerProblem(me, { things: [], coins })).not.toBeNull();
  });
  it('is given once, and fits on the table', () => {
    expect(offerProblem(me, things({ uid: 'a' }, { uid: 'a' }))).toMatch(/twice/);
    expect(offerProblem(me, things({ good: 'bread', n: 3 }, { good: 'bread', n: 2 }))).toMatch(/twice/);
    const many = inv(Array.from({ length: 9 }, (_, i) => item(`m${i}`)));
    expect(offerProblem(many, things(...many.bag.map((i) => ({ uid: i.uid }))))).toMatch(new RegExp(`${BARTER_PLACES}`));
  });
  it('shrinks when it has gone another way in the meantime, and is the same object when it has not', () => {
    const o: Offer = { things: [{ uid: 'a' }, { good: 'bread', n: 4 }, { good: 'thin_hide', n: 3 }], coins: 400 };
    expect(stillThere(me, o)).toBe(o);
    expect(stillThere({ ...me, bag: [], goods: { bread: 2 }, coins: 90 }, o)).toEqual({ things: [{ good: 'bread', n: 2 }], coins: 90 });
    expect(sameOffer(o, { ...o, things: o.things.map((t) => ({ ...t })) })).toBe(true);
    for (const other of [{ ...o, coins: 1 }, { ...o, things: o.things.slice(1) }, { ...o, things: [...o.things].reverse() }, { ...o, things: [{ uid: 'a' }, { good: 'bread', n: 3 }, { good: 'thin_hide', n: 3 }] }]) expect(sameOffer(o, other)).toBe(false);
    expect(shown(me, o)).toEqual([{ item: me.bag[0] }, { good: 'bread', n: 4 }, { good: 'thin_hide', n: 3 }]);
  });
});

describe('the exchange', () => {
  it('moves everything, makes nothing, and leaves both bags as they were', () => {
    const [x, y, z] = [item('x'), item('y'), item('z')], a = inv([x, y], 300, { bread: 5 }), b = inv([z], 50, { bread: 1, potion: 2 }), before = JSON.stringify([a, b]);
    const r = exchange(a, { things: [{ uid: 'x' }, { good: 'bread', n: 5 }], coins: 120 }, b, { things: [{ uid: 'z' }, { good: 'potion', n: 1 }], coins: 50 });
    if (!r.ok) throw new Error(r.why);
    expect(r.a).toMatchObject({ bag: [y, z], coins: 230, goods: { potion: 1 } });
    expect(r.b).toMatchObject({ bag: [x], coins: 120, goods: { bread: 6, potion: 1 } });
    expect(r.a.goods).not.toHaveProperty('bread');
    // The very same object, uid and all.
    expect(r.b.bag[0]).toBe(x);
    expect(JSON.stringify([a, b])).toBe(before);
  });
  it('keeps the sum of everything, whatever two people think of', () => {
    const die = mulberry32(99), n = (max: number): number => Math.floor(die() * (max + 1));
    for (let round = 0; round < 400; round++) {
      const side = (k: string): InventoryState => inv(Array.from({ length: n(INVENTORY_SIZE) }, (_, i) => item(`${k}${i}`)), n(5000), { bread: 1 + n(98), thin_hide: 1 + n(998) });
      const offer = (i: InventoryState): Offer => ({ things: [...i.bag.filter(() => die() < 0.15).slice(0, 6).map((x) => ({ uid: x.uid })), ...(die() < 0.5 ? [{ good: 'bread', n: 1 + n(i.goods.bread! - 1) }] : [])], coins: n(i.coins) });
      const a = side('a'), b = side('b'), r = exchange(a, offer(a), b, offer(b));
      if (!r.ok) continue;
      const uids = (l: InventoryState[]): string[] => l.flatMap((i) => i.bag.map((x) => x.uid)).sort(), sum = (l: InventoryState[], f: (i: InventoryState) => number): number => l.reduce((s, i) => s + f(i), 0);
      expect(uids([r.a, r.b])).toEqual(uids([a, b]));
      for (const f of [(i: InventoryState) => i.coins, (i: InventoryState) => i.goods.bread ?? 0, (i: InventoryState) => i.goods.thin_hide ?? 0]) expect(sum([r.a, r.b], f)).toBe(sum([a, b], f));
      expect(Math.max(r.a.bag.length, r.b.bag.length)).toBeLessThanOrEqual(INVENTORY_SIZE);
    }
  });
  it('needs room on both sides, and what leaves makes room', () => {
    const full = inv(Array.from({ length: INVENTORY_SIZE }, (_, i) => item(`f${i}`))), other = inv([item('o')]);
    expect(exchange(full, NOTHING, other, things({ uid: 'o' }))).toMatchObject({ ok: false, who: 'a', why: expect.stringMatching(/Your bag has no room/) });
    expect(exchange(other, things({ uid: 'o' }), full, NOTHING)).toMatchObject({ ok: false, who: 'b' });
    expect(exchange(full, things({ uid: 'f0' }), other, things({ uid: 'o' })).ok).toBe(true);
    const laden = inv([], 0, { bread: stackOf('bread') });
    expect(exchange(laden, NOTHING, inv([], 0, { bread: 1 }), things({ good: 'bread', n: 1 }))).toMatchObject({ ok: false, who: 'a', why: expect.stringMatching(/cannot carry more/) });
    expect(exchange(inv([], MAX_COINS), NOTHING, inv([], 1), { things: [], coins: 1 })).toMatchObject({ ok: false, who: 'a' });
  });
  it('looks at both once more, and at a thing that is in two places', () => {
    const a = inv([item('x')], 10);
    expect(exchange(a, { things: [], coins: 11 }, inv(), NOTHING)).toMatchObject({ ok: false, who: 'a' });
    expect(exchange(a, NOTHING, inv(), things({ uid: 'x' }))).toMatchObject({ ok: false, who: 'b' });
    expect(exchange(a, things({ uid: 'x' }), inv([item('x')]), NOTHING).ok).toBe(false);
    expect(exchange(a, things({ uid: 'x' }), { ...inv(), gear: { ...emptyGear(), trinket1: item('x') } }, NOTHING).ok).toBe(false);
  });
});

it('a lot for nothing is seen, a fair trade and a small present are not', () => {
  const sword = item('s', { ilvl: 20 }), w = worthOfHalf({ things: [{ item: sword }], coins: 0 });
  expect(w).toBe(itemWorth(sword));
  expect(worthOfHalf({ things: [{ good: 'potion', n: 3 }], coins: 7 })).toBe(31);
  const gear = (worth: number) => ({ worth, coins: 0 }), money = (coins: number) => ({ worth: coins, coins });
  expect(isLopsided(gear(w), money(0))).toBe(true); expect(isLopsided(money(0), gear(w))).toBe(false); expect(isLopsided(gear(w), money(w * 0.6))).toBe(false); expect(isLopsided(gear(30), money(0))).toBe(false);
  // Twice what a smith asks is dear, and still a sale. A fine thing for a few coins is not one.
  expect(isLopsided(money(w * 10), gear(w))).toBe(false); expect(isLopsided(gear(w), money(w * 0.05))).toBe(true); expect(isLopsided(money(w * 60), gear(w))).toBe(true);
});

describe('the message', () => {
  const ok = (cmd: unknown): boolean => clientMsgSchema.safeParse({ t: 'barter', cmd }).success;
  it('has a form, and nothing else gets through', () => {
    expect(ok({ k: 'offer', n: 1, things: [{ uid: '0b0e' }, { good: 'bread', n: 2 }], coins: 5 })).toBe(true);
    expect(ok({ k: 'ask', name: 'Una Mae' })).toBe(true); expect(ok({ k: 'ask', id: 4 })).toBe(true); expect(ok({ k: 'accept', rev: 9 })).toBe(true);
    for (const n of [0, -1, 1.5, 1e9, '3', null]) expect(ok({ k: 'offer', n: 1, things: [{ good: 'bread', n }], coins: 0 }), String(n)).toBe(false);
    for (const coins of [-1, 0.5, 1e12, '5', null]) expect(ok({ k: 'offer', n: 1, things: [], coins }), String(coins)).toBe(false);
    expect(ok({ k: 'offer', n: 1, things: Array.from({ length: 9 }, () => ({ uid: 'x' })), coins: 0 })).toBe(false);
    expect(ok({ k: 'offer', n: 1, things: [{ uid: 'x', good: 'bread', n: 1 }], coins: 0 })).toBe(false);
    expect(ok({ k: 'accept' })).toBe(false); expect(ok({ k: 'accept', rev: 1.5 })).toBe(false); expect(ok({ k: 'give' })).toBe(false);
  });
});
