import { armorBase } from '../items/bases.ts';
import type { ArmorClass, ArmorSlot } from '../items/types.ts';
import type { Bill, Family, PatternDef, TradeId } from './types.ts';

/** What can be made. The first line of a bill is what the thing is made of: its level, its colour and its name come from there. */
const pattern = (trade: TradeId, base: string, ...bill: Bill): PatternDef => ({ id: `${trade}:${base}`, trade, base, bill });
/** A suit: how much of the stuff itself, and of what holds it together. */
const suit = (trade: TradeId, armor: ArmorClass, main: Family, side: Family, much: Readonly<Record<ArmorSlot, readonly [number, number]>>): PatternDef[] =>
  (Object.entries(much) as [ArmorSlot, readonly [number, number]][]).map(([slot, [n, k]]) => pattern(trade, armorBase(armor, slot), [main, n], [side, k]));

const list: readonly PatternDef[] = [
  pattern('smith', 'sword', ['metal', 7], ['hide', 2]), pattern('smith', 'axe', ['metal', 6], ['timber', 3]), pattern('smith', 'mace', ['metal', 7], ['timber', 2]), pattern('smith', 'dagger', ['metal', 6], ['hide', 3]),
  pattern('smith', 'greatsword', ['metal', 10], ['hide', 3]), pattern('smith', 'greataxe', ['metal', 9], ['timber', 4]), pattern('smith', 'maul', ['metal', 9], ['timber', 4]),
  pattern('smith', 'shield', ['metal', 5], ['timber', 3]), pattern('smith', 'offblade', ['metal', 5], ['hide', 2]),
  ...suit('smith', 'mail', 'metal', 'fibre', { head: [7, 2], shoulders: [6, 2], chest: [9, 3], wrists: [4, 1], hands: [5, 2], waist: [4, 1], legs: [8, 2], feet: [5, 2] }),
  ...suit('leatherworker', 'leather', 'hide', 'fibre', { head: [5, 2], shoulders: [5, 2], chest: [8, 3], wrists: [3, 2], hands: [4, 2], waist: [3, 2], legs: [7, 2], feet: [4, 2] }),
  pattern('leatherworker', 'cloak', ['hide', 5], ['fibre', 2]), pattern('leatherworker', 'quiver', ['hide', 4], ['timber', 2]),
];
export const PATTERNS: Readonly<Record<string, PatternDef>> = Object.fromEntries(list.map((p) => [p.id, p]));
export const PATTERN_LIST = list;
export const patternOf = (id: string): PatternDef | undefined => (Object.hasOwn(PATTERNS, id) ? PATTERNS[id] : undefined);
