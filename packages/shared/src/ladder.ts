import { MAX_LEVEL } from './constants.ts';

/** How long a level takes. By itself, because regions are written while everything else is still being loaded, and what their enemies are worth hangs on it. */

/** What a kill is worth grows this much per level of the enemy, compared to one of level 1. */
export const killScale = (level: number): number => 1 + 0.12 * (level - 1);
const steep = (level: number): number => 200 + 280 * (level - 1) + 104 * (level - 1) ** 2;
/** Up to here levels get longer quickly; afterwards a level takes about as long as the one before, and a little more. */
const STEEP_UNTIL = 20, LONGER_PER_LEVEL = 0.014;

/**
 * XP needed to go from `level` to `level + 1`. Tuned by playing it out (tests/bots/leveling.ts):
 * a solo player who only kills reaches level 20 in about 9 hours, the first level in one minute and
 * the 19th in about an hour. From there each takes that hour and slowly more, up to an hour and a
 * half: about 40 hours from 20 to 50 with nothing but killing. Quests come on top and halve that.
 */
export function xpToNext(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  if (level <= STEEP_UNTIL) return steep(level);
  const hour = steep(STEEP_UNTIL) / killScale(STEEP_UNTIL);
  return Math.round((hour * killScale(level) * (1 + LONGER_PER_LEVEL * (level - STEEP_UNTIL))) / 10) * 10;
}
