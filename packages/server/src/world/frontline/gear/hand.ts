import { OPEN_TRADES, pointsFor, type CraftState } from '@frontier/shared/crafts';
import { rankOf } from '@frontier/shared/frontline';

/** Over there everybody has a hand in every trade, and it is as good as his rank: what he has done has taught him what things are for. */
export function craftsOfRank(s: CraftState, deeds: number): CraftState {
  const points = pointsFor(rankOf(deeds));
  if (s.now.length === OPEN_TRADES.length && OPEN_TRADES.every((t) => s.trades[t] === points)) return s;
  return { ...s, now: OPEN_TRADES, trades: Object.fromEntries(OPEN_TRADES.map((t) => [t, points])) };
}
