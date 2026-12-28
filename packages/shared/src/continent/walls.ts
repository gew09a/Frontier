import type { RegionId } from './api.ts';
import { regionAt } from './index.ts';
import { WALL } from '../world.ts';
import { WORLD } from '../which.ts';

/**
 * Where the ground is asked how steep it is (see CollisionWorld.cliff), country by country, and from what rise over run on it is a wall there.
 * The mountains, the Riven and the Cinderlands wait for their new shape, the others for a few things that need another place.
 * A country comes in here when its land is made for it: when everything there is to do in it can be reached on foot (scripts/reach.ts says so, and tests/integration/reach.test.ts holds it to that).
 * Until then one climbs in it as one always has, a step no higher than CONTINENT_CLIMB. Players, creatures, ways and the map's way finder all ask here.
 */
export const WALLED: Readonly<Partial<Record<RegionId, number>>> = {
  hollowdown: WALL, sallowfen: WALL, elderwood: WALL, dawnreach: WALL, cinderlands: WALL, wyrmspine: WALL, stormcrown: WALL, riven: WALL, skerrow: WALL, highmarch: WALL, amberveldt: WALL, jadewater: WALL, sunscar: WALL, frostmere: WALL, gloamwood: WALL, palewaste: WALL,
};
const OTHERS = WORLD.countries ? WALL : Infinity;
export const wallIn = (x: number, z: number): number => { const r = regionAt(x, z); return (r && WALLED[r]) ?? (r ? OTHERS : Infinity); };
