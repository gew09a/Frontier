import type { Goods } from '../data/goods.ts';
import { ITEM_BASES } from '../items/bases.ts';
import { ARMOR_WORTH, PER_POINT, itemPoints, itemWorth, levelNeeded, statPoints } from '../items/budget.ts';
import { overThere, statsOf } from '../items/generate.ts';
import { bandOf, weaponStyle, familiesOf, lookKey } from '../items/looks.ts';
import { PROFILES, makerOf, profilesFor, sharesFor, type Profile, type ProfileId, type Shares } from '../items/profiles.ts';
import type { ItemBase, ItemInstance, ItemStats, Rarity } from '../items/types.ts';
import type { ClassId } from '../data/types.ts';
import { FRONT_STEP, STEP_RANKS, ladderOf, rarityAt, sameLand, stepOfStuff } from '../frontline/gear/materials.ts';
import { PACE, costAt } from '../frontline/gear/pace.ts';
import { TOP_STRENGTH } from '../frontline/gear/scale.ts';
import { AT_HOME } from '../which.ts';
import { MATERIAL_LIST, materialOf } from './materials.ts';
import { PATTERN_LIST, knowsPattern, patternOf } from './patterns.ts';
import { handIn } from './trades.ts';
import type { CraftState, Family, MaterialDef, PatternDef, TradeId } from './types.ts';

/**
 * Making a thing: the same on both sides, to the last point. No dice anywhere: what the window shows is what one gets.
 * A made thing is a rare thing of its level, inside the budget of items/budget.ts, neither better nor worse than one found. Only a
 * recipe somebody has found gives a little more (recipes.ts), and that is in its pattern, not in luck.
 */
export const MADE_RARITY: Rarity = 'rare';
/** This much of the points goes where the material wants it. */
export const LEAN = 0.1;
/** So many steps of the hand above what a material needs give one item level more, twice. */
const STEP = AT_HOME ? 3 : FRONT_STEP, MORE = AT_HOME ? 2 : 1;

export const levelOf = (m: MaterialDef, hand: number): number => Math.min(AT_HOME ? Infinity : TOP_STRENGTH, m.ilvl + Math.max(0, Math.min(MORE, Math.floor((hand - m.needs) / STEP))));
/** The second world shows by its colour how good a made thing is. */
const rarityOf = (ilvl: number): Rarity => (AT_HOME ? MADE_RARITY : rarityAt(ilvl));
/** The second world: whoever has made so many different things of a stuff makes everything of it one strength better from then on. */
export const KNOWS_STUFF = 3;
/** So many different things he has made of this stuff, no more than it takes. */
export const workedOf = (s: CraftState, m: MaterialDef): number => Math.min(KNOWS_STUFF, s.made.filter((k) => k.endsWith(`/${m.id}`)).length);
/** How good his hand is at this: what he has learned of the trade, and over there what he has made of this very stuff. Whoever has it in his hands there may work it. */
export const handFor = (s: CraftState, t: TradeId, m: MaterialDef): number => (AT_HOME ? handIn(s, t) : m.needs + (workedOf(s, m) >= KNOWS_STUFF ? FRONT_STEP : 0));
/** At which hand the next one comes, or null. */
export const nextLevelAt = (m: MaterialDef, hand: number): number | null => { const n = Math.floor((hand - m.needs) / STEP); return hand < m.needs || n >= MORE || levelOf(m, 99) === levelOf(m, hand) ? null : m.needs + (n + 1) * STEP; };

/** What a pattern can be cut to. For a class: only what is any use to it. */
export const cutsFor = (p: PatternDef, c: ClassId | null = null): readonly Profile[] => profilesFor(ITEM_BASES[p.base]!, c);

function leaning(shares: Shares, to: MaterialDef['lean']): Shares {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(shares)) out[k] = v * (1 - LEAN);
  out[to] = (out[to] ?? 0) + LEAN;
  return out;
}
function lookOf(b: ItemBase, m: MaterialDef, ilvl: number): string {
  // Nobody sees a ring on anybody. Its look is only for its picture, and that is in the colours of what it is made of.
  if (isSmall(b.slot)) return lookKey(b.slot, 'jewel', m.palettes[0]!);
  const band = bandOf(ilvl), style = b.weapon ? weaponStyle(b, band) : familiesOf(b.armor ?? 'cloak')[band]!;
  return lookKey(b.slot, style.id, m.palettes.find((p) => style.palettes.includes(p)) ?? style.palettes[0]!);
}

const isSmall = (s: ItemBase['slot']): boolean => s === 'finger' || s === 'neck' || s === 'trinket';
const spent = (s: ItemStats): number => statPoints(s) - (s.armor ?? 0) * ARMOR_WORTH;
/** Whole numbers swallow a few points in a hundred on a small thing. Where a pattern promises more than the usual, what they have swallowed comes back as health. */
function statsFor(base: ItemBase, ilvl: number, shares: Shares, quality: number): ItemStats {
  const usual = statsOf(base, ilvl, MADE_RARITY, shares);
  if (quality <= 1) return usual;
  // On a small thing one point more of one kind can cost another its last. Then it is the usual thing, and all of the rest is health: nothing about it is ever less.
  const more = statsOf(base, ilvl, MADE_RARITY, shares, quality), less = Object.entries(usual).some(([k, v]) => k !== 'hp' && (more[k as keyof ItemStats] ?? 0) < v);
  const stats = less ? { ...usual, ...(more.armor ? { armor: more.armor } : {}) } : more, due = spent(usual) + itemPoints(base.slot, ilvl, MADE_RARITY) * (quality - 1);
  const hp = Math.max(spent(stats) > spent(usual) ? 0 : 1, Math.floor((due - spent(stats)) * PER_POINT.hp));
  return hp > 0 ? { ...stats, hp: (stats.hp ?? 0) + hp } : stats;
}

/** The second world: as strong as the stuff makes it, and with all that the plainer stuff below it gave. */
function statsThere(base: ItemBase, m: MaterialDef, ilvl: number, shares: Shares, quality: number): ItemStats {
  const steps = ladderOf(m).map((x) => [x.ilvl, leaning(shares, x.lean)] as const);
  return overThere(base, ilvl, MADE_RARITY, (s) => (steps.findLast(([from]) => from <= s) ?? steps[0]!)[1], quality);
}
/** The thing itself. `hand`: of whoever makes it. The `uid` is only a name until somebody has really made it. */
export function madeItem(p: PatternDef, m: MaterialDef, cut: ProfileId, hand: number, by: string, uid = 'made'): ItemInstance {
  const base = ITEM_BASES[p.base]!, profile = PROFILES[cut], ilvl = levelOf(m, hand);
  return {
    uid, base: p.base, name: `${m.word} ${p.name ?? base.name} ${profile.suffix}`, slot: base.slot, rarity: rarityOf(ilvl), ilvl, req: levelNeeded(ilvl, MADE_RARITY),
    stats: AT_HOME ? statsFor(base, ilvl, leaning(sharesFor(profile, makerOf(base)), m.lean), p.quality ?? 1) : statsThere(base, m, ilvl, sharesFor(profile, makerOf(base)), p.quality ?? 1), look: lookOf(base, m, ilvl), bind: 'equip', made: { by, of: m.id, cut },
  };
}

/** The second world: what was made before a rule about numbers changed holds what it would hold if it were made today. */
export function asMadeToday(i: ItemInstance): ItemInstance {
  const m = AT_HOME || !i.made ? undefined : materialOf(i.made.of), p = m && PATTERN_LIST.find((x) => x.base === i.base && x.bill[0]![0] === m.family), cut = i.made && PROFILES[i.made.cut as ProfileId];
  if (!m || !p || !cut) return i;
  const b = ITEM_BASES[i.base]!, stats = statsThere(b, m, i.ilvl, sharesFor(cut, makerOf(b)), p.quality ?? 1);
  return JSON.stringify(stats) === JSON.stringify(i.stats) ? i : { ...i, stats };
}

// ── What it takes ───────────────────────────────────────────────────────────────

/** Coal, thread, and the use of the place, in copper. */
/** In the second world the camp takes none. */
export const workshopFee = (i: Pick<ItemInstance, 'ilvl' | 'rarity' | 'slot'>): number => (!AT_HOME ? 0 : Math.max(1, Math.round(itemWorth({ ilvl: i.ilvl, rarity: i.rarity, slot: i.slot }) * 0.1)));

/** Which materials of a family are as high as this one: for what holds a thing together, any of its own height or above will do. */
const sidesOf = (family: Family, m: MaterialDef): MaterialDef[] => MATERIAL_LIST.filter((x) => x.family === family && x.needs >= m.needs).sort((a, b) => a.needs - b.needs);

export interface Line { family: Family; need: number; have: number; /** What is taken, and how many of each. */ of: readonly (readonly [string, number])[]; /** The second world: any of the rarest its land has, of whatever kind; this one stands for them in a picture. */ rare?: MaterialDef }
const isArm = (p: PatternDef): boolean => { const s = ITEM_BASES[p.base]!.slot; return s === 'mainhand' || s === 'twohand'; };
/** How much of it this pattern takes, made of this stuff. */
const muchOf = (p: PatternDef, n: number, m: MaterialDef): number => (AT_HOME ? n : costAt(n, stepOfStuff(m), isArm(p)));
/** The bill for this material, against what somebody has: the lowest that will do first, so that nobody sews with his best thread. */
export function billOf(p: PatternDef, m: MaterialDef, have: Goods): Line[] {
  const gone: Record<string, number> = {};
  const line = (family: Family, need: number, from: readonly MaterialDef[]): Line => {
    const of: [string, number][] = [];
    let left = need, all = 0;
    for (const x of from) { const n = Math.max(0, (have[x.id] ?? 0) - (gone[x.id] ?? 0)); all += n; const take = Math.min(n, left); if (take > 0) { of.push([x.id, take]); left -= take; gone[x.id] = (gone[x.id] ?? 0) + take; } }
    return { family, need, have: all, of };
  };
  const bill = p.bill.map(([family, need], i) => line(family, muchOf(p, need, m), i === 0 ? [m] : sidesOf(family, m)));
  if (AT_HOME || stepOfStuff(m) !== 2) return bill;
  // Whatever one has most of goes first: one kind of beast must not be all there is to hunt.
  const best = sameLand(m).filter((x) => x.needs === STEP_RANKS[3]), like = best.find((x) => x.family === m.family) ?? best[0]!;
  bill.push({ ...line(m.family, p.bill[0]![1] >= PACE.rare.largeFrom ? PACE.rare.large : PACE.rare.small, [...best].sort((a, b) => (have[b.id] ?? 0) - (have[a.id] ?? 0))), rare: like });
  return bill;
}
export const stuffOf = (bill: readonly Line[]): Record<string, number> => { const out: Record<string, number> = {}; for (const l of bill) for (const [id, n] of l.of) out[id] = (out[id] ?? 0) + n; return out; };
/** What would do for the line, for telling somebody who has none. */
export const lineName = (l: Line, m: MaterialDef, i: number): string => (l.rare ? `${l.rare.name} or a material of the same quality` : i === 0 ? m.name : sidesOf(l.family, m)[0]?.name ?? l.family);

export type CraftFail = 'unknown' | 'trade' | 'recipe' | 'hand' | 'cut' | 'short' | 'coins' | 'full';
/** Why this cannot be made now, or null. The server asks this very question again. */
export function craftProblem(o: { pattern: string; of: string; cut: string; crafts: CraftState; goods: Goods; coins: number; room: number }): CraftFail | null {
  const p = patternOf(o.pattern), m = materialOf(o.of);
  if (!p || !m || p.bill[0]![0] !== m.family) return 'unknown';
  if (!o.crafts.now.includes(p.trade)) return 'trade';
  if (!knowsPattern(p, o.goods)) return 'recipe';
  const hand = handFor(o.crafts, p.trade, m);
  if (hand < m.needs) return 'hand';
  if (!cutsFor(p).some((c) => c.id === o.cut)) return 'cut';
  if (billOf(p, m, o.goods).some((l) => l.have < l.need)) return 'short';
  if (o.coins < workshopFee(madeItem(p, m, o.cut as ProfileId, hand, ''))) return 'coins';
  return o.room < 1 ? 'full' : null;
}
export const madeKey = (p: PatternDef, m: MaterialDef): string => `${p.id}/${m.id}`;

/** What a thing of the second world gives back when it has come apart: a third of what it would take, of the best of it whole pieces, at least one. */
export function scrapsOf(i: ItemInstance): Record<string, number> {
  const p = PATTERN_LIST.find((x) => x.base === i.base && (!i.made || materialOf(i.made.of)?.family === x.bill[0]![0])), out: Record<string, number> = {};
  if (!p) return out;
  for (const [n, [family, need]] of p.bill.entries()) {
    const own = n === 0 && i.made ? materialOf(i.made.of) : undefined, m = own ?? sameLand(i.made && materialOf(i.made.of)).filter((x) => x.family === family && x.ilvl <= i.ilvl).at(-1), cost = m ? muchOf(p, need, m) : need, back = n === 0 ? Math.max(1, Math.round(cost / 3)) : Math.floor(cost / 3);
    if (m && back > 0) out[m.id] = (out[m.id] ?? 0) + back;
  }
  return out;
}
