import type { ScatterProp } from '../frontier/layout.ts';
import type { Collider } from '../world.ts';

/**
 * The country a dungeon may be a piece of. The continent hands itself over when it is loaded: this folder may not import it, for the
 * continent's own people come out of here (list.ts).
 */
export interface Country {
  /** Is the real land there, or only the one made up until it has been fetched? */
  installed(): boolean;
  height(x: number, z: number): number;
  /** What stands there and never changes: trees and rocks, and what people have built. */
  stands(minX: number, minZ: number, maxX: number, maxZ: number): { scatter: ScatterProp[]; colliders: Collider[] };
}
let country: Country | null = null;
export const countryIs = (c: Country): void => { country = c; };
/** Throws while it is not there: ground worked out on the made-up land would be wrong for good. */
export function theCountry(who: string): Country { if (!country?.installed()) throw new Error(`${who} is a piece of the country, and the country has not been fetched yet`); return country; }
export const countryIsThere = (): boolean => country?.installed() === true;
