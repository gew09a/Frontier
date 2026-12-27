import { ngon, rect } from '../ground.ts';
import type { CheckpointDef, DungeonDef, FloorPiece, GateDef, LiftDef, PoolDef, Pt, RoomDef, VentDef } from '../types.ts';

/**
 * Number Nine, the oldest pit of the Skarn: in at the foot of the cliff, and out at the top of it. Below it is a mine, timbered by
 * people who are exact about timber, orange with lamps that somebody has gone on filling. A cage takes one up thirteen metres to
 * the galleries, where eleven weeks of rock are waiting to be tipped. Above those lies what was dug in their grandfathers' time,
 * chalky and pale, with holes in it; and above that there is no roof any more, only wind, and nests.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, sound: string): RoomDef => ({ id, name, storey, top, roof, style, sound });

export const ROOMS: readonly RoomDef[] = [
  room('adit', 'The Adit', 0, 4.4, 'barrel', 'pit', 'mine'),
  room('lamp_room', 'The Lamp Room', 0, 1.8, 'timber', 'pit_room', 'mine'),
  room('main_road', 'The Main Road', 0, 0.4, 'barrel', 'pit', 'mine'),
  room('timber_yard', 'The Timber Yard', 0, 1.6, 'timber', 'pit_room', 'mine'),
  room('crosscut', 'The Crosscut', 0, 1.8, 'timber', 'pit', 'mine'),
  room('same_door', 'Behind the Door', 0, -0.4, 'barrel', 'pit', 'drip'),
  room('bank', 'The Bank', 0, 5.4, 'timber', 'pit_bank', 'pump'),
  room('cage', 'The Shaft', 0, 15.4, 'timber', 'pit_bank', 'pump'),
  room('landing', 'The Upper Landing', 1, 13.6, 'timber', 'pit', 'mine'),
  room('crib', 'The Crib Room', 1, 13, 'timber', 'pit_room', 'mine'),
  room('roadway', 'The Tub Road', 1, 13, 'barrel', 'pit', 'mine'),
  room('stope', 'The Great Stope', 1, 18.6, 'timber', 'pit_stope', 'mine'),
  room('manway', 'The Manway', 1, 19.6, 'barrel', 'old_pit', 'draught'),
  room('gas_road', 'The Old Men\'s Road', 2, 21.6, 'vault', 'old_pit', 'draught'),
  room('old_nine', 'The First Number Nine', 2, 26, 'broken', 'old_pit_hall', 'draught'),
  room('chimney', 'The Chimney', 2, 29, 'barrel', 'chalk', 'draught'),
  room('rookery', 'The Rookery', 2, 25.2, 'open', 'rookery', 'summit'),
  room('brow', 'The Brow', 2, 25.1, 'open', 'rookery', 'summit'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });
const slope = (r: string, shape: readonly Pt[], from: Pt, y0: number, to: Pt, y1: number): FloorPiece => ({ room: r, shape, y: y0, ramp: { from, to, y: y1 } });

const PIT = -4, GALLERY = 9, OLD = 15, TOP = 24;
export const CAGE = rect(-4.5, -19, 4.5, -10);
export const NEST = { x: 8, z: -55, r: 19.6 } as const;
/** The four props of the stope, and what each of them holds up. */
export const PROPS_AT = { nw: [-45.4, 16.6], ne: [-28.6, 16.6], sw: [-45.4, 31.4], se: [-28.6, 31.4] } as const;

export const FLOORS: readonly FloorPiece[] = [
  floor('adit', rect(-3.4, 64, 3.4, 77), 0),
  slope('adit', rect(-2.8, 52, 2.8, 64), [0, 63.4], 0, [0, 52.6], PIT),
  floor('lamp_room', rect(-11, 36, 11, 52), PIT),
  floor('main_road', rect(-3.6, 12, 3.6, 36), PIT),
  floor('timber_yard', rect(3.6, 20, 9, 26), PIT), floor('timber_yard', rect(9, 15, 29, 34), PIT),
  floor('crosscut', rect(29, 21, 33, 27), PIT), floor('crosscut', [[33, 16], [37, 13], [53, 13], [57, 17], [57, 31], [53, 35], [37, 35], [33, 32]], PIT),
  floor('same_door', rect(-7.6, 22.2, -3.6, 25.8), PIT), floor('same_door', [[-7.6, 20], [-7.6, 28], [-13, 28.4], [-15.4, 24], [-13, 19.6]], PIT),
  floor('bank', rect(-18, -10, 18, 12), PIT),
  floor('cage', CAGE, PIT),
  // Thirteen metres up.
  floor('landing', rect(-9, -29, 9, -19), GALLERY),
  floor('crib', rect(-33, -34, -9, -18), GALLERY),
  floor('roadway', rect(-30, -18, -24, 10), GALLERY),
  floor('stope', rect(-53, 10, -21, 38), GALLERY),
  slope('manway', rect(-50, -14, -44, 10), [-47, 8.4], GALLERY, [-47, -13.4], OLD),
  floor('gas_road', rect(-53.4, -25, -40, -14), OLD), floor('gas_road', rect(-59, -20, -53.4, -14), OLD), floor('gas_road', rect(-59, -25, -53.4, -20), OLD + 3.2),
  floor('old_nine', rect(-52, -29, -46, -25), OLD), floor('old_nine', [[-66, -33], [-62, -29], [-40, -29], [-36, -33], [-36, -57], [-40, -61], [-62, -61], [-66, -57]], OLD),
  slope('chimney', rect(-36, -57, -10.8, -52.4), [-34.8, -55], OLD, [-12, -55], TOP),
  floor('rookery', ngon(NEST.x, NEST.z, NEST.r, 12), TOP),
  floor('brow', rect(26.8, -59.4, 36, -50.6), TOP),
];

const Q = Math.PI / 2;
export const GATES: readonly GateDef[] = [
  { id: 'air_door', kind: 'door', x: 0, z: 52.6, yaw: 0, w: 5.6, h: 4, open: true },
  { id: 'yard_gate', kind: 'door', x: 31, z: 24, yaw: Q, w: 6, h: 4, open: true },
  // He put his shoulder to it from this side.
  { id: 'same_door', kind: 'secret', x: -4.6, z: 24, yaw: Q, w: 3.6, h: 3.2 },
  { id: 'bank_gate', kind: 'portcullis', x: 0, z: 12.4, yaw: 0, w: 7.2, h: 4.4, open: true },
  { id: 'cage_front', kind: 'bars', x: 0, z: -9.8, yaw: 0, w: 9, h: 4.4, open: true },
  { id: 'cage_back', kind: 'bars', x: 0, z: -19.2, yaw: 0, w: 9, h: 4.2 },
  { id: 'stope_gate', kind: 'portcullis', x: -27, z: 9.4, yaw: 0, w: 6, h: 4, open: true },
  { id: 'fall', kind: 'rubble', x: -47, z: 9, yaw: 0, w: 6, h: 4 },
  { id: 'cage_door', kind: 'bars', x: -49, z: -27, yaw: 0, w: 6, h: 4.4, open: true },
  { id: 'chimney_door', kind: 'bars', x: -35, z: -55, yaw: Q, w: 5.2, h: 4.4 },
  { id: 'net', kind: 'bars', x: -11.4, z: -55, yaw: Q, w: 5.2, h: 4, open: true },
];

/** The cage itself. `hung`: a man's height up, over the water; `drawn`: up and out of the way. */
export const LIFTS: readonly LiftDef[] = [
  { id: 'cage', shape: CAGE, levels: { pit: PIT, hung: PIT + 1.2, drawn: PIT + 5, top: GALLERY }, start: 'pit', gates: { pit: ['cage_front'], top: ['cage_back'] }, look: 'cage' },
];

/** Where the old workings breathe. Three of them come up in the rookery, one in the Old Men's Road, for whoever wants to know what they do. */
export const VENTS: readonly VentDef[] = [
  { id: 'breath', x: -50.6, z: -22, r: 1.7, high: 4.6, up: 7 },
  { id: 'vent_n', x: NEST.x, z: NEST.z - 11.5, r: 2.5, high: 4.4, up: 8 },
  { id: 'vent_w', x: NEST.x - 10, z: NEST.z + 6, r: 2.5, high: 4.4, up: 8 },
  { id: 'vent_e', x: NEST.x + 10, z: NEST.z + 6, r: 2.5, high: 4.4, up: 8 },
];

export const POOLS: readonly PoolDef[] = [
  // The pump has held the water under the boards for eleven weeks. It stops when it is told to.
  { id: 'sump', shapes: [rect(-18, -10, 18, 12), CAGE], levels: { low: PIT - 0.5, warn: PIT + 0.12, flood: PIT + 0.8 }, start: 'low', look: 'sump' },
  { id: 'gas', shapes: [[[-66, -33], [-62, -29], [-40, -29], [-36, -33], [-36, -57], [-40, -61], [-62, -61], [-66, -57]]], levels: { low: OLD - 0.3, thick: OLD + 1.1 }, start: 'low', look: 'gas' },
];

export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'adit', name: 'The Adit', x: 0, z: 74.4, yaw: Math.PI },
  { id: 'bank', name: 'The Bank', x: 8, z: 7.6, yaw: Math.PI },
  { id: 'landing', name: 'The Upper Landing', x: 0, z: -25.6, yaw: -Q },
  { id: 'stope', name: 'The Great Stope', x: -40.6, z: 13.4, yaw: -1.2 },
  { id: 'chimney', name: 'The First Number Nine', x: -39.4, z: -52, yaw: Q },
];

export const MARKS: DungeonDef['marks'] = {
  // The bank: the cage, seen from its front, the two pairs of rails across the room, and where he stands at the winch.
  cage_mid: { x: 0, z: -14.5 }, cage_lip: { x: 0, z: -9.6, yaw: Math.PI }, winch: { x: 9, z: -6.4, yaw: Math.PI },
  tub_n1: { x: -17.4, z: -5.6 }, tub_n2: { x: 17.4, z: -5.6 }, tub_s1: { x: 17.4, z: 3.4 }, tub_s2: { x: -17.4, z: 3.4 }, gear_w: { x: -14, z: 8 }, gear_e: { x: 14, z: 8 },
  // The crosscut: where a keg is rolled from, and where it goes.
  keg_1: { x: 34.4, z: 19 }, keg_1b: { x: 55.6, z: 19 }, keg_2: { x: 55.6, z: 24 }, keg_2b: { x: 34.4, z: 24 }, keg_3: { x: 34.4, z: 29 }, keg_3b: { x: 55.6, z: 29 },
  // The stope: under each prop, and the corners where it heaps up.
  ...Object.fromEntries(Object.entries(PROPS_AT).map(([k, [x, z]]) => [`roof_${k}`, { x, z }])), heap_1: { x: -50, z: 24 }, heap_2: { x: -24, z: 24 }, heap_3: { x: -37, z: 35 },
  // The first Number Nine: four beams a bird sits on, and the middle.
  perch_nw: { x: -59.6, z: -54 }, perch_ne: { x: -42.4, z: -54 }, perch_sw: { x: -59.6, z: -36 }, perch_se: { x: -42.4, z: -36 }, perch: { x: -51, z: -45, yaw: 0 },
  // The rookery: from which side it comes, where she lets go, and where they hatch.
  gale_w: { x: NEST.x - 25, z: NEST.z }, gale_e: { x: NEST.x + 25, z: NEST.z }, gale_n: { x: NEST.x, z: NEST.z - 25 }, gale_s: { x: NEST.x, z: NEST.z + 25 },
  brink_w: { x: NEST.x - 14.6, z: NEST.z - 5 }, brink_e: { x: NEST.x + 14.6, z: NEST.z - 5 }, brink_s: { x: NEST.x, z: NEST.z + 15.4 }, nest_1: { x: -4, z: -65 }, nest_2: { x: 20, z: -65 }, nest_3: { x: 8, z: -39 },
};
