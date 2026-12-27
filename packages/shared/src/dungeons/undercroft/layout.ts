import { ngon, rect } from '../ground.ts';
import type { CheckpointDef, DungeonDef, FloorPiece, GateDef, PanDef, PoolDef, Pt, RoomDef, TurnDef } from '../types.ts';

/**
 * The cellars of the priory at Evensong, where the Evening Society meets. Down one stair everything is as it should be: a
 * cloakroom, a supper, a cloister where people are quiet. Down the second are the shelves, and on them, each with a paper tag,
 * the lamps of everything that respectable people would rather not know. At the bottom is a panelled room with a round table.
 * The first floor lies in the east round the cloister, the second in the west; the lower, the fewer candles.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, sound: string): RoomDef => ({ id, name, storey, top, roof, style, sound });

export const ROOMS: readonly RoomDef[] = [
  room('lychdoor', 'The Lych Door', 1, 5.2, 'barrel', 'priory', 'drip'),
  room('cloakroom', 'The Cloakroom', 1, 3, 'vault', 'society', 'parlour'),
  room('passage', 'The Carpeted Passage', 1, 0.4, 'barrel', 'society', 'parlour'),
  room('supper', 'The Supper Room', 1, 3.4, 'vault', 'society', 'parlour'),
  room('cloister', 'The Quiet Cloister', 1, 0.6, 'vault', 'priory', 'hall'),
  room('garth', 'The Garth', 1, 5, 'open', 'priory_garth', 'rain'),
  room('chapter', 'The Chapter House', 1, 5.4, 'vault', 'society', 'hall'),
  room('tag_stair', 'The Second Stair', 0, 0.2, 'barrel', 'priory', 'drip'),
  room('shelves', 'The Shelves', 0, -4.6, 'vault', 'shelves', 'crypt'),
  room('niche', 'Lamp Four Hundred and Eleven', 0, -7.4, 'barrel', 'shelves', 'chapel'),
  room('wicks', 'The Trimming Room', 0, -4, 'vault', 'shelves', 'crypt'),
  room('waiter', 'The Dumb Waiter', 0, 0.4, 'barrel', 'priory', 'drip'),
  room('records', 'The Records', 0, -4.4, 'vault', 'shelves', 'paper'),
  room('last_stair', 'The Last Stair', 0, -6.4, 'barrel', 'shelves', 'crypt'),
  room('boardroom', 'The Boardroom', 0, -7, 'timber', 'boardroom', 'hollow'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });
const slope = (r: string, shape: readonly Pt[], from: Pt, y0: number, to: Pt, y1: number): FloorPiece => ({ room: r, shape, y: y0, ramp: { from, to, y: y1 } });

const UPPER = -4, LOWER = -11, BOARD = -14.6;
/** The round table, and the ring of floor that goes round it. */
export const TABLE = { x: -73, z: -26 } as const;
/** The six lamps the Master of Wicks works by. */
export const LAMPS_SIX = [[-46, 27], [-38, 25.6], [-30, 27], [-46, 41], [-38, 42.4], [-30, 41]] as const;

export const FLOORS: readonly FloorPiece[] = [
  floor('lychdoor', rect(-4, 66, 4, 76), 0),
  slope('lychdoor', rect(-2.6, 54, 2.6, 66), [0, 65.4], 0, [0, 54.6], UPPER),
  floor('cloakroom', rect(-13, 30, 13, 54), UPPER),
  floor('passage', rect(13, 38, 21, 43), UPPER),
  floor('supper', rect(21, 28, 45, 52), UPPER),
  floor('supper', rect(25, 46, 41, 52), UPPER + 0.5, { steps: 0.8, base: UPPER }),
  floor('cloister', rect(30.4, 22, 35.6, 28), UPPER),
  floor('cloister', rect(14, -10, 50, -4.4), UPPER), floor('cloister', rect(14, 16.4, 50, 22), UPPER),
  floor('cloister', rect(14, -4.4, 19.6, 16.4), UPPER), floor('cloister', rect(44.4, -4.4, 50, 16.4), UPPER),
  floor('garth', rect(19.6, -4.4, 44.4, 16.4), UPPER - 0.7, { steps: 1.1, paving: 'mud' }),
  floor('garth', ngon(32, 6, 4.4, 7), UPPER, { steps: 1.2, base: UPPER - 0.7 }),
  floor('chapter', rect(50, 3, 54, 9), UPPER),
  floor('chapter', rect(54, -7, 78, 19), UPPER),
  floor('chapter', rect(72, 1, 78, 11), UPPER + 0.5, { steps: 0.8, base: UPPER }),
  // Down.
  floor('tag_stair', rect(10, 3.4, 14, 8.6), UPPER),
  slope('tag_stair', rect(-9, 3.4, 10, 8.6), [9.4, 6], UPPER, [-8.4, 6], LOWER),
  floor('shelves', rect(-45, -8, -9, 19), LOWER),
  floor('niche', rect(-49, 4, -45, 8), LOWER), floor('niche', [[-49, 1.6], [-49, 10.4], [-55, 9.8], [-57.4, 6], [-55, 2.2]], LOWER),
  floor('wicks', rect(-36, 19, -31, 23), LOWER), floor('wicks', rect(-50, 23, -26, 45), LOWER),
  slope('waiter', rect(-26, 34, -13, 39), [-25.4, 36.5], LOWER, [-13.6, 36.5], UPPER),
  floor('records', rect(-32.6, -12, -27.4, -8), LOWER), floor('records', rect(-46, -40, -15, -12), LOWER),
  slope('last_stair', rect(-58, -28.6, -46, -23.4), [-46.6, -26], LOWER, [-57.4, -26], BOARD),
  floor('boardroom', rect(-88, -39, -58, -13), BOARD),
];

const Q = Math.PI / 2;
export const GATES: readonly GateDef[] = [
  { id: 'cloak_door', kind: 'door', x: 0, z: 54.8, yaw: 0, w: 5.2, h: 4, open: true },
  // Nobody goes in to supper with a coat on.
  { id: 'passage_door', kind: 'door', x: 14, z: 40.5, yaw: Q, w: 5, h: 4 },
  { id: 'chapter_door', kind: 'great_door', x: 52, z: 6, yaw: Q, w: 6, h: 4.4, open: true },
  // The key to it hangs behind the nine.
  { id: 'tag_gate', kind: 'bars', x: 12, z: 6, yaw: Q, w: 5.2, h: 4.2 },
  { id: 'niche', kind: 'secret', x: -46, z: 6, yaw: Q, w: 4, h: 3.2 },
  { id: 'wick_gate', kind: 'portcullis', x: -33.5, z: 20.4, yaw: 0, w: 5, h: 4.4, open: true },
  { id: 'waiter_door', kind: 'door', x: -14.4, z: 36.5, yaw: Q, w: 5, h: 3.8 },
  { id: 'records_gate', kind: 'bars', x: -30, z: -9.6, yaw: 0, w: 5.2, h: 4.4 },
  { id: 'last_gate', kind: 'portcullis', x: -47.2, z: -26, yaw: Q, w: 5.2, h: 4.2 },
  { id: 'board_door', kind: 'great_door', x: -57.2, z: -26, yaw: Q, w: 5.2, h: 4.4, open: true },
];

export const POOLS: readonly PoolDef[] = [
  // Rain comes into the garth, and nobody has ever told the drain.
  { id: 'garth', shapes: [rect(19.6, -4.4, 44.4, 16.4)], levels: { film: UPPER - 0.685 }, start: 'film', look: 'film' },
];

/** The table goes round, so that nobody sits at the head of it. The floor goes with it. */
export const TURNS: readonly TurnDef[] = [{ id: 'round', x: TABLE.x, z: TABLE.z, from: 3.4, to: 9, mps: 2.5, look: 'parquet' }];
/** Two carpets in the cloakroom, and the two sides of the board. */
export const PANS: readonly PanDef[] = [
  { id: 'queue_l', x: -6.6, z: 41, hx: 4.4, hz: 6.6 }, { id: 'queue_r', x: 6.6, z: 41, hx: 4.4, hz: 6.6 },
  { id: 'side_n', x: TABLE.x, z: -32.8, hx: 14, hz: 5.8 }, { id: 'side_s', x: TABLE.x, z: -19.2, hx: 14, hz: 5.8 },
];

export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'lychdoor', name: 'The Lych Door', x: 0, z: 73.4, yaw: Math.PI },
  { id: 'cloakroom', name: 'The Cloakroom', x: 9.4, z: 34, yaw: 0.6 },
  { id: 'shelves', name: 'The Shelves', x: -11.4, z: 6, yaw: -Q },
  { id: 'records', name: 'The Records', x: -30, z: -13.8, yaw: Math.PI },
];

export const MARKS: DungeonDef['marks'] = {
  // The cloakroom: where a coat hangs, and the ushers' doors.
  hook_nw: { x: -10.6, z: 33.4 }, hook_ne: { x: 10.6, z: 33.4 }, hook_sw: { x: -10.6, z: 50.4 }, hook_se: { x: 10.6, z: 50.4 }, counter: { x: 0, z: 36, yaw: 0 }, usher_w: { x: -11, z: 44 }, usher_e: { x: 11, z: 44 },
  // The chapter house: lanes across it, for whatever is carried, and where the ones stand who are not of one mind.
  motion_1: { x: 55, z: -4.2, yaw: Q }, motion_2: { x: 55, z: 1.6, yaw: Q }, motion_3: { x: 55, z: 10.4, yaw: Q }, motion_4: { x: 55, z: 16.2, yaw: Q },
  passed_1: { x: 77, z: -4.2, yaw: Q }, passed_2: { x: 77, z: 1.6, yaw: Q }, passed_3: { x: 77, z: 10.4, yaw: Q }, passed_4: { x: 77, z: 16.2, yaw: Q },
  seat_1: { x: 60, z: -4.6 }, seat_2: { x: 60, z: 16.6 }, seat_3: { x: 69, z: -4.6 }, seat_4: { x: 69, z: 16.6 }, seat_5: { x: 75.4, z: 6 },
  // The trimming room: the lamps, the middle, and the beam that goes round from there.
  ...Object.fromEntries(LAMPS_SIX.map(([x, z], i) => [`lamp_${i + 1}`, { x, z: z + (z > 34 ? -1.6 : 1.6) }])), bench: { x: -38, z: 34, yaw: 0 }, beam_1: { x: -38, z: 34, yaw: Q }, beam_2: { x: -38, z: 34, yaw: -Q },
  // The records: racks that come down, and where he takes what he has taken down.
  rack_w1: { x: -15.4, z: -17.4, yaw: -Q }, rack_w2: { x: -15.4, z: -26, yaw: -Q }, rack_w3: { x: -15.4, z: -34.6, yaw: -Q }, file_n: { x: -30.5, z: -37 }, file_e: { x: -18.4, z: -26 }, file_s: { x: -36, z: -15.4 }, page_n: { x: -30.5, z: -26, yaw: 0 }, page_s: { x: -30.5, z: -26, yaw: Math.PI },
  // The boardroom: four doors that have always been panels, and the halves of it.
  table: { ...TABLE, yaw: 0 }, panel_nw: { x: -84, z: -36 }, panel_ne: { x: -62, z: -36 }, panel_sw: { x: -84, z: -16 }, panel_se: { x: -62, z: -16 }, half_n: { x: -89, z: -32.8, yaw: Q }, half_s: { x: -89, z: -19.2, yaw: Q },
  lit_1: { x: -83, z: -26 }, lit_2: { x: -66, z: -34.6 }, lit_3: { x: -66, z: -17.4 },
};
