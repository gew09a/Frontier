import type { Family } from '../crafts/types.ts';
import { STEP_RANKS } from './gear/materials.ts';
import type { Good, PlotKind } from './types.ts';
import { fieldStore } from './wild/takings.ts';
import { WAR } from './tuning.ts';

/** Lending a hand: what people bring to a place of ours themselves, and what it is worth there. */

/** What somebody has gathered is a good of the place as soon as there is enough of it on the scales. */
const GOOD_OF: Readonly<Partial<Record<Family, Good>>> = { metal: 'iron', timber: 'timber', fibre: 'herbs', hide: 'hides' };
/** Pieces of a material that make one of a good, by its step: the rarer it is, the fewer. */
const PIECES: readonly number[] = [4, 3, 2, 1];
export function goodFrom(m: { family: Family; needs: number }): { good: Good; pieces: number } | null {
  const good = GOOD_OF[m.family], step = STEP_RANKS.indexOf(m.needs as (typeof STEP_RANKS)[number]);
  return good ? { good, pieces: PIECES[Math.max(0, step)]! } : null;
}
/** By its name, whatever it is: a material, or what comes off a beast (wild/takings.ts). Null: nobody there has a use for it. */
export const asGood = (id: string, m: { family: Family; needs: number } | undefined): { good: Good; pieces: number } | null => fieldStore(id) ?? (m ? goodFrom(m) : null);
/** The plot the people of a place are at, and whoever wants to can lend a hand with; null: everything stands. */
export const nextPlot = (plots: Partial<Record<PlotKind, number>>): PlotKind | null => WAR.order.find((k) => (plots[k] ?? 0) < 1) ?? null;
/** One turn at a plot (`use_front_build`) is worth so much of the time the place would take by itself. */
export const BUILD_MS = 24_000;
