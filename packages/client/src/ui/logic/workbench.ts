import { TALES, goalCountOf, type ClassId, type Goods, type InventoryState, type ItemInstance, type Profile, type WireTale } from '@frontier/shared';
import { OPEN_TRADES, PATTERN_LIST, billOf, handFor, nextToMake, hideFrom, knowsPattern, lineName, madeItem, materialOf, type CraftState, type Line, type MaterialDef, type PatternDef } from '@frontier/shared/crafts';
import { powerOf, sameLand } from '@frontier/shared/frontline';
import { WHERE, forMe, likelyCut, stuffFor } from './crafts.ts';
import { gainFor } from './gain.ts';

/**
 * The first page of the bench in the second world: what I could make that is better than what I wear, and what of that I can make now. Nobody chooses a trade, a
 * material or a cut for it: whoever wants to finds all of that behind "All recipes". Worked out without a page.
 */
export interface Need { readonly id: string; readonly name: string; readonly have: number; readonly need: number; readonly family: MaterialDef['family'] }
export interface Offer {
  readonly pattern: PatternDef; readonly of: MaterialDef; readonly cut: Profile; readonly item: ItemInstance; readonly needs: readonly Need[];
  /** All of it is there. */ readonly ready: boolean; /** So much more power with it. */ readonly gain: number;
  /** A quest of mine asks for this very thing. */ readonly asked: boolean;
}
/** What a quest of mine wants made at a bench, from the moment I have it: also while I am still out for the wood. Null: nothing. */
export function askedFor(log: readonly WireTale[], c: ClassId, inv: InventoryState | null): PatternDef | null {
  for (const t of log) { const d = t.status === 'ready' || !inv ? undefined : TALES[t.id], g = d?.goals.find((q, i) => q.t === 'war' && q.act === 'made' && !q.plot && (t.parts[i] ?? 0) < goalCountOf(q)); if (g?.t === 'war') return nextToMake(c, inv!.gear, inv!.bag, inv!.goods, g.only)?.pattern ?? null; }
  return null;
}
const ARMS = new Set(['mainhand', 'twohand']);
/** What it is, in the word everybody knows: "Weapon", "Chest". */
export const SLOT_NAME: Readonly<Record<string, string>> = { mainhand: 'Weapon', twohand: 'Two-handed weapon', offhand: 'Off hand', head: 'Head', shoulders: 'Shoulders', chest: 'Chest', back: 'Cloak', wrists: 'Wrists', hands: 'Gloves', waist: 'Belt', legs: 'Legs', feet: 'Boots', neck: 'Necklace', finger: 'Ring', trinket: 'Trinket' };
const needsOf = (bill: readonly Line[], m: MaterialDef): Need[] => bill.map((l, i) => { const name = lineName(l, m, i), id = l.rare?.id ?? (i === 0 ? m.id : l.of[0]?.[0] ?? sameLand(m).find((x) => x.name === name)?.id ?? sameLand(m).find((x) => x.family === l.family)!.id); return { id, name, have: l.have, need: l.need, family: l.family }; });
const shortOf = (n: readonly Need[]): number => n.reduce((s, l) => s + Math.max(0, l.need - l.have), 0);

/** Everything of use to me, best first: what a quest asks for, then what I can make now, arms before armor and the greatest gain before the smaller; then what I am still short of, the nearest to done first. */
export function offersFor(c: ClassId, inv: InventoryState, crafts: CraftState, log: readonly WireTale[]): Offer[] {
  const want = askedFor(log, c, inv), goods: Goods = inv.goods, best = new Map<string, Offer>();
  for (const p of PATTERN_LIST) {
    if (!OPEN_TRADES.includes(p.trade) || !forMe(p, c) || !knowsPattern(p, goods)) continue;
    // Of every stuff that would make something better than what I wear: the best I have enough of, else the plainest.
    let pick: Offer | null = null;
    for (const m of stuffFor(p)) {
      const hand = Math.max(m.needs, handFor(crafts, p.trade, m)), cut = likelyCut(p, m, hand, inv, c), item = madeItem(p, m, cut.id, hand, ''), g = gainFor(item, inv, c), gain = g.then - g.mine, asked = p === want;
      if (gain <= 0 && !asked) continue;
      const needs = needsOf(billOf(p, m, goods), m), ready = needs.every((l) => l.have >= l.need);
      if (!pick || (ready && (!pick.ready || gain > pick.gain))) pick = { pattern: p, of: m, cut, item, needs, ready, gain, asked };
    }
    if (!pick) continue;
    // The same thing by another trade: whichever I can make, or am nearer to.
    const had = best.get(p.base); if (!had || Number(pick.asked) > Number(had.asked) || (pick.asked === had.asked && (Number(pick.ready) > Number(had.ready) || (pick.ready === had.ready && shortOf(pick.needs) < shortOf(had.needs))))) best.set(p.base, pick);
  }
  const arm = (o: Offer): number => (ARMS.has(o.item.slot) ? 1 : 0);
  return [...best.values()].sort((a, b) => Number(b.asked) - Number(a.asked) || Number(b.ready) - Number(a.ready) || (a.ready ? arm(b) - arm(a) || b.gain - a.gain : shortOf(a.needs) - shortOf(b.needs) || b.gain - a.gain));
}

const LOOKS: Readonly<Record<string, string>> = { metal: 'gray lumps in the rocks', timber: 'trees with a pale ring around the trunk, and fallen trunks', fibre: 'flax plants in the meadows', hide: 'from animals: hunt goats, deer and wolves' };
const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'] as const;
/** Which way it is from here, as the map has it: north is up. */
export const wayTo = (dx: number, dz: number): string => WAYS[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8]!;
/** Where to get what is missing, in one line. `near`: the nearest of it that stands there for me just now, as far as I know. */
export function whereToGet(n: Need, near: { dx: number; dz: number } | null): string {
  const m = materialOf(n.id); if (!m) return '';
  if (m.family === 'hide' && m.needs <= 1) return `${m.name}: ${LOOKS.hide}`;
  if (m.family === 'hide') return `${m.name}: from animals with ${powerOf(hideFrom(m.id))} power or more`;
  return near ? `${m.name}: ${LOOKS[m.family] ?? ''}. The nearest is ${Math.max(5, Math.round(Math.hypot(near.dx, near.dz) / 5) * 5)} m ${wayTo(near.dx, near.dz)} of here` : m.needs <= 1 ? `${m.name}: ${LOOKS[m.family] ?? ''}` : `${m.name}: ${WHERE[m.id] ?? ''}`;
}
