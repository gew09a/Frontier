import type { RegionDef, RegionId } from '../continent/api.ts';
import { LANDS } from './lands/index.ts';
import { NEAR_LANDS } from './near/lands.ts';
import { NEAR_SHOWN, NEAR_ZONES } from './near/zones.ts';
import { FRONT_PLAN } from './plan.ts';
import { powerOfCountry, strengthFor } from './gear/power.ts';

/**
 * The second world as the game sees it before anything of it has been loaded: what it is called, and its countries.
 * Leaf of everything: imports nothing but types and the plan, which does the same.
 */
export type WorldId = 'aldermark' | 'frontline';
export interface WorldDef {
  id: WorldId;
  /** On the start screen, and one line under it. */
  name: string; blurb: string;
  /** What all of its land together is called: on the way from one place to another, and on the map. */
  land: string;
  /** Where people arrive: at the first of these sites of the land that is there, or on a spot of its own. */
  start: readonly string[]; at?: { readonly x: number; readonly z: number; readonly yaw: number };
  /** Null: the sixteen of the Aldermark (continent/regions.ts). */
  countries: readonly RegionDef[] | null;
}

/** The land's own words are for sixteen countries; these are told apart by their first letters. */
export const FRONT_COUNTRIES: readonly RegionDef[] = [...LANDS, ...NEAR_LANDS].flatMap((l) => l.countries).map((c) => ({ id: c.id as RegionId, name: c.name, blurb: c.blurb, levels: powerOfCountry(c).map(strengthFor) as unknown as readonly [number, number] }));

export const FRONTLINE: WorldDef = {
  id: 'frontline', name: 'The Crossing', blurb: 'Fight the Vhar on a new continent. You start at the portal.', land: 'The Crossing', start: [], at: FRONT_PLAN.start, countries: NEAR_SHOWN ? [...FRONT_COUNTRIES, ...NEAR_ZONES[NEAR_SHOWN].countries] : FRONT_COUNTRIES,
};
