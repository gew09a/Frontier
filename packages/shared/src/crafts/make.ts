import type { Goods } from '../data/goods.ts';
import { ITEM_BASES } from '../items/bases.ts';
import { itemWorth, levelNeeded } from '../items/budget.ts';
import { statsOf } from '../items/generate.ts';
import { MAKES, STYLES, bandOf, familiesOf, lookKey } from '../items/looks.ts';
import { PROFILES, makerOf, profilesFor, sharesFor, type Profile, type ProfileId, type Shares } from '../items/profiles.ts';
import type { ItemBase, ItemInstance, Rarity } from '../items/types.ts';
import type { ClassId } from '../data/types.ts';
import { MATERIAL_LIST, materialOf } from './materials.ts';
import { patternOf } from './patterns.ts';
import { handIn } from './trades.ts';
import type { CraftState, Family, MaterialDef, PatternDef } from './types.ts';

/**
 * Making a thing: the same on both sides, to the last point. No dice anywhere: what the window shows is what one gets.
 * A made thing is a rare thing of its level, inside the budget of items/budget.ts, neither better nor worse than one found.
 */
export const MADE_RARITY: Rarity = 'rare';
/** This much of the points goes where the material wants it. */
export const LEAN = 0.1;
/** So many steps of the hand above what a material needs give one item level more, twice. */
const STEP = 3, MORE = 2;

export const levelOf = (m: MaterialDef, hand: number): number => m.ilvl + Math.max(0, Math.min(MORE, Math.floor((hand - m.needs) / STEP)));
/** At which hand the next one comes, or null. */
export const nextLevelAt = (m: MaterialDef, hand: number): number | null => { const n = Math.floor((hand - m.needs) / STEP); return hand < m.needs || n >= MORE ? null : m.needs + (n + 1) * STEP; };

/** What a pattern can be cut to. For a class: only what is any use to it. */
export const cutsFor = (p: PatternDef, c: ClassId | null = null): readonly Profile[] => profilesFor(ITEM_BASES[p.base]!, c);

function leaning(shares: Shares, to: MaterialDef['lean']): Shares {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(shares)) out[k] = v * (1 - LEAN);
  out[to] = (out[to] ?? 0) + LEAN;
  return out;
}
function lookOf(b: ItemBase, m: MaterialDef, ilvl: number): string {
  const band = bandOf(ilvl), style = b.weapon ? STYLES[`${b.weapon}_${MAKES[band]}`]! : familiesOf(b.armor ?? 'cloak')[band]!;
  return lookKey(b.slot, style.id, m.palettes.find((p) => style.palettes.includes(p)) ?? style.palettes[0]!);
}

/** The thing itself. `hand`: of whoever makes it. The `uid` is only a name until somebody has really made it. */
export function madeItem(p: PatternDef, m: MaterialDef, cut: ProfileId, hand: number, by: string, uid = 'made'): ItemInstance {
  const base = ITEM_BASES[p.base]!, profile = PROFILES[cut], ilvl = levelOf(m, hand);
  return {
    uid, base: p.base, name: `${m.word} ${base.name} ${profile.suffix}`, slot: base.slot, rarity: MADE_RARITY, ilvl, req: levelNeeded(ilvl, MADE_RARITY),
    stats: statsOf(base, ilvl, MADE_RARITY, leaning(sharesFor(profile, makerOf(base)), m.lean)), look: lookOf(base, m, ilvl), bind: 'equip', made: { by, of: m.id, cut },
  };
}

// ── What it takes ───────────────────────────────────────────────────────────────

/** Coal, thread, and the use of the place, in copper. */
export const workshopFee = (i: Pick<ItemInstance, 'ilvl' | 'rarity' | 'slot'>): number => Math.max(1, Math.round(itemWorth({ ilvl: i.ilvl, rarity: i.rarity, slot: i.slot }) * 0.1));

/** Which materials of a family are as high as this one: for what holds a thing together, any of its own height or above will do. */
const sidesOf = (family: Family, m: MaterialDef): MaterialDef[] => MATERIAL_LIST.filter((x) => x.family === family && x.needs >= m.needs).sort((a, b) => a.needs - b.needs);

export interface Line { family: Family; need: number; have: number; /** What is taken, and how many of each. */ of: readonly (readonly [string, number])[] }
/** The bill for this material, against what somebody has: the lowest that will do first, so that nobody sews with his best thread. */
export function billOf(p: PatternDef, m: MaterialDef, have: Goods): Line[] {
  return p.bill.map(([family, need], i) => {
    const from = i === 0 ? [m] : sidesOf(family, m), of: [string, number][] = [];
    let left = need, all = 0;
    for (const x of from) { const n = have[x.id] ?? 0; all += n; const take = Math.min(n, left); if (take > 0) { of.push([x.id, take]); left -= take; } }
    return { family, need, have: all, of };
  });
}
export const stuffOf = (bill: readonly Line[]): Record<string, number> => { const out: Record<string, number> = {}; for (const l of bill) for (const [id, n] of l.of) out[id] = (out[id] ?? 0) + n; return out; };
/** What would do for the line, for telling somebody who has none. */
export const lineName = (l: Line, m: MaterialDef, i: number): string => (i === 0 ? m.name : sidesOf(l.family, m)[0]?.name ?? l.family);

export type CraftFail = 'unknown' | 'trade' | 'hand' | 'cut' | 'short' | 'coins' | 'full';
/** Why this cannot be made now, or null. The server asks this very question again. */
export function craftProblem(o: { pattern: string; of: string; cut: string; crafts: CraftState; goods: Goods; coins: number; room: number }): CraftFail | null {
  const p = patternOf(o.pattern), m = materialOf(o.of);
  if (!p || !m || p.bill[0]![0] !== m.family) return 'unknown';
  if (!o.crafts.now.includes(p.trade)) return 'trade';
  const hand = handIn(o.crafts, p.trade);
  if (hand < m.needs) return 'hand';
  if (!cutsFor(p).some((c) => c.id === o.cut)) return 'cut';
  if (billOf(p, m, o.goods).some((l) => l.have < l.need)) return 'short';
  if (o.coins < workshopFee(madeItem(p, m, o.cut as ProfileId, hand, ''))) return 'coins';
  return o.room < 1 ? 'full' : null;
}
export const madeKey = (p: PatternDef, m: MaterialDef): string => `${p.id}/${m.id}`;
