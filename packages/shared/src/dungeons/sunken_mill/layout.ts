import { rect } from '../ground.ts';
import type { CheckpointDef, DungeonDef, FloorPiece, GateDef, PoolDef, Pt, RoomDef } from '../types.ts';

/**
 * A tide mill as big as a church. The water has come up a plank a year, so the way in is the loft door, and
 * from there it only goes down: east out of the loft, north round the hoist, west under the bolting room, south
 * to the wheel, and last under the river to the stones. Every floor lies beside the one above it, never below.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, sound: string): RoomDef => ({ id, name, storey, top, roof, style, sound });

/** Heights of the floors, from the loft down. */
export const LOFT = 0, STORE = -5, MEAL = -11, WHEEL = -16, RACE = -19;

export const ROOMS: readonly RoomDef[] = [
  room('landing', 'The Loft Door', 4, 6, 'broken', 'mill', 'rain'),
  room('tally', 'The Tally Room', 4, 5.2, 'timber', 'mill', 'drip'),
  room('loft_way', 'Between the Scales', 4, 3.8, 'timber', 'mill', 'drip'),
  room('loft', 'The Sack Loft', 4, 6.4, 'timber', 'mill', 'hall'),
  room('loft_stair', 'The Sack Stair', 3, 3.8, 'timber', 'mill', 'drip'),
  room('store', 'The Dry Store', 3, 1, 'timber', 'mill', 'drip'),
  room('shaft_way', 'The Hoist Gate', 3, -1, 'timber', 'mill', 'drip'),
  room('shaft', 'The Hoist Shaft', 3, 8, 'timber', 'mill', 'hall'),
  room('shaft_stair', 'The Crooked Stair', 2, -1, 'timber', 'mill', 'drip'),
  room('bolting', 'The Bolting Room', 2, -5.6, 'timber', 'mill', 'paper'),
  room('meal_way', 'The Flour Door', 2, -7.4, 'timber', 'mill', 'drip'),
  room('meal', 'The Meal Floor', 2, -4.4, 'timber', 'mill', 'hall'),
  room('wet_stair', 'The Wet Stair', 1, -7, 'timber', 'mill_wet', 'water'),
  room('wheel_walk', 'The Wheel Walk', 1, -11.4, 'timber', 'mill_wet', 'water'),
  room('pit_way', 'The Pit Door', 1, -12.4, 'barrel', 'mill_wet', 'water'),
  room('wheel_pit', 'The Wheel Pit', 1, -8, 'timber', 'mill_wet', 'water'),
  room('race_stair', 'The Race Stair', 0, -12.6, 'barrel', 'mill_wet', 'water'),
  room('race', 'The Race', 0, -14.8, 'barrel', 'race', 'water'),
  room('eye', 'The Eye of the Stone', 0, -15.4, 'barrel', 'race', 'crypt'),
  room('stones', 'The Stones', 0, -10.5, 'vault', 'race', 'bell'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });
const slope = (r: string, shape: readonly Pt[], from: Pt, y0: number, to: Pt, y1: number): FloorPiece => ({ room: r, shape, y: y0, ramp: { from, to, y: y1 } });

/** The great pans. They stand on the boards since the chains have rusted through. */
export const PANS = { w: { x: -8.4, z: 21 }, e: { x: 8.4, z: 21 } } as const;
/** Wet boards that stand out of the flour, none like the other. */
export const BOARDS: readonly { x: number; z: number; shape: readonly Pt[] }[] = [
  { x: -15, z: -4, shape: [[-18.6, -5.6], [-12.4, -7], [-11.2, -2.4], [-17.4, -0.8]] },
  { x: -29.4, z: -3.6, shape: [[-32.8, -6], [-27.4, -6.6], [-26, -1.6], [-32, -0.6]] },
  { x: -28.8, z: -18.4, shape: [[-32.2, -20.8], [-26.2, -21.8], [-25.4, -15.6], [-31.4, -15]] },
  { x: -15.4, z: -18, shape: [[-19, -20.6], [-12.2, -21], [-12, -15.8], [-17.8, -14.8]] },
];
/** Where the two stones turn. */
export const STONE = { x: -81, z: 6 } as const;

export const FLOORS: readonly FloorPiece[] = [
  // The river side: one steps out of a boat onto the loft door.
  floor('landing', [[-6.4, 58], [5.4, 58], [7, 68.4], [-5.2, 69.6]], LOFT),
  floor('landing', rect(-2, 55, 2, 58), LOFT),
  floor('tally', rect(-13, 38.4, 9, 55), LOFT),
  floor('loft_way', rect(-2.2, 35.6, 2.2, 38.4), LOFT),
  floor('loft', rect(-15, 9, 15, 35.6), LOFT),
  ...[PANS.w, PANS.e].map(({ x, z }) => floor('loft', [[x - 4.4, z - 3.4], [x + 3.9, z - 4], [x + 4.6, z + 3.2], [x - 3.8, z + 3.9]], LOFT + 0.36, { steps: 0.7, base: LOFT, paving: 'plinth' })),
  // One floor down, to the east.
  floor('loft_stair', rect(15, 17.6, 18, 22.4), LOFT),
  slope('loft_stair', rect(18, 17.6, 29, 22.4), [18, 20], LOFT, [29, 20], STORE),
  floor('store', rect(29, 9, 51, 35), STORE),
  floor('shaft_way', rect(37.6, 5, 42.4, 9), STORE),
  floor('shaft', rect(28, -20, 52, 5), STORE),
  // Down again, to the west.
  floor('shaft_stair', rect(24.6, -13, 28, -8.6), STORE),
  slope('shaft_stair', rect(12.4, -13, 24.6, -8.6), [24.6, -11], STORE, [12.4, -11], MEAL),
  floor('bolting', rect(-6, -23, 12.4, 2), MEAL),
  floor('meal_way', rect(-9, -13.4, -6, -8.6), MEAL),
  floor('meal', rect(-35, -24.6, -9, 2), MEAL),
  ...BOARDS.map((b) => floor('meal', b.shape, MEAL + 0.6, { steps: 0.9, base: MEAL, paving: 'plinth' })),
  // Where it is wet.
  floor('wet_stair', rect(-27.4, 2, -22.6, 4.6), MEAL),
  slope('wet_stair', rect(-27.4, 4.6, -22.6, 15), [-25, 4.6], MEAL, [-25, 15], WHEEL),
  floor('wheel_walk', rect(-46, 15, -18.4, 25), WHEEL),
  floor('pit_way', rect(-34.4, 25, -29.6, 28), WHEEL),
  floor('wheel_pit', rect(-46, 28, -18.4, 53), WHEEL),
  // Under the river.
  floor('race_stair', rect(-49, 17.6, -46, 22.4), WHEEL),
  slope('race_stair', rect(-57, 17.6, -49, 22.4), [-49, 20], WHEEL, [-57, 20], RACE),
  floor('race', rect(-65, 14, -57, 48), RACE),
  floor('race', rect(-88, 40, -65, 48), RACE),
  floor('race', rect(-88, 25, -80, 40), RACE),
  floor('eye', rect(-86.4, 21, -81.6, 25), RACE),
  floor('stones', [[-93, -8.6], [-90, 21], [-72, 21], [-68.6, 17.4], [-67, -4], [-71, -8.6]], RACE),
];

export const GATES: readonly GateDef[] = [
  { id: 'loft_gate', kind: 'portcullis', x: 0, z: 37, yaw: 0, w: 4.4, h: 3.4, open: true },
  { id: 'sack_door', kind: 'bars', x: 15.46, z: 20, yaw: Math.PI / 2, w: 4.8, h: 3.6 },
  { id: 'hoist_gate', kind: 'portcullis', x: 40, z: 7, yaw: 0, w: 4.8, h: 3.8, open: true },
  { id: 'crooked_door', kind: 'door', x: 26.4, z: -10.8, yaw: Math.PI / 2, w: 4.4, h: 3.8 },
  { id: 'flour_door', kind: 'portcullis', x: -7.5, z: -11, yaw: Math.PI / 2, w: 4.8, h: 3.4, open: true },
  { id: 'wet_door', kind: 'bars', x: -25, z: 3.4, yaw: 0, w: 4.8, h: 3.8 },
  { id: 'pit_door', kind: 'portcullis', x: -32, z: 26.5, yaw: 0, w: 4.8, h: 3.4, open: true },
  { id: 'stone_door', kind: 'great_door', x: -84, z: 23, yaw: 0, w: 4.8, h: 3.4, open: true },
];

export const POOLS: readonly PoolDef[] = [
  // Flour, a hand deep, and lighter than air when he claps. The boards stand out of it.
  { id: 'flour', shapes: [rect(-35, -24.6, -9, 2)], levels: { lies: MEAL + 0.015, warn: MEAL + 0.16, flood: MEAL + 0.3 }, start: 'lies', look: 'flour' },
  { id: 'wheel', shapes: [rect(-46, 15, -18.4, 25), rect(-34.4, 25, -29.6, 28), rect(-46, 28, -18.4, 53), rect(-27.4, 12, -22.6, 15), rect(-51, 17.6, -46, 22.4)], levels: { high: WHEEL + 0.62, low: WHEEL + 0.12 }, start: 'high', look: 'river' },
  { id: 'race', shapes: [rect(-65, 14, -57, 48), rect(-88, 40, -65, 48), rect(-88, 25, -80, 40)], levels: { high: RACE + 0.34 }, start: 'high', look: 'bell' },
];

/** On the stairs, out of sight of whoever is next: a boss sets them, and the pack behind him is still up. */
export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'landing', name: 'The Loft Door', x: 0, z: 65.6, yaw: Math.PI },
  { id: 'store', name: 'The Sack Stair', x: 22, z: 20, yaw: Math.PI / 2 },
  { id: 'bolting', name: 'The Crooked Stair', x: 22, z: -10.8, yaw: -Math.PI / 2 },
  { id: 'wheel', name: 'The Wet Stair', x: -25, z: 7, yaw: 0 },
];

const at = (x: number, z: number, yaw?: number): { x: number; z: number; yaw?: number } => ({ x, z, ...(yaw === undefined ? {} : { yaw }) });
/** Rows of sacks under the hoist: four across, four deep, no two rows quite in line. */
const SACKS = Object.fromEntries([0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3, 4].map((c) => [`sack_${r}${c}`, at(31 + c * 4.5 + (r % 2) * 0.6, -17 + r * 6 + (c % 2) * 0.5)])));
/** Six lanes the paddles come down. */
const LANES = Object.fromEntries([0, 1, 2, 3, 4, 5].flatMap((i) => { const x = -43.7 + i * 4.6; return [[`paddle_${i + 1}`, at(x, 29.2, 0)], [`tail_${i + 1}`, at(x, 52, 0)]]; }));

export const MARKS: DungeonDef['marks'] = {
  pan_w: at(PANS.w.x, PANS.w.z), pan_e: at(PANS.e.x, PANS.e.z), beam: at(0, 21, 0),
  hoist: at(40, -8, 0), drop_w: at(32, -4), drop_e: at(48, -12), ...SACKS,
  ...LANES,
  grist_n: at(-22, -22), grist_s: at(-22, -0.6),
  stone: at(STONE.x, STONE.z, 0), arm_0: at(STONE.x, STONE.z, 0.5), arm_1: at(STONE.x, STONE.z, 0.5 + Math.PI),
  hand_n: at(-81, -5), hand_e: at(-71, 6), hand_s: at(-76, 17), hand_w: at(-88, 8),
};
