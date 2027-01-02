import { MATERIAL_GOODS, MATERIAL_STACK } from '../crafts/materials.ts';
import { RECIPE_GOODS } from '../crafts/recipes.ts';
import { FIND_SPOILS } from '../finds/beasts.ts';
import { FIND_GOODS } from '../finds/goods.ts';
import { BOOKS } from '../realm/books.ts';
import { RARES } from '../frontline/gear/marks/stuff.ts';
import { FRONT_GOODS } from '../frontline/trade.ts';
import { FIELD_GOODS } from '../frontline/wild/takings.ts';
import { RIDE, STEEDS } from '../riding.ts';
import type { Rng } from '../rng.ts';
import { AT_HOME } from '../which.ts';

/**
 * Everything that is carried by the handful: food, draughts, and what merchants pay a few coins for.
 * Goods stack and take no room in the bag. Money is counted in copper: 100 make a silver, 100 silver a gold.
 */
export type GoodKind = /** Once one has it, one has it for good: a camp is made of other things (frontline/wild/camp.ts). */ 'camp' | 'food' | 'potion' | 'junk' | /** What things are made of: kept in the stores, see crafts/. */ 'material' | /** One of each is enough, and it is never used up. */ 'horse' | /** The same for a pattern nobody teaches: crafts/recipes.ts. */ 'recipe' | /** The second world: what a mark is made of (frontline/gear/marks). */ 'rare';
export type GoodEffect =
  /** Over the length of the aura 'eating', as a share of full health. */
  | { t: 'eat'; share: number }
  /** At once, also in a fight. */
  | { t: 'heal'; share: number; flat: number }
  | { t: 'aura'; aura: string }
  /** Up on it, or down from it. */
  | { t: 'ride'; body: string }
  /** Set up where one stands. */
  | { t: 'pitch' };
export interface GoodDef {
  id: string;
  name: string;
  kind: GoodKind;
  desc: string;
  /** What a merchant asks. 0: nobody sells it. */
  price: number;
  /** What a merchant pays. */
  worth: number;
  minLevel: number;
  effect?: GoodEffect;
}
const good = (id: string, name: string, kind: GoodKind, desc: string, price: number, worth: number, effect?: GoodEffect, minLevel = 1): GoodDef => ({ id, name, kind, desc, price, worth, minLevel, ...(effect ? { effect } : {}) });

const list: GoodDef[] = [
  good('bread', 'Larkwell Loaf', 'food', 'Restores 45% of your health over 10 sec. Only out of combat.', 6, 1, { t: 'eat', share: 0.45 }),
  good('stew', 'Posy\'s Stew', 'food', 'Restores 80% of your health over 10 sec. Only out of combat.', 22, 4, { t: 'eat', share: 0.8 }, 3),
  good('trout', 'Smoked Trout', 'food', 'Restores 65% of your health over 10 sec. Only out of combat.', 14, 3, { t: 'eat', share: 0.65 }, 2),
  good('potion', 'Healing Draught', 'potion', 'Restores 35% of your health at once.', 40, 8, { t: 'heal', share: 0.35, flat: 10 }),
  good('swift', 'Swift Draught', 'potion', 'Run 25% faster for 15 sec.', 55, 11, { t: 'aura', aura: 'swiftness' }, 2),
  good('bark', 'Barkskin Tonic', 'potion', 'Take 10% less damage for 10 min.', 90, 18, { t: 'aura', aura: 'barkskin' }, 3),
  good('might', 'Tonic of Might', 'potion', 'Deal 8% more damage for 10 min.', 90, 18, { t: 'aura', aura: 'might' }, 3),
  // What is left of the inhabitants. Merchants take all of it.
  good('tusk', 'Chipped Tusk', 'junk', 'Buttons are made of this.', 0, 4), good('bristle', 'Coarse Bristles', 'junk', 'Somebody will want a brush.', 0, 2),
  good('pelt', 'Ragged Pelt', 'junk', 'More hole than pelt.', 0, 5), good('fang', 'Wolf Fang', 'junk', 'Children pay for these. So do merchants.', 0, 6), good('bearclaw', 'Bear Claw', 'junk', 'As long as your thumb.', 0, 24),
  good('slime', 'Bogling Slime', 'junk', 'Still warm.', 0, 7), good('pearl', 'Clouded Pearl', 'junk', 'The lake keeps the good ones.', 0, 22),
  good('wax', 'Lump of Tallow', 'junk', 'Smells of burrowkin.', 0, 7), good('ore', 'Copper Nugget', 'junk', 'They dig for this?', 0, 12),
  good('silk', 'Spider Silk', 'junk', 'Tailors ask no questions.', 0, 14), good('venom', 'Venom Sac', 'junk', 'Carry it upright.', 0, 18),
  good('sash', 'Red Sash', 'junk', 'The watch pays by the piece.', 0, 16), good('dice', 'Loaded Dice', 'junk', 'Always sixes.', 0, 20), good('trinket', 'Stolen Brooch', 'junk', 'There is a name on the back.', 0, 38),
  good('bone', 'Old Bone', 'junk', 'Nobody asks whose.', 0, 14), good('coinage', 'Dead King\'s Penny', 'junk', 'The face on it is gone.', 0, 28), good('ashrag', 'Scorched Rag', 'junk', 'It was a banner once.', 0, 10),
  ...STEEDS.map((h) => good(h.good, h.name, 'horse', h.desc, h.price, 0, { t: 'ride', body: h.body }, RIDE.level)),
  ...BOOKS.flatMap((b) => Object.values(b.goods)), ...FIND_GOODS, ...MATERIAL_GOODS, ...RECIPE_GOODS,
  ...(AT_HOME ? [] : RARES.map((r) => good(r.id, r.name, 'rare', r.desc, 0, 90))),
  ...(AT_HOME ? [] : FIELD_GOODS.map((g) => good(g.id, g.name, g.kind, g.desc, 0, 3, g.eat ? { t: 'eat', share: g.eat } : undefined))),
  ...(AT_HOME ? [] : [good('camp_kit', 'Camp Kit', 'camp', 'Pegs, a pot, a flint and somebody\'s old rope. With 6 hides and 4 pieces of timber it makes a camp wherever you stand, outside the places: a fire, a bed under a hide. You rest there, cook there, and wake up there if it goes wrong nearby.', 0, 0, { t: 'pitch' })]),
];
export const GOODS: Readonly<Record<string, GoodDef>> = Object.fromEntries(list.map((g) => [g.id, /* No levels over there, for nothing. */ AT_HOME ? g : { ...g, ...FRONT_GOODS[g.id], minLevel: 1 }]));
export const GOOD_IDS = list.map((g) => g.id);
/** How many of one kind anybody carries. */
export const GOOD_STACK = 99;
export const stackOf = (id: string): number => { const kind = Object.hasOwn(GOODS, id) ? GOODS[id]!.kind : null; return kind === 'material' ? MATERIAL_STACK : kind === 'recipe' ? 1 : GOOD_STACK; };
/** All draughts share one timer, all food another; both are kept among the cooldowns under these names. */
export const GOOD_COOLDOWN = { potion: { key: 'goods:potion', ms: 45_000 }, food: { key: 'goods:food', ms: 1500 } } as const;
export type Goods = Readonly<Record<string, number>>;

// ── What enemies carry ──────────────────────────────────────────────────────────

export interface Spoils { /** Copper at level 1, least and most. Grows with the level. */ coins: readonly [number, number]; /** Good and chance, each rolled by itself. */ goods: readonly (readonly [string, number])[] }
const BASE_COINS: Readonly<Record<'some' | 'more' | 'many', readonly [number, number]>> = { some: [2, 6], more: [3, 8], many: [60, 110] };
export const SPOILS: Readonly<Record<string, Spoils>> = {
  none: { coins: [0, 0], goods: [] },
  raider: { coins: BASE_COINS.more, goods: [['ashrag', 0.35], ['bread', 0.06], ['potion', 0.03]] },
  boar: { coins: [0, 0], goods: [['tusk', 0.5], ['bristle', 0.55]] },
  goat: { coins: [0, 0], goods: [['bristle', 0.6], ['bread', 0.2]] },
  wolf: { coins: [0, 0], goods: [['pelt', 0.6], ['fang', 0.35]] },
  bear: { coins: [0, 0], goods: [['bearclaw', 0.9], ['pelt', 0.8]] },
  bogling: { coins: BASE_COINS.some, goods: [['slime', 0.5], ['pearl', 0.1], ['trout', 0.08]] },
  burrowkin: { coins: BASE_COINS.some, goods: [['wax', 0.5], ['ore', 0.28]] },
  spider: { coins: [0, 0], goods: [['silk', 0.6], ['venom', 0.3]] },
  bandit: { coins: BASE_COINS.more, goods: [['sash', 0.4], ['dice', 0.18], ['trinket', 0.07], ['potion', 0.05]] },
  undead: { coins: BASE_COINS.some, goods: [['bone', 0.55], ['coinage', 0.24]] },
  chief: { coins: BASE_COINS.many, goods: [['potion', 0.7], ['trinket', 0.6]] },
  ...Object.assign({}, ...BOOKS.map((b) => b.spoils)) as Record<string, Spoils>,
  ...Object.fromEntries(Object.entries(FIND_SPOILS).map(([id, s]) => [id, { coins: BASE_COINS[s.coins], goods: s.goods }])),
};
export function rollSpoils(id: string, enemyLevel: number, rng: Rng): { coins: number; goods: Record<string, number> } {
  const s = SPOILS[id];
  if (!s) throw new Error(`unknown spoils ${id}`);
  const [lo, hi] = s.coins, goods: Record<string, number> = {};
  for (const [g, chance] of s.goods) if (rng() < chance) goods[g] = 1;
  return { coins: Math.round((lo + rng() * (hi - lo)) * (1 + 0.45 * (enemyLevel - 1))), goods };
}

// ── Prices ──────────────────────────────────────────────────────────────────────

// What gear is worth: itemWorth and itemPrice in items/budget.ts.

export interface Purse { gold: number; silver: number; copper: number }
export const purse = (coins: number): Purse => ({ gold: Math.floor(coins / 10_000), silver: Math.floor(coins / 100) % 100, copper: Math.floor(coins) % 100 });
export const coinText = (coins: number): string => {
  const { gold, silver, copper } = purse(coins), parts = [gold ? `${gold}g` : '', silver ? `${silver}s` : '', copper ? `${copper}c` : ''].filter(Boolean);
  return parts.join(' ') || '0c';
};
/** Nobody gets richer than this. Far below what a database integer or a JSON number can hold. */
export const MAX_COINS = 100_000_000;
