import { ngon, rect } from '../ground.ts';
import type { CheckpointDef, DungeonDef, FloorPiece, GateDef, PoolDef, Pt, RoomDef } from '../types.ts';

/**
 * Saint Orla's abbey, as the river left it. The porch and the nave lie on one line, south to north; the
 * cloister and what belongs to it east of them, the crypt west and one floor down, the scriptorium
 * one floor up. Where nave and transepts cross, the bell came through the floor.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, sound?: string): RoomDef => ({ id, name, storey, top, roof, style, ...(sound ? { sound } : {}) });

export const ROOMS: readonly RoomDef[] = [
  room('porch', 'The Porch', 1, 8.5, 'broken', 'church', 'rain'),
  room('parlour', 'The Parlour', 1, 5.6, 'timber', 'house', 'drip'),
  room('cloister', 'The Cloister', 1, 5.2, 'vault', 'cloister', 'water'),
  room('garth', 'The Garth', 1, 13, 'open', 'garth', 'rain'),
  room('refectory', 'The Refectory', 1, 9, 'timber', 'hall', 'drip'),
  room('cellar_stair', 'The Kitchen Stair', 0, 3.4, 'barrel', 'crypt', 'drip'),
  room('cellar', 'The Cellar', 0, -0.4, 'barrel', 'cellar', 'water'),
  room('day_stair', 'The Day Stair', 1, 10.5, 'timber', 'house', 'drip'),
  room('scriptorium', 'The Scriptorium', 2, 12.5, 'timber', 'library', 'paper'),
  room('night_stair', 'The Night Stair', 1, 10, 'barrel', 'crypt', 'drip'),
  room('crossing', 'The Crossing', 1, 18, 'broken', 'church', 'hall'),
  room('pit', 'The Drowned Bell', 0, 18, 'open', 'undercroft', 'bell'),
  room('choir', 'The Choir', 1, 14, 'vault', 'church', 'hall'),
  room('reliquary', 'The Reliquary', 1, 5, 'barrel', 'chapel', 'chapel'),
  room('nave', 'The Nave', 1, 15, 'vault', 'church', 'hall'),
  room('door', 'The Great Door', 1, 6.2, 'barrel', 'church', 'hall'),
  room('screen', 'The Rood Screen', 1, 5.4, 'barrel', 'church', 'hall'),
  room('crypt_stair', 'The Crypt Stair', 0, 3.4, 'barrel', 'crypt', 'drip'),
  room('ossuary', 'The Ossuary', 0, -1.1, 'barrel', 'crypt', 'crypt'),
  room('conduit', 'The Conduit', 0, -1.7, 'barrel', 'crypt', 'water'),
  room('tombs', 'The Abbots\' Rest', 0, -1.6, 'vault', 'tombs', 'crypt'),
  room('undercroft', 'The Undercroft', 0, -4.6, 'barrel', 'undercroft', 'bell'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });
const slope = (r: string, shape: readonly Pt[], from: Pt, y0: number, to: Pt, y1: number): FloorPiece => ({ room: r, shape, y: y0, ramp: { from, to, y: y1 } });

/** The bell and everything around it. */
export const BELL = { x: 0, z: -10 } as const;
/** The well in the middle of the cloister. */
export const WELL = { x: 36, z: 34 } as const;
const WALK = -0.6, GARTH = -1.35, UPPER = 5, CRYPT = -5.5, TOMBS = -7, PIT = -9;

export const FLOORS: readonly FloorPiece[] = [
  floor('porch', rect(-8, 56, 8, 70), 0),
  floor('door', rect(-2.6, 52, 2.6, 56), 0),
  // East: parlour and cloister.
  floor('parlour', rect(8, 60, 11, 64), 0),
  floor('parlour', rect(11, 56, 26, 68), 0),
  slope('parlour', rect(19.4, 52, 23.6, 56), [21.5, 56], 0, [21.5, 52], WALK),
  floor('cloister', rect(18, 16, 54, 22), WALK), floor('cloister', rect(18, 46, 54, 52), WALK),
  floor('cloister', rect(18, 22, 24, 46), WALK), floor('cloister', rect(48, 22, 54, 46), WALK),
  floor('garth', rect(24, 22, 48, 46), GARTH, { steps: 1.2, paving: 'mud' }),
  floor('garth', rect(33.5, 20.7, 38.5, 47.3), -0.1, { steps: 1.3, base: GARTH }), floor('garth', rect(22.7, 31.5, 49.3, 36.5), -0.1, { steps: 1.3, base: GARTH }),
  floor('garth', ngon(WELL.x, WELL.z, 5, 8), 0, { steps: 1.4, base: GARTH }),
  // Refectory, and what is under it.
  slope('refectory', rect(54, 32, 58, 36), [54, 34], WALK, [58, 34], 0),
  floor('refectory', rect(58, 16, 74, 52), 0),
  floor('refectory', rect(60, 16, 72, 22.5), 0.6, { steps: 0.9, base: 0 }),
  floor('cellar_stair', rect(74, 40, 77, 44), 0),
  slope('cellar_stair', rect(77, 40, 87, 44), [77, 42], 0, [87, 42], -5),
  floor('cellar', rect(87, 30, 109, 54), -5),
  // One floor up.
  slope('day_stair', rect(47.4, 3, 52.6, 16), [50, 16], WALK, [50, 3], UPPER),
  floor('day_stair', rect(46.6, -5, 54, 3), UPPER),
  floor('day_stair', rect(43.6, -3, 46.6, 1), UPPER),
  floor('scriptorium', rect(22, -13, 43.6, 11), UPPER),
  floor('scriptorium', ngon(32.8, -7.4, 4.2, 8), UPPER + 0.5, { steps: 0.7, base: UPPER }),
  floor('night_stair', rect(20.4, -12.6, 22, -9.4), UPPER),
  floor('night_stair', rect(17.2, -13, 20.4, -9), UPPER),
  slope('night_stair', rect(17.2, -9, 20.4, 2), [18.8, -9], UPPER, [18.8, 2], 0),
  floor('night_stair', rect(17.2, 2, 20.4, 5.6), 0),
  floor('night_stair', rect(16, 2.2, 17.2, 5.4), 0),
  // The church.
  floor('crossing', rect(-16, -26, 16, 6), 0),
  floor('pit', ngon(BELL.x, BELL.z, 12.2, 8), PIT),
  floor('screen', rect(-3, 6, 3, 8), 0), floor('screen', rect(-11.2, 6, -7.8, 8), 0), floor('screen', rect(7.8, 6, 11.2, 8), 0),
  floor('nave', rect(-12, 8, 12, 52), 0),
  slope('choir', rect(-8, -29, 8, -26), [0, -26], 0, [0, -29], 0.9),
  floor('choir', rect(-8, -42, 8, -29), 0.9), floor('choir', [[-8, -42], [8, -42], [4.6, -48], [-4.6, -48]], 0.9),
  floor('choir', rect(-3.6, -46, 3.6, -39.5), 1.5, { steps: 0.9, base: 0.9 }),
  floor('reliquary', rect(-1.4, -50.4, 1.4, -48), 0.9), floor('reliquary', ngon(0, -54, 4, 8), 0.9),
  // West, and down.
  slope('crypt_stair', rect(-28, 18, -12, 22), [-13, 20], 0, [-28, 20], CRYPT),
  floor('ossuary', rect(-46, 8, -28, 32), CRYPT), floor('ossuary', rect(-52, 17, -46, 23), CRYPT),
  floor('conduit', rect(-39.2, -3, -34.8, 8), CRYPT), slope('conduit', rect(-39.2, -6, -34.8, -3), [-37, -3], CRYPT, [-37, -6], TOMBS),
  floor('tombs', rect(-50, -28, -26, -6), TOMBS), floor('tombs', rect(-45, -33, -31, -28), TOMBS),
  slope('undercroft', rect(-26, -12.5, -20, -7.5), [-26, -10], TOMBS, [-20, -10], PIT),
  floor('undercroft', rect(-20, -12.5, -16, -7.5), PIT),
  // The way in broke the west arm of the crossing: open from above.
  floor('pit', rect(-16, -12.5, -10.6, -7.5), PIT),
  // Four stones that still stand out when the water comes.
  ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([sx, sz]) => floor('pit', ngon(BELL.x + sx * 5.6, BELL.z + sz * 5.6, 2.9, 8), -7.7, { steps: 1.35, base: PIT, paving: 'plinth' })),
];

export const GATES: readonly GateDef[] = [
  { id: 'great_door', kind: 'great_door', x: 0, z: 54, yaw: 0, w: 5.2, h: 6 },
  // Shut while something is loose in the cloister.
  { id: 'parlour_gate', kind: 'portcullis', x: 21.5, z: 53.2, yaw: 0, w: 4.2, h: 4.4, open: true },
  { id: 'refectory_door', kind: 'portcullis', x: 55, z: 34, yaw: Math.PI / 2, w: 4, h: 4.4, open: true },
  { id: 'day_gate', kind: 'bars', x: 50, z: 14.8, yaw: 0, w: 5.2, h: 5 },
  { id: 'hearth', kind: 'secret', x: 75.4, z: 42, yaw: Math.PI / 2, w: 4, h: 3.4 },
  { id: 'cellar_gate', kind: 'portcullis', x: 86, z: 42, yaw: Math.PI / 2, w: 4, h: 4.2, open: true },
  { id: 'scriptorium_door', kind: 'door', x: 45.2, z: -1, yaw: Math.PI / 2, w: 4, h: 4, open: true },
  { id: 'night_door', kind: 'door', x: 21.2, z: -11, yaw: Math.PI / 2, w: 3.2, h: 3.6 },
  { id: 'rood_middle', kind: 'portcullis', x: 0, z: 7, yaw: 0, w: 6, h: 5, open: true },
  { id: 'rood_west', kind: 'portcullis', x: -9.5, z: 7, yaw: 0, w: 3.4, h: 4.6, open: true }, { id: 'rood_east', kind: 'portcullis', x: 9.5, z: 7, yaw: 0, w: 3.4, h: 4.6, open: true },
  { id: 'crypt_gate', kind: 'bars', x: -13.2, z: 20, yaw: Math.PI / 2, w: 4, h: 3.4 },
  { id: 'reliquary', kind: 'secret', x: 0, z: -49, yaw: 0, w: 2.8, h: 3.4 },
  { id: 'conduit_water', kind: 'deep', x: -37, z: -4.2, yaw: 0, w: 4.4, h: 1.2 },
  { id: 'sluice', kind: 'great_door', x: -24.6, z: -10, yaw: Math.PI / 2, w: 5, h: 3.6 },
  // Nobody dives nine metres to a bell: all round the hole while it is full.
  ...ngon(BELL.x, BELL.z, 12.2, 8).map(([ax, az], i, all): GateDef => { const [bx, bz] = all[(i + 1) % 8]!, x = (ax + bx) / 2, z = (az + bz) / 2, nx = x - BELL.x, nz = z - BELL.z; return { id: `pit_water_${i}`, kind: 'deep', x, z, yaw: Math.atan2(nx, nz), w: Math.hypot(bx - ax, bz - az) + 0.4, h: 1.2 }; }),
  { id: 'pit_water_n', kind: 'deep', x: -13.6, z: -12.6, yaw: 0, w: 5.2, h: 1.2 }, { id: 'pit_water_s', kind: 'deep', x: -13.6, z: -7.4, yaw: 0, w: 5.2, h: 1.2 },
];
export const PIT_WATER = GATES.filter((g) => g.id.startsWith('pit_water')).map((g) => g.id);

export const POOLS: readonly PoolDef[] = [
  { id: 'cloister', shapes: [rect(18, 16, 54, 52), rect(19.4, 52, 23.6, 56), rect(54, 32, 58, 36)], levels: { high: -0.2, drawn: -0.8, surge: -0.14 }, start: 'high', look: 'river' },
  { id: 'cellar', shapes: [rect(87, 30, 109, 54), rect(80, 40, 87, 44)], levels: { high: -4.55 }, start: 'high', look: 'wine' },
  { id: 'crypt', shapes: [rect(-39.2, -6, -34.8, 8), rect(-50, -28, -26, -6), rect(-45, -33, -31, -28), rect(-26, -12.5, -23, -7.5)], levels: { high: -5.36, low: -6.82 }, start: 'high', look: 'dark' },
  { id: 'bell', shapes: [ngon(BELL.x, BELL.z, 12.2, 8), rect(-24.4, -12.5, -10.6, -7.5)], levels: { high: -1.1, low: -8.78, flood: -7.95 }, start: 'high', look: 'bell' },
  // The crossing stands a finger deep in water where the floor has sunk. For looks.
  { id: 'nave', shapes: [rect(-12, 8, 12, 52), rect(-16, -26, 16, 6)], levels: { film: 0.015 }, start: 'film', look: 'film' },
];

export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'porch', name: 'The Porch', x: 0, z: 66.2, yaw: Math.PI },
  // By the well, where she lay: the walk about it belongs to those who go round.
  { id: 'cloister', name: 'The Cloister', x: 41, z: 34, yaw: 2.7 },
  { id: 'crossing', name: 'The Night Stair', x: 18.8, z: 3.8, yaw: -Math.PI / 2 },
  { id: 'crypt', name: 'The Ossuary', x: -29, z: 20, yaw: -Math.PI / 2 },
];

export const MARKS: DungeonDef['marks'] = {
  spawn_nw: { x: 28, z: 26 }, spawn_ne: { x: 44, z: 26 }, spawn_sw: { x: 28, z: 42 }, spawn_se: { x: 44, z: 42 },
  // The scriptorium. The arms turn about the lectern, opposite each other.
  arm_0: { x: 32.8, z: -1, yaw: Math.PI / 2 }, arm_1: { x: 32.8, z: -1, yaw: -Math.PI / 2 },
  lectern: { x: 32.8, z: -7.4, yaw: 0 }, desk_w: { x: 25.5, z: 2 }, desk_e: { x: 40, z: 2 }, desk_s: { x: 32.8, z: 8 }, desk_n: { x: 26, z: -9 },
  // The nave: where the procession comes from (seven lanes of it), and the choir stalls along the walls.
  lane_1: { x: -10, z: 9.6, yaw: 0 }, lane_2: { x: -6, z: 9.6, yaw: 0 }, lane_3: { x: -2, z: 9.6, yaw: 0 }, lane_4: { x: 2, z: 9.6, yaw: 0 }, lane_5: { x: 6, z: 9.6, yaw: 0 }, lane_6: { x: 10, z: 9.6, yaw: 0 },
  end_1: { x: -10, z: 51, yaw: 0 }, end_2: { x: -6, z: 51, yaw: 0 }, end_3: { x: -2, z: 51, yaw: 0 }, end_4: { x: 2, z: 51, yaw: 0 }, end_5: { x: 6, z: 51, yaw: 0 }, end_6: { x: 10, z: 51, yaw: 0 },
  stall_1: { x: -9.6, z: 18 }, stall_2: { x: 9.6, z: 18 }, stall_3: { x: -9.6, z: 34 }, stall_4: { x: 9.6, z: 34 }, stall_5: { x: 0, z: 44 }, pulpit: { x: 0, z: 14, yaw: 0 },
  // The cellar: racks to run into, and the runs the barrels take.
  rack_1: { x: 92, z: 33 }, rack_2: { x: 104, z: 33 }, rack_3: { x: 92, z: 51 }, rack_4: { x: 104, z: 51 },
  roll_1: { x: 88.5, z: 35 }, roll_2: { x: 88.5, z: 39 }, roll_3: { x: 88.5, z: 45 }, roll_4: { x: 88.5, z: 49 }, stop_1: { x: 107.5, z: 35 }, stop_2: { x: 107.5, z: 39 }, stop_3: { x: 107.5, z: 45 }, stop_4: { x: 107.5, z: 49 },
  // Under the bell.
  bell: { x: BELL.x, z: BELL.z, yaw: 0 }, stone_ne: { x: 5.6, z: -15.6 }, stone_nw: { x: -5.6, z: -15.6 }, stone_se: { x: 5.6, z: -4.4 }, stone_sw: { x: -5.6, z: -4.4 },
  pit_n: { x: 0, z: -19 }, pit_e: { x: 9, z: -10 }, pit_s: { x: 0, z: -1 }, pit_w: { x: -9, z: -10 },
};
