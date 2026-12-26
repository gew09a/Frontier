import type { RegionId } from './api.ts';
import { regionAt } from './index.ts';
import { WALL } from '../world.ts';

/**
 * Where the ground is asked how steep it is (see CollisionWorld.cliff), country by country, and from what rise over run on it is a wall there.
 * None yet: on the land of 26 December the Cinderlands have a cart track up a wall, and ways of four kilometres instead of one.
 * A country comes in here when its land is made for it: when everything there is to do in it can be reached on foot (scripts/reach.ts says so).
 * Until then one climbs in it as one always has, a step no higher than CONTINENT_CLIMB. Players, creatures, ways and the map's way finder all ask here.
 */
export const WALLED: Readonly<Partial<Record<RegionId, number>>> = {
};
export const wallIn = (x: number, z: number): number => { const r = regionAt(x, z); return (r && WALLED[r]) ?? Infinity; };
