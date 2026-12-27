import { materialOf } from './materials.ts';
import { madeKey } from './make.ts';
import { NODE_REST_MS, type CraftNode } from './nodes.ts';
import { patternOf } from './patterns.ts';
import { MOST_TRADES, OPEN_TRADES, TEACHES, TRADE_IDS, firstTeaches, handOf } from './trades.ts';
import type { CraftState, MaterialDef, PatternDef, TradeId } from './types.ts';

/** What changes in what somebody knows. Pure: the old state goes in, a new one comes out. */

export const isGrown = (s: CraftState, node: string, now: number): boolean => (s.taken[node] ?? 0) <= now;
/** What has grown again is forgotten on the way: the list never gets longer than a quarter of an hour. */
export function takeNode(s: CraftState, n: CraftNode, now: number): CraftState {
  const taken = Object.fromEntries(Object.entries(s.taken).filter(([, until]) => until > now));
  return { ...s, taken: { ...taken, [n.id]: now + NODE_REST_MS } };
}
export type TradeFail = 'closed' | 'have' | 'most';
export const tradeProblem = (s: CraftState, t: TradeId): TradeFail | null => (!OPEN_TRADES.includes(t) ? 'closed' : s.now.includes(t) ? 'have' : s.now.length >= MOST_TRADES ? 'most' : null);
export const takeUp = (s: CraftState, t: TradeId): CraftState => ({ ...s, now: [...s.now, t], trades: { [t]: 0, ...s.trades } });
/** Laid down, not forgotten: the points stay. */
export const layDown = (s: CraftState, t: TradeId): CraftState => ({ ...s, now: s.now.filter((x) => x !== t) });

export interface Lesson { state: CraftState; first: boolean; points: number; hand: number; /** The hand has become better. */ up: boolean }
export function learnBy(s: CraftState, p: PatternDef, m: MaterialDef, order: boolean): Lesson {
  const key = madeKey(p, m), first = !s.made.includes(key), had = s.trades[p.trade] ?? 0, points = (first ? firstTeaches(m.needs) : TEACHES.again) + (order ? TEACHES.order : 0), before = handOf(had).hand, { hand } = handOf(had + points);
  return { state: { ...s, trades: { ...s.trades, [p.trade]: had + points }, made: first ? [...s.made, key] : s.made }, first, points, hand, up: hand > before };
}

/** As it comes out of the database. What the game does not know is kept, as long as it has the right shape: it may come back. */
export function craftsFrom(raw: unknown): CraftState {
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>, num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const pairs = (v: unknown): [string, number][] => Object.entries((v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, unknown>).filter((e): e is [string, number] => num(e[1]));
  const trades = Object.fromEntries(pairs(o.trades).filter(([k]) => (TRADE_IDS as readonly string[]).includes(k)).map(([k, v]) => [k, Math.floor(v)])) as CraftState['trades'];
  return {
    trades, now: (Array.isArray(o.now) ? o.now : []).filter((t): t is TradeId => (TRADE_IDS as readonly unknown[]).includes(t)).filter((t, i, all) => all.indexOf(t) === i).slice(0, MOST_TRADES),
    made: [...new Set((Array.isArray(o.made) ? o.made : []).filter((k): k is string => typeof k === 'string' && /^[a-z0-9_:]{1,64}\/[a-z0-9_]{1,40}$/.test(k)))], taken: Object.fromEntries(pairs(o.taken).filter(([k]) => /^[a-z0-9_]+:[a-z0-9_]{1,60}$/.test(k))),
  };
}
/** Everything there is to make of what one has done: for the count in the window. */
export const doneOf = (s: CraftState, t: TradeId): number => s.made.filter((k) => { const [p, m] = k.split('/') as [string, string]; return patternOf(p)?.trade === t && materialOf(m) !== undefined; }).length;
