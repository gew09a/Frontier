/**
 * The Southwest Cape, what people once built there: villages on top of the rocks in the sea, and the rope bridges between them. Places only, in metres of the zone itself (its nought lies at `SOUTH_AT` on the map of the coast);
 * what stands on them is laid in villages.ts, what one walks on in boards.ts, and how it looks is the page's affair (client render/frontline/capes). The rocks are those of scripts/worldgen/nearby/southcape.py, `HOLMS`.
 */
export const SOUTH_AT = [1280, 4800] as const;

export interface Rock { readonly id: string; readonly x: number; readonly z: number; readonly long: number; readonly wide: number; /** Degrees. */ readonly turn: number; readonly rim: number; /** What it carries. */ readonly has: 'village' | 'light' | 'dark'; /** Somebody hangs the Vhar's cloth over its edge: which way it looks, degrees. */ readonly red?: number }
const rock = (id: string, x: number, z: number, long: number, wide: number, turn: number, rim: number, has: Rock['has'] = 'village', red?: number): Rock => ({ id, x, z, long, wide, turn, rim, has, ...(red === undefined ? {} : { red }) });
export const ROCKS: readonly Rock[] = [
  rock('market', 1105, 1590, 66, 52, 20, 104, 'village', 300), rock('nets', 905, 1500, 54, 44, 100, 97), rock('weavers', 790, 1700, 60, 46, 40, 110), rock('ropewalk', 1010, 1795, 50, 42, 70, 92, 'village', 200), rock('chapel', 1240, 1765, 58, 50, 130, 114), rock('lamp', 1110, 1995, 54, 47, 20, 120, 'light'),
  rock('west', -1010, 1610, 56, 46, 70, 96, 'village', 130), rock('west_high', -800, 1730, 50, 42, 20, 103), rock('west_lamp', -1190, 1790, 52, 45, 120, 110, 'light'), rock('east', 2700, 1850, 56, 46, 30, 94), rock('east_high', 2925, 1965, 52, 44, 110, 106, 'village', 230), rock('east_low', 2560, 2055, 44, 38, 60, 100), rock('dark', 210, 1850, 34, 28, 50, 88, 'dark'),
];
/** A head of the cliff a bridge begins at: where its posts stand. */
export const HEADS: Readonly<Record<string, readonly [x: number, z: number]>> = { cliff: [1142, 1350], cliff_east: [1468, 1764], cliff_west: [-974, 1408], cliff_far: [2705, 1560] };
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
  [-300, 760, 1.75], [-430, 880, 1.5], [-180, 900, 1.6], [-70, 790, 1.5], [30, 930, 1.45], [-590, 780, 1.6],
  [1090, 800, 1.7], [1290, 930, 1.5], [1820, 690, 1.75], [1960, 830, 1.5], [2060, 640, 1.45], [2480, 600, 1.65], [2590, 1060, 1.5],
  [-1800, 700, 1.75], [-1960, 590, 1.5], [-2130, 760, 1.6], [-2270, 1010, 1.5], [-900, 40, 1.5], [-1060, -90, 1.65], [60, -60, 1.55], [230, 40, 1.65], [1360, 120, 1.5], [1520, 30, 1.65], [620, 230, 1.5], [760, 330, 1.6],
];
/** Houses on the land: round the mills, at the foot of the gorge. x, z, how far, how many, which way the lane goes (degrees). */
export interface Hamlet { readonly id: string; readonly x: number; readonly z: number; readonly long: number; readonly wide: number; readonly turn: number }
export const HAMLETS: readonly Hamlet[] = [{ id: 'millbrook', x: -235, z: 690, long: 62, wide: 30, turn: 74 }, { id: 'bridgefoot', x: 1172, z: 1268, long: 44, wide: 30, turn: 20 }, { id: 'sandhaven', x: 520, z: 1385, long: 40, wide: 26, turn: 10 }, { id: 'east_farms', x: 1905, z: 640, long: 40, wide: 26, turn: 100 }];
/** The arches: a wall of rock the sea has gone through nine times, from the head on outwards. x, z, how wide, how high. */
export const ARCHES: readonly (readonly [x: number, z: number, wide: number, high: number])[] = [[-470, 1585, 96, 92], [-402, 1668, 88, 86], [-338, 1748, 104, 104], [-262, 1842, 78, 74], [-204, 1912, 84, 82], [-142, 1988, 66, 58], [-92, 2050, 58, 50], [-48, 2106, 46, 36], [-12, 2150, 36, 24]];
/** Masts with long socks of cloth in the wind, along the roads and the edge: so many metres from one to the next, on turns of both sides. */
export const MASTS = { apart: 78, off: 7.5, high: 13 } as const;
/** What lies in the bays: boats of the villages under their sails, and two ships of the Vhar. x, z, what, which way it looks. */
export const AT_ANCHOR: readonly (readonly [x: number, z: number, kind: string, yaw: number])[] = [
  [690, 1420, 'smack', 2.2], [820, 1390, 'smack', 0.8], [1010, 1470, 'smack', 4.1], [940, 1640, 'cog', 1.9], [1180, 1690, 'smack', 5.2], [1330, 1480, 'smack', 3.4], [1380, 1620, 'cog', 0.4], [900, 1830, 'smack', 2.9], [1160, 1870, 'smack', 1.1], [1420, 1950, 'smack', 2.4], [620, 1760, 'smack', 0.2],
  [1290, 2180, 'war', 4.9], [560, 1960, 'war', 1.25], [-900, 1540, 'smack', 1.7], [-1080, 1720, 'smack', 3.1], [-680, 1660, 'cog', 5.5], [-620, 1880, 'war', 0.7], [2800, 1760, 'smack', 2.2], [2620, 1950, 'smack', 4.4], [2780, 2060, 'cog', 0.9], [3090, 2040, 'war', 5.1], [330, 1640, 'smack', 0.5], [-1700, 1900, 'cog', 1.4],
];
/** Who holds the bridges now: what the Vhar have put up before them. What, x, z, which way it looks. */
export const POSTED: readonly (readonly [kind: 'vhar_firetower' | 'vhar_banner' | 'vhar_torch' | 'vhar_cages' | 'vhar_hide' | 'vhar_altar', x: number, z: number, yaw: number])[] = [
  ['vhar_firetower', 1116, 1322, 0], ['vhar_banner', 1127, 1306, 3.1], ['vhar_banner', 1145, 1306, 3.1], ['vhar_torch', 1131, 1336, 3.1], ['vhar_torch', 1148, 1336, 3.1], ['vhar_cages', 1160, 1322, 2.2], ['vhar_hide', 1164, 1332, 2.4],
  ['vhar_banner', 1452, 1750, 4.4], ['vhar_banner', 1462, 1786, 4.4], ['vhar_torch', 1480, 1774, 4.4], ['vhar_firetower', -1006, 1380, 0], ['vhar_banner', -984, 1370, 3.1], ['vhar_banner', -966, 1370, 3.1], ['vhar_banner', 2694, 1530, 3.1], ['vhar_banner', 2712, 1530, 3.1], ['vhar_altar', 2730, 1540, 3.6],
];
/** In the middle of what is theirs a mast with their cloth. x, z, which way it looks. */
export const STANDARDS: readonly (readonly [x: number, z: number, yaw: number])[] = [[-238, 690, 3.4], [-262, 668, 2.9], [1172, 1262, 3.1], [1905, 634, 3.6], [1098, 1582, 3.3], [1246, 1758, 4.6], [-1016, 1604, 3], [2706, 1842, 3.2]];
