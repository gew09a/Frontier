import { rect } from '../ground.ts';
import type { CheckpointDef, DungeonDef, FloorPiece, GateDef, PoolDef, Pt, RoomDef, TurnDef } from '../types.ts';

/**
 * The oldest tree of the Elderwood, ninety paces round, from the crack at its root to where its heart was. One goes in
 * from the south and up in one long turn: the Company's rooms in the east, sawn and lamplit; the cistern where the resin
 * stood; three hundred years of rings along the north; the clock room in the west; and then inward to the door and to what
 * is behind it. Honey at the bottom, then brown, then nothing at all.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, sound: string): RoomDef => ({ id, name, storey, top, roof, style, sound });

export const ROOMS: readonly RoomDef[] = [
  room('crack', 'The Crack', 0, 7.5, 'broken', 'tree_bark', 'wood'),
  room('taproom', 'The Taproom', 0, 7, 'timber', 'tree_sawn', 'wood'),
  room('bunks', 'The Company Bunks', 0, 4.4, 'timber', 'tree_sawn', 'wood'),
  room('hose_way', 'The Hose Way', 0, 5.2, 'timber', 'tree_sawn', 'wood'),
  room('mains', 'The Mains', 0, 9.5, 'timber', 'tree_sawn', 'wood'),
  room('pump_stair', 'The Pump Stair', 0, 7.4, 'timber', 'tree_sawn', 'drip'),
  room('cistern', 'The Cistern', 1, 15, 'vault', 'tree_honey', 'resin'),
  room('rings', 'The Rings', 1, 12.4, 'vault', 'tree_heartwood', 'wood'),
  room('gallery', 'The Window', 1, 10, 'vault', 'tree_amber', 'chapel'),
  room('clock', 'The Clock Room', 2, 16, 'vault', 'tree_heartwood', 'wood'),
  room('sill_stair', 'The Last Step', 2, 13, 'vault', 'tree_dark', 'wood'),
  room('chute', 'The Chip Chute', 0, 12.6, 'timber', 'tree_sawn', 'wood'),
  room('sill', 'The Sill', 2, 16, 'vault', 'tree_dark', 'wood'),
  room('threshold', 'The Door', 2, 14, 'barrel', 'tree_dark', 'wood'),
  room('heart', 'The Heart', 2, 21, 'vault', 'tree_black', 'hollow'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });
const slope = (r: string, shape: readonly Pt[], from: Pt, y0: number, to: Pt, y1: number): FloorPiece => ({ room: r, shape, y: y0, ramp: { from, to, y: y1 } });

const MAINS = 1.2, LAKE = 2.6, DECK = 3.4, LEDGE = 4.4, LEDGE_2 = 5.4, CLOCK = 6.8, SILL = 8.2, HEART = 9;
/** Where the Vat stands, and the staging turns round it. */
export const VAT = { x: 42.5, z: -4 } as const;
/** What the beetle has under its feet, and the three holes in the wood round it. */
export const DIAL = { x: -47, z: -5 } as const;
export const KNOTS = [{ x: -55.4, z: -7 }, { x: -42.6, z: -14 }, { x: -44.6, z: 5 }] as const;
export const PITH = { x: 7.5, z: -1 } as const;

const knot = ({ x, z }: { x: number; z: number }, turn: number): Pt[] => [2.7, 2.4, 2.8, 2.5, 2.3, 2.6].map((r, i): Pt => { const a = turn + (i / 6) * Math.PI * 2; return [Math.round((x + Math.sin(a) * r) * 100) / 100, Math.round((z + Math.cos(a) * r) * 100) / 100]; });

export const FLOORS: readonly FloorPiece[] = [
  floor('crack', [[-3, 76], [2.5, 76], [4.2, 70], [3, 60], [-3.4, 60], [-4.6, 68]], 0),
  floor('crack', rect(-2.6, 53, 2.6, 60), 0),
  // What the Company calls the ground floor. Everything here was cut in four years.
  floor('taproom', [[-9, 51], [-6, 53], [10, 53], [14, 50], [14, 34], [8, 32], [-5, 32.5], [-9, 38]], 0),
  floor('taproom', [[14, 50], [14, 34], [20, 34], [24, 38], [24, 46], [19.5, 50]], 0),
  floor('bunks', rect(-12, 41.4, -9, 45.8), 0),
  floor('bunks', [[-12, 49], [-12, 38], [-20, 37], [-25, 40], [-25, 47], [-18, 50]], 0),
  slope('hose_way', rect(24, 39.6, 33, 44.4), [24.6, 42], 0, [32.4, 42], MAINS),
  floor('mains', [[33, 30], [38, 26], [50, 26], [58, 31], [58.5, 40], [54, 47.5], [38, 48], [33, 45.5]], MAINS),
  slope('pump_stair', rect(41.6, 13, 46.4, 26), [44, 25.4], MAINS, [44, 13.6], DECK),
  // The lake, and the staging in it.
  floor('cistern', [[37, 13], [49, 13], [57, 7], [60, -4], [56, -15], [47, -21], [34, -21], [26, -19], [26, -2], [29.5, 7.5]], LAKE, { paving: 'resin_bed' }),
  floor('cistern', [[42.5, 7.6], [48.8, 6.4], [53.3, 1.8], [54.4, -5], [51.4, -11.6], [45.6, -15.5], [38.4, -15.3], [32.6, -11], [30.7, -4], [32.9, 2.8], [37.4, 6.7]], DECK, { steps: 1, base: LAKE }),
  floor('cistern', rect(41.6, 5, 46.4, 13), DECK),
  floor('cistern', [[26, -18.2], [36, -12], [33, -7.6], [26, -13.8]], DECK),
  // Three hundred years, a step at a time.
  floor('rings', rect(23.4, -18.2, 26, -13.8), DECK),
  slope('rings', [[23.4, -13.8], [23.4, -18.2], [18.4, -27], [16, -27], [16, -20.6]], [22.8, -16.6], DECK, [16.8, -23.4], LEDGE),
  floor('rings', rect(4, -29, 16, -20.6), LEDGE),
  slope('rings', rect(-4, -28.4, 4, -21.4), [3.4, -25], LEDGE, [-3.4, -25], LEDGE_2),
  floor('rings', [[-4, -29.6], [-4, -20.4], [-12, -19.6], [-16, -22], [-16, -28.5]], LEDGE_2),
  slope('rings', [[-16, -28.5], [-16, -22], [-27, -8.6], [-27, -16]], [-16.6, -24.8], LEDGE_2, [-26.4, -12.6], CLOCK),
  floor('rings', rect(-34, -13.6, -27, -8.6), CLOCK),
  floor('gallery', rect(7.8, -31.4, 11.6, -29), LEDGE),
  floor('gallery', [[6, -31.4], [14, -31.4], [16.4, -36], [11, -41.5], [4, -40], [2.4, -34.4]], LEDGE),
  floor('clock', [[-60, -12], [-49, -20], [-38, -18.4], [-34, -14], [-34, -3], [-39, 9], [-54, 9], [-60.6, 0]], CLOCK),
  ...KNOTS.map((k, i) => floor('clock', knot(k, i * 0.4 + 0.2), CLOCK + 0.72, { steps: 0.8, base: CLOCK })),
  slope('sill_stair', rect(-46.4, 9, -41, 19), [-43.7, 9.6], CLOCK, [-43.7, 18.4], SILL),
  floor('sill_stair', rect(-46.4, 19, -41, 25), SILL),
  floor('sill_stair', rect(-41, 19.6, -36, 24), SILL),
  // Where the chips went down, and where one comes out again beside the stove.
  slope('chute', rect(-46.4, 27, -42, 42.2), [-44.2, 27.6], SILL, [-44.2, 41.6], 0), floor('chute', rect(-46.4, 25, -42, 27), SILL),
  floor('chute', rect(-46.4, 42.2, -42, 47), 0), floor('chute', rect(-42, 42.2, -25, 46.6), 0),
  // The sill, the door, and what is behind it.
  floor('sill', [[-36, 12], [-24, 4], [-15, 3], [-11, 6], [-11, 16], [-15, 26], [-29, 28], [-36, 24.6]], SILL),
  slope('threshold', rect(-11, 6.4, -6, 10.8), [-10.4, 8.6], SILL, [-6.6, 8.6], HEART),
  floor('heart', [[-6, -8], [-1, -15], [8, -18], [17, -12], [21, 0], [16, 13], [5, 17], [-6, 11.8]], HEART),
];

const Q = Math.PI / 2;
export const GATES: readonly GateDef[] = [
  { id: 'mains_gate', kind: 'door', x: 31.6, z: 42, yaw: Q, w: 4.8, h: 3.8, open: true },
  // Till the taps are shut nobody goes up: the pump is on the same pipe.
  { id: 'pump_gate', kind: 'bars', x: 44, z: 24.6, yaw: 0, w: 4.8, h: 4.6 },
  { id: 'cistern_gate', kind: 'bars', x: 44, z: 14, yaw: 0, w: 4.8, h: 4, open: true },
  { id: 'spigot_gate', kind: 'portcullis', x: 24.8, z: -16, yaw: Q, w: 4.4, h: 4.4 },
  { id: 'window', kind: 'secret', x: 9.7, z: -30.2, yaw: 0, w: 3.8, h: 3.4 },
  { id: 'clock_gate', kind: 'door', x: -32.6, z: -11.1, yaw: Q, w: 5, h: 4.2, open: true },
  { id: 'last_step', kind: 'portcullis', x: -43.7, z: 10.4, yaw: 0, w: 5.4, h: 4.6 },
  { id: 'chute_door', kind: 'door', x: -26.6, z: 44.5, yaw: Q, w: 4.2, h: 3.4 },
  { id: 'sill_gate', kind: 'portcullis', x: -37.4, z: 21.8, yaw: Q, w: 4.4, h: 4.2, open: true },
  // Held from this side, by two who are not big enough for it.
  { id: 'heart_door', kind: 'great_door', x: -9.4, z: 8.6, yaw: Q, w: 4.4, h: 4.6 },
];

export const POOLS: readonly PoolDef[] = [
  { id: 'resin', shapes: [[[37, 13], [49, 13], [57, 7], [60, -4], [56, -15], [47, -21], [34, -21], [26, -19], [26, -2], [29.5, 7.5]]], levels: { stands: LAKE + 0.42, drained: LAKE + 0.06 }, start: 'stands', look: 'resin' },
  // Three hundred years of what beetles leave. It lies in the corners until something big beats its wings.
  { id: 'dust', shapes: [[[-60, -12], [-49, -20], [-38, -18.4], [-34, -14], [-34, -3], [-39, 9], [-54, 9], [-60.6, 0]]], levels: { lies: CLOCK + 0.015, warn: CLOCK + 0.2, flood: CLOCK + 0.5 }, start: 'lies', look: 'dust' },
];

/** The staging was built round the spigot so that it could be turned to any tap. Nobody has oiled it since. */
export const TURNS: readonly TurnDef[] = [{ id: 'staging', x: VAT.x, z: VAT.z, from: 4.9, to: 9.3, mps: 2.5, look: 'staging' }];

export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'crack', name: 'The Crack', x: 0, z: 73.4, yaw: Math.PI },
  { id: 'mains', name: 'The Mains', x: 44, z: 28.4, yaw: Math.PI },
  { id: 'rings', name: 'The Rings', x: 14, z: -24.6, yaw: -Q },
  { id: 'clock', name: 'The Clock Room', x: -50.4, z: 5.4, yaw: Q },
];

export const MARKS: DungeonDef['marks'] = {
  // The mains: four taps in the walls, and the way each of them points.
  tap_n: { x: 43.4, z: 27, yaw: 0.12 }, tap_e: { x: 57.2, z: 35.4, yaw: -1.68 }, tap_s: { x: 48, z: 46.8, yaw: 3.0 }, tap_w: { x: 34, z: 36, yaw: 1.42 },
  bench_n: { x: 38, z: 30.4 }, bench_s: { x: 38.4, z: 44.4 }, bench_e: { x: 53, z: 43 },
  // The cistern: where it lets go of what it has swallowed, and the ways it pours.
  drain_e: { x: 52.6, z: -4 }, drain_n: { x: 42.4, z: -14 }, drain_s: { x: 40, z: 5.4 },
  pour_n: { x: VAT.x, z: VAT.z - 10.4, yaw: 0 }, pour_e: { x: VAT.x + 10.4, z: VAT.z, yaw: -Q }, pour_s: { x: VAT.x, z: VAT.z + 10.4, yaw: Math.PI }, pour_w: { x: VAT.x - 10.4, z: VAT.z, yaw: Q },
  drip_n: { x: 46.6, z: -12.4 }, drip_s: { x: 37.8, z: 4.6 }, drip_e: { x: 51.4, z: 0.6 }, drip_w: { x: 33.4, z: -8.8 },
  // The clock room.
  dial: { ...DIAL, yaw: 0 }, bore_1: { x: -56, z: 3.6 }, bore_2: { x: -38, z: -10 }, bore_3: { x: -50, z: -16 }, bore_4: { x: -41, z: 1 },
  // Before the door: the draught comes from under it and goes out over the sill.
  under_1: { x: -12.2, z: 7.4, yaw: -Q }, under_2: { x: -12.2, z: 11, yaw: -Q }, under_3: { x: -12.2, z: 14.6, yaw: -Q }, out_1: { x: -34.6, z: 13.4, yaw: -Q }, out_2: { x: -34.6, z: 18, yaw: -Q }, out_3: { x: -34.6, z: 22.6, yaw: -Q },
  leaf: { x: -14.6, z: 9.6, yaw: -Q },
  // The heart: four pieces of amber in the black, and the halves of the room.
  pith: { ...PITH, yaw: 0 }, amber_n: { x: 8, z: -14.2 }, amber_e: { x: 17.4, z: 1 }, amber_s: { x: 6, z: 13.2 }, amber_w: { x: -3.4, z: -3 },
  half_w: { x: PITH.x - 8.8, z: -19, yaw: 0 }, half_e: { x: PITH.x + 8.8, z: -19, yaw: 0 }, half_n: { x: -8, z: -9.3, yaw: Q }, half_s: { x: -8, z: 8.3, yaw: Q },
};
