import { BARTER_PLACES, GOODS, INVENTORY_SIZE, coinText, isLopsided, keepsGood, keepsItem, stackOf, worthOfHalf, type InventoryState, type ItemInstance, type Offer, type Weight, type WireBarter, type WireHalf, type WireThing } from '@frontier/shared';

/** What lies on the table between two players, seen from my side. Pure. */

type Put = { offer: Offer } | { why: string };
export const putItem = (offer: Offer, item: ItemInstance): Put => {
  const kept = keepsItem(item);
  if (kept) return { why: kept };
  if (offer.things.some((t) => 'uid' in t && t.uid === item.uid)) return { offer };
  return offer.things.length >= BARTER_PLACES ? { why: `There is room for ${BARTER_PLACES} things` } : { offer: { ...offer, things: [...offer.things, { uid: item.uid }] } };
};
/** `n`: how many of them are to lie there; never more than I have, and none takes it off. */
export const putGood = (offer: Offer, id: string, n: number, have: number): Put => {
  const kept = keepsGood(id), at = offer.things.findIndex((t) => 'good' in t && t.good === id), want = Math.max(0, Math.min(have, Math.floor(n) || 0));
  if (kept) return { why: kept };
  if (want === 0) return { offer: at < 0 ? offer : { ...offer, things: offer.things.filter((_, i) => i !== at) } };
  if (at >= 0) return { offer: { ...offer, things: offer.things.map((t, i) => (i === at ? { good: id, n: want } : t)) } };
  return offer.things.length >= BARTER_PLACES ? { why: `There is room for ${BARTER_PLACES} things` } : { offer: { ...offer, things: [...offer.things, { good: id, n: want }] } };
};
export const takeOut = (offer: Offer, i: number): Offer => ({ ...offer, things: offer.things.filter((_, at) => at !== i) });
export const countOf = (offer: Offer, id: string): number => { const t = offer.things.find((x) => 'good' in x && x.good === id); return t && 'good' in t ? t.n : 0; };

const keyOf = (t: WireThing): string => ('item' in t ? t.item.uid : t.good);
const nameOf = (t: WireThing): string => ('item' in t ? t.item.name : `${t.n > 1 ? `${t.n} ` : ''}${GOODS[t.good]?.name ?? t.good}`);
const listOf = (all: readonly string[]): string => (all.length > 3 ? `${all.length} things` : all.join(', ').replace(/, ([^,]*)$/, ' and $1'));

export interface Change { /** Places in the new half that hold something else than before, or another number of it. */ things: ReadonlySet<number>; coins: boolean; /** There is less in it than there was: worth a second look. */ less: boolean; /** In words; null: nothing is different. */ text: string | null }
/** What somebody has done to his half. */
export function changeOf(was: WireHalf, now: WireHalf, name: string): Change {
  const before = new Map(was.things.map((t) => [keyOf(t), t])), things = new Set<number>(), came: string[] = [], fewer: string[] = [];
  now.things.forEach((t, i) => {
    const old = before.get(keyOf(t));
    before.delete(keyOf(t));
    if (!old) { things.add(i); came.push(nameOf(t)); } else if ('good' in t && 'good' in old && t.n !== old.n) { things.add(i); (t.n < old.n ? fewer : came).push(`${GOODS[t.good]?.name ?? t.good}: now ${t.n} instead of ${old.n}`); }
  });
  const gone = [...before.values()].map(nameOf), coins = was.coins !== now.coins, less = gone.length > 0 || fewer.length > 0 || now.coins < was.coins;
  const said = [
    gone.length > 0 ? `${name} has taken back ${listOf(gone)}${coins && now.coins === 0 ? ' and the money' : ''}${came.length > 0 ? ` and put in ${listOf(came)}` : ''}` : came.length > 0 ? `${name} adds ${listOf(came)}` : null,
    fewer.length > 0 ? listOf(fewer) : null,
    coins ? (was.coins === 0 ? `${name} adds ${coinText(now.coins)}` : now.coins === 0 ? gone.length > 0 ? null : `${name} has taken back the money` : `Money: ${coinText(now.coins)} instead of ${coinText(was.coins)}`) : null,
  ].filter((x) => x !== null);
  return { things, coins, less, text: said.length > 0 ? `${said.join('. ')}.` : null };
}

/** Why it could not be done as it lies there, from my side. The server looks at both. */
export function noRoom(inv: InventoryState, gives: Offer, gets: WireHalf): string | null {
  const out = gives.things.filter((t) => 'uid' in t).length, into = gets.things.filter((t) => 'item' in t).length;
  if (into > 0 && inv.bag.length - out + into > INVENTORY_SIZE) return `Your bag has no room for that. Make ${inv.bag.length - out + into - INVENTORY_SIZE} free.`;
  for (const t of gets.things) if ('good' in t && (inv.goods[t.good] ?? 0) - countOf(gives, t.good) + t.n > stackOf(t.good)) return `You cannot carry more than ${stackOf(t.good)} of ${GOODS[t.good]!.name}.`;
  return null;
}
/** Whether one of the two is making a present of it. */
export const present = (mine: WireHalf, theirs: WireHalf): 'mine' | 'theirs' | null => {
  const [a, b] = [mine, theirs].map((h) => ({ worth: worthOfHalf(h), coins: h.coins })) as [Weight, Weight];
  return isLopsided(a, b) ? 'mine' : isLopsided(b, a) ? 'theirs' : null;
};

/** What the one button does now, and what it says. `wait`: not yet, or not any more. */
export type Step = { does: 'lock' | 'accept' | null; text: string };
export function stepOf(b: Pick<WireBarter, 'name' | 'mine' | 'theirs'>, pauseMs: number): Step {
  if (!b.mine.locked) return { does: 'lock', text: 'Lock my side' };
  if (!b.theirs.locked) return { does: null, text: `${b.name} is still choosing` };
  if (b.mine.accepted) return { does: null, text: `Waiting for ${b.name}` };
  return pauseMs > 0 ? { does: null, text: `Look first… ${Math.ceil(pauseMs / 100) / 10}` } : { does: 'accept', text: 'Accept the trade' };
}
export const stateOf = (h: WireHalf): 'open' | 'locked' | 'accepted' => (h.accepted ? 'accepted' : h.locked ? 'locked' : 'open');
