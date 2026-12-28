import type { RegionDef, RegionId } from '../continent/api.ts';
import { FRONT_PLAN } from './plan.ts';

/**
 * The second world as the game sees it before anything of it has been loaded: what it is called, and its countries.
 * Leaf of everything: imports nothing but types and the plan, which does the same.
 */
export type WorldId = 'aldermark' | 'frontline';
export interface WorldDef {
  id: WorldId;
  /** On the start screen, and one line under it. */
  name: string; blurb: string;
  /** What its land is called. */
  land: string;
  /** Where people arrive: at the first of these sites of the land that is there, or on a spot of its own. */
  start: readonly string[]; at?: { readonly x: number; readonly z: number; readonly yaw: number };
  /** Null: the sixteen of the Aldermark (continent/regions.ts). */
  countries: readonly RegionDef[] | null;
}

/** Six countries on one piece of land, each with a light, a ground and growth of its own. The numbers go into land.json: never use one again for something else. */
export type FrontCountry = 'f_strand' | 'f_longgrass' | 'f_bellows' | 'f_underbough' | 'f_shoulder' | 'f_seat';
/** The land's own words are for sixteen countries; these six are told apart by their first letters. */
const country = (id: FrontCountry, name: string, lo: number, hi: number, blurb: string): RegionDef => ({ id: id as string as RegionId, name, levels: [lo, hi], blurb });
export const FRONT_COUNTRIES: readonly RegionDef[] = [
  country('f_strand', 'The Black Strand', 12, 13, 'Where we came ashore, if one can call a hole in the air a shore.'),
  country('f_longgrass', 'The Long Grass', 12, 15, 'Grass to the shoulder, red in the evening. Something walks in it that is not the wind.'),
  country('f_bellows', 'The Bellows', 14, 16, 'The ground breathes here, and they have built their forges on its breath.'),
  country('f_underbough', 'Underbough', 14, 16, 'Trees one would have to walk around, if there were time to walk around them.'),
  country('f_shoulder', 'The Shoulder', 16, 18, 'Two gates in one mountain. They hold both.'),
  country('f_seat', 'The High Seat', 18, 19, 'Their warlords sit here, under a mountain that has forgotten how to fall.'),
];

export const FRONTLINE: WorldDef = {
  id: 'frontline', name: 'The Crossing', blurb: 'Our world is lost. This one is taken. Begins at the portal.', land: 'The Far Shore', start: [], at: FRONT_PLAN.start, countries: FRONT_COUNTRIES,
};
