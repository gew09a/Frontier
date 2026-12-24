/** Points, lines and boxes on the ground: all the geometry a town is laid out with. +z is the front of everything, yaw 0 looks along +z. */
export interface Pt { x: number; z: number }
/** A box on the ground. `yaw`: where its front looks. */
export interface Rect extends Pt { hx: number; hz: number; yaw: number }
/** Four corners: front left, front right, back right, back left, as somebody sees them who stands in the plot and looks at the street. */
export type Quad = readonly [Pt, Pt, Pt, Pt];

export const far = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.z - b.z);
export const mix = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
/** From a point, `right` along its front and `out` the way it looks. */
export const from = (o: Pt & { yaw: number }, right: number, out: number): Pt => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return { x: o.x + c * right + s * out, z: o.z - s * right + c * out }; };
/** The same backwards: where a point lies, seen from there. */
export const seenFrom = (o: Pt & { yaw: number }, p: Pt): [right: number, out: number] => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = p.x - o.x, dz = p.z - o.z; return [dx * c - dz * s, dx * s + dz * c]; };
export const turnOf = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** Which way +z looks for something that stands along the line a, b with its front to the left or right of it. */
export const alongYaw = (a: Pt, b: Pt): number => Math.atan2(-(b.z - a.z), b.x - a.x);

/** Metres from a point to a piece of line, and how far along it (0..1). */
export function toPiece(p: Pt, a: Pt, b: Pt): { d: number; t: number } {
  const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz, t = l > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l)) : 0;
  return { d: Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t), t };
}
export function within(rim: readonly Pt[], x: number, z: number): boolean {
  let hit = false;
  for (let i = 0, k = rim.length - 1; i < rim.length; k = i++) { const a = rim[i]!, b = rim[k]!; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit; }
  return hit;
}
/** Metres to the edge of a closed outline, negative inside. */
export function toRim(rim: readonly Pt[], p: Pt): number {
  let d = Infinity;
  for (let i = 0, k = rim.length - 1; i < rim.length; k = i++) d = Math.min(d, toPiece(p, rim[k]!, rim[i]!).d);
  return within(rim, p.x, p.z) ? -d : d;
}
export const areaOf = (rim: readonly Pt[]): number => { let a = 0; for (let i = 0, k = rim.length - 1; i < rim.length; k = i++) a += rim[k]!.x * rim[i]!.z - rim[i]!.x * rim[k]!.z; return Math.abs(a) / 2; };

/** Do two convex outlines come closer than `gap`? Separating axes. A negative gap lets neighbours share a fence. */
export function clash(a: readonly Pt[], b: readonly Pt[], gap: number): boolean {
  for (const [p, q] of [[a, b], [b, a]] as const) for (let i = 0; i < p.length; i++) {
    const u = p[i]!, v = p[(i + 1) % p.length]!, l = far(u, v); if (l < 0.01) continue;
    const nx = (v.z - u.z) / l, nz = -(v.x - u.x) / l; let lo = Infinity, hi = -Infinity, lo2 = Infinity, hi2 = -Infinity;
    for (const o of p) { const d = o.x * nx + o.z * nz; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    for (const o of q) { const d = o.x * nx + o.z * nz; lo2 = Math.min(lo2, d); hi2 = Math.max(hi2, d); }
    if (lo2 > hi + gap || lo > hi2 + gap) return false;
  }
  return true;
}
export const cornersOf = (r: Rect, more = 0): Quad => [from(r, -r.hx - more, r.hz + more), from(r, r.hx + more, r.hz + more), from(r, r.hx + more, -r.hz - more), from(r, -r.hx - more, -r.hz - more)];
/** Metres from a point to a box, 0 inside. */
export function beyond(r: Rect, p: Pt): number { const [u, v] = seenFrom(r, p); return Math.hypot(Math.max(0, Math.abs(u) - r.hx), Math.max(0, Math.abs(v) - r.hz)); }

/** A line one can ask for the point so many metres along it, and for its direction there. */
export class Line {
  readonly points: readonly Pt[]; readonly at: readonly number[]; readonly length: number;
  constructor(points: readonly Pt[]) {
    const at = [0]; for (let i = 1; i < points.length; i++) at.push(at[i - 1]! + far(points[i - 1]!, points[i]!));
    this.points = points; this.at = at; this.length = at[at.length - 1]!;
  }
  /** `ux, uz`: the way on. Before its beginning and after its end the line goes straight on. */
  on(s: number): Pt & { ux: number; uz: number } {
    const { points, at } = this; let lo = 0, hi = points.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m]! <= s) lo = m; else hi = m; }
    const a = points[lo]!, b = points[hi]!, l = at[hi]! - at[lo]! || 1, k = s - at[lo]!, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
    return { x: a.x + ux * k, z: a.z + uz * k, ux, uz };
  }
  /** Its direction over a couple of metres: no corner in it. */
  dir(s: number, over = 3): { ux: number; uz: number } { const a = this.on(Math.max(0, s - over)), b = this.on(Math.min(this.length, s + over)), l = far(a, b) || 1; return { ux: (b.x - a.x) / l, uz: (b.z - a.z) / l }; }
  /** Where on it somebody is who stands at p, and how far off. */
  near(p: Pt): { s: number; d: number } {
    let d = Infinity, s = 0;
    for (let i = 1; i < this.points.length; i++) { const q = toPiece(p, this.points[i - 1]!, this.points[i]!); if (q.d < d) { d = q.d; s = this.at[i - 1]! + q.t * (this.at[i]! - this.at[i - 1]!); } }
    return { s, d };
  }
}
/** The same line with a point every `step` metres. */
export function evenly(points: readonly Pt[], step: number): Pt[] { const l = new Line(points), n = Math.max(1, Math.round(l.length / step)); return Array.from({ length: n + 1 }, (_, i) => { const p = l.on((l.length * i) / n); return { x: p.x, z: p.z }; }); }
/** Corners cut twice, ends where they were. */
export function rounded(points: readonly Pt[], times = 2): Pt[] {
  let p = [...points];
  for (let t = 0; t < times && p.length > 2; t++) { const next = [p[0]!]; for (let i = 0; i < p.length - 1; i++) { if (i > 0) next.push(mix(p[i]!, p[i + 1]!, 0.25)); if (i < p.length - 2) next.push(mix(p[i]!, p[i + 1]!, 0.75)); } next.push(p[p.length - 1]!); p = next; }
  return p;
}

/** What lies where, by neighbourhood. */
export class Grid<T> {
  private readonly cells = new Map<number, T[]>(); private readonly size: number;
  constructor(size: number) { this.size = size; }
  add(o: T, x0: number, z0: number, x1: number, z1: number): void { const s = this.size; for (let c = Math.floor(x0 / s); c <= Math.floor(x1 / s); c++) for (let r = Math.floor(z0 / s); r <= Math.floor(z1 / s); r++) { const k = (c + 32768) * 65536 + r + 32768, l = this.cells.get(k); if (l) l.push(o); else this.cells.set(k, [o]); } }
  round(o: T, p: Pt, r: number): void { this.add(o, p.x - r, p.z - r, p.x + r, p.z + r); }
  at(x: number, z: number): readonly T[] { return this.cells.get((Math.floor(x / this.size) + 32768) * 65536 + Math.floor(z / this.size) + 32768) ?? NONE; }
}
const NONE: never[] = [];
