import { armorBase } from '../items/bases.ts';
import type { Goods } from '../data/goods.ts';
import type { ArmorClass, ArmorSlot } from '../items/types.ts';
import { AT_HOME } from '../which.ts';
import { RECIPE_LIST, RECIPE_QUALITY } from './recipes.ts';
import type { Bill, Family, PatternDef, TradeId } from './types.ts';

/** What can be made. The first line of a bill is what the thing is made of: its level, its colour and its name come from there. */
const pattern = (trade: TradeId, base: string, ...bill: Bill): PatternDef => ({ id: `${trade}:${base}`, trade, base, bill });
/** The same under another name: a pouch on a string is an amulet, but nobody would call it one. */
const called = (name: string, p: PatternDef): PatternDef => ({ ...p, name });
/** A suit: how much of the stuff itself, and of what holds it together. */
const suit = (trade: TradeId, armor: ArmorClass, main: Family, side: Family, much: Readonly<Record<ArmorSlot, readonly [number, number]>>): PatternDef[] =>
  (Object.entries(much) as [ArmorSlot, readonly [number, number]][]).map(([slot, [n, k]]) => pattern(trade, armorBase(armor, slot), [main, n], [side, k]));

/** What a haft is bound with. Beyond the portal it is iron: oak and iron lie where one comes ashore, so that everybody's first weapon can be made of what lies there; and a staff is as long as a mage is, not as long as a mast. */
const BOUND: Family = AT_HOME ? 'fibre' : 'metal';

const list: readonly PatternDef[] = [
  pattern('smith', 'sword', ['metal', 7], ['hide', 2]), pattern('smith', 'axe', ['metal', 6], ['timber', 3]), pattern('smith', 'mace', ['metal', 7], ['timber', 2]), pattern('smith', 'dagger', ['metal', 6], ['hide', 3]),
  pattern('smith', 'greatsword', ['metal', 10], ['hide', 3]), pattern('smith', 'greataxe', ['metal', 9], ['timber', 4]), pattern('smith', 'maul', ['metal', 9], ['timber', 4]),
  pattern('smith', 'shield', ['metal', 5], ['timber', 3]), pattern('smith', 'offblade', ['metal', 5], ['hide', 2]),
  ...suit('smith', 'mail', 'metal', 'fibre', { head: [7, 2], shoulders: [6, 2], chest: [9, 3], wrists: [4, 1], hands: [5, 2], waist: [4, 1], legs: [8, 2], feet: [5, 2] }),
  ...suit('leatherworker', 'leather', 'hide', 'fibre', { head: [5, 2], shoulders: [5, 2], chest: [8, 3], wrists: [3, 2], hands: [4, 2], waist: [3, 2], legs: [7, 2], feet: [4, 2] }),
  pattern('leatherworker', 'cloak', ['hide', 5], ['fibre', 2]), pattern('leatherworker', 'quiver', ['hide', 4], ['timber', 2]),
  // Cloth takes what leather takes: a suit is a suit, whoever sews it. A tome is sewn, too, and bound in hide.
  ...suit('weaver', 'cloth', 'fibre', 'hide', { head: [5, 2], shoulders: [5, 2], chest: [8, 3], wrists: [3, 2], hands: [4, 2], waist: [3, 2], legs: [7, 2], feet: [4, 2] }),
  pattern('weaver', 'cloak', ['fibre', 5], ['hide', 2]), pattern('weaver', 'tome', ['fibre', 5], ['hide', 2]),
  // Where it is mostly haft the woodwright makes it, with as little iron as will do. The same things as the smith's, leaning the way wood leans.
  pattern('woodwright', 'staff', ['timber', AT_HOME ? 10 : 8], [BOUND, 3]), pattern('woodwright', 'wand', ['timber', 7], [BOUND, 2]), pattern('woodwright', 'bow', ['timber', 7], [BOUND, 2]), pattern('woodwright', 'orb', ['timber', 5], ['fibre', 2]),
  pattern('woodwright', 'quiver', ['timber', 4], ['hide', 2]), pattern('woodwright', 'shield', ['timber', 5], ['metal', 3]), pattern('woodwright', 'axe', ['timber', 6], ['metal', 3]), pattern('woodwright', 'mace', ['timber', 7], ['metal', 2]),
  pattern('woodwright', 'greataxe', ['timber', 9], ['metal', 4]), pattern('woodwright', 'maul', ['timber', 10], ['metal', 3]),
  ...(AT_HOME ? [] : [pattern('woodwright', 'crossbow', ['timber', 7], ['metal', 4])]),
  // Small things: for a finger, for the neck, for the pocket. Every trade has some; only leather and cloth together make no ring.
  // They weigh little and are worth little for it: two or three finds each, on the way to something bigger.
  pattern('smith', 'ring', ['metal', 4], ['timber', 1]), pattern('smith', 'amulet', ['metal', 4], ['fibre', 2]), called('Coal Cage', pattern('smith', 'ember', ['metal', 5], ['timber', 2])),
  called('Neck Pouch', pattern('leatherworker', 'amulet', ['hide', 4], ['fibre', 1])), called('Lucky Pouch', pattern('leatherworker', 'charm', ['hide', 5], ['timber', 1])),
  called('Knotwork', pattern('weaver', 'amulet', ['fibre', 4], ['metal', 1])), called('Wish Knot', pattern('weaver', 'charm', ['fibre', 5], ['hide', 1])),
  pattern('woodwright', 'ring', ['timber', 4], ['metal', 1]), called('Whittled Charm', pattern('woodwright', 'charm', ['timber', 5], ['fibre', 1])), called('Smoulder Box', pattern('woodwright', 'ember', ['timber', 5], ['metal', 2])),
  // What nobody teaches.
  ...(AT_HOME ? RECIPE_LIST : []).map((r): PatternDef => ({ id: r.pattern, trade: r.trade, base: r.base, bill: r.bill, recipe: r.good, name: r.name, quality: RECIPE_QUALITY })),
];
export const PATTERNS: Readonly<Record<string, PatternDef>> = Object.fromEntries(list.map((p) => [p.id, p]));
export const PATTERN_LIST = list;
/** Does somebody with these goods know how it is made? Whatever is taught, everybody of the trade does. */
export const knowsPattern = (p: PatternDef, goods: Goods): boolean => p.recipe === undefined || (Object.hasOwn(goods, p.recipe) && goods[p.recipe]! > 0);
export const patternOf = (id: string): PatternDef | undefined => (Object.hasOwn(PATTERNS, id) ? PATTERNS[id] : undefined);
