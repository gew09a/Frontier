import type { CraftState, TradeDef, TradeId } from './types.ts';

const trade = (id: TradeId, name: string, one: string, place: string, doing: string, ms: number, blurb: string, where?: string): TradeDef => ({ id, name, one, place, doing, ms, blurb, ...(where ? { where } : {}) });
export const TRADES: Readonly<Record<TradeId, TradeDef>> = {
  smith: trade('smith', 'Smithing', 'smith', 'an anvil', 'At the anvil', 2400, 'Blades, axes, hammers, mail and shields. Mostly for whoever stands in front.'),
  leatherworker: trade('leatherworker', 'Leatherwork', 'leatherworker', 'a bench', 'At the bench', 2400, 'Hoods, jerkins, boots, cloaks and quivers. For whoever would rather not be seen.'),
  weaver: trade('weaver', 'Weaving', 'weaver', 'a loom', 'At the loom', 2400, 'Robes, cowls, cloaks and tomes. For whoever does it from further off.', 'the storehouse of Wethercross, in Hollowdown'),
  woodwright: trade('woodwright', 'Woodwork', 'woodwright', 'a workbench', 'With the drawknife', 2400, 'Staves, wands and bows, and whatever else has more wood in it than iron.', 'the storehouse of Wethercross, in Hollowdown'),
  apothecary: trade('apothecary', 'Apothecary', 'apothecary', 'a still', 'At the still', 2400, 'Draughts, food for the road, and oils.'),
};
export const TRADE_IDS = Object.keys(TRADES) as TradeId[];
/** Those that can be taken up today. The apothecary has no workshop yet, and no herbs grow. */
export const OPEN_TRADES: readonly TradeId[] = ['smith', 'leatherworker', 'weaver', 'woodwright'];
/** So many at a time. Whoever changes keeps what he has learned. */
export const MOST_TRADES = 2;

export const NO_CRAFTS: CraftState = { trades: {}, now: [], made: [], taken: {} };

export const BEST_HAND = 50;
/** Points from this hand to the next. */
export const stepTo = (hand: number): number => 10 + 2 * hand;
/** What a deed teaches: something for the first time, for somebody who asked for it, and once more. */
export const TEACHES = { first: 10, order: 25, again: 1 } as const;
/**
 * What the first thing of a material teaches. The steps of the hand grow, and what there is to make in a country does not: from
 * Hollowdown on a harder material teaches a little more, so that it goes on taking some ten new things to be ready for the next one.
 */
export const firstTeaches = (needs: number): number => TEACHES.first + Math.max(0, needs - 9);

/** How far one is with so many points: from 1 to BEST_HAND, and how much of the next step is done. */
export function handOf(points: number): { hand: number; into: number; of: number } {
  let hand = 1, left = Math.max(0, points);
  while (hand < BEST_HAND && left >= stepTo(hand)) left -= stepTo(hand++);
  return { hand, into: hand === BEST_HAND ? 0 : left, of: hand === BEST_HAND ? 0 : stepTo(hand) };
}
export const pointsFor = (hand: number): number => { let n = 0; for (let h = 1; h < hand; h++) n += stepTo(h); return n; };
/** 0 for whoever does not practise it. */
export const handIn = (s: CraftState, t: TradeId): number => (s.now.includes(t) ? handOf(s.trades[t] ?? 0).hand : 0);
/** Whoever has never had anything to do with it is not asked about hides. */
export const hasBegun = (s: CraftState): boolean => s.now.length > 0 || s.made.length > 0 || Object.keys(s.taken).length > 0;
