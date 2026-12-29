import { OPEN_TRADES, type CraftState } from '@frontier/shared/crafts';

/** Over there everybody has a hand in every trade. How well he makes a thing goes by how much of that stuff he has worked (shared/src/crafts/make.ts, `handFor`); of points nothing is kept. */
export const everyTrade = (s: CraftState): CraftState => (s.now.length === OPEN_TRADES.length && Object.keys(s.trades).length === 0 ? s : { ...s, now: OPEN_TRADES, trades: {} });
