import type { Ground } from './grounds.ts';
import { DOWNS } from './hearts/downs.ts';
import { FEN } from './hearts/fen.ts';
import { GLOAM } from './hearts/gloam.ts';
import { WOOD } from './hearts/wood.ts';

/**
 * The one thing a place is known for, and nobody else has: laid by hand, eighty to a hundred metres of it, near the middle.
 * An author gives it to an area with `heart`. What the blurb on the map promises stands here. One file for each country.
 */
export const HEARTS = { ...DOWNS, ...FEN, ...WOOD, ...GLOAM } satisfies Record<string, Ground>;
export type HeartName = keyof typeof HEARTS;
