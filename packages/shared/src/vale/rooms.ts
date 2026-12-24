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
  /** Tables, beds, the hearth. The first of them stands where the house has its origin, which is how the camera finds the house a wall belongs to. */
  things: readonly Slab[];
  /** That origin, where it is not the middle: a nave has nothing in the middle. The model is shifted to match (kit/structures.ts). */
  core?: readonly [x: number, z: number];
  /** How high the camera may go. */
  top: number;
}
/** Four walls and a gap for the door. */
function box(hx: number, hz: number, z: number, door: readonly [number, number], thick = 0.16): Slab[] {
  const l = door[0] - door[1] / 2, r = door[0] + door[1] / 2, x = hx - thick, front = z + hz - thick;
  return [[0, z - hz + thick, hx, thick], [-x, z, thick, hz], [x, z, thick, hz], [(-hx + l) / 2, front, (l + hx) / 2, thick], [(r + hx) / 2, front, (hx - r) / 2, thick]];
}
const cottage = (v: number): Room => { const m = v === 1 ? -1 : 1, door = [v === 1 ? 1.4 : -1.3, 1.5] as const; return { floor: [[-2.75, 2.75, -2.25, 2.25]], door, walls: box(3, 2.5, 0, door), things: [[0, 0, 0.42, 0.42, 0.85], [m * 2.35, -0.9, 0.5, 0.75, 2.6], [-m * 2.05, -1.5, 0.62, 0.9, 0.7], [m * 2.35, 1.4, 0.35, 0.6, 1.4]], top: 4.4 }; };
const barn: Room = {
  floor: [[-4.55, 4.55, -6.1, 6.1]], door: [0, 3.5], walls: box(4.8, 6.35, 0, [0, 3.5], 0.18), top: 7.2,
  things: [[0, 0, 0.16, 0.16, 6], [-3.4, -1.6, 1.2, 0.1, 1.3], [-3.4, 1.4, 1.2, 0.1, 1.3], [-3.4, 4.4, 1.2, 0.1, 1.3], [3.3, -4.6, 1.3, 1.4, 1.5], [3.5, 1.2, 0.95, 1.7, 1.4], [-3.2, -4.9, 1.2, 0.9, 1.5], [0, -2.9, 0.16, 0.16, 6]],
};
const inn: Room = {
  floor: [[-5.85, 5.75, -4.1, 2.0], [-5.85, -1.6, 2.0, 3.95]], door: [1.5, 1.9], top: 4.4,
  walls: [[0, -4.25, 6.1, 0.16], [-6, 0, 0.16, 4.3], [5.94, -1.05, 0.16, 3.3], [-3.7, 4.12, 2.35, 0.16], [-1.42, 3.1, 0.16, 1.1], [-0.43, 2.12, 0.98, 0.16], [4.27, 2.12, 1.82, 0.16]],
  things: [[0, 0, 0.17, 0.17, 4.4], [3.5, -1.75, 1.75, 0.36, 1.15], [1.95, -2.9, 0.3, 0.8, 1.15], [-5.35, -1.8, 0.55, 1.25, 4.2], [-3.75, 2.55, 1.35, 0.4, 0.85], [-2.7, -1.2, 0.7, 0.7, 0.85], [4.5, 0.75, 0.62, 0.62, 0.85], [-1.7, -3.7, 1.7, 0.42, 2.4],
    // The porch: three posts, a bench, two barrels.
    [-0.7, 4, 0.13, 0.13, 2.7], [2.9, 4, 0.13, 0.13, 2.7], [5.7, 4, 0.13, 0.13, 2.7], [4.4, 3.55, 1.1, 0.24, 0.65]],
};
/** At twice the size: it stands on Goldmeadow's hill, and everything in it is half as large here as it is there. */
const mill: Room = {
  floor: [[-1.75, 1.75, -1.75, 1.75]], door: [0, 0.95], top: 3.1,
  walls: Array.from({ length: 12 }, (_, i) => i).filter((i) => i !== 0).map((i): Slab => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 2.18, Math.cos(a) * 2.18, 0.34, 0.34]; }).concat([[-0.75, 2.06, 0.26, 0.2], [0.75, 2.06, 0.26, 0.2]]),
  things: [[0, 0, 0.62, 0.62, 0.7], [-1.35, 0.55, 0.3, 0.3, 0.6], [1.2, -0.95, 0.4, 0.4, 0.6]],
};
/** The hall of Thornkeep: no roof, a door, and a gallery (decks.ts) whose side one cannot walk through. */
const hall: Room = {
  floor: [[-11.4, 11.4, -6.4, 6.4]], door: [3, 3], top: 40,
  walls: [[0, -7, 12.4, 0.6], [-12, 0, 0.6, 7], [12, 0, 0.6, 7], [-5.3, 7, 6.8, 0.6], [8.3, 7, 3.8, 0.6], [-12, -7, 1.9, 1.9], [12, -7, 1.9, 1.9], [-12, 7, 1.9, 1.9], [12, 7, 1.9, 1.9]],
  things: [[0.2, 0, 0.6, 0.9, 1], [3.4, 0, 2.2, 0.9, 1], [-2.4, 0, 0.9, 0.9, 1], [-4.1, 0, 0.5, 0.5, 2], [-4, -3.2, 0.5, 0.5, 6], [1.2, -3.2, 0.5, 0.5, 3], [6.4, -3.2, 0.5, 0.5, 5], [6.4, 2.6, 0.5, 0.5, 1.4], [9.6, 0.8, 1.6, 0.5, 0.9]],
};
const lodge: Room = { floor: [[-3.25, 3.25, -2.25, 2.25]], door: [-0.9, 1.5], walls: box(3.8, 2.75, 0, [-0.9, 1.5], 0.22), top: 4.4, things: [[0, 0, 0.48, 0.48, 0.85], [2.4, -1.86, 0.85, 0.4, 4], [-2.55, -1.35, 0.66, 0.92, 1.7], [3, 1.4, 0.26, 0.7, 1]] };
/** What the doors in the barrows open on. */
const crypt: Room = { floor: [[-2.05, 2.05, -2.65, 2.65]], door: [0, 1.8], walls: [...box(2.5, 3.1, 0, [0, 1.8], 0.22), [-1.36, 3.12, 0.3, 0.3], [1.36, 3.12, 0.3, 0.3]], top: 3.0, things: [[0.05, 0, 0.55, 1.12, 0.95]] };
/** Nave, and the foot of the tower one comes in through. */
const chapel: Room = {
  floor: [[-2.45, 2.45, -4.4, 1.5], [-1.4, 1.4, 1.5, 4.5]], door: [0, 1.9], top: 4.6,
  walls: [[0, -4.65, 2.8, 0.16], [-2.65, -1.6, 0.16, 3.2], [2.65, -1.6, 0.16, 3.2], [-2.05, 1.5, 0.76, 0.16], [2.05, 1.5, 0.76, 0.16], [-1.62, 3.1, 0.18, 1.7], [1.62, 3.1, 0.18, 1.7], [-1.38, 4.64, 0.43, 0.17], [1.38, 4.64, 0.43, 0.17]],
  core: [-1.55, -0.8], things: [[-1.55, -0.8, 0.75, 0.24, 0.9], [0, -3.75, 0.95, 0.43, 1.2], [-1.55, -1.9, 0.75, 0.24, 0.9], [-1.55, 0.3, 0.75, 0.24, 0.9], [1.55, -1.9, 0.75, 0.24, 0.9], [1.6, -0.9, 0.75, 0.3, 0.9], [1.55, 0.3, 0.75, 0.24, 0.9]],
};
/** Benches in one, beds in the other; the fire is where it always was. */
const long = (v: number): Room => ({
  floor: [[-5.05, 5.05, -2.65, 2.65]], door: [0, 2.0], walls: box(5.4, 3, 0, [0, 2.0]), top: 4.8,
  things: [[0, 0, 1.35, 0.55, 0.45], ...(v ? [[0, -2.1, 5, 0.48, 2], [-3.6, 1.7, 0.95, 0.4, 0.85], [4.4, 1.6, 0.45, 0.3, 0.8]] : [[-3.3, -1.6, 1.3, 0.72, 0.85], [3.3, -1.6, 1.3, 0.72, 0.85], [3.3, 1.6, 1.2, 0.55, 0.85], [-4.6, 1.4, 0.35, 0.8, 1.7]]) as Slab[]],
});
/** The Redsash's tower at 1.4 times its model: a ring of wall, a door, a fire basket. The stair is in decks.ts. */
const red: Room = { floor: [[-3, 3, -3, 3]], door: [0, 2.2], top: 40, walls: Array.from({ length: 28 }, (_, i) => (i / 28) * Math.PI * 2).filter((a) => a > 0.4 && a < Math.PI * 2 - 0.4).map((a): Slab => [Math.sin(a) * 3.76, Math.cos(a) * 3.76, 0.42, 0.42]), things: [[0, 0, 0.32, 0.32, 0.8]] };
const ROOMS: Partial<Record<StructureKind, readonly Room[]>> = { cottage: [cottage(0), cottage(1), cottage(2)], barn: [barn], inn: [inn], windmill: [mill], keep: [hall], lodge: [lodge], crypt: [crypt], chapel: [chapel], broken_tower: [red], longhouse: [long(0), long(1)] };

/** The room in a house, if it has one. A house that was stretched has none: its walls would be somewhere else than its colliders. */
export function roomOf(s: Structure): Room | null {
  const all = ROOMS[s.kind]; if (!all || s.s !== (s.kind === 'windmill' ? 2 : s.kind === 'broken_tower' ? 1.4 : 1)) return null;
  return all[s.seed % all.length]!;
}
/** A point as the house sees it. */
export function within(s: Structure, x: number, z: number): [number, number] {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z, k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s;
  return [(dx * c - dz * n) / k, (dx * n + dz * c) / k];
}
/** Is this on the floor of the room? `spare`: that much further out counts, too. */
export function onFloor(s: Structure, r: Room, x: number, z: number, spare = 0): boolean {
  const [u, v] = within(s, x, z), k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s;
  return r.floor.some(([x0, x1, z0, z1]) => u > x0 - spare / k && u < x1 + spare / k && v > z0 - spare / k && v < z1 + spare / k);
}
/** Walls and furniture. All of them carry the house's name and end in "wall", so that whatever hides somebody opens as one. */
export function roomColliders(s: Structure, r: Room): Collider[] {
  const k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s, c = Math.cos(s.yaw), n = Math.sin(s.yaw), f = FOOTPRINTS[s.kind], tall = f.k === 'none' ? 4 : f.h * k;
  return [...r.walls, ...r.things].map(([x, z, hx, hz, h]): Collider => ({ k: 'box', x: s.x + (x * c + z * n) * k, z: s.z + (-x * n + z * c) * k, hx: hx * k, hz: hz * k, yaw: s.yaw, h: h === undefined ? tall : h * k, tag: `${s.kind}_wall` }));
}
