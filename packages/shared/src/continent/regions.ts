import type { RegionDef, RegionId } from './api.ts';
import { WORLD } from '../which.ts';

const region = (id: RegionId, name: string, lo: number, hi: number, blurb: string): RegionDef => ({ id, name, levels: [lo, hi], blurb });

const ALDERMARK: Readonly<Record<RegionId, RegionDef>> = {
  hollowdown: region('hollowdown', 'Hollowdown', 8, 14, 'Sheep country, or it was. The river brings down more than water now.'),
  sallowfen: region('sallowfen', 'The Sallowfen', 12, 18, 'Where the river gives up. So do most people.'),
  elderwood: region('elderwood', 'The Elderwood', 14, 20, 'Trees older than the word for them. They have noticed you.'),
  skerrow: region('skerrow', 'Skerrow Coast', 16, 22, 'A hard shore with a good memory for ships.'),
  dawnreach: region('dawnreach', 'Dawnreach', 18, 24, 'Three rivers, one city, and everybody\'s last clean shirt.'),
  highmarch: region('highmarch', 'The Highmarch', 20, 26, 'Grass, stone and wind. The clans count heads, not years.'),
  amberveldt: region('amberveldt', 'The Amberveldt', 24, 30, 'Gold to the horizon, and something in it lying down.'),
  jadewater: region('jadewater', 'Jadewater', 26, 32, 'It has rained here since the temples sank.'),
  sunscar: region('sunscar', 'The Sunscar', 28, 36, 'Kings were buried here to be forgotten. It nearly worked.'),
  frostmere: region('frostmere', 'Frostmere', 30, 37, 'Three months of summer, all of them bad.'),
  gloamwood: region('gloamwood', 'The Gloam', 35, 41, 'Somebody put out the light and forgot where they laid it.'),
  palewaste: region('palewaste', 'The Pale Waste', 36, 42, 'A kingdom under ice, still holding court.'),
  cinderlands: region('cinderlands', 'The Cinderlands', 40, 46, 'The ground is thin, and there is a lot under it.'),
  stormcrown: region('stormcrown', 'Stormcrown', 42, 47, 'Above the clouds it is quieter, and much worse.'),
  wyrmspine: region('wyrmspine', 'The Wyrmspine', 45, 50, 'The hills have ribs. Some of them are still in use.'),
  riven: region('riven', 'The Riven', 47, 50, 'Fire, water, stone and air had an argument here. It is not over.'),
};
/** Every country there is, by name; and those of the world that is played here. */
export const REGIONS: Readonly<Record<RegionId, RegionDef>> = WORLD.countries ? { ...ALDERMARK, ...Object.fromEntries(WORLD.countries.map((c) => [c.id, c])) } : ALDERMARK;
export const REGION_IDS: readonly RegionId[] = WORLD.countries ? WORLD.countries.map((c) => c.id) : Object.keys(ALDERMARK) as RegionId[];
