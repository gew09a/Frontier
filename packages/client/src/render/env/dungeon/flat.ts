import type { Pt } from '@frontier/shared';

/** Convex shapes on the floor plan: cutting them up into slabs and steps. */
export type Shape = readonly Pt[];

export function area(s: Shape): number { let a = 0; for (let i = 0; i < s.length; i++) { const [x0, z0] = s[i]!, [x1, z1] = s[(i + 1) % s.length]!; a += x0 * z1 - x1 * z0; } return a / 2; }
export const wound = (s: Shape): Shape => (area(s) > 0 ? s : [...s].reverse());

/** What lies on the inner side of the line through (px, pz), whose normal (nx, nz) points outward. */
export function cut(s: Shape, px: number, pz: number, nx: number, nz: number): Shape {
  const out: Pt[] = [];
  for (let i = 0; i < s.length; i++) {
    const a = s[i]!, b = s[(i + 1) % s.length]!, da = (a[0] - px) * nx + (a[1] - pz) * nz, db = (b[0] - px) * nx + (b[1] - pz) * nz;
    if (da <= 1e-6) out.push(a);
    if ((da < -1e-6 && db > 1e-6) || (da > 1e-6 && db < -1e-6)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
const sides = (s: Shape): { px: number; pz: number; nx: number; nz: number }[] => { const w = wound(s); return w.map(([ax, az], i) => { const [bx, bz] = w[(i + 1) % w.length]!, len = Math.hypot(bx - ax, bz - az) || 1; return { px: ax, pz: az, nx: (bz - az) / len, nz: -(bx - ax) / len }; }); };

export function overlap(a: Shape, b: Shape): Shape { let s = a; for (const e of sides(b)) { if (s.length < 3) return []; s = cut(s, e.px, e.pz, e.nx, e.nz); } return s.length >= 3 && Math.abs(area(s)) > 1e-3 ? s : []; }
/** `a` without `b`, in convex pieces. */
export function without(a: Shape, b: Shape): Shape[] {
  if (!overlap(a, b).length) return [a];
  const out: Shape[] = [];
  let rest = a;
  for (const e of sides(b)) {
    const off = cut(rest, e.px, e.pz, -e.nx, -e.nz);
    if (off.length >= 3 && Math.abs(area(off)) > 1e-3) out.push(off);
    rest = cut(rest, e.px, e.pz, e.nx, e.nz);
    if (rest.length < 3) break;
  }
  return out;
}
/** Every side moved inward. Null once nothing is left. */
export function inset(s: Shape, d: number): Shape | null {
  let out: Shape = wound(s);
  for (const e of sides(s)) { out = cut(out, e.px - e.nx * d, e.pz - e.nz * d, e.nx, e.nz); if (out.length < 3) return null; }
  return Math.abs(area(out)) > 1e-3 ? out : null;
}
export interface Box { x0: number; z0: number; x1: number; z1: number }
export const boxOf = (s: Shape): Box => ({ x0: Math.min(...s.map((p) => p[0])), x1: Math.max(...s.map((p) => p[0])), z0: Math.min(...s.map((p) => p[1])), z1: Math.max(...s.map((p) => p[1])) });
export const middle = (s: Shape): Pt => [s.reduce((v, p) => v + p[0], 0) / s.length, s.reduce((v, p) => v + p[1], 0) / s.length];
/** Four corners, square to the axes. */
export const isRect = (s: Shape): boolean => { const b = boxOf(s); return s.length === 4 && Math.abs(Math.abs(area(s)) - (b.x1 - b.x0) * (b.z1 - b.z0)) < 0.01; };
/** The camera asks a hundred times a picture whose roof this is: sides and box of a shape are worked out once. */
const known = new WeakMap<Shape, { box: Box; sides: ReturnType<typeof sides> }>();
export function holds(s: Shape, x: number, z: number): boolean {
  let k = known.get(s); if (!k) known.set(s, k = { box: boxOf(s), sides: sides(s) });
  const b = k.box; if (x < b.x0 - 1e-6 || x > b.x1 + 1e-6 || z < b.z0 - 1e-6 || z > b.z1 + 1e-6) return false;
  for (let i = 0; i < k.sides.length; i++) { const e = k.sides[i]!; if ((x - e.px) * e.nx + (z - e.pz) * e.nz > 1e-6) return false; }
  return true;
}
