import { ITEM_BASES, PROFILES, TALES, goalOpen, worthOf, gearChange, swapFor, coinText, wearProblem, type ClassId, type Goods, type InventoryState, type ItemInstance, type Profile, type TaleGoal } from '@frontier/shared';
import { MATERIAL_LIST, PATTERN_LIST, TRADES, billOf, craftProblem, cutsFor, handIn, lineName, madeItem, madeKey, materialOf, nextLevelAt, workshopFee, type CraftFail, type CraftState, type Line, type MaterialDef, type PatternDef, type TradeId } from '@frontier/shared/crafts';
import type { TaleView } from '../../contracts.ts';
import { STAT_NAMES } from './gear.ts';

/** What the window of a trade shows, worked out without a page: the same rules the server asks. */

const ORDER = ['mainhand', 'twohand', 'offhand', 'head', 'shoulders', 'chest', 'back', 'wrists', 'hands', 'waist', 'legs', 'feet'];
/** Everything a trade can make, what I can use myself first, arms before armour. */
export const patternsOf = (t: TradeId, c: ClassId): PatternDef[] => PATTERN_LIST.filter((p) => p.trade === t).sort((a, b) => Number(forMe(b, c)) - Number(forMe(a, c)) || ORDER.indexOf(ITEM_BASES[a.base]!.slot) - ORDER.indexOf(ITEM_BASES[b.base]!.slot));
export const forMe = (p: PatternDef, c: ClassId): boolean => { const w = ITEM_BASES[p.base]!.classes; return !w || w.includes(c); };
/** What it can be made of, plainest first. */
export const stuffFor = (p: PatternDef): MaterialDef[] => MATERIAL_LIST.filter((m) => m.family === p.bill[0]![0]);

/** The best I can work and have enough of; else the best I can work; else the first. */
export function likelyStuff(p: PatternDef, hand: number, goods: Goods): MaterialDef {
  const all = stuffFor(p), can = all.filter((m) => m.needs <= Math.max(1, hand));
  return can.findLast((m) => billOf(p, m, goods).every((l) => l.have >= l.need)) ?? can.findLast((m) => (goods[m.id] ?? 0) > 0) ?? can.at(-1) ?? all[0]!;
}
/** The cut that would do me the most good, for whoever has not chosen one. */
export function likelyCut(p: PatternDef, m: MaterialDef, hand: number, inv: InventoryState | null, c: ClassId): Profile {
  const all = cutsFor(p, forMe(p, c) ? c : null);
  if (!inv) return all[0]!;
  const score = (x: Profile): number => { const it = madeItem(p, m, x.id, hand, ''), { off } = swapFor(inv.gear, it); return worthOf(gearChange(Object.values(inv.gear), it, off.map((o) => inv.gear[o]!)), 'damage', c); };
  return all.reduce((a, b) => (score(b) > score(a) + 0.01 ? b : a));
}
/** "Power, critical hits": what most of its points go into. */
export const cutWords = (x: Profile): string => Object.entries(x.shares).filter(([, v]) => v >= 0.14).sort((a, b) => b[1] - a[1]).map(([k]) => STAT_NAMES[k as keyof typeof STAT_NAMES].toLowerCase()).join(', ').replace(/^./, (s) => s.toUpperCase());
export const PURPOSE: Readonly<Record<Profile['role'], string>> = { damage: 'To hurt things', tank: 'To stand in front', heal: 'To keep others standing' };
export const cutName = (id: string): string => PROFILES[id as keyof typeof PROFILES]?.suffix ?? '';

/** Somebody who has asked for a thing of this trade. */
export interface Order { tale: string; goal: Extract<TaleGoal, { t: 'make' }>; name: string }
export const ordersFor = (tales: TaleView, t: TradeId): Order[] => tales.log.flatMap((w): Order[] => { const d = TALES[w.id]; return d ? d.goals.flatMap((g, i): Order[] => (g.t === 'make' && goalOpen(d, w.parts, i) && g.patterns.some((p) => p.startsWith(`${t}:`)) ? [{ tale: w.id, goal: g, name: d.name }] : [])) : []; });

export interface Plan { item: ItemInstance; bill: Line[]; fee: number; first: boolean; why: CraftFail | 'away' | null; words: string; /** At which hand the next item level comes. */ next: number | null }
/** All there is to say about one thing I might make. */
export function planOf(p: PatternDef, m: MaterialDef, cut: Profile, me: { crafts: CraftState; inv: InventoryState | null; name: string; near: boolean; room: number }, forOrder: boolean): Plan {
  const hand = Math.max(m.needs, handIn(me.crafts, p.trade)), item = madeItem(p, m, cut.id, hand, me.name), goods = me.inv?.goods ?? {}, bill = billOf(p, m, goods), fee = forOrder ? 0 : workshopFee(item);
  const fail = craftProblem({ pattern: p.id, of: m.id, cut: cut.id, crafts: me.crafts, goods, coins: forOrder ? Infinity : me.inv?.coins ?? 0, room: forOrder ? 1 : me.room }), why = fail ?? (me.near ? null : 'away'), short = bill.findIndex((l) => l.have < l.need);
  const words = why === null ? '' : why === 'short' ? `${bill[short]!.need - bill[short]!.have} more ${lineName(bill[short]!, m, short)}` : why === 'coins' ? `The place costs ${coinText(fee)}` : why === 'full' ? 'Your bag is full' : why === 'away' ? `Step up to ${TRADES[p.trade].place}` : why === 'hand' ? `Takes hand ${m.needs}` : why === 'trade' ? `Take up ${TRADES[p.trade].name.toLowerCase()} first` : 'That cannot be made';
  return { item, bill, fee, first: !me.crafts.made.includes(madeKey(p, m)), why, words, next: nextLevelAt(m, hand) };
}
/** From when on somebody can wear it, if not today. */
export const wearsIt = (i: ItemInstance, c: ClassId, level: number): boolean => wearProblem(i, c, level) === null;

export interface Store { m: MaterialDef; n: number }
/** The stores: what I have, by family, plainest first. */
export const storesOf = (goods: Goods): Store[] => MATERIAL_LIST.flatMap((m) => { const n = goods[m.id] ?? 0; return n > 0 ? [{ m, n }] : []; });
export const WHERE: Readonly<Record<string, string>> = {
  bloom: 'In the banks of the Lark and round Stillmere, in Briarvale', lark_ash: 'Fallen, in the low woods of Briarvale', nettle: 'Along walls, by barns and burnt houses, in Briarvale', thin_hide: 'On beasts up to level 5',
  candle_iron: 'In rock and old workings of the vale\'s upland, and in the west of Hollowdown', ridge_fir: 'Thrown by the wind, in the fir woods of the north', heath_flax: 'On the open moor, and on fields nobody works', sound_hide: 'On beasts from level 6',
  ewe_iron: 'In the chalk of Hollowdown\'s slopes', hedge_elm: 'In and under the old hedges of Hollowdown', down_wool: 'On thorns, wherever sheep have been, in Hollowdown', heavy_hide: 'On beasts from level 11',
};
export { materialOf };
