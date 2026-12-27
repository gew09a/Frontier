import { rect } from '../ground.ts';
import type { CheckpointDef, DungeonDef, FloorPiece, GateDef, PoolDef, Pt, RoomDef } from '../types.ts';

/**
 * The infirmary of the wood, in the ravine behind a waterfall. One goes in at the foot of the fall and climbs: the long
 * ward with its stream, the linen loft, the theatre, a sunny terrace where nobody gets better, and the office at the top.
 * Every floor lies beside the one below it, never over it.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, sound: string): RoomDef => ({ id, name, storey, top, roof, style, sound });

export const FALL = 0, LOFT = 5, SUN = 9;

export const ROOMS: readonly RoomDef[] = [
  room('admissions', 'Admissions', 0, 8, 'broken', 'silk_wet', 'rain'),
  room('first_way', 'Please Knock', 0, 3.8, 'barrel', 'silk_wet', 'drip'),
  room('waiting', 'The Waiting Room', 0, 6.4, 'vault', 'silk', 'drip'),
  room('ward_way', 'Behind the First Sheet', 0, 3.8, 'barrel', 'silk', 'drip'),
  room('ward', 'The Long Ward', 0, 7, 'vault', 'silk', 'water'),
  room('loft_stair', 'The Laundry Stair', 1, 8.6, 'barrel', 'silk', 'drip'),
  room('loft', 'The Linen Loft', 1, 11, 'timber', 'silk', 'paper'),
  room('theatre_way', 'Scrub Up', 1, 8.6, 'barrel', 'silk', 'drip'),
  room('theatre', 'Theatre', 1, 13, 'vault', 'silk', 'hall'),
  room('sun_stair', 'Wheeled Out', 2, 13, 'barrel', 'silk', 'drip'),
  room('sun', 'Convalescence', 2, 14, 'open', 'silk_sun', 'chapel'),
  room('bay_way', 'The Side Bay', 2, 12.6, 'barrel', 'silk_sun', 'drip'),
  room('bay', 'The Long Patient\'s Bay', 2, 15, 'open', 'silk_sun', 'chapel'),
  room('ante_way', 'The Way Up', 2, 12.8, 'barrel', 'silk_sun', 'drip'),
  room('ante', 'The Sister\'s Room', 2, 15, 'timber', 'silk', 'paper'),
  room('office_way', 'By Appointment', 2, 12.8, 'barrel', 'silk', 'drip'),
  room('office', 'The Matron\'s Office', 2, 17, 'vault', 'silk_wet', 'water'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });
const slope = (r: string, shape: readonly Pt[], from: Pt, y0: number, to: Pt, y1: number): FloorPiece => ({ room: r, shape, y: y0, ramp: { from, to, y: y1 } });

export const FLOORS: readonly FloorPiece[] = [
  floor('admissions', [[-8.6, 73], [7, 72], [9.6, 82], [6.4, 92], [-6, 93.4], [-10.4, 84]], FALL),
  floor('first_way', rect(-2.4, 68, 2.4, 73), FALL),
  floor('waiting', [[-11, 48], [10.4, 48.6], [12.6, 59], [9.4, 68], [-10, 68], [-13, 57]], FALL),
  floor('ward_way', rect(-2.4, 44.6, 2.4, 49), FALL),
  floor('ward', [[-13.6, 17], [13, 17], [14.6, 31], [12.6, 44.6], [-12.8, 44.6], [-15, 30]], FALL),
  floor('loft_stair', rect(-2.4, 14, 2.4, 17), FALL),
  slope('loft_stair', rect(-2.4, 4, 2.4, 14), [0, 14], FALL, [0, 4], LOFT),
  floor('loft', [[-15.4, -21], [14, -23], [16, -6], [16, 4], [-14.4, 4], [-16.6, -8]], LOFT),
  floor('theatre_way', rect(16, -4, 20.4, 0.8), LOFT),
  floor('theatre', [[20.4, -7], [26, -18], [38, -21], [49.6, -15], [52.4, -2], [47, 11], [32, 11], [20.4, 6]], LOFT),
  floor('sun_stair', rect(37, 11, 42, 14), LOFT),
  slope('sun_stair', rect(37, 14, 42, 22), [39.5, 14], LOFT, [39.5, 22], SUN),
  floor('sun', [[26.6, 22], [50.6, 22], [53, 35], [50.4, 47], [28, 47], [25, 34]], SUN),
  floor('bay_way', rect(51, 32.6, 56, 37.4), SUN),
  floor('bay', [[56, 25], [70, 23], [76.4, 33], [73, 46], [60, 48], [56, 44]], SUN),
  floor('ante_way', rect(36.4, 47, 41.4, 50), SUN),
  floor('ante', [[28.4, 50], [50, 50], [51.6, 60], [48.4, 67.4], [30, 67.4], [26.8, 58]], SUN),
  floor('office_way', rect(36.4, 67.4, 41.4, 71), SUN),
  floor('office', [[27, 71], [50, 71], [57, 82], [54.6, 96], [44, 102.6], [31, 101], [22, 91], [21.4, 79]], SUN),
];

export const GATES: readonly GateDef[] = [
  { id: 'ward_sheet', kind: 'portcullis', x: 0, z: 46.6, yaw: 0, w: 4.8, h: 3.4, open: true },
  { id: 'stair_sheet', kind: 'bars', x: 0, z: 16.5, yaw: 0, w: 4.8, h: 3.4 },
  { id: 'loft_sheet', kind: 'bars', x: 16.7, z: -1.6, yaw: Math.PI / 2, w: 4.8, h: 3.2 },
  { id: 'theatre_sheet', kind: 'portcullis', x: 19.3, z: -1.6, yaw: Math.PI / 2, w: 4.8, h: 3.2, open: true },
  { id: 'sun_sheet', kind: 'bars', x: 39.5, z: 12.6, yaw: 0, w: 5, h: 3.6 },
  { id: 'bay_sheet', kind: 'portcullis', x: 53.6, z: 35, yaw: Math.PI / 2, w: 4.8, h: 3.2, open: true },
  { id: 'office_sheet', kind: 'great_door', x: 38.9, z: 69.4, yaw: 0, w: 5, h: 3.4, open: true },
];

export const POOLS: readonly PoolDef[] = [
  { id: 'foot', shapes: [[[-8.6, 73], [7, 72], [9.6, 82], [6.4, 92], [-6, 93.4], [-10.4, 84]]], levels: { high: FALL + 0.14 }, start: 'high', look: 'river' },
  { id: 'stream', shapes: [rect(-1.6, 17, 1.4, 44.6)], levels: { high: FALL + 0.1 }, start: 'high', look: 'river' },
  { id: 'fall', shapes: [[[27, 71], [50, 71], [57, 82], [54.6, 96], [44, 102.6], [31, 101], [22, 91], [21.4, 79]]], levels: { dry: SUN - 0.3, wet: SUN + 0.16 }, start: 'dry', look: 'river' },
];

export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'admissions', name: 'Admissions', x: 0, z: 89.4, yaw: Math.PI },
  { id: 'loft', name: 'The Linen Loft', x: 0, z: 2.2, yaw: Math.PI },
  { id: 'theatre', name: 'Scrub Up', x: 14, z: -1.6, yaw: Math.PI / 2 },
  { id: 'sun', name: 'Convalescence', x: 39.5, z: 24, yaw: 0 },
];

const at = (x: number, z: number, yaw?: number): { x: number; z: number; yaw?: number } => ({ x, z, ...(yaw === undefined ? {} : { yaw }) });
/** Lanes the great bobbin comes down in the loft. */
const LANES = Object.fromEntries([0, 1, 2, 3, 4].flatMap((i) => { const x = -11.6 + i * 5.8 + (i % 2) * 0.3; return [[`spool_${i}`, at(x, -19.6, 0)], [`reel_${i}`, at(x, 2.6, 0)]]; }));
/** Where the water comes through the office roof, no two rows in line. */
const DROPS = Object.fromEntries([0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].map((c) => [`drop_${r}${c}`, at(28.4 + c * 5.4 + (r % 2) * 1.4, 77 + r * 8 + (c % 2) * 1.6)])));

export const MARKS: DungeonDef['marks'] = {
  rounds_0: at(0, 30, 0.4), rounds_1: at(0, 30, 0.4 + Math.PI), bay_n: at(66, 26.6), bay_s: at(64, 44.4), lamp_w: at(-10, 24), lamp_e: at(10, 25), lamp_s: at(-9, 40),
  ...LANES, litter_w: at(-12, -14), litter_e: at(11.6, -15), litter_s: at(-11, 0),
  table: at(37, -4, 0), // Warnings from a mark always run south from it: four strips across the theatre.
  cut_a: at(27, -18), cut_b: at(34, -20), cut_c: at(41, -20), cut_d: at(47.6, -16),
  tray_w: at(26, 2), tray_e: at(47, 0),
  chair: at(39, 86, 0), chart_n: at(38, 75), chart_e: at(51.6, 86), chart_s: at(40, 98), chart_w: at(26, 87), ...DROPS,
};
