import { LANDS } from '../../lands/index.ts';
import { LARDER_GOODS } from './larder.ts';
import { SHORE_GOODS } from './shore.ts';
import type { LandGoods } from './types.ts';

export type { GoodRow, OldOne, LandFamily, LandGoods } from './types.ts';
/** One line for each land. A land with no line of its own gives what the one before it gives, until it has one. */
export const LAND_GOODS: readonly LandGoods[] = [SHORE_GOODS, LARDER_GOODS];

/**
 * Countries that are on no map just now, and in which one that is there what belongs to them lies meanwhile: ore and trees, and the old beasts. As soon as such a
 * country is on a map (lands/) it has its own back. One that is on no map and does not stand here rests with everything it has.
 */
const STANDS_IN: Readonly<Record<string, string>> = { f_bellows: 'f_shoulder', f_seat: 'f_shoulder', f_teeth: 'f_underbough' };
const THERE: ReadonlySet<string> = new Set(LANDS.flatMap((l) => l.countries.map((c) => c.id)));
/** The country in which one finds today what is at home in this one; null: nowhere. */
export const homeNow = (country: string): string | null => [country, STANDS_IN[country] ?? ''].find((c) => THERE.has(c)) ?? null;
