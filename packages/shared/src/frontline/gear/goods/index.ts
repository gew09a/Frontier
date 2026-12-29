import { LARDER_GOODS } from './larder.ts';
import { SHORE_GOODS } from './shore.ts';
import type { LandGoods } from './types.ts';

export type { BeastRow, GoodRow, OldOne, LandFamily, LandGoods } from './types.ts';
/** One line for each land. A land with no line of its own gives what the one before it gives, until it has one. */
export const LAND_GOODS: readonly LandGoods[] = [SHORE_GOODS, LARDER_GOODS];
