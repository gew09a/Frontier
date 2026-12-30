import type { Side } from './labels.ts';

/** What is written on the two maps. Plain: a name, and one line that says what there is. */
export const HOME_ZONE = 'Saltmouth Coast';
/** The four roads out, by their id on the map (shared/src/frontline/exits.ts): where they lead. */
export const EXIT_TO: Readonly<Record<string, { readonly road: string; readonly zone: string; /** Beside its sign, away from the land. */ readonly side: Side }>> = {
  eastgate: { road: 'Eastgate', zone: 'Eastwood Vale', side: 'right' }, moor_pass: { road: 'Moor Pass', zone: 'Western Moors', side: 'above' }, coast_road: { road: 'Coast Road', zone: 'Western Cape', side: 'left' }, cape_road: { road: 'Cape Road', zone: 'Southwest Cape', side: 'below' },
};
export const SEAS: readonly { readonly name: string; readonly x: number; readonly z: number; readonly on: 'zone' | 'continent'; readonly wide?: boolean }[] = [
  { name: 'Saltmouth Bay', x: -1500, z: 700, on: 'zone' },
  { name: 'Western Sea', x: -5900, z: 6900, on: 'continent', wide: true }, { name: 'Northern Gulf', x: 14450, z: -11000, on: 'continent' }, { name: 'Inner Sea', x: 16300, z: 5600, on: 'continent' },
];
export const UNCHARTED: readonly { readonly x: number; readonly z: number }[] = [{ x: 34600, z: -3300 }];
/** One line on each zone of the continent. */
export const ZONE_LINES: Readonly<Record<string, string>> = {
  'Saltmouth Coast': 'Farmland between the sea and the mountains. Our portal stands here.',
  'Southwest Cape': 'White cliffs and rock towers above a windy sea.',
  'Western Cape': 'A wide tidal coast with many old shipwrecks.',
  'Eastwood Vale': 'A closed valley of red and gold forest below a high waterfall.',
  'Western Moors': 'Purple highland with wild horses and buried stone giants.',
  'Mist Lakes': 'Foggy lakes with villages on the water.',
  'Giant Forest': 'A forest of giant trees, home of the elves.',
  'Norhaven Woods': 'Fir forest and deep fjords on the north coast.',
  'Central Plains': 'Wheat fields and grassland with large herds of bison.',
  'Pinewatch Highlands': 'Silver mountains with a sealed dwarven city inside.',
  'Kingsford Fields': 'Farmland around Kingsford, the old royal city.',
  'Southport Coast': 'White harbor towns on a warm sea.',
  'North Coast': 'White cliffs where sea dragons nest.',
  Northmouth: 'The great port at the mouth of the Great River.',
  'Great Marsh': 'A wide marsh. The causeways are the only way through.',
  'Range Foothills': 'Iron mines and forges below the Great Range.',
  'High Peaks': 'The highest mountains of the continent, with one fortified pass.',
  'Frozen Highlands': 'Snowfields and an old glacier on the north coast.',
  'Floating Mountains': 'Islands of rock in the sky, joined by giant roots.',
  'Western Steppe': 'Open grassland where the Empire raises its cavalry.',
  'Dry Hills': 'Striped canyons with the tombs of old kings.',
  Stonebridge: 'A port city at a natural bridge of stone.',
  'Frosthaven Woods': 'Cold forest around the harbor of the northern fleet.',
  'Drywater Steppe': 'White salt plains on the caravan road to the east.',
  Eastwatch: 'A fortress on an old wall that faces east.',
  'Redcliff Coast': 'Red cliffs above the harbor of the imperial fleet.',
  'Mesa Desert': 'Red rock towers and a few guarded wells.',
  Icebay: 'A whaling port on a frozen bay.',
  'Eastern Woods': 'Dark forest on the road to the uncharted east.',
  'Fire Lands': 'A volcano, and Vharrak, the capital of the Empire.',
};
