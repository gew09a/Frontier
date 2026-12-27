import { rect } from '../ground.ts';
import type { CheckpointDef, DungeonDef, FloorPiece, GateDef, PoolDef, Pt, RoomDef } from '../types.ts';

/**
 * A harbour inside the cliff. In by a crack, out on a gallery, and below it the ships lie moored side by side in the dark: over their decks,
 * down one hold and out of the next, into the dock at the bottom, and up again with the tide. No floor lies above another.
 */
const room = (id: string, name: string, storey: number, top: number, roof: RoomDef['roof'], style: string, sound: string): RoomDef => ({ id, name, storey, top, roof, style, sound });

export const CLIFF = 0, DECK = -4, HOLD = -9, DOCK = -12, FLOAT = -6, LASHED = -9;

export const ROOMS: readonly RoomDef[] = [
  room('crack', 'The Crack', 1, 6.5, 'broken', 'wreck_rock', 'drip'),
  room('crack_way', 'Mind Your Head', 1, 3.2, 'barrel', 'wreck_rock', 'drip'),
  room('gallery', 'The Blanket Gallery', 1, 6.4, 'vault', 'wreck_rock', 'hall'),
  room('gangway', 'The Long Gangway', 1, 4.4, 'timber', 'wreck_rock', 'water'),
  room('halcyon', 'The Halcyon', 1, 5.6, 'vault', 'wreck_deck', 'water'),
  room('plank', 'A Plank', 1, 0.4, 'timber', 'wreck_deck', 'water'),
  room('constant', 'Where the Constant Heart Was', 1, 6.4, 'vault', 'wreck_deck', 'water'),
  room('companion', 'Below', 0, 0.2, 'barrel', 'wreck_hold', 'drip'),
  room('hold', 'Take Her Apart', 0, -3.2, 'timber', 'wreck_hold', 'hall'),
  room('own_things', 'What They Came With', 0, -4.6, 'timber', 'wreck_hold', 'paper'),
  room('hold_way', 'Out of Her Side', 0, -5.2, 'barrel', 'wreck_hold', 'drip'),
  room('capstan', 'Round the Capstan', 0, -1.4, 'timber', 'wreck_hold', 'hall'),
  room('pay_way', 'Queue Here', 0, -5.2, 'barrel', 'wreck_hold', 'drip'),
  room('pay_office', 'The Pay Office', 0, -3.4, 'timber', 'wreck_pay', 'paper'),
  room('tide_way', 'Tide Stair', 0, -5, 'barrel', 'wreck_dock', 'drip'),
  room('cable', 'The Cable Tier', 0, -5.6, 'timber', 'wreck_dock', 'water'),
  room('dock_way', 'The Sill', 0, -7.6, 'barrel', 'wreck_dock', 'water'),
  room('dock', 'The Dock', 0, 0, 'vault', 'wreck_dock', 'water'),
  room('float_way', 'What the Tide Reached', 1, -1.6, 'barrel', 'wreck_dock', 'water'),
  room('tar', 'The Tar Walk', 1, 1.6, 'timber', 'wreck_deck', 'hall'),
  room('row_way', 'Quietly Here', 1, -2, 'barrel', 'wreck_deck', 'drip'),
  room('row', 'The Ladies', 1, 2.4, 'vault', 'wreck_rock', 'chapel'),
  room('last_way', 'The Last Plank', 1, -1.8, 'barrel', 'wreck_deck', 'water'),
  room('lashed', 'Three Ships Lashed', 1, 4, 'vault', 'wreck_deck', 'water'),
];

const floor = (r: string, shape: readonly Pt[], y: number, more: Partial<FloorPiece> = {}): FloorPiece => ({ room: r, shape, y, ...more });
const slope = (r: string, shape: readonly Pt[], from: Pt, y0: number, to: Pt, y1: number): FloorPiece => ({ room: r, shape, y: y0, ramp: { from, to, y: y1 } });
/** Hatches that stand out of the water on the last three decks. Nothing else there stays dry. */
const hatch = (x: number, z: number): FloorPiece => floor('lashed', [[x - 2.6, z - 1.7], [x + 2.4, z - 2], [x + 2.8, z + 1.8], [x - 2.4, z + 2]], LASHED + 0.72, { steps: 0.9, base: LASHED });

export const DOCK_FLOOR: readonly Pt[] = [[-86, -82], [-60, -82], [-55, -76], [-55, -60], [-60, -54], [-84, -54], [-89, -60], [-89, -76]];
export const LASHED_FLOOR: readonly Pt[] = [[29, -60], [29, -76], [36, -84], [60, -83], [67, -76], [66, -60], [59, -52], [37, -53]];
export const HATCHES: readonly Pt[] = [[38, -61], [57, -62], [39.4, -76], [56, -76.4], [48, -56.6]];

export const FLOORS: readonly FloorPiece[] = [
  floor('crack', [[-3, 64], [3.4, 64], [4.8, 71], [2.2, 78], [-2.8, 77.6], [-4.6, 70]], CLIFF),
  floor('crack_way', rect(-2.2, 58, 2.2, 64), CLIFF),
  floor('gallery', [[-12, 43], [12, 43], [15, 49], [11, 58], [-10, 58], [-14, 51]], CLIFF),
  floor('gangway', rect(-2.2, 40, 2.2, 43), CLIFF),
  slope('gangway', rect(-2.2, 28, 2.2, 40), [0, 40], CLIFF, [0, 28], DECK),
  floor('halcyon', [[-14, 28], [9, 28], [18, 21], [10, 13], [-13, 13], [-16, 20.4]], DECK),
  floor('plank', rect(-2.2, 8, 2.2, 13), DECK),
  floor('constant', [[-13, -14], [13, -14], [17, -4], [13, 8], [-13, 8], [-16, -3]], DECK),
  floor('companion', rect(-2.2, -17, 2.2, -14), DECK),
  slope('companion', rect(-2.2, -29, 2.2, -17), [0, -17], DECK, [0, -29], HOLD),
  floor('hold', [[-12, -52], [12, -52], [16, -46], [16, -35], [12, -29], [-12, -29], [-16, -34], [-16, -46]], HOLD),
  floor('own_things', rect(16, -43, 19, -38.8), HOLD),
  floor('own_things', [[19, -47], [26, -46], [27.4, -38], [25, -35.4], [19, -36]], HOLD),
  floor('hold_way', rect(-22, -42.2, -16, -37.8), HOLD),
  floor('capstan', [[-44, -51], [-26, -50], [-22, -46], [-22, -34], [-26, -28], [-44, -28], [-48, -34], [-48, -45]], HOLD),
  floor('pay_way', rect(-37.2, -28, -32.8, -22), HOLD),
  floor('pay_office', [[-46, -22], [-25, -22], [-21, -13], [-25, -3], [-44, -4], [-48, -12]], HOLD),
  floor('tide_way', rect(-51, -42.2, -48, -37.8), HOLD),
  slope('tide_way', rect(-61, -42.2, -51, -37.8), [-51, -40], HOLD, [-61, -40], DOCK),
  floor('cable', [[-79, -48], [-65, -48], [-61, -44], [-61, -34], [-66, -29], [-78, -30], [-83, -35], [-82, -44]], DOCK),
  floor('dock_way', rect(-74.2, -54, -69.8, -48), DOCK),
  floor('dock', DOCK_FLOOR, DOCK),
  floor('float_way', rect(-55, -70.2, -52, -65.8), DOCK),
  slope('float_way', rect(-52, -70.2, -40, -65.8), [-52, -68], DOCK, [-40, -68], FLOAT),
  floor('tar', [[-40, -76], [-35, -81], [-19, -80], [-14, -75], [-14, -62], [-19, -57], [-36, -58], [-40, -62]], FLOAT),
  floor('row_way', rect(-14, -70.2, -8, -65.8), FLOAT),
  floor('row', [[-8, -62], [-8, -75], [-4, -80], [13, -81], [18, -75], [18, -62], [14, -57], [-4, -58]], FLOAT),
  floor('last_way', rect(18, -70.2, 21, -65.8), FLOAT),
  slope('last_way', rect(21, -70.2, 29, -65.8), [21, -68], FLOAT, [29, -68], LASHED),
  floor('lashed', LASHED_FLOOR, LASHED),
  ...HATCHES.map(([x, z]) => hatch(x, z)),
];

const Q = Math.PI / 2;
export const GATES: readonly GateDef[] = [
  { id: 'rail_gate', kind: 'portcullis', x: 0, z: 10.4, yaw: 0, w: 4.4, h: 3.2, open: true },
  { id: 'hatch_door', kind: 'door', x: 0, z: -15.4, yaw: 0, w: 4.4, h: 3.2 },
  { id: 'her_side', kind: 'rubble', x: 17.3, z: -40.9, yaw: Q, w: 4.2, h: 3.4 },
  { id: 'press_gate', kind: 'portcullis', x: -20.4, z: -40, yaw: Q, w: 4.4, h: 3.4, open: true },
  { id: 'shutters', kind: 'portcullis', x: -35, z: -26.9, yaw: 0, w: 4.4, h: 3.2 },
  { id: 'tide_door', kind: 'door', x: -49.4, z: -40, yaw: Q, w: 4.4, h: 3.4 },
  { id: 'sill_gate', kind: 'portcullis', x: -72, z: -50, yaw: 0, w: 4.4, h: 3.4, open: true },
  { id: 'float_gate', kind: 'deep', x: -53.6, z: -68, yaw: Q, w: 4.4, h: 3 },
  { id: 'last_gate', kind: 'great_door', x: 19.6, z: -68, yaw: Q, w: 4.4, h: 3.4, open: true },
];

export const POOLS: readonly PoolDef[] = [
  { id: 'cable', shapes: [[[-79, -48], [-65, -48], [-61, -44], [-61, -34], [-66, -29], [-78, -30], [-83, -35], [-82, -44]], rect(-74.2, -54, -69.8, -48)], levels: { low: DOCK + 0.1 }, start: 'low', look: 'river' },
  // Half a tide while she is at home. The whole of it when she is not.
  { id: 'dock', shapes: [DOCK_FLOOR], levels: { low: DOCK + 0.1, half: DOCK + 0.5, high: DOCK + 0.75 }, start: 'low', look: 'river' },
  { id: 'sea', shapes: [LASHED_FLOOR], levels: { low: LASHED + 0.06, warn: LASHED + 0.22, flood: LASHED + 0.6 }, start: 'low', look: 'bell' },
];

export const CHECKPOINTS: readonly CheckpointDef[] = [
  { id: 'crack', name: 'The Crack', x: 0, z: 75.4, yaw: Math.PI },
  { id: 'hold', name: 'Take Her Apart', x: 0, z: -31.4, yaw: Math.PI },
  { id: 'cable', name: 'The Cable Tier', x: -62, z: -40, yaw: -Q },
  { id: 'tar', name: 'The Tar Walk', x: -37.8, z: -68, yaw: Q },
];

const at = (x: number, z: number, yaw?: number): { x: number; z: number; yaw?: number } => ({ x, z, ...(yaw === undefined ? {} : { yaw }) });
/** Five lanes the loose guns run down, from either rail. */
const LANES = Object.fromEntries([0, 1, 2, 3, 4].flatMap((i) => { const z = -11.6 + i * 4.3; return [[`gun_w${i}`, at(-12.6, z, Q)], [`gun_e${i}`, at(13, z, -Q)]]; }));

export const MARKS: DungeonDef['marks'] = {
  ...LANES, rail_w: at(-13, -3), rail_e: at(14, -3), stem: at(0, -9),
  bars: at(-35, -43.4, 0), cap_n: at(-35, -42.4), cap_e: at(-32.6, -40), cap_s: at(-35, -37.6), cap_w: at(-37.4, -40), gang_n: at(-35, -47.6), gang_e: at(-25, -39), gang_s: at(-36, -31), gang_w: at(-45.6, -36),
  box: at(-34, -11.6, 0), clerk_w: at(-44.6, -13), clerk_e: at(-24.4, -13), clerk_n: at(-35, -5.6),
  ring_bolt: at(-72, -68, 0.4), gate_n: at(-72.6, -80.4), gate_w: at(-87.4, -68), gate_e: at(-57, -78.2), gate_s: at(-86.4, -57.6),
  wheel: at(48, -68, 0), ...Object.fromEntries([0, 1, 2].map((i) => [`spoke_${i}`, at(48, -68, 0.4 + (i * Math.PI * 2) / 3)])),
  ...Object.fromEntries(HATCHES.map(([x, z], i) => [`hatch_${i}`, at(x, z)])),
  over_n: at(48, -80), over_s: at(48, -55.4), over_w: at(32, -68), over_e: at(64, -68),
};

/** The middle of her last deck turns with the wheel: at its edge 2.29 m/s, which is not quite half a turn in ten seconds, as the spokes. The hatches lie outside. */
export const TURNS: NonNullable<DungeonDef['turns']> = [{ id: 'last_deck', x: 48, z: -68, from: 1.6, to: 7.6, mps: 2.29, look: 'boards' }];
