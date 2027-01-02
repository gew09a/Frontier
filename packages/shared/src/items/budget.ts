import { onePercentAt, outfitBulk, outfitPoints } from '../frontline/gear/scale.ts';
import { gearWorth } from '../frontline/trade.ts';
import { AT_HOME } from '../which.ts';
import type { ArmorClass, ArmorSlot, GearSlot, ItemSlot, ItemStats, Rarity, StatId } from './types.ts';

/**
 * What an item may be worth. One rule holds everything together:
 *
 *   A full set of uncommon gear at item level L is worth what the three pieces of the first version were at L.
 *
 * Those three gave about 3.1 points of power-or-its-equal per level (times rarity), and armour on top according to class.
 * So a set has that budget, every place gets its share of it, and more places spread the budget instead of multiplying it.
 * Points are spent on stats at the prices below. tests: shared/test/items.test.ts, tests/bots/balance.ts.
 */
export const BUDGET_PER_LEVEL = 3.1;
export const itemPoints = (slot: ItemSlot, ilvl: number, rarity: Rarity): number => (AT_HOME ? BUDGET_PER_LEVEL * SLOT_SHARE[slot] * (ilvl + 1) * RARITY_MULT[rarity] : SLOT_SHARE[slot] * outfitPoints(ilvl));
/** The same for armour, which is not bought with points. */
export const bulkOf = (ilvl: number, rarity: Rarity): number => (AT_HOME ? (ilvl + 1) * RARITY_MULT[rarity] : outfitBulk(ilvl));

export const RARITY_MULT: Readonly<Record<Rarity, number>> = { common: 1, uncommon: 1.35, rare: 1.7, epic: 2.1, legendary: 2.4 };

/** Everything somebody can wear at once adds up to 1: rings and trinkets count twice, and a two-handed weapon is a hand and the other. */
export const SLOT_SHARE: Readonly<Record<ItemSlot, number>> = {
  head: 0.075, neck: 0.04, shoulders: 0.06, back: 0.04, chest: 0.09, wrists: 0.035, hands: 0.055, waist: 0.045, legs: 0.08, feet: 0.055,
  finger: 0.0375, trinket: 0.045, mainhand: 0.17, offhand: 0.09, twohand: 0.26,
};
/** Which share a place on the character stands for. */
export const PLACE_SHARE: Readonly<Record<GearSlot, number>> = {
  head: SLOT_SHARE.head, neck: SLOT_SHARE.neck, shoulders: SLOT_SHARE.shoulders, back: SLOT_SHARE.back, chest: SLOT_SHARE.chest, wrists: SLOT_SHARE.wrists, hands: SLOT_SHARE.hands,
  waist: SLOT_SHARE.waist, legs: SLOT_SHARE.legs, feet: SLOT_SHARE.feet, finger1: SLOT_SHARE.finger, finger2: SLOT_SHARE.finger, trinket1: SLOT_SHARE.trinket, trinket2: SLOT_SHARE.trinket,
  mainhand: SLOT_SHARE.mainhand, offhand: SLOT_SHARE.offhand,
};

// ── Armour: not bought with points, it comes with the cloth, the leather or the rings ──

/** Of a whole suit, per level. What plate, robe and leathers gave. */
export const SUIT_ARMOR: Readonly<Record<ArmorClass, number>> = { cloth: 1.5, leather: 2.8, mail: 5 };
export const SUIT_SHARE: Readonly<Record<ArmorSlot, number>> = { chest: 0.18, legs: 0.155, head: 0.14, shoulders: 0.125, hands: 0.11, feet: 0.11, waist: 0.09, wrists: 0.09 };
/** Per level, on top of the suit. A shield is worth a third of a suit of mail: that is what one gives up a blade for. */
export const CLOAK_ARMOR = 0.1, SHIELD_ARMOR = 1.7;

// ── Prices ──────────────────────────────────────────────────────────────────────

/**
 * How much of a stat one point buys. The last four are ratings: whole numbers on the item, and what they amount to depends on
 * the level of whoever wears it (`ratingShare`), so that old gear ages like everything else.
 */
export const PER_POINT: Readonly<Record<Exclude<StatId, 'armor'>, number>> = { power: 1, hp: 5.5, crit: 3, haste: 3, guard: 3, spirit: 3 };
/** What a point of armour is worth beside that, for comparing. */
export const ARMOR_WORTH = 0.22;

export type RatingId = 'crit' | 'haste' | 'guard' | 'spirit';
export const RATING_IDS: readonly RatingId[] = ['crit', 'haste', 'guard', 'spirit'];
/**
 * Points that make one percent, against one percent of what a character of that level does anyway. Critical hits only
 * add three quarters of a hit; haste runs ahead of what mana and rage allow; guard helps against everything there is. Checked
 * against the real thing in tests/bots/gearWorth.ts: a point of crit does 0.6 to 0.85 of what a
 * point of power does, haste 0.7 to 1 for warrior and ranger and 0.4 for a mage who runs out of mana, spirit 1 for the mage
 * and nothing for the other two.
 */
const PRICE: Readonly<Record<RatingId, number>> = { crit: 0.6, haste: 0.6, guard: 1.1, spirit: 0.6 };
const onePercent = (level: number): number => (AT_HOME ? 0.18 + 0.061 * level : onePercentAt(level));
/** What a rating amounts to at a level: 0.05 is five percent. */
export const ratingShare = (stat: RatingId, rating: number, level: number): number => rating / (PER_POINT[stat] * PRICE[stat] * onePercent(level) * 100);
/** Nobody gets further than this with gear, talents and all. */
export const STAT_CAP: Readonly<Record<RatingId, number>> = { crit: 0.6, haste: 0.5, guard: 0.35, spirit: 1 };
export const isRating = (k: StatId): k is RatingId => k === 'crit' || k === 'haste' || k === 'guard' || k === 'spirit';

/** Points an item is really worth, armour included. */
export const statPoints = (s: ItemStats): number => {
  let v = (s.armor ?? 0) * ARMOR_WORTH;
  for (const k of ['power', 'hp', 'crit', 'haste', 'guard', 'spirit'] as const) v += (s[k] ?? 0) / PER_POINT[k];
  return v;
};

// ── Level needed, and money ─────────────────────────────────────────────────────

/** Better things come from stronger enemies; whoever beat them should be able to wear them. */
const AHEAD: Readonly<Record<Rarity, number>> = { common: 2, uncommon: 3, rare: 4, epic: 5, legendary: 5 };
/** In the second world anybody may put on anything. */
export const levelNeeded = (ilvl: number, rarity: Rarity): number => (!AT_HOME ? 1 : Math.max(1, Math.min(LAST_LEVEL, ilvl - AHEAD[rarity])));
/** The best things there are lie beyond the last level, and are for people who have reached it. */
const LAST_LEVEL = 50;

const RARITY_WORTH: Readonly<Record<Rarity, number>> = { common: 1, uncommon: 2.4, rare: 6, epic: 16, legendary: 40 };
/** A ring is worth less than a greatsword, but not nothing. */
const sizeWorth = (slot: ItemSlot): number => 0.4 + 3.6 * SLOT_SHARE[slot];
interface Priced { ilvl: number; rarity: Rarity; slot: ItemSlot; made?: unknown }
/** Merchants know what the stuff costs: for what somebody has made they give this much of what a found thing brings. */
const MADE_WORTH = 0.2;
/** What a merchant pays for a piece of gear, in copper. */
export const itemWorth = (i: Priced): number => {
  const usual = (6 + 5 * i.ilvl + 0.9 * i.ilvl ** 2) * sizeWorth(i.slot) * (i.made ? MADE_WORTH : 1);
  return AT_HOME ? Math.max(1, Math.round((6 + 5 * i.ilvl + 0.9 * i.ilvl ** 2) * RARITY_WORTH[i.rarity] * sizeWorth(i.slot) * (i.made ? MADE_WORTH : 1))) : gearWorth(i, usual, RARITY_WORTH[i.rarity]);
};
/** What they ask for the same piece. */
export const itemPrice = (i: Priced): number => itemWorth(i) * 5;
