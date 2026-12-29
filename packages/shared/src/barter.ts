import { GOODS, MAX_COINS, stackOf, type Goods } from './data/goods.ts';
import { itemWorth } from './items/budget.ts';
import { INVENTORY_SIZE } from './items/shelf.ts';
import type { ItemInstance } from './items/types.ts';
import type { Offer, Offered, WireThing } from './protocol/barter.ts';
import type { InventoryState } from './protocol/gear.ts';

/** What two players may exchange, and what comes of it. Pure: the server decides with it, the client says no with it before asking. */

/** Places in one half. */
export const BARTER_PLACES = 8;
/** So near they have to stand, and stay. */
export const BARTER_M = 8;
/** A request nobody answers is off the table after this. */
export const BARTER_ASK_MS = 30_000;
/** After a change nobody can accept for so long. */
export const BARTER_PAUSE_MS = 1500;
export const NOTHING: Offer = { things: [], coins: 0 };

/** Why this piece stays with whoever has it. Null: it may go. */
export const keepsItem = (i: Pick<ItemInstance, 'bound' | 'name'>): string | null => (i.bound ? `${i.name} is yours alone.` : null);
/** The same for what is carried by the handful. One horse handed round would do for everybody, and nobody would buy one. */
export const keepsGood = (id: string): string | null => {
  const def = Object.hasOwn(GOODS, id) ? GOODS[id]! : null;
  return !def ? 'Nobody knows what that is.' : def.kind === 'horse' ? 'A horse knows who it belongs to.' : def.kind === 'recipe' ? 'You have it in your head. That cannot be handed over.' : null;
};

const have = (goods: Goods, id: string): number => (Object.hasOwn(goods, id) ? goods[id]! : 0);
/** So many of this somebody may give away, whatever way there is to do it: to another player, to a merchant, into anything that is posted. What came out of a share stays with him (InventoryState.kept). */
export const freeOf = (inv: Pick<InventoryState, 'goods' | 'kept'>, id: string): number => Math.max(0, have(inv.goods, id) - have(inv.kept ?? {}, id));
/** Why not more of them. */
export const keptWords = (inv: Pick<InventoryState, 'goods' | 'kept'>, id: string): string => { const n = have(inv.kept ?? {}, id); return `${n} of your ${GOODS[id]!.name} came out of your share: to make things of, not to give away.`; };
/** After `used` has gone into something he makes: what came out of a share goes in first. */
export function useKept(kept: Goods | undefined, used: Goods): Goods | undefined {
  if (!kept) return undefined;
  const left = Object.fromEntries(Object.entries(kept).flatMap(([id, n]) => { const m = n - Math.max(0, have(used, id)); return m > 0 ? [[id, m]] : []; }));
  return Object.keys(left).length > 0 ? left : undefined;
}
const whole = (n: number, least: number): boolean => Number.isSafeInteger(n) && n >= least;

/** Why this cannot be offered by whoever has this. Null: it can. Trusts nothing, neither the numbers nor the names. */
export function offerProblem(inv: Pick<InventoryState, 'bag' | 'goods' | 'coins' | 'kept'>, { things, coins }: Offer): string | null {
  if (things.length > BARTER_PLACES) return `There is room for ${BARTER_PLACES} things.`;
  if (!whole(coins, 0)) return 'That is not an amount of money.';
  if (coins > inv.coins) return 'You do not have that much money.';
  const seen = new Set<string>();
  for (const t of things) {
    const key = 'uid' in t ? `i:${t.uid}` : `g:${t.good}`;
    if (seen.has(key)) return 'The same thing cannot be given twice.';
    seen.add(key);
    if ('uid' in t) {
      const item = inv.bag.find((i) => i.uid === t.uid);
      if (!item) return 'That is not in your bag.';
      const kept = keepsItem(item);
      if (kept) return kept;
    } else {
      const kept = keepsGood(t.good);
      if (kept) return kept;
      if (!whole(t.n, 1)) return 'That is not an amount.';
      if (t.n > have(inv.goods, t.good)) return `You do not have that many of ${GOODS[t.good]!.name}.`;
      if (t.n > freeOf(inv, t.good)) return keptWords(inv, t.good);
    }
  }
  return null;
}

/** What is left of an offer after things have gone another way: sold, worn, eaten. The same object if nothing has. */
export function stillThere(inv: Pick<InventoryState, 'bag' | 'goods' | 'coins' | 'kept'>, offer: Offer): Offer {
  if (offerProblem(inv, offer) === null) return offer;
  const things = offer.things.flatMap((t): Offered[] => {
    if ('uid' in t) return inv.bag.some((i) => i.uid === t.uid && !keepsItem(i)) ? [t] : [];
    const n = Math.min(t.n, freeOf(inv, t.good));
    return n >= 1 ? [n === t.n ? t : { good: t.good, n }] : [];
  });
  return { things, coins: Math.max(0, Math.min(offer.coins, inv.coins)) };
}
/** Has anything on the table become another thing while it lay there? Only in the second world: a mark comes off it, or it has been fought in. The name of a thing stays the same, so nobody would see it by that. */
export const otherwise = (before: Pick<InventoryState, 'bag'>, now: Pick<InventoryState, 'bag'>, offer: Offer): boolean => offer.things.some((t) => {
  if (!('uid' in t)) return false;
  const a = before.bag.find((i) => i.uid === t.uid), b = now.bag.find((i) => i.uid === t.uid);
  return a !== b && (a?.mark !== b?.mark || (a?.worn ?? 0) !== (b?.worn ?? 0));
});
export const sameOffer = (a: Offer, b: Offer): boolean => a.coins === b.coins && a.things.length === b.things.length
  && a.things.every((t, i) => { const o = b.things[i]!; return 'uid' in t ? 'uid' in o && o.uid === t.uid : 'good' in o && o.good === t.good && o.n === t.n; });

/** With the pieces themselves instead of their names. The offer has been checked. */
export const shown = (inv: Pick<InventoryState, 'bag'>, offer: Offer): WireThing[] => offer.things.flatMap((t): WireThing[] => {
  if ('good' in t) return [{ good: t.good, n: t.n }];
  const item = inv.bag.find((i) => i.uid === t.uid);
  return item ? [{ item }] : [];
});

export type Exchange = { ok: true; a: InventoryState; b: InventoryState } | { ok: false; /** Whose doing it is, and what it is, in words for him and for the other. */ who: 'a' | 'b'; why: string; other: string };

/**
 * Both halves change hands, or nothing does. Everything is looked at once more, against what the two have at this very moment.
 * Things are moved, never made: what comes into one bag is the very object that has left the other.
 */
export function exchange(a: InventoryState, gives: Offer, b: InventoryState, gets: Offer): Exchange {
  const no = (who: 'a' | 'b', why: string, other = 'Something is missing on the other side.'): Exchange => ({ ok: false, who, why, other });
  const pa = offerProblem(a, gives), pb = offerProblem(b, gets);
  if (pa) return no('a', pa);
  if (pb) return no('b', pb);
  const hand = (inv: InventoryState, out: Offer, from: InventoryState, into: Offer): InventoryState | string => {
    const gone = new Set(out.things.flatMap((t) => ('uid' in t ? [t.uid] : [])));
    const come = into.things.flatMap((t) => ('uid' in t ? [from.bag.find((i) => i.uid === t.uid)!] : []));
    const bag = [...inv.bag.filter((i) => !gone.has(i.uid)), ...come];
    // One thing cannot be in two places. If it is, something is broken, and this must not go on from there.
    if (new Set(bag.map((i) => i.uid)).size !== bag.length || come.some((i) => Object.values(inv.gear).some((g) => g?.uid === i.uid))) return 'That cannot be.';
    if (bag.length > INVENTORY_SIZE && come.length > 0) return 'bag';
    const goods: Record<string, number> = { ...inv.goods };
    for (const t of out.things) if ('good' in t) { const left = have(goods, t.good) - t.n; if (left > 0) goods[t.good] = left; else delete goods[t.good]; }
    for (const t of into.things) if ('good' in t) { const n = have(goods, t.good) + t.n; if (n > stackOf(t.good)) return `goods:${t.good}`; goods[t.good] = n; }
    const coins = inv.coins - out.coins + into.coins;
    if (coins > MAX_COINS) return 'coins';
    return { ...inv, bag, goods, coins };
  };
  const full = (who: 'a' | 'b', what: string): Exchange => {
    if (what === 'bag') return no(who, 'Your bag has no room for all of that.', 'The other bag has no room for all of that.');
    if (what === 'coins') return no(who, 'Nobody can carry more money than you would have.', 'Nobody can carry that much money.');
    if (!what.startsWith('goods:')) return no(who, what, what);
    const id = what.slice(6), { name } = GOODS[id]!;
    return no(who, `You cannot carry more than ${stackOf(id)} of ${name}.`, `The other one cannot carry that many of ${name}.`);
  };
  const na = hand(a, gives, b, gets), nb = hand(b, gets, a, gives);
  if (typeof na === 'string') return full('a', na);
  if (typeof nb === 'string') return full('b', nb);
  return { ok: true, a: na, b: nb };
}

// ── What it is worth ────────────────────────────────────────────────────────────

/** In copper, as a merchant pays. Not what people ask of each other, but a merchant knows a sword from a stick. */
export const worthOfHalf = ({ things, coins }: { things: readonly WireThing[]; coins: number }): number =>
  things.reduce((sum, t) => sum + ('item' in t ? itemWorth(t.item) : (GOODS[t.good]?.worth ?? 0) * t.n), coins);
/** Below this nobody minds. */
const A_LOT = 100, FOR_NOTHING = 0.1;
/** A merchant asks five times what he pays (items/budget.ts), and between those two lies every fair price among players. */
const ASKED = 5;
/** `worth`: worthOfHalf; `coins`: how much of that is money, which is worth what it is. */
export interface Weight { worth: number; coins: number }
/**
 * One gives a lot and gets next to nothing, even if what he gives is only worth what a merchant pays, and what he gets all that one
 * asks. An ordinary sale is not meant. A present is a fine thing, but one should know that it is one.
 */
export const isLopsided = (gives: Weight, gets: Weight): boolean => gives.worth >= A_LOT && gets.coins + (gets.worth - gets.coins) * ASKED < gives.worth * FOR_NOTHING;
