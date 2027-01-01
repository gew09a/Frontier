/**
 * The Southwest Cape, what people once built there: villages on top of the rocks in the sea, and the rope bridges between them. Places only, in metres of the zone itself (its nought lies at `SOUTH_AT` on the map of the coast);
 * what stands on them is laid in villages.ts, what one walks on in boards.ts, and how it looks is the page's affair (client render/frontline/capes). The rocks are those of scripts/worldgen/nearby/southcape.py, `HOLMS`.
 */
export const SOUTH_AT = [1280, 4800] as const;

export interface Rock { readonly id: string; readonly x: number; readonly z: number; readonly long: number; readonly wide: number; /** Degrees. */ readonly turn: number; readonly rim: number; /** What it carries. */ readonly has: 'village' | 'light' | 'dark'; /** Somebody hangs the Vhar's cloth over its edge: which way it looks, degrees. */ readonly red?: number }
const rock = (id: string, x: number, z: number, long: number, wide: number, turn: number, rim: number, has: Rock['has'] = 'village', red?: number): Rock => ({ id, x, z, long, wide, turn, rim, has, ...(red === undefined ? {} : { red }) });
export const ROCKS: readonly Rock[] = [
  rock('market', 1105, 1590, 66, 52, 20, 104, 'village', 300), rock('nets', 905, 1500, 54, 44, 100, 97), rock('weavers', 790, 1700, 60, 46, 40, 110), rock('ropewalk', 1010, 1795, 50, 42, 70, 92, 'village', 200), rock('chapel', 1240, 1765, 58, 50, 130, 114), rock('lamp', 1110, 1995, 44, 38, 20, 120, 'light'),
  rock('west', -1010, 1610, 56, 46, 70, 96, 'village', 130), rock('west_high', -800, 1730, 50, 42, 20, 103), rock('west_lamp', -1190, 1790, 42, 36, 120, 110, 'light'), rock('east', 2700, 1850, 56, 46, 30, 94), rock('east_high', 2925, 1965, 52, 44, 110, 106, 'village', 230), rock('east_low', 2560, 2055, 44, 38, 60, 100), rock('dark', 210, 1850, 34, 28, 50, 88, 'dark'),
];
/** A head of the cliff a bridge begins at: where its posts stand. */
export const HEADS: Readonly<Record<string, readonly [x: number, z: number]>> = { cliff: [1140, 1372], cliff_east: [1468, 1764], cliff_west: [-974, 1408], cliff_far: [2700, 1644] };
/** From where to where a bridge goes. */
export const SPANS: readonly (readonly [from: string, to: string])[] = [
  ['cliff', 'market'], ['market', 'nets'], ['nets', 'weavers'], ['weavers', 'ropewalk'], ['market', 'chapel'], ['ropewalk', 'lamp'], ['chapel', 'lamp'], ['cliff_east', 'chapel'], ['ropewalk', 'market'],
  ['cliff_west', 'west'], ['west', 'west_high'], ['west', 'west_lamp'], ['cliff_far', 'east'], ['east', 'east_high'], ['east', 'east_low'],
];
/** The seven lights: x, z, how high, which one is dark. Those on rocks stand in the middle of them. */
export interface Light { readonly id: string; readonly x: number; readonly z: number; readonly high: number; readonly dark?: true; readonly yaw: number }
export const LIGHTS: readonly Light[] = [
  { id: 'west head', x: -2560, z: 640, high: 46, yaw: 1.2 }, { id: 'south head', x: -1745, z: 1690, high: 50, yaw: 0.4 }, { id: 'west lamp', x: -1190, z: 1790, high: 44, yaw: 2.6 }, { id: 'the dark one', x: 210, z: 1850, high: 52, dark: true, yaw: 0.9 }, { id: 'lamp', x: 1110, z: 1995, high: 54, yaw: 3.4 },
  { id: 'bluff', x: 1560, z: 1815, high: 46, yaw: 5.4 }, { id: 'east head', x: 3290, z: 1690, high: 50, yaw: 4 },
];
/** Windmills on the high grass: x, z, size. */
export const MILLS: readonly (readonly [x: number, z: number, size: number])[] = [
  [-300, 760, 1.15], [-410, 860, 1], [-215, 880, 1.05], [-90, 800, 1], [-20, 930, 0.95], [-560, 790, 1],
  [1120, 820, 1.1], [1260, 900, 1], [1820, 700, 1.1], [1930, 800, 1], [2040, 690, 0.95], [2480, 620, 1.05], [2580, 1060, 1],
  [-1830, 700, 1.1], [-1950, 620, 1], [-2120, 760, 1.05], [-2250, 1000, 1], [-900, 60, 1], [-1020, -60, 1.05], [60, -40, 1], [180, 40, 1.05], [1380, 150, 1], [1500, 60, 1.05],
];
/** Houses on the land: round the mills, at the foot of the gorge. x, z, how far, how many, which way the lane goes (degrees). */
export interface Hamlet { readonly id: string; readonly x: number; readonly z: number; readonly long: number; readonly wide: number; readonly turn: number }
export const HAMLETS: readonly Hamlet[] = [{ id: 'millbrook', x: -235, z: 690, long: 62, wide: 30, turn: 74 }, { id: 'bridgefoot', x: 1172, z: 1268, long: 44, wide: 30, turn: 20 }, { id: 'sandhaven', x: 520, z: 1385, long: 40, wide: 26, turn: 10 }, { id: 'east_farms', x: 1905, z: 640, long: 40, wide: 26, turn: 100 }];
/** The arches: a wall of rock the sea has gone through nine times, from the head on outwards. x, z, how wide, how high. */
export const ARCHES: readonly (readonly [x: number, z: number, wide: number, high: number])[] = [[-470, 1585, 96, 92], [-402, 1668, 88, 86], [-338, 1748, 104, 104], [-262, 1842, 78, 74], [-204, 1912, 84, 82], [-142, 1988, 66, 58], [-92, 2050, 58, 50], [-48, 2106, 46, 36], [-12, 2150, 36, 24]];
