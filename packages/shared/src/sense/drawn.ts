import { cos, hypot, sin } from '../exact.ts';
/**
 * Common sense, as rules a machine can check: nothing stands in a road, boats are on water, no two things are inside each
 * other, a sign means a shop. The rules look at what is DRAWN, triangle by triangle, not at what one bumps into, because
 * that is what a player sees. They know nothing of any country: whoever has a list of drawn things and can say how high
 * the ground, how far the road and where the water is, can have his land checked (scripts/sense/check.ts for Briarvale).
 */
export interface Model { /** Points, three numbers each, and triangles, three points each, in the model's own metres. */ readonly p: ArrayLike<number>; readonly f: ArrayLike<number> }
export interface Drawn { readonly kind: string; readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly sx: number; readonly sy: number; readonly sz: number; readonly model: Model; /** By how much it rises per metre to its right and to its front (lean.ts). */ readonly right?: number; /** Turned as a whole, not skewed. */ readonly stiff?: boolean; /** Level, and what is under it goes down to the ground (client kit/base.ts): so much of that may be seen. */ readonly based?: boolean; readonly front?: number; /** A house: half its width, half its depth and the height of its walls, in the world's metres. */ readonly solid?: readonly [hx: number, hz: number, h: number] }
export interface Ground {
  /** The land that is drawn. */
  height(x: number, z: number): number;
  /** What one walks on there: the land, or the boards and stones laid over it. */
  walk(x: number, z: number): number;
  /** Metres to the edge of the nearest road as it is drawn; negative on it. */
  road(x: number, z: number): number;
  /** Height of the water's surface over this spot, null where there is none. */
  water(x: number, z: number): number | null;
}
export interface Trouble { /** Which rule. */ readonly rule: string; readonly what: string; readonly x: number; readonly z: number; /** By how many metres. */ readonly much: number; readonly say: string }

const world = new WeakMap<Drawn, Float32Array>();
/** Its triangles where they are in the world, nine numbers each. */
export function trianglesOf(d: Drawn): Float32Array {
  let out = world.get(d); if (out) return out;
  const { p, f } = d.model, c = cos(d.yaw), s = sin(d.yaw); out = new Float32Array(f.length * 3);
  // A stiff body: turned until its own up is the hill's.
  if (d.stiff && (d.right || d.front)) {
    const l = hypot(d.right ?? 0, 1, d.front ?? 0), nx = -(d.right ?? 0) / l, ny = 1 / l, nz = -(d.front ?? 0) / l, k = 1 / (1 + ny);
    for (let i = 0; i < f.length; i++) { const q = f[i]! * 3, x = p[q]! * d.sx, y = p[q + 1]! * d.sy, z = p[q + 2]! * d.sz, u = x * (1 - k * nx * nx) + y * nx - z * k * nx * nz, h = -x * nx + y * ny - z * nz, w = -x * k * nx * nz + y * nz + z * (1 - k * nz * nz); out[i * 3] = d.x + u * c + w * s; out[i * 3 + 1] = d.y + h; out[i * 3 + 2] = d.z - u * s + w * c; }
    world.set(d, out); return out;
  }
  for (let i = 0; i < f.length; i++) { const k = f[i]! * 3, x = p[k]! * d.sx, z = p[k + 2]! * d.sz; out[i * 3] = d.x + x * c + z * s; out[i * 3 + 1] = d.y + p[k + 1]! * d.sy + x * (d.right ?? 0) + z * (d.front ?? 0); out[i * 3 + 2] = d.z - x * s + z * c; }
  world.set(d, out); return out;
}
/** Calls back for points spread over its surface, none farther from the next than `step`. */
export function overSurface(d: Drawn, step: number, each: (x: number, y: number, z: number) => void): void {
  const t = trianglesOf(d);
  for (let i = 0; i < t.length; i += 9) {
    const ax = t[i]!, ay = t[i + 1]!, az = t[i + 2]!, bx = t[i + 3]! - ax, by = t[i + 4]! - ay, bz = t[i + 5]! - az, cx = t[i + 6]! - ax, cy = t[i + 7]! - ay, cz = t[i + 8]! - az;
    const n = Math.max(1, Math.ceil(Math.max(hypot(bx, by, bz), hypot(cx, cy, cz), hypot(bx - cx, by - cy, bz - cz)) / step));
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) each(ax + (bx * u + cx * v) / n, ay + (by * u + cy * v) / n, az + (bz * u + cz * v) / n);
  }
}
/** The box it fills: smallest and largest x, y, z. */
export interface Extent { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
const extents = new WeakMap<Drawn, Extent>();
export function extentOf(d: Drawn): Extent {
  let e = extents.get(d); if (e) return e;
  const t = trianglesOf(d); e = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (let i = 0; i < t.length; i += 3) { e.x0 = Math.min(e.x0, t[i]!); e.x1 = Math.max(e.x1, t[i]!); e.y0 = Math.min(e.y0, t[i + 1]!); e.y1 = Math.max(e.y1, t[i + 1]!); e.z0 = Math.min(e.z0, t[i + 2]!); e.z1 = Math.max(e.z1, t[i + 2]!); }
  extents.set(d, e); return e;
}
