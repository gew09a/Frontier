import { advance, deed, newWar, type Around, type Deed, type News, type War } from '@frontier/shared/frontline';
import type { FrontPlan } from '@frontier/shared/frontline';
import { FIELD } from './frontField.ts';

/** The war by its rules alone: hours of it in milliseconds. */
export const MIN = 60_000, HOUR = 60 * MIN;
export interface Game { war: War; news: (News & { at: number })[]; pass(ms: number, a?: Omit<Around, 'now'>, step?: number): void; do(d: Deed): void }
export function game(seed = 1, plan: FrontPlan = FIELD): Game {
  const g: Game = {
    war: newWar(plan, 0, seed), news: [],
    pass(ms, a = { online: 1 }, step = 1000) { for (const end = g.war.now + ms; g.war.now < end;) { const r = advance(plan, g.war, { now: Math.min(end, g.war.now + step), ...a }); g.war = r.war; g.news.push(...r.news.map((n) => ({ ...n, at: g.war.now }))); } },
    do(d) { const r = deed(plan, g.war, d); g.war = r.war; g.news.push(...r.news.map((n) => ({ ...n, at: g.war.now }))); },
  };
  return g;
}
export const said = (g: Game, t: News['t']): (News & { at: number })[] => g.news.filter((n) => n.t === t);
