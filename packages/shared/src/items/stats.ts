import type { ClassId } from '../data/types.ts';
import { ARMOR_WORTH, PER_POINT, RATING_IDS, STAT_CAP, ratingShare, type RatingId } from './budget.ts';
import { STAT_IDS, type GearRole, type ItemInstance, type ItemStats, type StatId } from './types.ts';
import { SETS, UNIQUES } from './uniques.ts';

/** Adding gear up, and saying what is better. Pure. */

type Worn = Iterable<ItemInstance | null | undefined>;

export function addStats(into: ItemStats, s: ItemStats, sign = 1): ItemStats {
  for (const k of STAT_IDS) { const v = s[k]; if (v) into[k] = (into[k] ?? 0) + v * sign; }
  return into;
}

/** How many pieces of each set somebody wears. */
export function setCounts(worn: Worn): Map<string, number> {
  const n = new Map<string, number>();
  for (const i of worn) { const set = i?.unique ? UNIQUES[i.unique]?.set : undefined; if (set) n.set(set, (n.get(set) ?? 0) + 1); }
  return n;
}

/** Everything gear gives, sets included: the gear part of playerStats. Ratings are still ratings here. */
export function gearStats(worn: Worn): ItemStats {
  const all = [...worn], out: ItemStats = {};
  for (const i of all) if (i) addStats(out, i.stats);
  for (const [id, n] of setCounts(all)) for (const b of SETS[id]!.bonuses) if (n >= b.pieces) addStats(out, b.stats);
  return out;
}

/** Ratings as shares, for somebody of this level. Not capped: talents and the class come on top (see capShare). */
export const ratingsAt = (s: ItemStats, level: number): Record<RatingId, number> => Object.fromEntries(RATING_IDS.map((k) => [k, ratingShare(k, s[k] ?? 0, level)])) as Record<RatingId, number>;
export const capShare = (k: RatingId, v: number): number => Math.max(0, Math.min(STAT_CAP[k], v));

// ── Better or worse ─────────────────────────────────────────────────────────────

/** What a point of budget in each stat is worth to somebody who wants this. */
const WANTS: Readonly<Record<GearRole, Readonly<Record<StatId, number>>>> = {
  damage: { power: 1, crit: 0.8, haste: 0.8, hp: 0.55, armor: 0.5, guard: 0.35, spirit: 0.15 },
  tank: { hp: 1, guard: 1.1, armor: 1.15, power: 0.6, crit: 0.4, haste: 0.4, spirit: 0.1 },
  heal: { power: 1, spirit: 1.1, haste: 0.9, crit: 0.7, hp: 0.55, armor: 0.5, guard: 0.35 },
};
/** Measured (tests/bots/gearWorth.ts): rage does not come back by itself, and focus is not what holds a ranger back. */
const usesSpirit: Readonly<Record<ClassId, number>> = { warrior: 0, mage: 1, ranger: 0 };
/** One number for a heap of stats. Only good for comparing two of them. */
export function worthOf(s: ItemStats, role: GearRole, classId?: ClassId | null): number {
  let v = 0;
  for (const k of STAT_IDS) {
    const amount = s[k];
    if (amount) v += (k === 'armor' ? amount * ARMOR_WORTH : amount / PER_POINT[k]) * WANTS[role][k] * (k === 'spirit' && classId ? usesSpirit[classId] : 1);
  }
  return v;
}

/** Gear stats with `on` instead of `off`, against what is worn now. */
export function gearChange(worn: Worn, on: ItemInstance, off: readonly ItemInstance[]): ItemStats {
  const now = [...worn].filter((i): i is ItemInstance => !!i), out = gearStats([...now.filter((i) => !off.includes(i)), on]);
  addStats(out, gearStats(now), -1);
  for (const k of STAT_IDS) if (!out[k]) delete out[k];
  return out;
}
