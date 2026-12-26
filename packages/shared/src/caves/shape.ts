import { cos, sin } from '../exact.ts';


/**
 * A cave as a sheet: for every half metre the floor and the roof. Worked out once from what is written down about it, the same on both
 * sides. Between the points it goes straight on, so feet, eyes, lens and picture agree about where the rock is.
 */
/** A knot in a passage: a place in it, how high its floor lies, half its width, and its height in the middle. */
export type Knot = readonly [x: number, z: number, y: number, wide: number, high: number];
export interface CaveShape {
  /** Passages and halls, from knot to knot. Where they meet they are one room. */
  arms: readonly (readonly Knot[])[];
  /** Rock left standing in a room: a pillar, a rib. */
  pillars?: readonly (readonly [x: number, z: number, r: number])[];
  /** Ground higher or lower than the rest, with a slope this wide round it: a shelf, a pit, the bed of a pool. */
  shelves?: readonly { x: number; z: number; r: number; y: number; slope: number }[];
  /** How rough its walls are: 0 cut by people, 1 grown. */
  rough: number;
  seed: number;
}
export interface CaveSheet {
  minX: number; minZ: number; cols: number; rows: number;
  floor: Float32Array; roof: Float32Array;
}
export const CAVE_CELL = 0.5;
/** Rock round it on every side, metres. */
const RIM = 6;
/** So far beside a passage it still has a say: further in there is only rock. */
const BESIDE_M = 2.5;
/** In the rock the roof lies under the floor, deeper the further in: so where they meet is the wall, to the centimetre. */
const CLOSES = 5;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Smooth and always the same: three waves across each other. */
function waves(x: number, z: number, seed: number): number {
  const s = seed * 0.731;
  return sin(x * 0.83 + z * 0.37 + s) * 0.45 + sin(z * 1.13 - x * 0.52 + s * 2.3) * 0.33 + sin((x + z) * 1.91 + s * 3.7) * 0.22;
}
export function bakeCave(shape: CaveShape): CaveSheet {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const arm of shape.arms) for (const [x, z, , w] of arm) { x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); z0 = Math.min(z0, z - w); z1 = Math.max(z1, z + w); }
  const minX = Math.floor(x0 - RIM), minZ = Math.floor(z0 - RIM), cols = Math.ceil((x1 + RIM - minX) / CAVE_CELL) + 1, rows = Math.ceil((z1 + RIM - minZ) / CAVE_CELL) + 1;
  const n = cols * rows, floor = new Float32Array(n), roof = new Float32Array(n);
  // From every stretch of passage to the points near it, and not the other way round: most points lie in the rock, far from everything.
  const sum = new Float64Array(n), high = new Float64Array(n), top = new Float64Array(n).fill(-Infinity), near = new Float64Array(n).fill(Infinity), below = new Float64Array(n);
  const uneven = new Float64Array(n).fill(NaN), lumps = new Float64Array(n);
  const unevenAt = (k: number, x: number, z: number): number => { if (Number.isNaN(uneven[k]!)) { uneven[k] = 1 + shape.rough * 0.17 * waves(x, z, shape.seed); lumps[k] = shape.rough * waves(x * 1.7, z * 1.7, shape.seed + 9); } return uneven[k]!; };
  let deep = 0, knots = 0;
  for (const arm of shape.arms) for (const q of arm) { deep += q[2]; knots++; }
  for (const arm of shape.arms) for (let s = 0; s + 1 < arm.length; s++) {
    const a = arm[s]!, b = arm[s + 1]!, dx = b[0] - a[0], dz = b[1] - a[1], long = dx * dx + dz * dz || 1, reach = Math.max(a[3], b[3]) * 1.2 + BESIDE_M;
    const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach - minX) / CAVE_CELL)), i1 = Math.min(cols - 1, Math.ceil((Math.max(a[0], b[0]) + reach - minX) / CAVE_CELL)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach - minZ) / CAVE_CELL)), j1 = Math.min(rows - 1, Math.ceil((Math.max(a[1], b[1]) + reach - minZ) / CAVE_CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = minX + i * CAVE_CELL, z = minZ + j * CAVE_CELL, k = j * cols + i, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / long)), px = x - a[0] - dx * t, pz = z - a[1] - dz * t, d2 = px * px + pz * pz;
      if (d2 > reach * reach) continue;
      const e = t * t * (3 - 2 * t), wide = mix(a[3], b[3], e) * unevenAt(k, x, z), tall = mix(a[4], b[4], e), base = mix(a[2], b[2], t), u = Math.sqrt(d2) / wide;
      if (u < near[k]!) { near[k] = u; below[k] = base; }
      if (u >= 1) { top[k] = Math.max(top[k]!, base + 0.3 - (u - 1) * CLOSES * Math.min(1, wide / 2)); continue; }
      const u2 = u * u, w = (1 - u) * (1 - u) + 1e-6; sum[k]! += w;
      // The floor is trodden in the middle and full of scree at the walls; the roof is a vault, lumpy where nobody has cut it.
      high[k]! += w * (base + u2 * u2 * 0.55);
      top[k] = Math.max(top[k]!, base + 0.3 + (tall - 0.3) * Math.sqrt(1 - u2 * u2 * 0.35 - u2 * 0.65) * (1 + lumps[k]! * 0.13));
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = minX + i * CAVE_CELL, z = minZ + j * CAVE_CELL, k = j * cols + i;
    if (near[k] === Infinity) { floor[k] = deep / knots; roof[k] = floor[k]! - CLOSES; continue; }
    let f = sum[k]! > 0 ? high[k]! / sum[k]! : below[k]!, up = top[k]!;
    const even = unevenAt(k, x, z);
    f += lumps[k]! * 0.07 * Math.min(1, Math.max(0, 1 - near[k]!) * 4);
    for (const s of shape.shelves ?? []) { const d = Math.sqrt((x - s.x) * (x - s.x) + (z - s.z) * (z - s.z)) - s.r * even, on = d <= 0 ? 1 : d >= s.slope ? 0 : 1 - d / s.slope; f = mix(f, s.y, on * on * (3 - 2 * on)); }
    for (const [px, pz, r] of shape.pillars ?? []) up = Math.min(up, f + 0.3 + (Math.sqrt((x - px) * (x - px) + (z - pz) * (z - pz)) - r * even) * CLOSES);
    floor[k] = f; roof[k] = up;
  }
  return { minX, minZ, cols, rows, floor, roof };
}

function at(c: CaveSheet, sheet: Float32Array, x: number, z: number): number {
  const u = Math.max(0, Math.min(c.cols - 1.001, (x - c.minX) / CAVE_CELL)), v = Math.max(0, Math.min(c.rows - 1.001, (z - c.minZ) / CAVE_CELL)), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = j * c.cols + i;
  return (sheet[k]! * (1 - p) + sheet[k + 1]! * p) * (1 - q) + (sheet[k + c.cols]! * (1 - p) + sheet[k + c.cols + 1]! * p) * q;
}
export const holdsCave = (c: CaveSheet, x: number, z: number): boolean => x >= c.minX && z >= c.minZ && x <= c.minX + (c.cols - 1) * CAVE_CELL && z <= c.minZ + (c.rows - 1) * CAVE_CELL;
export const caveFloor = (c: CaveSheet, x: number, z: number): number => at(c, c.floor, x, z);
export const caveRoof = (c: CaveSheet, x: number, z: number): number => at(c, c.roof, x, z);

/** Nobody stands with his shoulder in the wall, nor where he would have to crawl: from there on the ground is a cliff, so steep that no jump gets anybody onto it. */
const SHOULDER = 0.45, HEADROOM = 1.85, CLIFF = 60, CLIFF_M = 12;
const ROUND = Array.from({ length: 8 }, (_, i) => [sin((i * Math.PI) / 4) * SHOULDER, cos((i * Math.PI) / 4) * SHOULDER] as const);
/** How much room there is over the floor within a shoulder's width. Between two points it goes straight on, so the line where the cliff begins is as smooth as the wall. */
export function bakeRoom(c: CaveSheet): Float32Array {
  const out = new Float32Array(c.floor.length);
  for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
    const x = c.minX + i * CAVE_CELL, z = c.minZ + j * CAVE_CELL, k = j * c.cols + i;
    let room = c.roof[k]! - c.floor[k]!;
    // Rock is rock, whatever is beside it.
    if (room <= 0) { out[k] = room; continue; }
    for (const [dx, dz] of ROUND) room = Math.min(room, caveRoof(c, x + dx, z + dz) - caveFloor(c, x + dx, z + dz));
    out[k] = room;
  }
  return out;
}
/** What feet go by: the floor, and cliffs before the walls. */
export const inRock = (c: CaveSheet, room: Float32Array, x: number, z: number): boolean => at(c, room, x, z) < HEADROOM;
/** The way out of the rock from a place at its edge, one metre long: there the room grows fastest. One object, overwritten by every call. */
const away = { x: 0, z: 0 };
export function outOfRock(c: CaveSheet, room: Float32Array, x: number, z: number): { x: number; z: number } {
  const e = 0.3; away.x = at(c, room, x + e, z) - at(c, room, x - e, z); away.z = at(c, room, x, z + e) - at(c, room, x, z - e);
  const l = Math.sqrt(away.x * away.x + away.z * away.z) || 1; away.x /= l; away.z /= l; return away;
}
export const caveWalk = (c: CaveSheet, room: Float32Array, x: number, z: number): number => at(c, c.floor, x, z) + Math.min(CLIFF_M, Math.max(0, (HEADROOM - at(c, room, x, z)) * CLIFF));
