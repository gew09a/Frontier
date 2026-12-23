import { ITEM_BASES, armorBase } from '../bases.ts';
import { BUDGET_PER_LEVEL, PER_POINT, RARITY_MULT } from '../budget.ts';
import { PROFILES, makerOf, sharesFor, type ProfileId, type Shares } from '../profiles.ts';
import type { ArmorClass, ArmorSlot, ItemStats, Rarity } from '../types.ts';

/** How things with a name of their own are written down. */
export interface UniqueDef {
  id: string;
  name: string;
  /** What it is: a key of ITEM_BASES. */
  base: string;
  rarity: Rarity;
  ilvl: number;
  shares: Shares;
  /** `<style>/<palette>`; the place comes from the base. Left out: what anything of that level looks like. */
  look?: string;
  /** A line about it, in the voice of whoever would tell it. */
  text: string;
  set?: string;
}
export interface SetBonus { pieces: number; stats: ItemStats }
export interface SetDef { id: string; name: string; pieces: readonly string[]; bonuses: readonly SetBonus[] }

export const unique = (id: string, name: string, base: string, rarity: Rarity, ilvl: number, profile: ProfileId, text: string, look?: string): UniqueDef => ({ id, name, base, rarity, ilvl, shares: sharesFor(PROFILES[profile], makerOf(ITEM_BASES[base]!)), text, ...(look ? { look } : {}) });

export interface SuitSpec {
  id: string; name: string; armor: ArmorClass; ilvl: number; rarity: Rarity; profile: ProfileId; look: string; text: string;
  /** Place → what the piece is called. A second word after a slash makes that piece one step better. */
  pieces: Readonly<Partial<Record<ArmorSlot, string | readonly [name: string, rarity: Rarity]>>>;
}
/** Of everything a full set of that level is worth. Enough to keep an old boot a little longer, not enough to keep it for good. */
const BONUS_SHARE = [0.03, 0.05] as const;
/** A matching suit: its pieces, and what wearing two and four of them gives on top. */
export function suit(s: SuitSpec): { set: SetDef; items: UniqueDef[] } {
  const shares = sharesFor(PROFILES[s.profile], makerOf(ITEM_BASES[armorBase(s.armor, 'chest')]!)), items = (Object.entries(s.pieces) as [ArmorSlot, string | readonly [string, Rarity]][]).map(([slot, p]): UniqueDef => {
    const [name, rarity] = typeof p === 'string' ? [p, s.rarity] : p;
    return { id: `${s.id}_${slot}`, name, base: armorBase(s.armor, slot), rarity, ilvl: s.ilvl, shares, look: s.look, text: s.text, set: s.id };
  });
  const whole = BUDGET_PER_LEVEL * (s.ilvl + 1) * RARITY_MULT[s.rarity];
  return { set: { id: s.id, name: s.name, pieces: items.map((i) => i.id), bonuses: BONUS_SHARE.map((k, i) => ({ pieces: 2 + i * 2, stats: spend(whole * k, shares) })) }, items };
}
function spend(points: number, shares: Shares): ItemStats {
  const out: ItemStats = {};
  for (const [k, share] of Object.entries(shares) as [keyof typeof PER_POINT, number][]) { const v = Math.round(points * share * PER_POINT[k]); if (v > 0) out[k] = v; }
  return out;
}
