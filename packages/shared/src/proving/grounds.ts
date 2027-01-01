import { WALL, type Collider } from '../world.ts';
import type { ZoneDef } from '../zones.ts';

/**
 * The two grounds of the Proving Ground: the pit, where people fight each other, and the field, for bosses and for somebody
 * alone. Plain numbers: server, page and bots build the same place out of them. x runs from the west gate to the east gate, -z is north.
 */
export type GroundId = 'pit' | 'field';
export type Side = 0 | 1;
export interface Spot { readonly x: number; readonly z: number; readonly yaw: number }
interface At { readonly x: number; readonly z: number }

/** What is higher than this hides whoever stands behind it (see lineOfSightBlocked). */
export const HIDES_M = 1.6;
const box = (x: number, z: number, hx: number, hz: number, yaw: number, h: number, tag: string): Collider => ({ k: 'box', x, z, hx, hz, yaw, h, tag });
const round = (x: number, z: number, r: number, h: number, tag: string): Collider => ({ k: 'circle', x, z, r, h, tag });
const smooth = (t: number): number => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };

/** Half as thick as a wall is. Nobody is fast enough to get through that in one step. */
const THICK = 0.6;
/** One length of wall. It goes a little over both ends, so that there is no gap at a corner. */
function wall(a: At, b: At, h: number, tag: string): Collider {
  const dx = b.x - a.x, dz = b.z - a.z;
  return box((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(dx, dz) / 2 + THICK * 0.8, THICK, Math.atan2(-dz, dx), h, tag);
}
const walls = (line: readonly At[], h: number, tag: string): Collider[] => line.slice(1).map((b, i) => wall(line[i]!, b, h, tag));

// ── The pit ──
const WALL_H = 5;
/** Its rim. The two lines leave a gap in the west and one in the east: the gates. */
export const PIT_NORTH: readonly At[] = [{ x: -30, z: -6 }, { x: -24, z: -17 }, { x: -9, z: -22 }, { x: 13, z: -21 }, { x: 26, z: -14 }, { x: 30, z: -3 }];
export const PIT_SOUTH: readonly At[] = [{ x: -30, z: 2 }, { x: -27, z: 12 }, { x: -14, z: 20 }, { x: 8, z: 22 }, { x: 23, z: 15 }, { x: 30, z: 5 }];
/** Where a side waits: a room behind each gate. */
const WEST_ROOM: readonly At[] = [PIT_NORTH[0]!, { x: -38, z: -6 }, { x: -38, z: 2 }, PIT_SOUTH[0]!];
const EAST_ROOM: readonly At[] = [PIT_NORTH.at(-1)!, { x: 38, z: -3 }, { x: 38, z: 5 }, PIT_SOUTH.at(-1)!];
/** Shut while people wait and while it counts down; taken out of the way when the fight begins. */
export const PIT_GATES: readonly [Collider, Collider] = [wall(PIT_NORTH[0]!, PIT_SOUTH[0]!, WALL_H, 'proving_gate'), wall(PIT_NORTH.at(-1)!, PIT_SOUTH.at(-1)!, WALL_H, 'proving_gate')];

/** The deck in the north stands against the wall, so nobody runs round it. Higher than a jump. */
export const DECK = { h: 2.6, west: -8, east: 7, south: -12, /** How long the two ramps are, and how far south each of them reaches. */ westRamp: 8, eastRamp: 10, westSouth: -13.2, eastSouth: -12.6 } as const;
/** The lane in the south goes down and comes up again. Deep enough to hide whoever keeps to its side, and low enough to jump out of anywhere. */
export const LANE = { deep: 2, half: 2.7, ramp: 6, line: [{ x: -16, z: 8.5 }, { x: -3, z: 12 }, { x: 15, z: 9 }] } as const;

const laneLength = LANE.line.slice(1).reduce((s, b, i) => s + Math.hypot(b.x - LANE.line[i]!.x, b.z - LANE.line[i]!.z), 0);
/** How deep the lane is at this place: 0 beside it. */
function laneAt(x: number, z: number): number {
  let before = 0, best = Infinity, along = 0;
  for (let i = 1; i < LANE.line.length; i++) {
    const a = LANE.line[i - 1]!, b = LANE.line[i]!, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), t = ((x - a.x) * dx + (z - a.z) * dz) / (l * l), k = Math.max(0, Math.min(1, t)), d = Math.hypot(x - a.x - dx * k, z - a.z - dz * k);
    if (d < best) { best = d; along = before + t * l; }
    before += l;
  }
  if (best >= LANE.half || along <= 0 || along >= laneLength) return 0;
  return LANE.deep * smooth(Math.min(along, laneLength - along) / LANE.ramp);
}
function pitHeight(x: number, z: number): number {
  if (z < DECK.south && x >= DECK.west && x <= DECK.east) return DECK.h;
  if (x < DECK.west && x > DECK.west - DECK.westRamp && z < DECK.westSouth) return DECK.h * (1 - (DECK.west - x) / DECK.westRamp);
  if (x > DECK.east && x < DECK.east + DECK.eastRamp && z < DECK.eastSouth) return DECK.h * (1 - (x - DECK.east) / DECK.eastRamp);
  return z > 4 ? -laneAt(x, z) : 0;
}

/** What one steps behind. All of it small enough that whoever is after somebody with a blade still reaches him over the corner. */
export const PIT_COVER: readonly Collider[] = [
  box(-18.5, -1.7, 2.4, 1, 1.35, 3.4, 'proving_block'),
  box(18.5, 0.5, 2.3, 1.1, 1.75, 3, 'proving_block'),
  round(-1.2, -3.6, 1.15, 4.4, 'proving_pillar'),
  round(-9.5, 2.6, 0.8, 4, 'proving_pillar'),
  round(8.4, 2.9, 0.95, 4, 'proving_pillar'),
  box(-19.5, 11.8, 1.5, 0.7, -0.6, 2.4, 'proving_slab'),
  box(19.2, 10.2, 1.7, 0.6, 0.75, 2.6, 'proving_slab'),
  round(-0.6, -16.4, 0.7, 3, 'proving_pillar'),
];

/** Wedges of two, three and five: whoever is in front goes out first, and nobody stands in anybody. */
const RANKS: readonly (readonly [back: number, aside: number])[] = [[0, 0], [1.4, -1.8], [1.4, 1.8], [3.2, -0.9], [3.2, 0.9]];
const PIT_STARTS: readonly [readonly Spot[], readonly Spot[]] = [
  RANKS.map(([b, a]) => ({ x: -32.2 - b, z: -2 + a, yaw: Math.PI / 2 })),
  RANKS.map(([b, a]) => ({ x: 32.2 + b, z: 1 + a, yaw: -Math.PI / 2 })),
];

/** Nobody and nothing lives there. */
const bare = { spawns: [], climb: WALL, cliff: WALL, closePacks: true as const };

export const PIT: ZoneDef = {
  ...bare,
  id: 'proving_pit',
  name: 'The Pit',
  bounds: { minX: -39, maxX: 39, minZ: -23, maxZ: 23 },
  colliders: [...walls(PIT_NORTH, WALL_H, 'proving_wall'), ...walls(PIT_SOUTH, WALL_H, 'proving_wall'), ...walls(WEST_ROOM, WALL_H, 'proving_wall'), ...walls(EAST_ROOM, WALL_H, 'proving_wall'), ...PIT_COVER, ...PIT_GATES],
  spawn: { ...PIT_STARTS[0][0]! },
  height: pitHeight,
};

// ── The field ──
export const FIELD_RIM: readonly At[] = [
  { x: -60, z: -12 }, { x: -52, z: -35 }, { x: -24, z: -45 }, { x: 19, z: -43 }, { x: 47, z: -36 }, { x: 60, z: -9 },
  { x: 58, z: 20 }, { x: 41, z: 39 }, { x: 6, z: 45 }, { x: -33, z: 42 }, { x: -55, z: 26 }, { x: -60, z: -12 },
];
/** Only for the eye: they hide nobody, and one steps over them. */
const FIELD_LOW: readonly Collider[] = [box(-45, 24, 3, 0.5, -0.7, 0.9, 'low_wall'), box(44, -28, 2.2, 0.5, -0.5, 0.9, 'low_wall')];
/** Where a boss stands, and whatever somebody alone has asked for. */
export const BOSS_SPOT: Spot = { x: 2, z: -14, yaw: 0 };
/** Five rows of five, out of reach of whoever stands there. */
const FIELD_STARTS: readonly Spot[] = Array.from({ length: 25 }, (_, i) => ({ x: [0, -2.4, 2.4, -4.8, 4.8][i % 5]! + 1 + (Math.floor(i / 5) % 2) * 0.8, z: 22 + Math.floor(i / 5) * 2.4, yaw: Math.PI }));

export const FIELD: ZoneDef = {
  ...bare,
  id: 'proving_field',
  name: 'The Field',
  bounds: { minX: -61, maxX: 61, minZ: -46, maxZ: 46 },
  colliders: [...walls(FIELD_RIM, WALL_H, 'proving_wall'), ...FIELD_LOW],
  spawn: { ...FIELD_STARTS[0]! },
  height: () => 0,
};

export const GROUNDS: Readonly<Record<GroundId, ZoneDef>> = { pit: PIT, field: FIELD };
/** So many find room there on one side. */
export const ROOM_FOR: Readonly<Record<GroundId, number>> = { pit: PIT_STARTS[0].length, field: FIELD_STARTS.length };
/** Where the n-th of a side stands when it begins. On the field there is one side only. */
export function startOf(ground: GroundId, side: Side, n: number): Spot {
  const list = ground === 'pit' ? PIT_STARTS[side] : FIELD_STARTS;
  return list[n % list.length]!;
}
