import { rect } from '../ground.ts';
import type { CheckpointDef, DungeonDef, FloorPiece, GateDef, PoolDef, Pt, RoomDef } from '../types.ts';

/**
 * A lighthouse, and one goes up: the step, the racks, two landings of weather, a kitchen with somebody's dinners in it, the drying loft,
 * the lamp, and the open gallery round the glass. It winds the way a stair does, every floor beside the one below it and never over it.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, sound: string): RoomDef => ({ id, name, storey, top, roof, style, sound });

export const STEP = 0, NAN = 5, FOG = 10, KITCHEN = 14, HAIL = 18, LAMP = 22, GALLERY = 26;

export const ROOMS: readonly RoomDef[] = [
  room('step', 'The Step', 0, 7, 'open', 'gale_open', 'rain'),
  room('rack_way', 'Wipe Them Anyway', 0, 3.8, 'barrel', 'gale', 'drip'),
  room('racks', 'Good for Drying', 0, 6.4, 'timber', 'gale', 'paper'),
  room('nan_stair', 'First Stair', 1, 8.8, 'barrel', 'gale', 'drip'),
  room('nan', 'Breeze', 1, 11.6, 'vault', 'gale', 'hall'),
  room('fog_stair', 'Second Stair', 2, 13.8, 'barrel', 'gale', 'drip'),
  room('labels', 'Fog, Thin, Two Pints', 2, 16.4, 'timber', 'gale_wet', 'paper'),
  room('wednesday_way', 'Third Landing', 2, 13.8, 'barrel', 'gale_wet', 'drip'),
  room('wednesday', 'The Long Wednesday', 2, 17, 'vault', 'gale_wet', 'water'),
  room('kitchen_stair', 'The Plates', 3, 17.8, 'barrel', 'gale', 'drip'),
  room('kitchen', 'Kitchen', 3, 19.6, 'timber', 'gale_warm', 'chapel'),
  room('bottle_way', 'Not These', 3, 17.6, 'barrel', 'gale', 'drip'),
  room('bottles', 'The Good Bottles', 3, 21, 'vault', 'gale', 'hall'),
  room('hail_stair', 'Fifth Stair', 4, 21.8, 'barrel', 'gale', 'drip'),
  room('hail', 'As Ordered', 4, 24.4, 'timber', 'gale', 'paper'),
  room('lamp_stair', 'Last Stair but One', 5, 25.8, 'barrel', 'gale', 'drip'),
  room('lamp', 'The Lamp', 5, 31, 'vault', 'gale_lamp', 'chapel'),
  room('gallery_stair', 'The Last', 6, 29.8, 'barrel', 'gale_lamp', 'drip'),
  room('gallery', 'The Gallery', 6, 28.4, 'open', 'gale_open', 'rain'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });
const slope = (r: string, shape: readonly Pt[], from: Pt, y0: number, to: Pt, y1: number): FloorPiece => ({ room: r, shape, y: y0, ramp: { from, to, y: y1 } });

export const FLOORS: readonly FloorPiece[] = [
  floor('step', [[-6.4, 61], [6.8, 61], [8.8, 68], [5.4, 76], [-5, 76.6], [-8.4, 69]], STEP),
  floor('rack_way', rect(-2.2, 56, 2.2, 61), STEP),
  floor('racks', [[-10.4, 34], [10, 34], [13.4, 44], [10.8, 56], [-10, 56], [-13, 46]], STEP),
  floor('nan_stair', rect(-2.2, 31, 2.2, 34), STEP),
  slope('nan_stair', rect(-2.2, 21, 2.2, 31), [0, 31], STEP, [0, 21], NAN),
  floor('nan', [[-9, -7], [8, -8], [15, 1], [15, 13], [8.6, 21], [-8.4, 21], [-14.6, 13], [-15, 2]], NAN),
  floor('fog_stair', rect(15, 5, 18, 9.4), NAN),
  slope('fog_stair', rect(18, 5, 28, 9.4), [18, 7.2], NAN, [28, 7.2], FOG),
  floor('labels', [[28, -3], [36, -8], [47, -6], [51, 4], [47, 15], [34, 16], [28, 13]], FOG),
  floor('wednesday_way', rect(38, 15, 42.4, 20), FOG),
  floor('wednesday', [[31, 20], [49, 20], [56, 29], [55, 41], [47, 49], [33, 49], [25.4, 41], [25, 28]], FOG),
  floor('kitchen_stair', rect(55, 32.6, 58, 37), FOG),
  slope('kitchen_stair', rect(58, 32.6, 66, 37), [58, 34.8], FOG, [66, 34.8], KITCHEN),
  floor('kitchen', [[66, 27], [80, 26], [84, 34], [82, 45], [68, 46], [66, 42]], KITCHEN),
  floor('bottle_way', rect(82.6, 34, 88, 38.4), KITCHEN),
  floor('bottles', [[88, 29], [98, 25], [109, 28], [112, 38], [106, 48], [94, 49], [88, 43]], KITCHEN),
  floor('hail_stair', rect(72, 23, 76.4, 26.6), KITCHEN),
  slope('hail_stair', rect(72, 15, 76.4, 23), [74.2, 23], KITCHEN, [74.2, 15], HAIL),
  floor('hail', [[62, -7], [85, -8], [89, 3], [86, 15], [63, 15], [59.6, 4]], HAIL),
  floor('lamp_stair', rect(72, -10.6, 76.4, -7), HAIL),
  slope('lamp_stair', rect(72, -18.6, 76.4, -10.6), [74.2, -10.6], HAIL, [74.2, -18.6], LAMP),
  floor('lamp', [[65, -18.6], [83, -18.6], [91, -27], [90.4, -40], [82, -48], [67, -48.4], [58, -40], [58, -27]], LAMP),
  floor('gallery_stair', rect(55, -36, 58, -31.6), LAMP),
  slope('gallery_stair', rect(47, -36, 55, -31.6), [55, -33.8], LAMP, [47, -33.8], GALLERY),
  floor('gallery', [[47, -44], [38, -53], [23, -54], [13, -45], [12, -30], [20, -20], [35, -18.6], [47, -26]], GALLERY),
];

const Q = Math.PI / 2;
export const GATES: readonly GateDef[] = [
  { id: 'nan_door', kind: 'portcullis', x: 0, z: 22.6, yaw: 0, w: 4.4, h: 3.4, open: true },
  { id: 'fog_door', kind: 'door', x: 15.7, z: 7.2, yaw: Q, w: 4.4, h: 3.2 },
  { id: 'wednesday_door', kind: 'portcullis', x: 40.2, z: 18.4, yaw: 0, w: 4.4, h: 3.2, open: true },
  { id: 'kitchen_door', kind: 'door', x: 55.8, z: 34.8, yaw: Q, w: 4.4, h: 3.2 },
  { id: 'bottle_door', kind: 'portcullis', x: 86.4, z: 36.2, yaw: Q, w: 4.4, h: 3.2, open: true },
  { id: 'lamp_door', kind: 'portcullis', x: 74.2, z: -9.4, yaw: 0, w: 4.4, h: 3.2, open: true },
  { id: 'gallery_door', kind: 'great_door', x: 57.4, z: -33.8, yaw: Q, w: 4.4, h: 3.4 },
];

export const POOLS: readonly PoolDef[] = [
  { id: 'spray', shapes: [[[-6.4, 61], [6.8, 61], [8.8, 68], [5.4, 76], [-5, 76.6], [-8.4, 69]]], levels: { high: STEP + 0.08 }, start: 'high', look: 'river' },
  { id: 'drizzle', shapes: [[[31, 20], [49, 20], [56, 29], [55, 41], [47, 49], [33, 49], [25.4, 41], [25, 28]]], levels: { high: FOG + 0.1 }, start: 'high', look: 'river' },
];

export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'step', name: 'The Step', x: 0, z: 73.4, yaw: Math.PI },
  { id: 'labels', name: 'Fog, Thin, Two Pints', x: 30.4, z: 7.2, yaw: Q },
  { id: 'kitchen', name: 'Kitchen', x: 68.4, z: 34.8, yaw: Q },
  { id: 'lamp', name: 'The Lamp', x: 60.4, z: -33.8, yaw: -Q },
];

const at = (x: number, z: number, yaw?: number): { x: number; z: number; yaw?: number } => ({ x, z, ...(yaw === undefined ? {} : { yaw }) });
/** Where the fog comes in: from the west and from the east, a half of the landing each. */
const BANKS = { bank_wn: at(27, 28, Q), bank_wn_to: at(54, 28), bank_ws: at(27, 41.4, Q), bank_ws_to: at(54, 41.4), bank_en: at(54, 28, -Q), bank_en_to: at(27, 28), bank_es: at(54, 41.4, -Q), bank_es_to: at(27, 41.4) };
/** The wind over the gallery, from two sides, and what it leaves free. */
const GUSTS = Object.fromEntries([0, 1, 2].flatMap((i) => [[`gust_w${i}`, at(14, -46 + i * 10.4, Q)], [`gust_w${i}_to`, at(46, -46 + i * 10.4)], [`gust_n${i}`, at(19.6 + i * 10.4, -52, 0)], [`gust_n${i}_to`, at(19.6 + i * 10.4, -21)]]));

export const MARKS: DungeonDef['marks'] = {
  nan_mid: at(0, 6, 0), bit_n: at(-7, 0), bit_e: at(9, 5), bit_s: at(-6, 15), ...BANKS,
  rod: at(99, 37, 0.5), rod_back: at(99, 37, 0.5 + Math.PI), run_at: at(104, 32), lens: at(74.4, -33.6, 0.3), lens_back: at(74.4, -33.6, 0.3 + Math.PI), stair_seat: at(74.4, -44),
  ...GUSTS, glass: at(30, -36.4, 0),
  bolt_0: at(20, -44), bolt_1: at(29, -48), bolt_2: at(39, -46), bolt_3: at(18, -33), bolt_4: at(41.6, -35), bolt_5: at(24, -25), bolt_6: at(34, -24),
};
