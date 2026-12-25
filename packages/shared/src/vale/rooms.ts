import { cos, sin } from '../exact.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import type { Collider } from '../world.ts';

/**
 * Houses one can walk into. The layout still says only that a cottage stands there; what is solid about it is written
 * here, and the client draws the same rooms (render/env/kit/vale/rooms.ts). Metres from the middle of the house, front +z.
 */
type Slab = readonly [x: number, z: number, hx: number, hz: number, /** Left out: a wall. */ h?: number];
export interface Room {
  /** Floor: from where to where. The second rectangle, if there is one, is an alcove. */
  floor: readonly (readonly [x0: number, x1: number, z0: number, z1: number])[];
  /** Where one comes in: middle and width, through the front. */
  door: readonly [x: number, w: number];
  walls: readonly Slab[];
  /** Tables, beds, the hearth. */
  things: readonly Slab[];
  /** One can step over it or push past it, but nobody stands about in it: a stool, a ladder, the step before an altar. */
  low?: readonly Slab[];
  /** Stools and benches somebody can sit on, and what he sits at. */
  seats?: readonly (readonly [x: number, z: number, toX: number, toZ: number])[];
  /** Where it is warm. */
  fire?: readonly [x: number, z: number];
  /** Where the model has its origin, if not in the middle (kit/structures.ts). */
  core?: readonly [x: number, z: number];
  /** How high the camera may go. */
  top: number;
}
/** Four walls and a gap for the door. */
function box(hx: number, hz: number, z: number, door: readonly [number, number], thick = 0.16): Slab[] {
  const l = door[0] - door[1] / 2, r = door[0] + door[1] / 2, x = hx - thick, front = z + hz - thick;
  return [[0, z - hz + thick, hx, thick], [-x, z, thick, hz], [x, z, thick, hz], [(-hx + l) / 2, front, (l + hx) / 2, thick], [(r + hx) / 2, front, (hx - r) / 2, thick]];
}
/** Stools, and the table they were drawn up to. */
const sit = (x: number, z: number, ...at: readonly (readonly [number, number])[]): Pick<Room, 'low' | 'seats'> => ({ low: at.map(([a, b]) => [a, b, 0.21, 0.21]), seats: at.map(([a, b]) => [a, b, x, z]) });
const cottage = (v: number): Room => { const m = v === 1 ? -1 : 1, door = [v === 1 ? 1.4 : -1.3, 1.5] as const; return { floor: [[-2.75, 2.75, -2.25, 2.25]], door, walls: box(3, 2.5, 0, door), things: [[0, 0, 0.42, 0.42, 0.85], [m * 2.35, -0.9, 0.5, 0.75, 2.6], [-m * 2.05, -1.5, 0.62, 0.9, 0.7], [m * 2.35, 1.4, 0.35, 0.6, 1.4]], ...sit(0, 0, [-0.72, 0.3], [0.42, 0.68]), fire: [m * 2.35, -0.9], top: 4.4 }; };
const barn: Room = {
  floor: [[-4.55, 4.55, -6.1, 6.1]], door: [0, 3.5], walls: box(4.8, 6.35, 0, [0, 3.5], 0.18), top: 7.2,
  things: [[0, 0, 0.16, 0.16, 6], [-3.4, -1.6, 1.2, 0.1, 1.3], [-3.4, 1.4, 1.2, 0.1, 1.3], [-3.4, 4.4, 1.2, 0.1, 1.3], [3.3, -4.6, 1.3, 1.4, 1.5], [3.5, 1.2, 0.95, 1.7, 1.4], [-3.2, -4.9, 1.2, 0.9, 1.5], [0, -2.9, 0.16, 0.16, 6],
    // Troughs along the stalls, a heap of sacks beside the door, kegs in the back.
    [-4.2, -0.1, 0.27, 1.15, 0.8], [-4.2, 2.9, 0.27, 1.15, 0.8], [3.6, 5.0, 0.95, 0.72, 1.2], [1.28, -5.42, 0.66, 0.32, 1]],
  low: [[1.7, -2.4, 0.3, 0.35], [3.5, 3.7, 0.65, 0.75]],
};
const inn: Room = {
  floor: [[-5.85, 5.75, -4.1, 2.0], [-5.85, -1.6, 2.0, 3.95]], door: [1.5, 1.9], fire: [-5.35, -1.8], top: 4.4,
  walls: [[0, -4.25, 6.1, 0.16], [-6, 0, 0.16, 4.3], [5.94, -1.05, 0.16, 3.3], [-3.7, 4.12, 2.35, 0.16], [-1.42, 3.1, 0.16, 1.1], [-0.43, 2.12, 0.98, 0.16], [4.27, 2.12, 1.82, 0.16]],
  things: [[0, 0, 0.17, 0.17, 4.4], [3.5, -1.75, 1.75, 0.36, 1.15], [1.95, -2.9, 0.3, 0.8, 1.15], [-5.35, -1.8, 0.55, 1.25, 4.2], [-3.75, 2.55, 1.35, 0.4, 0.85], [-2.7, -1.2, 0.62, 0.62, 0.85], [4.5, 0.75, 0.62, 0.62, 0.85], [-1.7, -3.7, 1.7, 0.42, 2.4],
    // The porch: three posts, a bench, two barrels.
    [-0.7, 4, 0.13, 0.13, 2.7], [2.9, 4, 0.13, 0.13, 2.7], [5.7, 4, 0.13, 0.13, 2.7], [4.4, 3.55, 1.1, 0.24, 0.65],
    // What she pours from, behind the bar; and two kegs that have not made it there yet.
    [4.0, -3.72, 1.62, 0.36, 2.9], [1.05, -3.67, 0.3, 0.3, 0.95], [5.4, -0.6, 0.28, 0.28, 0.9]],
  low: [[-3.75, 1.92, 1.25, 0.15], [-3.75, 3.2, 1.25, 0.15], [5.42, 1.0, 0.15, 0.75], ...([[-3.6, -0.75], [-1.85, -0.75], [-2.6, -2.15], [3.7, 0.55], [4.75, -0.12], [2.7, -0.95], [3.55, -0.92], [4.4, -0.96]] as const).map(([x, z]): Slab => [x, z, 0.21, 0.21])],
  // Along the bar, round the small tables, and at the long one, where one has to know somebody.
  seats: [[-3.6, -0.75, -2.7, -1.2], [3.55, -0.92, 3.55, -1.75], [3.7, 0.55, 4.5, 0.75], [-4.5, 1.92, -4.5, 2.55], [-3.7, 3.2, -3.7, 2.55], [-1.85, -0.75, -2.7, -1.2], [4.75, -0.12, 4.5, 0.75], [-2.9, 1.92, -2.9, 2.55], [2.7, -0.95, 2.7, -1.75], [-2.6, -2.15, -2.7, -1.2], [-4.6, 3.2, -4.6, 2.55], [4.4, -0.96, 4.4, -1.75]],
};
/** At twice the size: it stands on Goldmeadow's hill, and everything in it is half as large here as it is there. */
const mill: Room = {
  floor: [[-1.75, 1.75, -1.75, 1.75]], door: [0, 0.95], top: 3.1,
  walls: Array.from({ length: 12 }, (_, i) => i).filter((i) => i !== 0).map((i): Slab => { const a = (i / 12) * Math.PI * 2; return [sin(a) * 2.18, cos(a) * 2.18, 0.34, 0.34]; }).concat([[-0.75, 2.06, 0.26, 0.2], [0.75, 2.06, 0.26, 0.2]]),
  things: [[0, 0, 0.62, 0.62, 0.7], [-1.35, 0.55, 0.3, 0.3, 0.6], [1.2, -0.95, 0.4, 0.4, 0.6]],
};
/** The hall of Thornkeep: no roof, a door, and a gallery (decks.ts) whose side one cannot walk through. */
const hall: Room = {
  floor: [[-11.4, 11.4, -6.4, 6.4]], door: [3, 3], top: 40,
  walls: [[0, -7, 12.4, 0.6], [-12, 0, 0.6, 7], [12, 0, 0.6, 7], [-5.3, 7, 6.8, 0.6], [8.3, 7, 3.8, 0.6], [-12, -7, 1.9, 1.9], [12, -7, 1.9, 1.9], [-12, 7, 1.9, 1.9], [12, 7, 1.9, 1.9]],
  things: [[0.2, 0, 0.6, 0.9, 1], [3.4, 0, 2.2, 0.9, 1], [-2.4, 0, 0.9, 0.9, 1], [-4.1, 0, 0.5, 0.5, 2], [-4, -3.2, 0.5, 0.5, 6], [1.2, -3.2, 0.5, 0.5, 3], [6.4, -3.2, 0.5, 0.5, 5], [6.4, 2.6, 0.5, 0.5, 1.4], [9.6, 0.8, 1.6, 0.5, 0.9]],
};
const lodge: Room = { fire: [2.4, -1.86], floor: [[-3.25, 3.25, -2.25, 2.25]], door: [-0.9, 1.5], walls: box(3.8, 2.75, 0, [-0.9, 1.5], 0.22), top: 4.4, things: [[0, 0, 0.48, 0.48, 0.85], [2.4, -1.86, 0.85, 0.4, 4], [-2.55, -1.35, 0.66, 0.92, 1.7], [3, 1.4, 0.26, 0.7, 1]], ...sit(0, 0, [0.7, 0.5], [-0.72, -0.2]) };
/** What the doors in the barrows open on. */
const crypt: Room = { floor: [[-2.05, 2.05, -2.65, 2.65]], door: [0, 1.8], walls: [...box(2.5, 3.1, 0, [0, 1.8], 0.22), [-1.36, 3.12, 0.3, 0.3], [1.36, 3.12, 0.3, 0.3]], top: 3.0, things: [[0.05, 0, 0.55, 1.12, 0.95]] };
/** Nave, and the foot of the tower one comes in through. */
const chapel: Room = {
  floor: [[-2.45, 2.45, -4.4, 1.5], [-1.4, 1.4, 1.5, 4.5]], door: [0, 1.9], top: 4.6,
  walls: [[0, -4.65, 2.8, 0.16], [-2.65, -1.6, 0.16, 3.2], [2.65, -1.6, 0.16, 3.2], [-2.05, 1.5, 0.76, 0.16], [2.05, 1.5, 0.76, 0.16], [-1.62, 3.1, 0.18, 1.7], [1.62, 3.1, 0.18, 1.7], [-1.38, 4.64, 0.43, 0.17], [1.38, 4.64, 0.43, 0.17]],
  core: [-1.55, -0.8], things: [[-1.55, -0.8, 0.75, 0.24, 0.9], [0, -3.75, 0.95, 0.43, 1.2], [-1.55, -1.9, 0.75, 0.24, 0.9], [-1.55, 0.3, 0.75, 0.24, 0.9], [1.55, -1.9, 0.75, 0.24, 0.9], [1.6, -0.9, 0.75, 0.3, 0.9], [1.55, 0.3, 0.75, 0.24, 0.9]],
  // The step before the altar, and what has come down of the roof.
  low: [[0, -3.6, 1.5, 0.85], [1.6, -3.4, 0.8, 0.95]],
};
/** Benches in one, beds in the other; the fire is where it always was. */
const long = (v: number): Room => ({
  fire: [0, 0],
  floor: [[-5.05, 5.05, -2.65, 2.65]], door: [0, 2.0], walls: box(5.4, 3, 0, [0, 2.0]), top: 4.8,
  things: [[0, 0, 1.35, 0.55, 0.45], ...(v ? [[0, -2.1, 5, 0.48, 2], [-3.6, 1.7, 0.95, 0.4, 0.85], [4.4, 1.6, 0.45, 0.3, 0.8]] : [[-3.3, -1.6, 1.3, 0.42, 0.85], [3.3, -1.6, 1.3, 0.42, 0.85], [3.3, 1.75, 1.2, 0.4, 0.85], [-4.6, 1.4, 0.35, 0.8, 1.7]]) as Slab[]],
  low: (v ? [[-3.6, 1.1, 0.85, 0.15], [3.3, 1.9, 0.4, 0.25]] : [[-3.3, -0.95, 1.2, 0.15], [3.3, -0.95, 1.2, 0.15], [3.3, 1.1, 1.1, 0.15], [-3.3, -2.25, 1.2, 0.15], [3.3, -2.25, 1.2, 0.15]]) as Slab[],
  seats: v ? [[-3.2, 1.1, -3.2, 1.7], [-4.0, 1.1, -4.0, 1.7]] : [[-3.0, -0.95, -3.0, -1.6], [3.1, -0.95, 3.1, -1.6], [3.4, 1.1, 3.4, 1.75], [-3.9, -0.95, -3.9, -1.6], [3.9, -0.95, 3.9, -1.6]],
});
/** The Redsash's tower at 1.4 times its model: a ring of wall, a door, a fire basket. The stair is in decks.ts. */
const red: Room = { floor: [[-3, 3, -3, 3]], door: [0, 2.2], top: 40, walls: Array.from({ length: 28 }, (_, i) => (i / 28) * Math.PI * 2).filter((a) => a > 0.4 && a < Math.PI * 2 - 0.4).map((a): Slab => [sin(a) * 3.76, cos(a) * 3.76, 0.42, 0.42]), things: [[0, 0, 0.32, 0.32, 0.8]] };
/** A house in a street: one low room, a stair along the back wall, and a bench under the window for whatever they live by. */
const town = (x: number, w: number, fine = false): Room => { const m = x > 0 ? -1 : 1; return { floor: [[-2.4, 2.4, -2.4, 2.4]], door: [x, w], walls: box(2.55, 2.55, 0, [x, w]), top: 2.75, fire: [m * 2.08, -0.35], things: [[0, 0, 0.42, 0.42, 0.85], [m * 2.08, -0.35, 0.42, 0.72, 2.8], [-m * 0.7, -2.04, 1.55, 0.34, 2.6], [m * 1.75, 1.95, 0.55, 0.36, 1.05]], ...(fine ? sit(0, 0, [-0.86, 0.35], [0.62, 0.72], [0.2, -0.85]) : sit(0, 0, [-0.7, 0.4], [0.55, 0.66])) }; };
/** No front at all: a roof on posts, and the fire where everybody can see it. */
const forge: Room = { floor: [[-3.0, 3.0, -2.35, 2.3]], door: [0, 5.6], top: 3.6, walls: [[0, -2.42, 3.2, 0.16], [-3.05, -1.15, 0.15, 1.4], [3.05, -1.15, 0.15, 1.4], [-3, 2.3, 0.15, 0.15], [3, 2.3, 0.15, 0.15]], things: [[0, 0, 0.34, 0.26, 0.85], [1.7, -0.2, 0.86, 1.3, 2.6], [-2.35, 0.75, 0.36, 0.36, 0.9], [-1.5, -1.85, 0.95, 0.38, 1.1], [-2.7, -0.5, 0.2, 0.6, 1.8], [0.47, -1.38, 0.45, 0.28, 1.5]], low: [[2.55, 1.55, 0.45, 0.5]] };
/** Behind the counter is hers; everything before it may be touched. */
const shop: Room = { floor: [[-3.85, 3.85, -2.7, 1.65]], door: [2.5, 1.4], top: 2.75, walls: box(4.1, 2.45, -0.5, [2.5, 1.4]), things: [[0, 0, 1.3, 0.34, 1.05], [-0.4, -2.45, 3.0, 0.24, 2.4], [3.45, -1.7, 0.36, 0.7, 1.1], [-3.45, 0.7, 0.4, 0.8, 0.9], [-1.6, 2.55, 2.1, 0.3, 0.9], [0.95, 2.55, 0.33, 0.33, 0.8], [-2.6, 1.3, 0.3, 0.3, 0.6]] };
const armoury: Room = { floor: [[-3.0, 3.0, -2.4, 1.4]], door: [1.1, 1.5], top: 3.3, walls: [...box(3.45, 2.3, -0.5, [1.1, 1.5], 0.24), [-0.15, 2.7, 0.15, 0.15], [2.35, 2.7, 0.15, 0.15]], things: [[0, 0, 0.7, 0.36, 0.95], [-1.0, -2.2, 1.7, 0.2, 2.2], [-2.65, -0.1, 0.34, 0.9, 1.9], [2.3, -1.75, 0.6, 0.55, 1.6], [-1.6, 2.6, 0.35, 0.25, 1.9]] };
/** Two storeys high, because people talk louder under a high roof. */
const guild: Room = { fire: [-4.25, -1.6], floor: [[-4.65, 4.65, -3.65, 3.6]], door: [0, 2.1], top: 5.3, walls: box(4.9, 3.9, 0, [0, 2.1]), things: [[0, 0, 0.62, 1.55, 0.85], [0, -3.1, 1.5, 0.45, 1.5], [-4.25, -1.6, 0.5, 1.1, 5], [-2.9, 1.9, 0.18, 0.18, 5], [2.9, 1.9, 0.18, 0.18, 5], [-2.9, -2.0, 0.18, 0.18, 5], [2.9, -2.0, 0.18, 0.18, 5], [4.25, 0.4, 0.4, 1.9, 1.1], [-1.35, 3.95, 0.16, 0.16, 3], [1.35, 3.95, 0.16, 0.16, 3]],
  low: [[-1.05, 0, 0.15, 1.35], [1.05, 0, 0.15, 1.35]], seats: [[-1.05, -0.7, 0, -0.7], [1.05, 0.5, 0, 0.5], [-1.05, 0.8, 0, 0.8], [1.05, -0.9, 0, -0.9]] };
const stored: Room = { floor: [[-3.1, 3.1, -2.5, 2.5]], door: [0, 2.4], top: 2.9, walls: box(3.3, 2.7, 0, [0, 2.4]), things: [[0, 0, 0.14, 0.14, 3], [-2.4, -1.5, 0.62, 0.95, 1.7], [0.7, -2.1, 1.5, 0.38, 2.2], [2.55, 0.9, 0.45, 1.2, 1.4], [2.7, 2.9, 0.45, 0.4, 1.4], [-2.6, 3.0, 0.38, 0.38, 0.9], [-1.0, 1.6, 0.31, 0.31, 0.95], [-2.6, 1.15, 0.28, 0.82, 0.7]] };
const depot: Room = { floor: [[-4.65, 4.65, -3.65, 3.65]], door: [0, 3], top: 4.7, walls: box(4.9, 3.9, 0, [0, 3]), things: [[0, 0, 0.18, 0.18, 4.8], [-3.5, -1.9, 1.0, 1.5, 2.2], [0.4, -3.1, 1.6, 0.5, 1.6], [3.6, -2.2, 0.95, 1.3, 2.4], [3.9, 1.5, 0.6, 1.4, 1.2], [-3.9, 1.9, 0.6, 0.9, 1.1]] };
/** Three of the boxes are taken. The second is the way in, to the passage behind the horses. */
const stalls: Room = { floor: [[-4.75, 4.75, -2.55, -0.75], [-2.35, -0.15, -0.75, 2.55]], door: [-1.25, 2.2], top: 3.4, walls: [[0, -2.75, 5.1, 0.13], [-4.95, 0, 0.13, 2.8], [4.95, 0, 0.13, 2.8]], things: [[0, 0, 0.1, 0.1, 3], [-3.68, 0.98, 1.2, 1.66, 1.7], [2.46, 0.98, 2.46, 1.66, 1.7], [4.3, -2.3, 0.5, 0.35, 1.2], [1.25, 3.05, 1.0, 0.38, 0.6], [-3.66, -2.24, 0.36, 0.3, 1.1], [-2.36, -2.24, 0.36, 0.3, 1.1], [-1.06, -2.24, 0.36, 0.3, 1.1]] };
const watch: Room = { floor: [[-2.6, 2.6, -2.4, 2.4]], door: [1.1, 1.5], top: 2.9, walls: box(2.95, 2.75, 0, [1.1, 1.5], 0.2), things: [[0, 0, 0.5, 0.4, 0.85], [-1.65, -1.2, 1.0, 0.07, 2.8], [-0.62, -1.8, 0.07, 0.65, 2.8], [1.9, -1.9, 0.7, 0.4, 1.7], [-2.3, 1.4, 0.3, 0.8, 1.2]], ...sit(0, 0, [-0.85, 0.2], [0.5, 0.8]) };
const harbour: Room = { fire: [3.9, -1.4], floor: [[-4.3, 4.3, -3.1, 3.1]], door: [-1.6, 1.7], top: 2.75, walls: box(4.5, 3.3, 0, [-1.6, 1.7]), things: [[0, 0, 0.7, 0.45, 0.85], [3.9, -1.4, 0.42, 0.85, 2.8], [-2.6, -2.75, 1.5, 0.35, 2.2], [1.6, -2.7, 1.2, 0.4, 1.2], [3.6, 1.6, 0.6, 1.0, 1.0], [-4.2, 4.05, 0.12, 0.12, 3], [4.2, 4.05, 0.12, 0.12, 3]], low: [[-1.0, 0.3, 0.21, 0.21], [0.95, 0.4, 0.21, 0.21], [0.1, -0.85, 0.21, 0.21], [-3.6, 1.6, 0.32, 0.32]], seats: [[-1.0, 0.3, 0, 0.1], [0.95, 0.4, 0.2, 0.1], [0.1, -0.85, 0.1, 0]] };
/** The room at the top of Quillon's tower, nine metres up. One comes in from the stair outside (decks.ts); on the ground there is only a wall. */
export const MAGE = { up: 9, x: 0.3, z: 0.5, r: 2.8, door: -0.823 } as const;
const study: Room = {
  floor: [[-1.3, 1.7, -1.8, 2.7], [-2.1, 2.6, -1.0, 1.9]], door: [-1.77, 1.4], top: MAGE.up + 2.5,
  walls: Array.from({ length: 30 }, (_, i) => (i / 30) * Math.PI * 2).filter((a) => cos(a - MAGE.door) < cos(0.36)).map((a): Slab => [MAGE.x + sin(a) * (MAGE.r - 0.08), MAGE.z + cos(a) * (MAGE.r - 0.08), 0.22, 0.22, MAGE.up + 2.6]),
  things: [[0.2, 0.15, 0.42, 0.42, MAGE.up + 1.2], [1.75, -1.1, 0.75, 0.42, MAGE.up + 0.9], [-1.5, -0.9, 0.4, 0.75, MAGE.up + 2.2]],
};
/** No roof, no floor, and the wind goes through: but it still has a door, and a corner where the bed was. */
const bones = (v: number): Room => { const m = v === 1 ? -1 : 1; return { floor: [[-2.55, 2.55, -2.15, 2.2]], door: [-0.35, 1.9], top: 40, walls: [[0, -2.45, 3.05, 0.22], [-2.85, 0, 0.22, 2.45], [2.85, 0, 0.22, 2.45], [-2.23, 2.45, 0.72, 0.22], [1.75, 2.45, 1.15, 0.22]], things: [[0.1, 0.1, 0.3, 0.25, 0.6], [m * 2.1, -2.1, 0.62, 0.45, 7]] }; };
const ROOMS: Partial<Record<StructureKind, readonly Room[]>> = {
  townhouse: [town(-0.95, 1.4), town(1.1, 1.4), town(-0.95, 1.4)], fine_house: [town(-0.95, 1.55, true), town(1.05, 1.55, true), town(-0.95, 1.55, true)], smithy: [forge], store: [shop], armory: [armoury], guildhall: [guild], storehouse: [stored], warehouse: [depot], stables: [stalls], watch_house: [watch], harbour_house: [harbour], mage_tower: [study], burnt_frame: [bones(0), bones(1), bones(2)],
  cottage: [cottage(0), cottage(1), cottage(2)], barn: [barn], inn: [inn], windmill: [mill], keep: [hall], lodge: [lodge], crypt: [crypt], chapel: [chapel], broken_tower: [red], longhouse: [long(0), long(1)] };

/** The room in a house, if it has one and its door is not shut. A house that was stretched has none: its walls would be somewhere else than its colliders. */
export function roomOf(s: Structure): Room | null {
  if (s.shut) return null;
  const all = ROOMS[s.kind], box = FOOTPRINTS[s.kind].k === 'box'; if (!all || (box ? Math.abs(s.s - 1) > 0.08 : s.s !== (s.kind === 'windmill' ? 2 : s.kind === 'broken_tower' ? 1.4 : 1))) return null;
  return all[s.seed % all.length]!;
}
/** How wide a house was built. Footprints stretch along their front only, and so does what is inside. */
const wide = (s: Structure): number => (FOOTPRINTS[s.kind].k === 'box' ? s.s : 1);
/** A point as the house sees it. */
export function within(s: Structure, x: number, z: number): [number, number] {
  const c = cos(s.yaw), n = sin(s.yaw), dx = x - s.x, dz = z - s.z, k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s;
  return [(dx * c - dz * n) / k / wide(s), (dx * n + dz * c) / k];
}
/** Is this on the floor of the room? `spare`: that much further out counts, too. Asked hundreds of times a frame, so nothing is made on the way. */
export function onFloor(s: Structure, r: Room, x: number, z: number, spare = 0): boolean {
  const box = FOOTPRINTS[s.kind].k === 'box', k = box ? 1 : s.s, c = cos(s.yaw), n = sin(s.yaw), dx = x - s.x, dz = z - s.z, u = (dx * c - dz * n) / k / (box ? s.s : 1), v = (dx * n + dz * c) / k, q = spare / k;
  for (let i = 0; i < r.floor.length; i++) { const f = r.floor[i]!; if (u > f[0] - q && u < f[1] + q && v > f[2] - q && v < f[3] + q) return true; }
  return false;
}
/** Walls and furniture. All of them know the house they belong to, so that whatever hides somebody opens as one. */
export function roomColliders(s: Structure, r: Room): Collider[] {
  const k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s, c = cos(s.yaw), n = sin(s.yaw), f = FOOTPRINTS[s.kind], tall = f.k === 'none' ? 4 : f.h * k;
  const w = wide(s), [ox, oz] = r.core ?? [0, 0], whole = [s.x + (ox * w * c + oz * n) * k, s.z + (-ox * w * n + oz * c) * k] as const;
  return [...r.walls, ...r.things].map(([x, z, hx, hz, h]): Collider => ({ k: 'box', x: s.x + (x * w * c + z * n) * k, z: s.z + (-x * w * n + z * c) * k, hx: hx * w * k, hz: hz * k, yaw: s.yaw, h: h === undefined ? tall : h * k, tag: `${s.kind}_wall`, whole }));
}
