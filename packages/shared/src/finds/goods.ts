import type { GoodDef } from '../data/goods.ts';
import { LORE } from './lore/index.ts';

/** What grows, swims and hangs over somebody's fireplace: the goods of all finds, for the one list of goods. */
export const FIND_GOODS: readonly GoodDef[] = Object.values(LORE).flatMap((l) => Object.values(l.goods));
