import { LEFT_OF_WAY, RIGHT_OF_WAY, band, ngon, strip } from '../ground.ts';
import type { CheckpointDef, DeepDef, DungeonDef, FloorPiece, GateDef, Knot3, LandDef, PoolDef, Pt, RoomDef } from '../types.ts';
import { falling, grown } from './shape.ts';
import { FALL, MERE_M, QUAY, RIVER_M, SOUTH, wallLine } from './valley.ts';

/**
 * Saint Orla's, and the valley that went under with it. The valley's slopes and streets are land (valley.ts); what somebody has built
 * lies here. North is -z, heights are metres over the harbour quay. Nothing on the rock is parallel to anything: four hundred years.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, district: string, sound?: string): RoomDef => ({ id, name, storey, top, roof, style, district, ...(sound ? { sound } : {}) });

export const ROOMS: readonly RoomDef[] = [
  room('lodge', 'The Porter\'s Lodge', 1, 57.4, 'timber', 'house', 'steps', 'steps'), room('steps', 'The Fourteen Steps', 1, 58, 'rock', 'crypt', 'steps', 'steps'),
  room('sight', 'First Sight', 1, RIVER_M, 'water', 'open', 'vines', 'heights'), room('hatwalk', 'The Hat Walk', 1, RIVER_M, 'water', 'open', 'vines', 'heights'), room('vines', 'The Vines', 1, RIVER_M, 'water', 'open', 'vines', 'vines'), room('vine_gate', 'The Vine Gate', 1, RIVER_M, 'water', 'open', 'vines', 'river'),
  room('town', 'Penny Street', 1, RIVER_M, 'water', 'open', 'town', 'town'), room('market', 'The Market', 1, RIVER_M, 'water', 'open', 'town', 'town'), room('loft', 'The Chandler\'s Loft', 2, 12.5, 'timber', 'house', 'town', 'drip'), room('low_street', 'Low Street', 1, RIVER_M, 'water', 'open', 'town', 'water'), room('sump', 'Under First Sight', 1, RIVER_M, 'water', 'open', 'town', 'river'),
  room('hythe', 'The Hythe', 1, 6, 'water', 'open', 'town', 'water'), room('basin', 'The Basin', 1, 6, 'water', 'open', 'town', 'water'),
  room('causeway', 'The Pilgrims\' Causeway', 1, RIVER_M, 'water', 'open', 'mere', 'mere'), room('halt', 'The Halt', 1, RIVER_M, 'water', 'open', 'mere', 'mere'),
  room('gatehouse', 'The Gatehouse', 1, 11.5, 'vault', 'church', 'abbey', 'hall'), room('court', 'The Almonry Court', 1, 11, 'water', 'open', 'abbey', 'river'), room('washing', 'The Washing House', 1, 12.4, 'timber', 'hall', 'abbey', 'sewing'), room('slip', 'The Slip', 1, 8.6, 'open', 'open', 'mere', 'mere'), room('entry', 'The Entry', 1, 10.4, 'open', 'cloister', 'abbey', 'drip'),
  room('cloister', 'The Cloister', 1, 11.6, 'open', 'cloister', 'abbey', 'water'), room('garth', 'The Garth', 1, 11.6, 'water', 'garth', 'abbey', 'water'), room('dorter', 'The Dorter', 1, 13.6, 'timber', 'house', 'abbey', 'drip'),
  room('refectory', 'The Refectory', 1, 15.4, 'timber', 'hall', 'abbey', 'water'), room('kitchen', 'The Kitchen', 1, 14, 'vault', 'hall', 'abbey', 'drip'), room('slype', 'The Slype', 1, 13.4, 'barrel', 'cloister', 'abbey', 'drip'),
  room('forecourt', 'The Great Door', 1, 15, 'water', 'open', 'abbey', 'river'), room('day_stair', 'The Day Stair', 1, RIVER_M, 'water', 'open', 'abbey', 'river'), room('library', 'The Drying Library', 2, 44, 'timber', 'library', 'library', 'paper'), room('night_bridge', 'The Night Bridge', 2, RIVER_M, 'water', 'open', 'abbey', 'river'),
  room('light', 'Orla\'s Light', 2, 25, 'vault', 'church', 'abbey', 'hall'), room('gallery', 'The Gallery', 2, 27.6, 'vault', 'church', 'church', 'hall'), room('scaffold', 'The Outside of the Light', 2, RIVER_M, 'water', 'open', 'abbey', 'river'),
  room('nave', 'The Nave', 1, 37, 'vault', 'church', 'church', 'hall'), room('screen', 'The Rood Screen', 1, 15.6, 'barrel', 'church', 'church', 'hall'), room('door', 'The Great Door', 1, 17, 'barrel', 'church', 'church', 'hall'), room('crossing', 'The Crossing', 1, 40, 'broken', 'church', 'fall', 'fall'), room('choir', 'The Choir', 1, 29, 'vault', 'church', 'fall', 'fall'), room('reliquary', 'Orla\'s Shoes', 1, 14.6, 'rock', 'chapel', 'church', 'chapel'),
  room('kitchen_stair', 'The Kitchen Stair', 0, 12, 'barrel', 'crypt', 'cellar', 'drip'), room('cellar', 'The Great Cellar', 0, -1.4, 'vault', 'cellar', 'cellar', 'water'), room('casks', 'Between the Casks', 0, -1.4, 'vault', 'cellar', 'cellar', 'water'), room('vintners', 'The Vintners\' Way', 0, 8, 'barrel', 'crypt', 'cellar', 'drip'),
  room('crypt_stair', 'The Crypt Stair', 0, 13, 'rock', 'crypt', 'rows', 'drip'), room('rows', 'The Quiet Rows', 0, 12, 'rock', 'tombs', 'rows', 'crypt'), room('empty_rows', 'The Empty Rows', 0, 12, 'rock', 'tombs', 'dark', 'crypt'), room('lake', 'Orla\'s Water', 0, 12, 'rock', 'tombs', 'rows', 'crypt'), room('boards', 'The Masons\' Boards', 0, 12, 'rock', 'tombs', 'dark', 'crypt'),
  room('conduit', 'The Conduit', 0, -6.6, 'barrel', 'crypt', 'rows', 'water'), room('tombs', 'The Abbots\' Rest', 0, -2, 'vault', 'tombs', 'rows', 'crypt'), room('undercroft', 'The Undercroft', 0, -4, 'barrel', 'undercroft', 'bell', 'bell'), room('pit', 'The Drowned Bell', 0, 9, 'open', 'undercroft', 'bell', 'bell'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });

/** The bell and everything around it. */
export const BELL = FALL;
/** The mooring stone in the middle of the harbour. */
export const STONE = { x: 70.5, z: 38.5 } as const;
export const QUAY_Y = -0.6, MUD_Y = -0.98, ROCK_Y = 5, NAVE_Y = 9, UPPER_Y = 18, PIT_Y = -9, BED_Y = -14, TOMBS_Y = -11, CELLAR_Y = -10;
const HIGH = 'high', UNDER = 'under', HAT = 'hat', BOARDS = 'boards', LIGHT = 'scaffold', ROOFS = 'roofs';

const HYTHE: readonly Pt[] = [[47.5, 15], [62, 11], [89, 13], [95, 24], [93, 55], [85, 64], [62, 65], [48.5, 60]];
export const BASIN: readonly Pt[] = [[55, 23], [84, 21], [86, 38], [84, 55], [58, 56], [54, 40]];
/** From the harbour to the gatehouse, crooked, as it goes round what is deep. */
const CAUSEWAY: readonly Knot3[] = [[82, 15.4, -0.6], [80.6, 8, -0.6], [79, 0, -0.2], [73, -17, 0.4], [64, -22, 1.2], [54, -20, 1.8], [44, -23, 2.6], [36.6, -31, 3.8], [33, -36.6, 4.4]];
const CLOISTER: readonly Pt[] = [[-42, -40], [-26, -43], [-11, -42], [-9, -67], [-27, -67], [-41, -70]], GARTH: readonly Pt[] = [[-35, -47], [-18, -49], [-16, -61], [-34, -63]];
const PIT: readonly Pt[] = [[9, -84], [13, -98], [23, -102], [34, -96], [36, -83], [28, -75], [16, -76]];
const LAKE: readonly Pt[] = [[-33, -150], [-22, -141], [0, -144], [20, -149], [34, -157], [46, -163], [56.6, -165], [63, -165], [66.2, -170], [62.6, -178], [55, -190], [49, -196], [38, -190], [18, -194], [-4, -196], [-22, -193], [-37, -183], [-31, -167]];

/** Houses on the rock by the outline of their floor: the drawing side raises their outsides round the same lines. */
const WASHING: readonly Pt[] = [[-9, -41], [9, -37], [10.2, -54], [7, -60], [-7, -58]], DORTER: readonly Pt[] = [[-56.6, -57.6], [-46.2, -57], [-46.4, -51], [-44.6, -36], [-54, -33], [-56, -48]],
  // A corner of it had to give way when the tower was built.
  REFECTORY: readonly Pt[] = [[-86, -65], [-65, -66.7], [-64.6, -59.2], [-59.9, -58], [-59.4, -49], [-63, -34], [-79, -31], [-88, -46]], KITCHEN: readonly Pt[] = [[-100, -64], [-90, -66], [-90.4, -52], [-94, -48], [-101, -53]],
  LIBRARY: readonly Pt[] = [[-108.4, -91.4], [-94, -87], [-78, -90], [-76, -106], [-80, -119], [-92, -120], [-95, -127], [-105, -126], [-106, -113]];
/** What is left of the arcade round the garth: its piers, one after the other. Three of its arches have come down. */
export const ARCADE: readonly Pt[] = ([[-35.8, -46.1, 4], [-17.1, -48.3, 3], [-15.1, -61.8, 4], [-34.9, -63.9, 4]] as const).flatMap(([x, z, n], i, all) => { const [x2, z2] = all[(i + 1) % 4]!; return Array.from({ length: n }, (_, k): Pt => [Math.round((x + ((x2 - x) * k) / n) * 100) / 100, Math.round((z + ((z2 - z) * k) / n) * 100) / 100]); });
/** The five lines of dry wall in the Vines. */
export const ABBEY_WALLS: readonly (readonly Pt[])[] = [1, 2, 3, 4, 5].map(wallLine);
export const ABBEY_OUTLINES = { WASHING, DORTER, REFECTORY, KITCHEN, LIBRARY, CLOISTER, GARTH, HYTHE } as const;

/** Where Brother Tunnock keeps what is good: a floor walled in by casks, in the middle of a hall three times as large. */
const CASK_FLOOR: readonly Pt[] = [[-105.3, -15.3], [-80.7, -15.3], [-80.7, 11.3], [-105.3, 11.3]];

export const LANDS: readonly LandDef[] = [
  SOUTH,
  { room: 'court', y: ROCK_Y, paving: 'cobble', edge: 'wall', outline: [[13, -44], [21, -45], [29, -48], [41, -52], [46, -62], [38, -67], [22, -66.6], [11.6, -68], [11.4, -56]], sides: { 3: 'parapet' }, forms: [{ k: 'rough', amp: 0.1, wave: 6, seed: 5 }] },
  { room: 'forecourt', y: NAVE_Y, paving: 'pilgrims', edge: 'wall', outline: [[-73.2, -110.3], [-64, -113], [-49.4, -109], [-49, -78], [-60, -74.4], [-73, -73.4], [-79.6, -85.4], [-75.6, -87.6], [-73.4, -105.8]], sides: { 5: 'parapet' }, forms: [{ k: 'rough', amp: 0.08, wave: 7, seed: 9 }] },
];

export const FLOORS: readonly FloorPiece[] = [
  // ── Down under the water line ──
  floor('lodge', [[79.6, 126], [89.5, 127.2], [88.4, 136], [78.5, 134.8]], 54),
  ...band([[87, 131.6, 54], [101, 130.4, 49.6], [103.2, 118, 45.2], [98, 109, 41.8], [87, 104.4, 39.2], [78, 100, 38]], 3.4, { room: 'steps' }),
  // Boards along the cliff, from where the pilgrims took off their hats.
  ...band([[50.2, 95, 38], [50.8, 104, 38], [51, 109, 37], [48, 119, 34.8], [37, 124.4, 33], [29, 126.6, 32], [23, 127.6, 32]], 5, { room: 'hatwalk', tier: HAT, edge: 'parapet', paving: 'boards' }),
  // ── The Hythe ──
  floor('hythe', strip(42.6, 36, 50, 36, 6), QUAY_Y), floor('hythe', HYTHE, QUAY_Y, { paving: 'quay', edge: 'rock', sides: { 0: 'parapet', 1: 'parapet', 7: 'wall' } }),
  floor('basin', BASIN, MUD_Y, { steps: 1.2, paving: 'mud' }),
  floor('basin', [[65, 19.6], [71.5, 19.4], [72.4, 38], [66, 38.4]], 0, { steps: 1.3, base: MUD_Y, paving: 'quay' }), floor('basin', [[66, 38], [72.4, 37.6], [76, 57.4], [69.4, 57.6]], 0, { steps: 1.3, base: MUD_Y, paving: 'quay' }),
  floor('basin', [[52.8, 35.2], [70, 35.6], [70, 41.8], [52.8, 41.6]], 0, { steps: 1.3, base: MUD_Y, paving: 'quay' }), floor('basin', [[70, 35.6], [87.2, 32.8], [87.4, 39.4], [70, 41.8]], 0, { steps: 1.3, base: MUD_Y, paving: 'quay' }),
  floor('basin', [[66, 34], [73.6, 33], [76, 40.4], [70.6, 44.4], [65.2, 41.6]], 0, { steps: 1.4, base: MUD_Y, paving: 'quay' }),
  // Blocks somebody once moored the barges to, one in each quarter: just enough to stand on when she draws the water.
  ...([[61.2, 30.6], [77.6, 29.8], [61.4, 47.4], [79.6, 45.2]] as const).map(([x, z], i) => floor('basin', ngon(x, z, 2.4, 7, 0.3 + i * 0.4), 0, { steps: 1.3, base: MUD_Y, paving: 'quay' })),
  // ── Over the mere ──
  ...grown('halt', [[72, -20], [66, -14], [60, -16], [57, -24], [63, -31], [71, -28]], 1.2, { edge: 'kerb', paving: 'pilgrims' }),
  ...band(CAUSEWAY, 8.5, { room: 'causeway', edge: 'open', paving: 'pilgrims' }),
  ...band([[33.6, -35.6, 4.3], [28.4, -43.4, 5], [23.6, -50.6, 5]], 6, { room: 'gatehouse', paving: 'pilgrims' }),
  // ── On the rock ──
  ...grown('washing', WASHING, ROCK_Y, { paving: 'flags' }), floor('washing', strip(6, -51, 14, -52, 4), ROCK_Y), ...band([[-6, -51, 5], [-8, -51, 5], [-11, -51.4, 6], [-13, -51.6, 6]], 4, { room: 'washing', paving: 'flags' }),
  floor('slip', strip(0.4, -41, 1, -34, 3.8), ROCK_Y, { edge: 'kerb', sides: { 1: 'open' } }), ...band([[1, -34.2, 5], [1.7, -26.6, -2.2]], 2, { room: 'slip', edge: 'open', paving: 'gutter' }),
  ...band([[13.6, -64.4, 5], [0, -65, 5.4], [-11.6, -62.4, 6]], 3.6, { room: 'entry', paving: 'flags' }),
  ...grown('cloister', CLOISTER, 6, { paving: 'flags' }), floor('garth', GARTH, 4.2, { steps: 2.2, paving: 'mud' }),
  ...band([[-38.6, -52, 6], [-41.8, -52.2, 6], [-46, -52.6, 8.4], [-48.4, -52.8, 8.4]], 3.4, { room: 'dorter' }), ...grown('dorter', DORTER, 8.4, { paving: 'boards' }),
  // It has slid: the supper stands on a slope that ends in the mere.
  ...grown('refectory', REFECTORY, 6, { ...falling([-73, -56], [-70.6, -32], 1.4), paving: 'flags' }), ...grown('kitchen', KITCHEN, 6, { paving: 'cobble' }), floor('kitchen', strip(-91.6, -58, -85, -58, 3.6), 6),
  ...band([[-66.4, -64.3, 6], [-61.4, -64.9, 6], [-58, -65, 6]], 3, { room: 'slype', paving: 'flags' }), ...band([[-40, -63.4, 6], [-48.6, -63.5, 6], [-52, -64, 6]], 4.2, { room: 'slype', paving: 'flags' }),
  // Three ways meet under the tower, in what was its first floor before the ground came up.
  floor('slype', [[-59.92, -69.81], [-49.45, -68.14], [-50.6, -60.93], [-61.07, -62.6]], 6, { paving: 'flags' }), ...band([[-54.9, -67.6, 6], [-54.7, -69, 6], [-54, -74.9, 9], [-54.4, -77.6, 9]], 4.4, { room: 'slype', paving: 'flags' }),
  // Outside, round the edge of the rock, fifteen metres over the water at its end.
  ...band([[-71, -77, 9], [-76.8, -74.6, 9], [-88, -70, 12], [-101, -73, 14.3], [-107, -81, 16.6], [-105.6, -88.6, 18], [-104.6, -93, 18]], 5.5, { room: 'day_stair', paving: 'pilgrims', sides: { [RIGHT_OF_WAY]: 'rock', [LEFT_OF_WAY]: 'parapet' } }),
  ...grown('library', LIBRARY, UPPER_Y, { paving: 'boards' }),
  ...band([[-77.4, -95, 18], [-72.8, -94.43, 18], [-68.4, -88.4, 18], [-62.5, -82, 18], [-55.4, -76, 18], [-54.2, -72.4, 18]], 4.2, { room: 'night_bridge', tier: HIGH, edge: 'parapet', paving: 'pilgrims' }), floor('light', [[-59.5, -73.2], [-48.8, -71.5], [-50.5, -60.8], [-61.2, -62.5]], UPPER_Y, { tier: HIGH }),
  // What the last masons left hanging: once round the outside, up to under the river. Nobody has cleared it as safe.
  ...band([[-54, -62.4, 18], [-54.6, -58, 18.2], [-65.1, -59.6, 23.6], [-62.3, -77.1, 33.2], [-46, -73.3, 42], [-47.3, -65.4, 45.9], [-49.8, -65.8, 46]], 2.2, { room: 'scaffold', tier: LIGHT, edge: 'open', paving: 'boards' }), floor('scaffold', [[-59.5, -73.2], [-48.8, -71.5], [-50.5, -60.8], [-61.2, -62.5]], 46, { tier: LIGHT, edge: 'parapet' }),
  // Over the choir's heads, and at the end nothing.
  // Past the foot of the west tower it is narrow; then it widens, and on the left hand lies the nave.
  ...band([[-50.4, -69, 18], [-47.8, -69.3, 18], [-44.8, -70.5, 18]], 2.8, { room: 'gallery', tier: HIGH }), floor('gallery', [[-45.6, -72], [-45.6, -69.1], [-38.4, -69.1], [-38.4, -72]], UPPER_Y, { tier: HIGH }),
  floor('gallery', [[-38.4, -75.1], [-38.4, -69.1], [-23.9, -69.1], [-23.9, -75.1]], UPPER_Y, { tier: HIGH, sides: { 3: 'parapet' } }), floor('gallery', [[-23.9, -73.9], [-23.9, -69.1], [-2, -69.3], [-2, -73.9]], UPPER_Y, { tier: HIGH, sides: { 3: 'parapet' } }), floor('gallery', [[-2, -73.9], [-2, -69.3], [10, -69.5], [10, -73.9]], UPPER_Y, { tier: HIGH, edge: 'open', sides: { 1: 'wall' } }),
  floor('door', strip(-50.6, -88, -44.6, -88, 6.4), NAVE_Y), ...grown('nave', [[-46.6, -97.2], [-46.2, -78.9], [-38.5, -78.9], [-38.5, -76.1], [-23.9, -76.1], [-23.9, -74.8], [-1.6, -74.8], [-1.4, -102.2], [-23.9, -102.2], [-23.9, -98.9], [-38.5, -98.9], [-38.5, -97.2]], NAVE_Y, { paving: 'church' }),
  floor('screen', strip(-3, -88.6, 2.6, -88.6, 6), NAVE_Y), floor('screen', strip(-3, -98.6, 2.6, -98.6, 3.4), NAVE_Y), floor('screen', strip(-3, -79, 2.6, -79, 3.4), NAVE_Y),
  ...grown('crossing', [[1.2, -110], [22, -113], [41, -110.6], [44, -90], [43, -71.6], [30, -69.4], [10, -69.4], [1.2, -73]], NAVE_Y, { paving: 'church', sides: { 5: 'parapet', 6: 'parapet' } }),
  floor('crossing', [[10, -73.9], [10, -69.5], [38, -70.7], [38, -75]], UPPER_Y, { ...falling([10, -72], [37.4, -73], NAVE_Y), edge: 'parapet', paving: 'church' }),
  floor('pit', PIT, PIT_Y, { paving: 'pit' }),
  floor('choir', [[42.2, -101], [42.2, -84], [46.6, -84], [46.6, -101]], NAVE_Y, falling([43.6, -92], [46.4, -92], 9.9)), ...grown('choir', [[46.4, -103], [58, -106], [67, -103], [69, -93], [62, -87], [46.4, -83]], 9.9, { paving: 'church' }),
  floor('reliquary', strip(66.6, -98.6, 76, -101, 2.8), 9.9), ...grown('reliquary', [[74, -106], [82, -108], [86, -101], [81, -95], [74, -97]], 9.9, { edge: 'rock' }),
  // Behind Tallow Lane, under a roof one gets to only over the lowest wall of the Vines: the one dry room in town.
  floor('loft', [[9.5, 66.2], [12.9, 66.2], [12.9, 74.4], [9.5, 74.4]], 9.2, { tier: ROOFS, paving: 'boards' }), floor('vines', [[10.1, 74.4], [12.3, 74.4], [12.3, 77.6], [10.1, 77.6]], 9.2, { tier: ROOFS, edge: 'open', paving: 'boards' }), floor('vines', [[10.3, 76.8], [12.1, 76.8], [12.1, 79.6], [10.3, 79.6]], 13.4, { edge: 'open', paving: 'boards' }),
  // ── Below ──
  ...band([[-96, -54, 6], [-97.4, -48.6, 6], [-99, -38, 0], [-94.4, -23.6, -10], [-94.4, -22, -10]], 4, { room: 'kitchen_stair', tier: UNDER }), ...grown('cellar', CASK_FLOOR, CELLAR_Y, { paving: 'cobble' }),
  // Round it, behind the casks, one can walk all the way.
  ...([[[-111, -15.3], [-110, -20.6], [-98.4, -22], [-90, -22], [-83, -20.8], [-75, -15.3]], [[-80.7, -15.3], [-75, -15.3], [-70.8, -9], [-70, 4], [-74, 11.3], [-80.7, 11.3]], [[-74, 11.3], [-80, 17], [-92, 21], [-106, 16], [-108.1, 11.3]], [[-111, -15.3], [-105.3, -15.3], [-105.3, 11.3], [-108.1, 11.3], [-113, 0]]] as const).flatMap((o) => grown('casks', o, CELLAR_Y, { paving: 'cobble' })),
  ...band([[-91, 18.4, -10], [-86, 30, -4.6], [-91.4, 41, 1.4], [-89.9, 51, 7.7], [-89.9, 52.4, 8]], 4.4, { room: 'vintners', tier: UNDER }),
  ...band([[-35, -96.6, 9], [-35.4, -101, 9], [-37, -111, 5.6], [-31, -120, 3], [-33, -130.4, 0], [-33, -133.4, 0]], 5, { room: 'crypt_stair', edge: 'rock' }),
  // Terraces of the dead round a lake. The lights end where the abbey stopped burying.
  ...grown('rows', [[-46, -132], [-24, -131], [-22, -141], [-33, -150], [-48, -148]], 0, { edge: 'rock' }), ...grown('rows', [[-48, -148], [-33, -150], [-31, -167], [-37, -183], [-51, -177], [-56, -162]], 0, { ...falling([-40, -149], [-44, -180], -3.6), edge: 'rock' }),
  ...grown('rows', [[-51, -177], [-37, -183], [-22, -193], [-4, -196], [-6, -210], [-28, -209], [-46, -197]], -3.6, { ...falling([-44, -180], [-5, -203], -6.6), edge: 'rock' }), ...grown('rows', [[-4, -196], [18, -194], [38, -190], [49, -196], [42, -208], [24, -214], [-6, -210]], -6.6, { ...falling([-5, -203], [24, -201], -7.4), edge: 'rock' }),
  ...grown('empty_rows', [[-24, -131], [2, -133], [23, -139], [20, -149], [0, -144], [-22, -141]], 0, { ...falling([-23, -136], [21.5, -144], -2.6), edge: 'rock' }), ...grown('empty_rows', [[23, -139], [40, -147], [53, -156], [46, -163], [34, -157], [20, -149]], -2.6, { ...falling([21.5, -144], [49.5, -159.5], -5), edge: 'rock' }),
  ...band([[48, -158, -5], [50.6, -161, -5], [58, -170, -5.6], [58, -181, -6.6], [47, -193.4, -7.4], [45, -195.4, -7.4]], 2.8, { room: 'boards', tier: BOARDS, edge: 'open', paving: 'boards' }),
  ...grown('lake', LAKE, BED_Y, { edge: 'rock', paving: 'silt' }),
  ...band([[58, -171, -14], [68, -163, -13.6], [64, -154, -12], [65.4, -149, -11], [67, -143, -11]], 4.6, { room: 'conduit' }), ...grown('tombs', [[47, -144], [60, -148], [76, -145], [80, -134], [73, -124], [58, -126], [46, -123], [41, -132]], TOMBS_Y, { paving: 'church' }),
  ...band([[46, -129, -11], [43.4, -126.4, -11], [38, -120, -9.6], [35, -110, -9], [30.6, -97.6, -9]], 6.5, { room: 'undercroft', tier: UNDER, paving: 'pit' }),
  // Four stones that still stand out when the water comes.
  ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([sx, sz]) => floor('pit', ngon(BELL.x + sx * 6, BELL.z + sz * 6, 3.1, 7, 0.4 + sx * 0.3 + sz * 0.2), PIT_Y + 1.3, { steps: 1.35, base: PIT_Y, paving: 'plinth' })),
];

/** Something shut along a stretch of an outline: water too deep to walk into. */
const deepAlong = (id: string, s: readonly Pt[], sides: readonly number[], tier?: string): GateDef[] => sides.map((i): GateDef => { const [ax, az] = s[i]!, [bx, bz] = s[(i + 1) % s.length]!; return { id: `${id}_${i}`, kind: 'deep', x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(bz - az, ax - bx), w: Math.hypot(bx - ax, bz - az) + 0.4, h: 1.2, ...(tier ? { tier } : {}) }; });
const Q = Math.PI / 2;
export const GATES: readonly GateDef[] = [
  { id: 'hythe_gate', kind: 'portcullis', x: 46, z: 36, yaw: Q, w: 6, h: 5 }, { id: 'causeway_gate', kind: 'bars', x: 81.2, z: 11.6, yaw: 0.2, w: 8.5, h: 5 }, { id: 'gatehouse_gate', kind: 'portcullis', x: 31.4, z: -38.9, yaw: 0.588, w: 6, h: 5 },
  { id: 'vintner_hatch', kind: 'bars', x: -89.9, z: 50.4, yaw: 0, w: 4.4, h: 3, tier: UNDER }, { id: 'cellar_gate', kind: 'portcullis', x: -94, z: -15.3, yaw: 0, w: 5, h: 3.4, open: true }, { id: 'cellar_low', kind: 'portcullis', x: -91, z: 11.3, yaw: 0, w: 5, h: 3.4, open: true }, { id: 'hearth', kind: 'secret', x: -97.7, z: -46.6, yaw: 0.15, w: 4.2, h: 3.4, tier: UNDER },
  { id: 'great_door', kind: 'great_door', x: -47.8, z: -88, yaw: Q, w: 6.4, h: 7.6 }, { id: 'library_door', kind: 'door', x: -105.6, z: -89.6, yaw: 0.2, w: 5.5, h: 4.4, open: true }, { id: 'night_door', kind: 'door', x: -75, z: -94.7, yaw: Q - 0.124, w: 4.4, h: 4, tier: HIGH },
  { id: 'rood_middle', kind: 'portcullis', x: -0.1, z: -88.6, yaw: Q, w: 6, h: 5.6, open: true }, { id: 'rood_north', kind: 'portcullis', x: -0.1, z: -98.6, yaw: Q, w: 3.4, h: 5, open: true }, { id: 'rood_south', kind: 'portcullis', x: -0.1, z: -79, yaw: Q, w: 3.4, h: 5, open: true },
  { id: 'crypt_gate', kind: 'bars', x: -35.8, z: -103.4, yaw: 0.1, w: 5, h: 4 }, { id: 'reliquary', kind: 'secret', x: 71.4, z: -99.8, yaw: Q - 0.24, w: 2.8, h: 3.4 }, { id: 'sluice', kind: 'great_door', x: 41.4, z: -124, yaw: -0.7, w: 6.5, h: 5, tier: UNDER },
  // Nobody dives seventeen metres to a bell, and nobody into the saint's lake: all round, while they are full.
  ...deepAlong('pit_water', PIT, [0, 1, 2, 3, 4, 5, 6]), ...deepAlong('lake_water', LAKE, [0, 1, 2, 3, 4, 11, 12, 13, 14, 15, 16, 17]),
];
const named = (start: string): string[] => GATES.filter((g) => g.id.startsWith(start)).map((g) => g.id);
export const PIT_WATER = named('pit_water'), LAKE_WATER = named('lake_water');

/** As far as the edge of the quay, and not a step further. */
const LOW_WATER = QUAY.slice(0, 9).flatMap(([x, z], i, all): (readonly Pt[])[] => { const next = all[i + 1]; return next ? [[[next[0], 27], [x, 27], [x, z], [next[0], next[1]]]] : []; });
export const POOLS: readonly PoolDef[] = [
  { id: 'hythe', shapes: [BASIN, HYTHE], levels: { high: -0.2, drawn: -0.8, surge: -0.14, low: -1.2 }, start: 'high', look: 'river' },
  { id: 'low_street', shapes: LOW_WATER, levels: { high: -0.55, low: -1.4 }, start: 'high', look: 'river' },
  { id: 'refectory', shapes: [[[-90, -48], [-56, -50], [-60, -28], [-82, -28]]], levels: { high: 2.5 }, start: 'high', look: 'dark' }, { id: 'garth', shapes: [GARTH], levels: { high: 4.55 }, start: 'high', look: 'river' },
  { id: 'cellar', shapes: [[[-114, -28], [-72, -28], [-72, 22], [-114, 22]]], levels: { high: CELLAR_Y + 0.45 }, start: 'high', look: 'wine' },
  { id: 'crypt', shapes: [LAKE, [[56, -174], [72, -166], [69, -150], [61, -150]]], levels: { high: -8, low: -13.8 }, start: 'high', look: 'dark' },
  { id: 'bell', shapes: [PIT], levels: { high: 7.9, low: PIT_Y + 0.22, flood: PIT_Y + 1.05 }, start: 'high', look: 'bell' },
];
/** Whoever steps off the causeway stands on it again, wet and poorer. */
export const DEEPS: readonly DeepDef[] = [
  // Between the foot of First Sight and the last house, and between a gable and the wall behind it, there is no room for anybody: whoever comes down there from above stands where he jumped again.
  ...([[36, [[46.3, 70.9], [46.6, 70.4], [47.4, 70.6], [61.0, 80.3], [61.0, 81.0], [58.2, 81.0], [55.9, 79.8], [51.1, 76.8]]], [11, [[-17.0, 70.9], [-16.6, 69.7], [-16.2, 69.7], [-14.8, 71.4], [-14.8, 72.0], [-15.4, 72.0], [-16.6, 71.7]]],
    [8, [[-65.4, 50.2], [-64.8, 49.5], [-62.4, 50.3], [-62.2, 51.2], [-63.6, 52.1], [-64.6, 51.7]]], [1.6, [[-8.2, 24.8], [-7.2, 24.7], [-6.3, 24.5], [-5.6, 25.1], [-6.5, 25.9], [-7.4, 25.7]]], [7, [[-76.5, 27.2], [-74.9, 25.2], [-74.1, 25.6], [-75.2, 27.1], [-75.7, 27.2]]],
    [9.4, [[7.2, 74.2], [9.1, 73.3], [9.3, 75.2], [8.0, 75.4], [7.2, 75.2]]], [22, [[-108.9, 86.3], [-109.0, 85.5], [-108.8, 85.1], [-108.2, 84.8]]]] as const).map(([y, shape], i): DeepDef => ({ id: `gap_${i + 1}`, y, shapes: [shape], hurt: 0, ms: 2500 })),
  { id: 'mere', y: MERE_M - 0.6, hurt: 0.06, look: 'mere' },
  // The same for the saint's lake and for the bell, as long as they are full: off the boards, or down from the gallery.
  { id: 'lake', shapes: [...grown('lake', LAKE, 0).map((p) => p.shape), [[56, -174], [72, -166], [69, -150], [61, -150]]], y: -9, hurt: 0.06, until: 'pool:crypt:low', look: 'mere' }, { id: 'pit', shapes: grown('pit', PIT, 0).map((p) => p.shape), y: 6, hurt: 0.06, until: 'pool:bell:low', look: 'mere' },
];

export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'lodge', name: 'The Porter\'s Lodge', x: 86.4, z: 131.6, yaw: Q }, { id: 'hythe', name: 'The Hythe', x: 81.6, z: 18, yaw: Math.PI },
  { id: 'crossing', name: 'The Night Stair', x: 40.4, z: -78, yaw: Math.PI }, { id: 'rows', name: 'The Quiet Rows', x: -36, z: -137, yaw: Math.PI }, { id: 'conduit', name: 'The Conduit', x: 66.4, z: -164.4, yaw: 0, serves: ['lake', 'conduit', 'tombs', 'undercroft', 'pit'] },
];
export const SHEETS: DungeonDef['sheets'] = [
  { id: 'valley', name: 'The Valley', rooms: ['lodge', 'steps', 'sight', 'hatwalk', 'vines', 'vine_gate', 'town', 'market', 'loft', 'low_street', 'sump', 'hythe', 'basin', 'causeway', 'halt', 'gatehouse', 'court', 'washing', 'slip', 'entry', 'cloister', 'garth', 'dorter', 'refectory', 'kitchen', 'slype', 'forecourt', 'door', 'nave', 'screen', 'crossing', 'choir', 'reliquary', 'day_stair'] },
  { id: 'above', name: 'Over the Choir', rooms: ['library', 'night_bridge', 'light', 'gallery', 'scaffold'] }, { id: 'below', name: 'Below', rooms: ['kitchen_stair', 'casks', 'cellar', 'vintners', 'crypt_stair', 'rows', 'empty_rows', 'lake', 'boards', 'conduit', 'tombs', 'undercroft', 'pit'] },
];
export const STRETCHES: DungeonDef['stretches'] = [
  { id: 'town', name: 'Down to the Harbour', rooms: ['lodge', 'steps', 'sight', 'hatwalk', 'vines', 'vine_gate', 'town', 'market', 'loft', 'low_street', 'sump', 'hythe', 'basin', 'vintners', 'casks', 'cellar'] },
  { id: 'church', name: 'Up to the Choir', rooms: ['causeway', 'halt', 'gatehouse', 'court', 'washing', 'slip', 'entry', 'cloister', 'garth', 'dorter', 'refectory', 'kitchen', 'kitchen_stair', 'slype', 'forecourt', 'day_stair', 'library', 'night_bridge', 'light', 'scaffold', 'gallery', 'door', 'nave', 'screen', 'crossing', 'choir', 'reliquary'] },
  { id: 'bell', name: 'Down to the Bell', rooms: ['crypt_stair', 'rows', 'empty_rows', 'lake', 'boards', 'conduit', 'tombs', 'undercroft', 'pit'] },
];

export const MARKS: DungeonDef['marks'] = {
  table: { x: 0.4, z: -45.2, yaw: 0 }, tallow: { x: 11.2, z: 62.6, yaw: Math.PI }, candle_1: { x: -33.2, z: -144.2 }, candle_2: { x: -36.3, z: -162.7 }, candle_3: { x: -38.8, z: -174.2 }, candle_4: { x: -34.0, z: -190.8 }, leaf_0: { x: BELL.x, z: BELL.z, yaw: Q }, leaf_1: { x: BELL.x, z: BELL.z, yaw: -Q },
  sight: { x: 58, z: 88, yaw: Math.PI }, harbour: { x: 62, z: 60, yaw: Math.PI },
  // The harbour: where her little ones come out of the mud.
  spawn_nw: { x: 59, z: 27 }, spawn_ne: { x: 80, z: 27 }, spawn_sw: { x: 61, z: 52 }, spawn_se: { x: 80.4, z: 51 },
  light_top: { x: -56, z: -67.4, yaw: 0, tier: LIGHT }, last_stall: { x: -42.1, z: -93.1, yaw: 0 }, dorter: { x: -51, z: -45 }, counting: { x: 35, z: -111 },
  // The library. The arms turn about the lectern's hall, opposite each other.
  arm_0: { x: -91, z: -102.4, yaw: Q }, arm_1: { x: -91, z: -102.4, yaw: -Q }, lectern: { x: -91, z: -109.6, yaw: 0 }, desk_w: { x: -99, z: -100 }, desk_e: { x: -83, z: -101 }, desk_s: { x: -91, z: -92 }, desk_n: { x: -99, z: -112.6 },
  // The nave: out of the spray they come, two by two, and go the length of it, in six lanes.
  ...Object.fromEntries([-96.6, -93, -89.4, -85.8, -82.2, -78.6].flatMap((z, i) => [[`lane_${i + 1}`, { x: -4, z, yaw: -Q }], [`end_${i + 1}`, { x: -45, z, yaw: -Q }]])),
  stall_1: { x: -36, z: -95.8 }, stall_2: { x: -36, z: -78.8 }, stall_3: { x: -16, z: -99 }, stall_4: { x: -16, z: -77.6 }, stall_5: { x: -40, z: -88 }, pulpit: { x: -7, z: -88, yaw: -Q },
  // The cellar: racks to run into, and the slope the barrels come down: from the stair, past whoever has come by it.
  rack_1: { x: -102, z: -8 }, rack_2: { x: -84, z: -8 }, rack_3: { x: -102, z: 4 }, rack_4: { x: -84, z: 4 }, ...Object.fromEntries([-100, -96, -90, -86].flatMap((x, i) => [[`roll_${i + 1}`, { x, z: -11.5 }], [`stop_${i + 1}`, { x, z: 7.5 }]])),
  // Under the bell.
  bell: { x: BELL.x, z: BELL.z, yaw: 0 }, stone_ne: { x: BELL.x + 6, z: BELL.z - 6 }, stone_nw: { x: BELL.x - 6, z: BELL.z - 6 }, stone_se: { x: BELL.x + 6, z: BELL.z + 6 }, stone_sw: { x: BELL.x - 6, z: BELL.z + 6 },
  pit_n: { x: 22, z: -98 }, pit_e: { x: 32.4, z: -88 }, pit_s: { x: 22, z: -78.4 }, pit_w: { x: 12.6, z: -88 },
};
