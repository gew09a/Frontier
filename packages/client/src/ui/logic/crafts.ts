import { FRONT_MATERIALS, STEP_RANKS, bestOf, knowsLand, powerOf } from '@frontier/shared/frontline';
import { AT_HOME, ITEM_BASES, PROFILES, REGIONS, REGION_IDS, TALES, goalOpen, worthOf, gearChange, swapFor, coinText, wearProblem, type ClassId, type Goods, type InventoryState, type ItemInstance, type Profile, type TaleGoal } from '@frontier/shared';
import { FAR_MATERIALS, MATERIAL_LIST, PATTERN_LIST, TRADES, billOf, craftProblem, cutsFor, handFor, hideFrom, knowsPattern, lineName, madeItem, madeKey, materialOf, nextLevelAt, RECIPE_LIST, workshopFee, type CraftFail, type CraftState, type Family, type Line, type MaterialDef, type PatternDef, type TradeId } from '@frontier/shared/crafts';
import type { TaleView } from '../../contracts.ts';
import { STAT_NAMES } from './gear.ts';

/** What the window of a trade shows, worked out without a page: the same rules the server asks. */

const ORDER = ['mainhand', 'twohand', 'offhand', 'head', 'shoulders', 'chest', 'back', 'wrists', 'hands', 'waist', 'legs', 'feet', 'neck', 'finger', 'trinket'];
/** Everything I know how to make in a trade, what I can use myself first, arms before armour. `goods`: what I have, for the recipes among it. */
export const patternsOf = (t: TradeId, c: ClassId, goods: Goods = {}): PatternDef[] => PATTERN_LIST.filter((p) => p.trade === t && knowsPattern(p, goods)).sort((a, b) => Number(forMe(b, c)) - Number(forMe(a, c)) || ORDER.indexOf(ITEM_BASES[a.base]!.slot) - ORDER.indexOf(ITEM_BASES[b.base]!.slot));
export const forMe = (p: PatternDef, c: ClassId): boolean => { const w = ITEM_BASES[p.base]!.classes; return !w || w.includes(c); };
/** What it can be made of, plainest first. */
export const stuffFor = (p: PatternDef): MaterialDef[] => MATERIAL_LIST.filter((m) => m.family === p.bill[0]![0]);
/** The same, without what lies in a land of the second world of which I have not brought home a single piece. */
const stuffKnown = (p: PatternDef, goods: Goods): MaterialDef[] => (AT_HOME ? stuffFor(p) : stuffFor(p).filter((m) => knowsLand(m, goods)));

/** How many steps of the hand further back what I can work is still shown. */
const BEHIND = 4;
/** What to put before somebody who chooses: what he can work and what came just before it, the next one, whatever he carries, and what he has chosen. Not two dozen kinds of iron. */
export const stuffNear = (p: PatternDef, hand: number, goods: Goods, chosen: MaterialDef): MaterialDef[] => {
  const all = stuffKnown(p, goods), next = all.find((m) => m.needs > hand)?.needs ?? 0, last = all.findLast((m) => m.needs <= Math.max(1, hand))?.needs ?? 1;
  return all.filter((m) => m === chosen || (goods[m.id] ?? 0) > 0 || (m.needs >= last - BEHIND && m.needs <= Math.max(last, next)));
};

/** The second world: what I have had in my hands, the plainest, and what comes after the best of those. Of the rest one has only heard. */
export const stuffSeen = (p: PatternDef, goods: Goods, crafts: CraftState, chosen: MaterialDef): MaterialDef[] => {
  const all = stuffKnown(p, goods), had = (m: MaterialDef): boolean => (goods[m.id] ?? 0) > 0 || crafts.made.some((k) => k.endsWith(`/${m.id}`)), best = Math.max(1, ...all.filter(had).map((m) => m.needs)), next = all.find((m) => m.needs > best)?.needs ?? best;
  return all.filter((m) => m === chosen || had(m) || m.needs <= 1 || m.needs === next);
};
/** The best I can work and have enough of; else the best I can work; else the first. */
export function likelyStuff(p: PatternDef, hand: number, goods: Goods): MaterialDef {
  const all = stuffKnown(p, goods), can = all.filter((m) => m.needs <= Math.max(1, hand));
  return can.findLast((m) => billOf(p, m, goods).every((l) => l.have >= l.need)) ?? can.findLast((m) => (goods[m.id] ?? 0) > 0) ?? (AT_HOME ? can.at(-1) : undefined) ?? all[0]!;
}
/** The cuts, the one that would do me the most good first: against what I wear, or by their own worth. */
export function rankCuts(p: PatternDef, m: MaterialDef, cuts: readonly Profile[], hand: number, inv: InventoryState | null, c: ClassId): Profile[] {
  if (!inv) return [...cuts];
  const gear = Object.values(inv.gear), score = new Map(cuts.map((x) => { const it = madeItem(p, m, x.id, hand, ''), { off } = swapFor(inv.gear, it); return [x.id, worthOf(gearChange(gear, it, off.map((o) => inv.gear[o]!)), x.role, c)]; }));
  return [...cuts].sort((a, b) => score.get(b.id)! - score.get(a.id)!);
}
/** The one for whoever has not chosen: `role` for what he is after, else to hurt things, else what there is. */
export function likelyCut(p: PatternDef, m: MaterialDef, hand: number, inv: InventoryState | null, c: ClassId, role: Profile['role'] = 'damage'): Profile {
  const every = cutsFor(p, forMe(p, c) ? c : null), some = every.filter((x) => x.role === role);
  return rankCuts(p, m, some.length ? some : every, hand, inv, c)[0]!;
}
/** What it would be, in numbers: "4 power, 8 health". */
export const cutPoints = (p: PatternDef, m: MaterialDef, x: Profile, hand: number): string => Object.entries(madeItem(p, m, x.id, Math.max(hand, m.needs), '').stats).filter(([k, v]) => k !== 'armor' && v > 0).sort((a, b) => (AT_HOME ? 0 : Number(b[0] === 'power') - Number(a[0] === 'power')) || b[1] - a[1]).map(([k, v]) => `${v} ${STAT_NAMES[k as keyof typeof STAT_NAMES].toLowerCase()}`).join(', ');
export const PURPOSE: Readonly<Record<Profile['role'], string>> = { damage: 'To hurt things', tank: 'To stand in front', heal: 'To keep others standing' };
export const cutName = (id: string): string => PROFILES[id as keyof typeof PROFILES]?.suffix ?? '';

/** Somebody who has asked for a thing of this trade. */
export interface Order { tale: string; goal: Extract<TaleGoal, { t: 'make' }>; name: string }
export const ordersFor = (tales: TaleView, t: TradeId): Order[] => tales.log.flatMap((w): Order[] => { const d = TALES[w.id]; return d ? d.goals.flatMap((g, i): Order[] => (g.t === 'make' && goalOpen(d, w.parts, i) && g.patterns.some((p) => p.startsWith(`${t}:`)) ? [{ tale: w.id, goal: g, name: d.name }] : [])) : []; });

export interface Plan { item: ItemInstance; bill: Line[]; fee: number; first: boolean; why: CraftFail | 'away' | null; words: string; /** At which hand the next item level comes. */ next: number | null }
/** All there is to say about one thing I might make. */
export function planOf(p: PatternDef, m: MaterialDef, cut: Profile, me: { crafts: CraftState; inv: InventoryState | null; name: string; near: boolean; room: number }, forOrder: boolean): Plan {
  const hand = Math.max(m.needs, handFor(me.crafts, p.trade, m)), item = madeItem(p, m, cut.id, hand, me.name), goods = me.inv?.goods ?? {}, bill = billOf(p, m, goods), fee = forOrder ? 0 : workshopFee(item);
  const fail = craftProblem({ pattern: p.id, of: m.id, cut: cut.id, crafts: me.crafts, goods, coins: forOrder ? Infinity : me.inv?.coins ?? 0, room: forOrder ? 1 : me.room }), why = fail ?? (me.near ? null : 'away'), short = bill.findIndex((l) => l.have < l.need);
  const words = why === null ? '' : why === 'short' ? `${bill[short]!.need - bill[short]!.have} more ${lineName(bill[short]!, m, short)}` : why === 'coins' ? `You need ${coinText(fee)} for the coal and the place` : why === 'full' ? 'Your bag is full' : why === 'away' && !AT_HOME ? 'Step up to a bench or into a workshop' : why === 'away' ? `Step up to ${TRADES[p.trade].place}${TRADES[p.trade].where ? `. There is one in ${TRADES[p.trade].where}` : ''}` : why === 'hand' ? `Takes hand ${m.needs}` : why === 'recipe' ? 'You have not found this recipe' : why === 'trade' ? `Take up ${TRADES[p.trade].name.toLowerCase()} first` : 'That cannot be made';
  return { item, bill, fee, first: !me.crafts.made.includes(madeKey(p, m)), why, words, next: nextLevelAt(m, hand) };
}
/** Recipes of a trade, how many I have, and who carries the rest. */
export function recipesOf(t: TradeId, goods: Goods): { have: number; of: number; words: string } {
  const all = RECIPE_LIST.filter((r) => r.trade === t), missing = all.filter((r) => !goods[r.good]);
  return { have: all.length - missing.length, of: all.length, words: missing.map((r) => `${r.name}: ${r.where}`).join('\n') };
}
/** What I have been sent for, and have not brought yet. */
export const gatherWants = (tales: TaleView): Set<string> => new Set(tales.log.flatMap((w) => { const d = TALES[w.id]; return d && w.status === 'active' ? d.goals.flatMap((g, i) => (g.t === 'gather' && goalOpen(d, w.parts, i) ? [...g.of] : [])) : []; }));
/** From when on somebody can wear it, if not today. */
export const wearsIt = (i: ItemInstance, c: ClassId, level: number): boolean => wearProblem(i, c, level) === null;

export interface Store { m: MaterialDef; n: number }
/** The stores: what I have, by family, plainest first. */
export const storesOf = (goods: Goods): Store[] => MATERIAL_LIST.flatMap((m) => { const n = goods[m.id] ?? 0; return n > 0 ? [{ m, n }] : []; });
const LIES: Readonly<Record<Family, string>> = { metal: 'In rock and on steep ground, in', timber: 'Fallen, where trees stand, in', fibre: 'On open ground, in', hide: 'On beasts in', herb: 'In' };
const FAR_IN: Readonly<Partial<Record<string, string>>> = Object.fromEntries(REGION_IDS.map((id) => [id, REGIONS[id].name.replace(/^The /, 'the ')]));
export const WHERE: Readonly<Record<string, string>> = {
  bloom: 'In the banks of the Lark and round Stillmere, in Briarvale', lark_ash: 'Fallen, in the low woods of Briarvale', nettle: 'Along walls, by barns and burnt houses, in Briarvale', thin_hide: 'On beasts up to level 5',
  candle_iron: 'In rock and old workings of the vale\'s upland, and in the west of Hollowdown', ridge_fir: 'Thrown by the wind, in the fir woods of the north', heath_flax: 'On the open moor, and on fields nobody works', sound_hide: 'On beasts from level 6',
  ewe_iron: 'In the chalk of Hollowdown\'s slopes', hedge_elm: 'In and under the old hedges of Hollowdown', down_wool: 'On thorns, wherever sheep have been, in Hollowdown', heavy_hide: 'On beasts from level 11',
  ...Object.fromEntries(FRONT_MATERIALS.map((m) => [m.id, m.needs >= STEP_RANKS[3] ? bestOf(m.id) : m.region ? `${LIES[m.family]} ${FAR_IN[m.region] ?? 'the far country'}, and on whoever holds it` : `On beasts of power ${powerOf(hideFrom(m.id))} and up`])),
  ...Object.fromEntries(FAR_MATERIALS.map((m) => [m.id, m.region ? `${LIES[m.family]} ${FAR_IN[m.region] ?? 'far off'}` : `On beasts from level ${hideFrom(m.id)}`])),
};
export { materialOf };
