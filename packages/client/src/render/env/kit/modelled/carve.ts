import * as THREE from 'three';
import { superR, type Facet, type Made, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { surfaceOfPaint, type Surface } from '../../../materials/surfaces.ts';
import type { Prop } from '../prop.ts';
import type { Heap, SheetName } from './heap.ts';
import { among, chimney, doorIn, house, roof, windowIn } from './house.ts';
import { dyed, ROOFING, type Style } from '../city/culture.ts';
import type { Told } from '../carpentry.ts';
import { cask, wheel } from './things.ts';

/**
 * Everything else that is built of stone, timber, plaster, slate, straw or iron. Its builder (kit/*.ts) is asked for the model as ever, and every block,
 * post and roof in it says what it was meant as (`Made` in geo/poly.ts). Where a block of masonry lay, courses of stones are laid; where there was a
 * board as wide as a door, boards; and so on. What nobody has a part for stays as it was. Sizes never change: whoever plays bumps into the same things.
 */
const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math;
type Stuff = 'ashlar' | 'field' | 'wood' | 'round' | 'plaster' | 'slate' | 'straw' | 'iron' | 'glass' | 'slit' | 'clay' | 'felt' | 'bone';
const STUFF: Readonly<Partial<Record<Surface, Stuff>>> = { brick: 'ashlar', stone: 'field', timber: 'wood', bark: 'round', plaster: 'plaster', slate: 'slate', thatch: 'straw', metal: 'iron', bone: 'bone', cobble: 'field' };
/** Rows of masonry are as high as on the sheet of it, so that nobody sees where stones end and the sheet begins. */
const ROW = 0.4, /** Above this nobody comes near enough to see every single stone. */ HIGH_UP = 5.6, DARK = '#4b4336';
/** What the years have done to a building: somebody looks after it, nobody has for long, or the ground has had it for longer still. */
export type Age = 'kept' | 'ruined' | 'sunk';
/** Rows, one over the other, no two as high: from `y0` to `y1`, some a hand high and some more than half a yard. */
function rowsOf(h: Heap, y0: number, y1: number, k = 1): [y: number, high: number][] { const out: [number, number][] = []; let y = y0; while (y < y1 - 0.02) { let q = [0.30, 0.38, 0.44, 0.56][floor(h.r() * 4)]! * k; if (y1 - y - q < 0.22 * k) q = y1 - y; out.push([y + q / 2, q]); y += q; } return out; }

export interface Solid { m: Made; c: string; stuff: Stuff; /** Metres, along its own three ways. */ s: V3; /** From its middle, in metres. */ at: (x: number, y: number, z: number) => V3; glow: number; /** What a roof is laid with, where its surface does not say. */ laid?: string; /** Light of its own. */ lit?: number; /** What it is part of: that does not hide it. */ kin?: readonly Solid[]; lo: V3; hi: V3; in: (p: V3) => boolean }
/** A flat piece of something: `at` leads there from metres along it, up it and out of it. Where it is no rectangle, `lo` and `hi` say how far down and up it goes at x. */
interface Face { w: number; h: number; at: (x: number, y: number, out: number) => V3; lo?: (x: number) => number; hi?: (x: number) => number }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a: V3): number => hypot(a[0], a[1], a[2]);

/** What a shape is painted with, on average: some builders give every third stone another shade. */
function colourOf(poly: Poly, paint: Paint, from: number, to: number): { c: string; hex: string } {
  if (typeof paint.c === 'string') return { c: paint.c, hex: paint.c };
  const by = new Map<string, number>(), { p, f, g } = poly;
  for (let t = from; t < to; t += to - from > 60 ? 3 : 1) {
    const [a, b, c] = [f[t * 3]! * 3, f[t * 3 + 1]! * 3, f[t * 3 + 2]! * 3], ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!, vx = p[c]! - p[a]!, vy = p[c + 1]! - p[a + 1]!, vz = p[c + 2]! - p[a + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = hypot(nx, ny, nz); if (l < 1e-9) continue;
    const q: Facet = { g: g[t]!, x: (p[a]! + p[b]! + p[c]!) / 3, y: (p[a + 1]! + p[b + 1]! + p[c + 1]!) / 3, z: (p[a + 2]! + p[b + 2]! + p[c + 2]!) / 3, nx: nx / l, ny: ny / l, nz: nz / l }, hex = paint.c(q); by.set(hex, (by.get(hex) ?? 0) + l);
  }
  if (!by.size) return { c: '#808080', hex: '#808080' };
  const list = [...by].sort((a, b) => b[1] - a[1]), most = list[0]![0], sum = list.reduce((a, b) => a + b[1], 0), mix = new THREE.Color(0, 0, 0), one = new THREE.Color(); for (const [hex, k] of list) { one.set(hex); mix.r += one.r * k / sum; mix.g += one.g * k / sum; mix.b += one.b * k / sum; }
  return { c: `#${mix.getHexString()}`, hex: most };
}

const inPoly = (o: readonly (readonly [number, number])[], y: number, z: number): boolean => { let on = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const a = o[i]!, b = o[j]!; if (a[1] > z !== b[1] > z && y < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) on = !on; } return on; };

/** How large it has become where it lies, and a way to ask whether a point is inside it. Null: somebody has moved its corners by hand since, and it is no longer what it says. */
function solidOf(poly: Poly, m: Made, c: string, stuff: Stuff, glow: number): Solid | null {
  let size: V3 = m.size;
  if (m.as === 'loft') { const R = max(...m.rings!.map((k) => max(k.rx ?? k.r ?? 0, k.rz ?? k.r ?? 0) + max(abs(k.x ?? 0), abs(k.z ?? 0)))), ys = m.rings!.map((k) => k.y); size = [2 * R, max(...ys) - min(...ys), 2 * R]; }
  else if (m.as === 'prism') { const ys = m.outline!.map((q) => q[0]), zs = m.outline!.map((q) => q[1]); size = [m.size[0], max(...ys) - min(...ys), max(...zs) - min(...zs)]; }
  else if (m.as === 'cask') size = [2 * m.size[2], m.size[0], 2 * m.size[2]];
  const ring = m.wall, tall = ring ? max(...Array.from({ length: 25 }, (_, i) => ring.top(ring.from + ((ring.to - ring.from) * i) / 24))) : 0; if (ring) size = [2 * ring.r, tall - ring.y0, 2 * ring.r];
  const mid: V3 = ring ? [0, (tall + ring.y0) / 2, 0] : m.as === 'loft' ? [0, min(...m.rings!.map((k) => k.y)) + size[1] / 2, 0] : m.as === 'prism' ? [0, min(...m.outline!.map((q) => q[0])) + size[1] / 2, min(...m.outline!.map((q) => q[1])) + size[2] / 2] : m.as === 'cask' ? [0, size[1] / 2, 0] : [0, 0, 0];
  const o = m.at(...mid), ax = [0, 1, 2].map((i) => { const e: [number, number, number] = [...mid], l: [number, number, number] = [...mid]; e[i]! += size[i]! / 2; l[i]! -= size[i]! / 2; const a = m.at(...e), b = m.at(...l); return sub(a, b); }) as [V3, V3, V3], s: V3 = [len(ax[0]), len(ax[1]), len(ax[2])];
  if (s.some((v) => !(v > 1e-4) || !Number.isFinite(v))) return null;
  const k = [0, 1, 2].map((i) => size[i]! / s[i]!) as [number, number, number], at = (x: number, y: number, z: number): V3 => m.at(mid[0] + x * k[0], mid[1] + y * k[1], mid[2] + z * k[2]);
  const lo: [number, number, number] = [Infinity, Infinity, Infinity], hi: [number, number, number] = [-Infinity, -Infinity, -Infinity]; for (let t = m.from * 3; t < m.to * 3; t++) for (let j = 0; j < 3; j++) { const v = poly.p[poly.f[t]! * 3 + j]!; lo[j] = min(lo[j]!, v); hi[j] = max(hi[j]!, v); }
  // Does it still lie where it says?
  const slack = 0.06 + max(...s) * 0.06, l2: [number, number, number] = [Infinity, Infinity, Infinity], h2: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  if (m.as === 'block') for (let i = 0; i < 8; i++) at((i & 1 ? 0.5 : -0.5) * s[0], (i & 2 ? 0.5 : -0.5) * s[1], (i & 4 ? 0.5 : -0.5) * s[2]).forEach((v, j) => { l2[j] = min(l2[j]!, v); h2[j] = max(h2[j]!, v); });
  else if (m.as === 'prism') for (const x of [-0.5, 0.5]) for (const [y, z] of m.outline!) m.at(x * m.size[0], y, z).forEach((v, j) => { l2[j] = min(l2[j]!, v); h2[j] = max(h2[j]!, v); });
  if (m.as === 'loft' && (m.n ?? 8) > 5) { for (const q of m.rings!) for (let i = 0; i < 8; i++) { const a = i * PI / 4; m.at((q.x ?? 0) + sin(a) * (q.rx ?? q.r ?? 0), q.y, (q.z ?? 0) + cos(a) * (q.rz ?? q.r ?? 0)).forEach((v, j) => { l2[j] = min(l2[j]!, v); h2[j] = max(h2[j]!, v); }); } const wide = max(...s); if ([0, 1, 2].some((j) => { const a = hi[j]! - lo[j]!, b = h2[j]! - l2[j]!; return abs(a - b) > 0.1 + wide * 0.22 || abs(hi[j]! + lo[j]! - h2[j]! - l2[j]!) / 2 > 0.1 + wide * 0.16; })) return null; l2[0] = Infinity; }
  if (l2[0] !== Infinity && [0, 1, 2].some((j) => abs(l2[j]! - lo[j]!) > slack || abs(h2[j]! - hi[j]!) > slack)) return null;
  const u = ax.map((a, i) => [a[0] / s[i]!, a[1] / s[i]!, a[2] / s[i]!] as V3), dot = (p: V3, i: number): number => p[0] * u[i]![0] + p[1] * u[i]![1] + p[2] * u[i]![2], E = 0.01;
  const rad = (y: number): number => { const q = m.rings!; const Y = mid[1] + y * k[1]; for (let i = 0; i + 1 < q.length; i++) if (Y >= q[i]!.y && Y <= q[i + 1]!.y) { const t = (Y - q[i]!.y) / (q[i + 1]!.y - q[i]!.y || 1), a = q[i]!, b = q[i + 1]!; return ((a.r ?? min(a.rx ?? 0, a.rz ?? 0)) * (1 - t) + (b.r ?? min(b.rx ?? 0, b.rz ?? 0)) * t) / k[0]; } return 0; };
  /** Turned on four corners it is a box that draws in: half as wide and half as deep, at a height. */
  const square = m.as === 'loft' && (m.n ?? 8) < 5, half = (y: number, w: 'rx' | 'rz'): number => { const q = m.rings!, Y = mid[1] + y * k[1], of = (r: (typeof q)[number]): number => (r[w] ?? r.r ?? 0) * (superR(PI / 4, r.sq ?? 0) * Math.SQRT1_2 - 0.02); for (let i = 0; i + 1 < q.length; i++) if (Y >= q[i]!.y && Y <= q[i + 1]!.y) { const t = (Y - q[i]!.y) / (q[i + 1]!.y - q[i]!.y || 1); return (of(q[i]!) * (1 - t) + of(q[i + 1]!) * t) / k[w === 'rx' ? 0 : 2]; } return 0; };
  return { m, c, stuff, s, at, glow, lo, hi, in: (p) => { const d = sub(p, o), x = dot(d, 0), y = dot(d, 1), z = dot(d, 2); if (abs(y) > s[1] / 2 - E) return false; if (square) return abs(x) < half(y, 'rx') - E && abs(z) < half(y, 'rz') - E; if (m.as === 'loft') return hypot(x, z) < rad(y) * 0.93 - E; if (ring) { const r = hypot(x, z) * k[0], a = (Math.atan2(x, z) + 2 * PI) % (2 * PI), Y = mid[1] + y * k[1]; return r < ring.r - E && r > ring.r - ring.thick + E && a > ring.from && a < ring.to && Y < ring.top(a) - E; } if (abs(x) > s[0] / 2 - E || abs(z) > s[2] / 2 - E) return false; if (m.as === 'prism') return inPoly(m.outline!, mid[1] + y * k[1], mid[2] + z * k[2]); return true; } };
}

/** A block out of a piece of outline with four corners, so that it can be told what a block is told. */
const hexed = (S: Solid): Solid | null => {
  const o = S.m.outline!; if (o.length !== 4) return null; const [a, b, c, d] = o as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]], L = S.m.size[0], la = (hypot(b[0] - a[0], b[1] - a[1]) + hypot(c[0] - d[0], c[1] - d[1])) / 2, lb = (hypot(d[0] - a[0], d[1] - a[1]) + hypot(c[0] - b[0], c[1] - b[1])) / 2; if (min(la, lb) < 0.01) return null;
  const kx = L / S.s[0], g = (i: 0 | 1, u: number, v: number): number => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v; const k = S.s[0] / L;
  return { ...S, s: [S.s[0], la * k, lb * k], at: (x, y, z) => S.m.at(x * kx, g(0, y / (la * k) + 0.5, z / (lb * k) + 0.5), g(1, y / (la * k) + 0.5, z / (lb * k) + 0.5)) };
};

class Carver {
  private readonly wheels: V3[] = [];
  private readonly s1: number; private readonly s2: number;
  constructor(readonly h: Heap, readonly all: readonly Solid[], readonly signs: boolean, readonly age: Age, /** It grew, or a chisel made a figure of it: no stones laid on stones. */ readonly whole: boolean, /** Indoors. */ readonly room: boolean, /** What is round and flat here is a sign, a shield or a table, not a wheel. */ readonly discs: boolean, /** Cloth that hangs before its walls: from corner to corner. */ private readonly veils: readonly (readonly [V3, V3])[] = []) { this.s1 = h.dice(0, 6.28); this.s2 = h.dice(0, 6.28); this.holes = all.filter((q) => (q.stuff === 'slit' || q.stuff === 'glass') && q.s[1] > 0.5).map((q) => { const w = [...q.s].sort((a, b) => a - b); return { p: q.at(0, 0, 0), w: w[1]! / 2 + 0.11, h: q.s[1] / 2 + 0.05, S: q }; }); }
  /** Windows and slits: there no stones are laid. */
  private readonly holes: readonly { p: V3; w: number; h: number; S: Solid }[];
  /** Where they lie on a face: from x to x, from y to y. */
  private gaps(F: Face): [number, number, number, number][] {
    const out: [number, number, number, number][] = [], n = max(4, ceil(F.w / 0.5)); for (const q of this.holes) { const far = (x: number, y: number): number => { const v = F.at(x, y, 0); return hypot(v[0] - q.p[0], v[2] - q.p[2]) + abs(v[1] - q.p[1]); }; let x = 0, y = F.h / 2, best = Infinity; for (let i = 0; i <= n; i++) for (const Y of [0.1, 0.3, 0.5, 0.7, 0.9]) { const d = far(F.w * i / n, F.h * Y); if (d < best) { best = d; x = F.w * i / n; y = F.h * Y; } } for (let s = 0.3; s > 0.02; s *= 0.6) for (let k = 0; k < 6; k++) for (const [dx, dy] of [[s, 0], [-s, 0], [0, s], [0, -s]] as const) { const d = far(x + dx, y + dy); if (d < best) { best = d; x += dx; y += dy; } } if (best < 0.75 && x > -q.w && x < F.w + q.w) out.push([x - q.w, x + q.w, y - q.h, y + q.h]); }
    return out;
  }
  /** A wall is no board: it has a foot, it bellies, and it has settled. How far out of line it is, at `y` over its foot; `u` runs from -1 to 1 along it, and at its ends it meets its neighbour. */
  private out(y: number, u: number, H: number): number { if (H < 2.6 || this.h.far && H < 4) return 0; const k = this.age === 'kept' ? 0.6 : 1, t = max(0, 1 - max(0, y) / 1.5); return 0.21 * t * t + k * (1 - u * u) * (0.055 * sin(y * 0.95 + this.s1) + 0.045 * sin(u * 3.1 + this.s2)); }

  /** Is that point inside anything else? Then nobody will ever see it. */
  buried(p: V3, self: Solid): boolean { for (const q of this.all) if (q !== self && !self.kin?.includes(q) && q.stuff !== 'glass' && p[0] > q.lo[0] && p[0] < q.hi[0] && p[1] > q.lo[1] && p[1] < q.hi[1] && p[2] > q.lo[2] && p[2] < q.hi[2] && q.in(p)) return true; return false; }
  private lost(F: Face, x: number, y: number, w: number, hh: number, S: Solid): boolean { return this.buried(F.at(x, y, 0.02), S) && [-1, 1].every((a) => [-1, 1].every((b) => this.buried(F.at(x + a * w * 0.42, y + b * hh * 0.42, 0.02), S))); }

  /** Stones in rows on a face, as deep as `deep`. From afar, and higher than one can see it, a sheet. */
  courses(S: Solid, F0: Face, deep: number, o: { odd?: number; field?: boolean; /** Large stones that take turns at its left and right end: how far they reach. */ quoins?: readonly [boolean, boolean]; /** Its slopes are bare: they get a coping. */ rake?: boolean } = {}): void {
    const { h, age } = this, { w, h: H } = F0, F: Face = { ...F0, at: (x, y, out) => F0.at(x, y, out + this.out(y, (x / w) * 2 - 1, H)) }, lo = F.lo ?? (() => 0), hi = F.hi ?? (() => H), sheet: SheetName = o.field ? 'rubble' : 'masonry', foot = F0.at(w / 2, 0, 0)[1], head = F0.at(w / 2, H, 0)[1], up = (head - foot) / H, y1 = h.far ? 0 : up > 0.7 ? max(0, min(H, (HIGH_UP - foot) / up)) : H, shaped = F.hi !== undefined || F.lo !== undefined;
    if (this.lost(F, w / 2, H / 2, w, H, S) && this.lost(F, w / 2, H / 2, w * 0.5, H * 0.5, S)) return;
    const cut = H - y1 < 1.2 && !h.far ? H : y1, bend = shaped ? 0.35 : H > 2.6 ? (h.far ? 2.4 : 1.2) : 9;
    // Between its top and its foot a band of stones stands out and throws a shadow; so does one under the coping.
    if (up > 0.7 && w > 2.2 && H > 4.2 && !shaped && !o.field) for (const y of H > 7 ? [H * 0.36, H * 0.70] : [H * 0.56]) this.band(S, F, 0, w, y, 0.20, 0.10);
    if (cut < H) {
      h.sheet(sheet, 0, w, cut, H, S.c, (x, y, z) => F.at(x, y, z - 0.01), { top: F.hi ?? null, foot: (x) => max(cut, lo(x)), step: bend, k: 1.12 });
      // Up there only those are single stones that stand out, so that its edge against the sky is none that somebody has drawn with a ruler.
      const far_ = !h.far && !shaped ? this.gaps(F) : []; if (!h.far && !shaped) for (let n = round(w * (H - cut) * 0.30); n > 0; n--) { const x = h.dice(0.3, w - 0.3), y = h.dice(cut + 0.2, H - 0.2); if (this.around(far_, x - 0.45, x + 0.45, y, 0.4).length === 1 && !this.lost(F, x, y, 0.6, 0.4, S)) this.stone(S, F, x, y, h.dice(0.4, 0.95), h.dice(0.3, 0.46), 0.2, h.dice(0.02, 0.07)); }
    }
    if (cut <= 0) return;
    h.sheet('plaster', 0, w, 0, cut, o.rake ? S.c : DARK, (x, y, z) => F.at(x, y, z - (o.rake ? 0.03 : age === 'ruined' && deep > 0.2 ? 0.17 : min(0.09, deep * 0.5))), { top: (x) => (shaped && !o.rake ? min(cut, hi(x), hi(max(0, x - 0.32)), hi(min(w, x + 0.32))) - 0.10 : min(cut, hi(x))), foot: lo, k: 0.8, step: bend, mute: true });
    this.root(S, F, sheet, w, 0, cut, up, foot, bend, lo, hi); const holes = this.gaps(F), deepest = (-0.5 - foot) / max(0.2, up), many = o.field && w * cut > 14 ? 1.4 : max(1, min(1.5, Math.sqrt((w * cut) / 60))), q0 = o.quoins ?? [false, false];
    for (const [j, [y, rh]] of (o.field ? rowsOf(h, 0, cut, 0.66 * many) : rowsOf(h, 0, cut, (cut < 1.4 ? 0.9 : 1) * many)).entries()) {
      if (y + rh / 2 < deepest) continue; const long = (j + (o.odd ?? 0)) % 2 === 0, end = [q0[0] ? (long ? 0.78 : 0.46) : 0, q0[1] ? (long ? 0.78 : 0.46) : 0] as const;
      if (w > 1.9) for (const e of [0, 1] as const) if (end[e]) { const x = e ? w - end[e]! / 2 : end[e]! / 2; if (y <= hi(x) && !this.lost(F, x, y, end[e]!, rh, S)) this.stone(S, F, x, y, end[e]! + 0.05, rh, min(deep + 0.1, 0.42), 0.045, 'block'); }
      let x = w > 1.9 ? end[0] : 0; const to = w > 1.9 ? w - end[1] : w;
      while (x < to - 0.02) {
        let q = o.field ? h.dice(0.28, 0.62) * many : (h.r() < 0.22 ? h.dice(0.30, 0.48) : h.dice(0.55, 1.2)) * many; if (to - x - q < 0.26) q = to - x; let a = x, b = min(to, x + q); x += q;
        if (shaped) { const inside = (v: number): boolean => y - rh * 0.42 <= hi(v) && y + rh * 0.42 >= lo(v); if (!inside((a + b) / 2) && !inside(a) && !inside(b)) continue; for (let i = 0; i < 8 && !inside(a); i++) a += (b - a) * 0.18; for (let i = 0; i < 8 && !inside(b); i++) b -= (b - a) * 0.18; if (b - a < 0.1) continue; }
        for (const [p0, p1] of this.around(holes, a, b, y, rh)) { const mid = (p0 + p1) / 2, ww = p1 - p0; if (this.lost(F, mid, y, ww, rh, S)) continue; const u = y / H;
        if (age === 'ruined' && y > 0.8 && h.r() < 0.035 + 0.05 * u) continue;
        const proud = h.r() < (age === 'ruined' ? 0.13 : age === 'sunk' ? 0.10 : 0.05) ? h.dice(0.03, 0.09) : h.dice(-0.024, 0.016); this.stone(S, F, mid, y, ww, rh, deep, proud, o.field ? 'stone' : 'ashlar', shaped ? { lo, hi } : null); }
      }
    }
    if (o.rake && F.hi && !h.far) this.rake(S, F, hi);
  }
  /** On a slope one sees some metres of a wall that were meant for the ground: there it is a sheet. */
  private root(S: Solid, F: Face, sheet: SheetName, w: number, y0: number, y1: number, up: number, foot: number, bend: number, lo: ((x: number) => number) | null = null, hi: ((x: number) => number) | null = null): void { const to = min(y1, (-0.35 - foot) / max(0.2, up)); if (to - y0 > 0.3) this.h.sheet(sheet, 0, w, y0, to, S.c, (x, y, z) => F.at(x, y, z - 0.03), { step: bend, k: 1.12, foot: lo, top: hi ? (x) => min(to, hi(x)) : null }); }
  /** What is left of a stone from a to b beside the holes in its row. */
  private around(holes: readonly (readonly [number, number, number, number])[], a: number, b: number, y: number, rh: number): [number, number][] { let l: [number, number][] = [[a, b]]; for (const [x0, x1, y0, y1] of holes) { if (y + rh * 0.4 < y0 || y - rh * 0.4 > y1) continue; l = l.flatMap(([p, q]): [number, number][] => (q <= x0 || p >= x1 ? [[p, q]] : [[p, x0], [x1, q]] as [number, number][])).filter(([p, q]) => q - p > 0.09); } return l; }
  private veiled(F: Face, x: number, y: number, w: number): boolean { return this.veils.length > 0 && [-0.45, 0, 0.45].some((e) => { const p = F.at(x + e * w, y, 0.15); return this.veils.some(([a, b]) => [0, 1, 2].every((i) => p[i]! > a[i]! - 0.36 && p[i]! < b[i]! + 0.36)); }); }
  /** One stone of a wall, cut to the slope where there is one. */
  private stone(S: Solid, F: Face, x: number, y: number, w: number, hh: number, deep: number, out: number, part = 'ashlar', cut: { lo: (x: number) => number; hi: (x: number) => number } | null = null): void {
    const { h } = this; if (out > 0 && this.veiled(F, x, y, w)) out = -0.01; const t = h.dice(-0.012, 0.012) * (this.age === 'kept' ? 1 : 2.2), turned = h.r() < 0.5 ? -1 : 1, field = part === 'stone'; if (part === 'ashlar' && w < hh * 1.15) part = 'block';
    h.lay(part, { to: [w - 0.012, field ? hh * h.dice(1.0, 1.12) : hh - 0.012, deep], c: S.c, k: h.dice(0.86, 1.20) * 1.08, by: (p, r, d) => { const X = x + turned * p; let Y = y + r + t * p; if (cut) Y = max(cut.lo(X) + 0.0, min(cut.hi(X) - 0.02, Y)); return F.at(X, Y, d - deep / 2 + out); } });
  }
  /** A course that stands out. */
  private band(S: Solid, F: Face, x0: number, x1: number, y: number, hh: number, out: number): void {
    const { h } = this, w = x1 - x0; if (h.far) { h.sheet('masonry', x0, x1, y - hh / 2, y + hh / 2, S.c, (x, q, z) => F.at(x, q, z + out), { k: 1.25 }); return; }
    const n = max(1, round(w / 0.82)), holes = this.gaps(F); for (let i = 0; i < n; i++) { if (this.age === 'ruined' && h.r() < 0.16) continue; const l = w / n, x = x0 + (i + 0.5) * l, t = h.dice(-0.012, 0.012); if (this.around(holes, x - l / 2, x + l / 2, y, hh).length !== 1 || this.veiled(F, x, y, l) || this.lost(F, x, y, l, hh, S)) continue; h.lay('ashlar', { to: [l - 0.012, hh, 0.30], c: S.c, k: h.dice(1.0, 1.2), by: (p, r, d) => F.at(x + p, y + r + t * p - 0.05 * max(0, d) , d - 0.15 + out) }); }
  }
  /** Flat stones up the slopes of a gable, over the ends of its rows. */
  private rake(S: Solid, F: Face, hi: (x: number) => number): void {
    const { h } = this, n = 48, pts = Array.from({ length: n + 1 }, (_, i) => [F.w * i / n, hi(F.w * i / n)] as const); let i = 0;
    const [px, py] = pts.reduce((a, b) => (b[1] > a[1] ? b : a)); if (px > 0.5 && px < F.w - 0.5) this.stone(S, F, px, py - 0.30, 0.95, 0.56, 0.34, 0.03, 'block', { lo: () => 0, hi });
    while (i < n) { let j = i + 1; const s = (pts[j]![1] - pts[i]![1]) / (pts[j]![0] - pts[i]![0]); while (j < n && abs((pts[j + 1]![1] - pts[j]![1]) / (pts[j + 1]![0] - pts[j]![0]) - s) < 0.12) j++; const [xa, ya] = pts[i]!, [xb, yb] = pts[j]!, l = hypot(xb - xa, yb - ya); i = j; if (abs(s) < 0.15 || abs(s) > 6 || l < 0.6) continue; const m = max(1, round(l / 0.85)); for (let k = 0; k < m; k++) { const t0 = (k + 0.5) / m, slip = h.dice(-0.02, 0.03); h.lay('block', { to: [l / m - 0.008, 0.16, 0.46], c: S.c, k: h.dice(1.0, 1.2), by: (p, r, d) => { const t = t0 + p / l; return F.at(xa + (xb - xa) * t - (yb - ya) / l * r, ya + (yb - ya) * t + (xb - xa) / l * r + 0.03 + slip, d - 0.12); } }); } }
  }
  /** What stands on a battlement: courses of its own and a coping that throws the water off; or what is left of that. */
  private merlon(S: Solid): boolean {
    const { h, age } = this, [w, hi, d] = S.s, foot = S.at(0, -hi / 2, 0)[1]; if (foot < 2.4 || hi < 0.36 || hi > 1.7 || w > 1.6 || d > 1.6 || w < 0.3 || S.at(0, 1, 0)[1] - S.at(0, 0, 0)[1] < 0.9 || !this.all.some((q) => q !== S && q.in(S.at(0, -hi / 2 - 0.12, 0)))) return false; const p = S.at(0, hi / 2 + 0.15, 0); if (this.buried(p, S)) return false;
    const luck = age === 'kept' ? 1 : h.r(), left = luck < 0.30 ? h.dice(0.15, 0.35) : luck < 0.62 ? h.dice(0.45, 0.75) : 1, lx = age === 'kept' ? h.dice(-0.012, 0.012) : h.dice(-0.09, 0.09), lz = age === 'kept' ? 0 : h.dice(-0.07, 0.07), at = (x: number, y: number, z: number): V3 => S.at(x + lx * (y + hi / 2), y, z + lz * (y + hi / 2)), top = hi * left - (left === 1 ? 0.10 : 0);
    if (h.far) { h.lay('block', { to: [w, top + 0.1, d], c: S.c, k: 1.1, by: (a, b, c) => at(a, -hi / 2 + top / 2 + b, c) }); if (left === 1) h.lay('slab', { to: [w + 0.16, 0.16, d + 0.16], c: S.c, k: 1.2, by: (a, b, c) => at(a, hi / 2 - 0.02 + b, c) }); return true; }
    const n = max(1, round(top / 0.36)); for (let j = 0; j < n; j++) { const m = (j % 2) + (w > 0.8 ? 1 : 0) || 1, rh = top / n; for (let i = 0; i < m; i++) { if (left < 1 && j === n - 1 && m > 1 && i === 1) continue; const l = w / m, t = h.dice(-0.02, 0.02); h.lay('block', { to: [l - 0.01, rh - 0.008, d * (1 + h.dice(-0.02, 0.05))], c: S.c, k: h.dice(0.95, 1.2), by: (a, b, c) => at(-w / 2 + (i + 0.5) * l + a, -hi / 2 + (j + 0.5) * rh + b + t * a, c) }); } }
    if (left === 1) h.lay('block', { to: [w + 0.17, 0.17, d + 0.17], c: S.c, k: 1.2, by: (a, b, c) => at(a, hi / 2 - 0.03 + b + (b > 0 ? 0.10 * (1 - abs(c) / (d / 2 + 0.085)) - 0.03 : 0), c) });
    else for (let i = 0; i < 2; i++) h.lay('stone', { to: [h.dice(0.24, 0.4), h.dice(0.2, 0.3), h.dice(0.24, 0.4)], c: S.c, k: 1.1, r: [h.dice(-0.4, 0.4), h.dice(0, 6), h.dice(-0.4, 0.4)], p: at(h.dice(-0.3, 0.3) * w, -hi / 2 + top + 0.08, h.dice(-0.3, 0.3) * d) }); return true;
  }
  /** A hole in a wall: a slit one shoots from, or a window. Its cheeks run in at a slant, it has a lintel and a sill, and a wide one a hood. */
  private frame(S: Solid): Face | null {
    const { h } = this, stony = (p: V3): Solid | undefined => this.all.find((a) => (a.stuff === 'ashlar' || a.stuff === 'field') && a.in(p)), q = this.faces(S).filter((e) => abs(e.flat) < 0.5 && e.F.h > 0.5).map((e) => { const T = S.s[e.ax[2]]!, F: Face = S.stuff === 'slit' || T > 0.1 ? { ...e.F } : e.F; return { ...e, F, in: stony(e.F.at(e.F.w / 2, e.F.h / 2, -T - 0.14)), free: !this.buried(e.F.at(e.F.w / 2, e.F.h / 2, 0.10), S) }; }).filter((e) => e.in && e.free)[0]; if (!q) return null;
    const { F } = q, w = F.w, H = F.h, { c } = q.in!, slit = S.stuff === 'slit';
    if (slit) h.sheet('plaster', -0.05, w + 0.05, -0.02, H + 0.02, '#15120f', (x, y, z) => F.at(x, y, z - 0.03), { mute: true, k: 0.5, step: 9 });
    if (h.far) { h.lay('block', { to: [w + 0.5, 0.26, 0.26], c, k: 1.2, by: (a, b, d) => F.at(w / 2 + a, H + 0.12 + b, d - 0.04) }); return F; }
    for (const s of [-1, 1]) { const n = max(2, round(H / 0.42)), rh = H / n; for (let j = 0; j < n; j++) { const l = j % 2 ? 0.20 : 0.30; h.lay('block', { to: [l, rh - 0.01, 0.30], c, k: h.dice(0.98, 1.2), by: (a, b, d) => { const x = a * s; return F.at(s < 0 ? -l / 2 + 0.02 + x : w + l / 2 - 0.02 + x, (j + 0.5) * rh + b, d - 0.09 + 0.10 * (a / l + 0.5)); } }); } }
    h.lay('block', { to: [w + 0.62, 0.27, 0.34], c, k: 1.14, by: (a, b, d) => F.at(w / 2 + a, H + 0.13 + b, d - 0.06) }); h.lay('slab', { to: [w + 0.56, 0.15, 0.36], c, k: 1.1, by: (a, b, d) => F.at(w / 2 + a, -0.07 + b - 0.12 * max(0, d), d - 0.03) });
    if (w > 0.42 && !slit) for (const s of [-1, 1]) { const l = hypot(w / 2 + 0.30, 0.34); h.lay('ashlar', { to: [l + 0.06, 0.13, 0.20], c, k: 1.2, by: (a, b, d) => { const t = a / l + 0.5; return F.at(w / 2 + s * (w / 2 + 0.30) * (1 - t), H + 0.27 + 0.34 * t + b, d + 0.02); } }); }
    // Behind sill and lintel, where a whole row would not have fitted.
    for (const y of [-0.28, H + 0.40]) h.lay('block', { to: [w + 0.46, 0.34, 0.26], c, by: (a, b, d) => F.at(w / 2 + a, y + b, d - 0.17) });
    return F;
  }

  /** Boards on a face, upright or lying. */
  boards(S: Solid, F: Face, thick: number, upright: boolean, o: { wide?: number; back?: boolean } = {}): void {
    const { h } = this, { w, h: H } = F; if (this.lost(F, w / 2, H / 2, w, H, S) && this.lost(F, w / 2, H / 2, w * 0.5, H * 0.5, S)) return;
    const across = upright ? w : H, along = upright ? H : w, wide = (o.wide ?? 0.27) * (h.far ? 4.5 : 1), n = max(1, round(across / wide)), b = across / n, bits = max(1, round(along / 3.6)), lo = F.lo ?? (() => 0), hi = F.hi ?? (() => H), shaped = F.lo !== undefined || F.hi !== undefined;
    if (o.back !== false && (n > 1 || shaped)) h.sheet('plaster', 0, w, 0, H, '#2d231b', (x, y, z) => F.at(x, y, z - thick * 0.75), { top: F.hi ?? null, foot: F.lo ?? null, step: 9, mute: true });
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * b, gap = n > 1 ? 0.012 : 0; if (shaped && !upright) { const y = c; let x0 = 0, x1 = w; const inside = (x: number): boolean => y <= hi(x) && y >= lo(x); while (x0 < w && !inside(x0)) x0 += w / 40; while (x1 > x0 && !inside(x1)) x1 -= w / 40; if (x1 - x0 < 0.05) continue; const l = x1 - x0; h.lay('plank', { to: [l, b - gap, thick], c: S.c, k: h.dice(0.84, 1.18), by: (p, r, d) => F.at((x0 + x1) / 2 + p, c + r, d - thick / 2) }); continue; }
      const from = shaped ? min(lo(c - b / 2), lo(c + b / 2)) : 0, l0 = lo(c - b / 2), l1 = lo(c + b / 2), h0 = hi(c - b / 2), h1 = hi(c + b / 2);
      if (shaped) { if (max(h0, h1) - from < 0.05) continue; h.lay('plank', { to: [1, b - gap, thick], c: S.c, k: h.dice(0.84, 1.18), by: (p, r, d) => { const t = r / b + 0.5, a = l0 + (l1 - l0) * t, e = h0 + (h1 - h0) * t; return F.at(c + r, a + (e - a) * (p + 0.5), d - thick / 2); } }); continue; }
      for (let j = 0; j < bits; j++) { const l = along / bits, m = (j + 0.5) * l, slip = n > 1 ? h.dice(-0.012, 0.012) : 0, out = n > 1 ? h.dice(-0.007, 0.007) : 0, tilt = n > 1 ? h.dice(-0.004, 0.004) : 0; if (upright ? this.lost(F, c, m, b, l, S) : this.lost(F, m, c, l, b, S)) continue; h.lay('plank', { to: [l + (bits > 1 ? 0.01 : 0), b - gap, thick], c: S.c, k: n > 1 ? h.dice(0.84, 1.18) : 1, by: (p, r, d) => (upright ? F.at(c + r + tilt * p, m + p + slip, d - thick / 2 + out) : F.at(m + p + slip, c + r + tilt * p, d - thick / 2 + out)) }); }
    }
  }
  /** Rows of slates or mats of straw down a face whose top is its upper end. Where it gets narrower, `lo`, `hi` and `at` have seen to that. */
  tiles(S: Solid, F: Face, straw: boolean, narrow: ((t: number) => number) | null = null): void {
    const { h } = this, { w, h: L } = F, laid = S.laid ?? (straw ? 'straw' : 'slate'), turf = laid === 'turf', smooth = laid === 'felt' || laid === 'clay' || laid === 'copper'; if (this.lost(F, w / 2, L / 2, w, L, S)) return;
    if (h.far && smooth || laid === 'felt' || laid === 'clay') { h.sheet(laid === 'felt' ? 'felt' : 'plaster', 0, w, -0.05, L, S.c, (x, y, z) => { const t = max(0, y / L), k = narrow ? narrow(t) : 1; return F.at(w / 2 + (x - w / 2) * k, y, z + 0.05 + 0.03 * sin(x * 2.3) * sin(y * 1.9)); }, { laid: true, step: h.far ? 2.5 : 0.6, mute: laid !== 'felt' }); if (!this.buried(F.at(w / 2, L * 0.4, -0.22), S)) h.sheet('plaster', 0, w, -0.05, L, '#54432f', (x, y, z) => { const k = narrow ? narrow(max(0, y / L)) : 1; return F.at(w / 2 + (x - w / 2) * k, y, -0.02 - z); }, { laid: true, step: 2, mute: true }); return; }
    h.sheet(h.far ? (straw ? 'thatched' : 'shingled') : 'plaster', 0, w, 0, L, h.far ? S.c : '#2f2720', (x, y, z) => { const t = y / L, k = narrow ? narrow(t) : 1; return F.at(w / 2 + (x - w / 2) * k, y, z + (h.far ? 0.03 : -0.01)); }, { laid: true, step: h.far ? 3 : 2, mute: !h.far });
    if (!this.buried(F.at(w / 2, L * 0.4, -0.22), S)) h.sheet('plaster', 0, w, -0.08, L, '#54432f', (x, y, z) => { const t = y / L, k = narrow ? narrow(t) : 1; return F.at(w / 2 + (x - w / 2) * k, y, -0.03 - z); }, { laid: true, step: h.far ? 3 : 2, mute: true });
    if (h.far) return;
    if (laid === 'copper' && !narrow || laid === 'copper' && w > 1.4) { const n = max(1, round(w / 0.66)), q = max(1, round(L / 1.6)); for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const l = L / q, x0 = -w / 2 + (i + 0.5) * w / n, s0 = (j + 0.5) * l, lift = h.dice(0, 0.008); h.lay('seam', { to: [l + 0.09, null, w / n + 0.006], c: S.c, k: h.dice(0.88, 1.14), by: (a, b, d) => { const s = min(L, max(-0.05, s0 - a)), k = narrow ? narrow(max(0, min(1, s / L))) : 1; return F.at(w / 2 + (x0 + d) * k, s, 0.03 + lift + b + (a / l) * 0.03); } }); } return; }
    const big = min(1.7, max(1, Math.sqrt((w * L) / 34))), e = straw ? 0.42 : 0.32 * big, n = max(1, ceil(L / e)), k0 = (L / n / e) * (straw ? 1 : big);
    const pulled = (at: number, k: number, r: number): number => (narrow ? narrow(min(1, max(0, (at + r) / L))) / k : 1), single = (low: number, x0: number, ww: number, l: number, lift: number, skew: number, k: number, part: string, tone: number): void => { h.lay(part, { to: [l, turf ? 0.18 : straw ? 0.12 : 0.045, straw ? ww * 1.14 : ww], c: S.c, k: tone, calm: straw, by: (p, r, d) => { const s = low + l / 2 - p, f = pulled(low, k, l / 2 - p); return F.at(w / 2 + (x0 + d) * f + skew * p, min(s, L + 0.01), (straw ? 0.03 : 0.012) + lift + r + ((p / l) + 0.5) * (straw ? 0.02 : 0.034)); } }); };
    for (let i = 0; i < n; i++) {
      const y = i * (L / n), k = narrow ? narrow(min(1, (y + 0.1) / L)) : 1, W = w * k, l = straw ? 1.0 : 0.58 * k0;
      if (!straw && i && W > 1.0) {
        const m = max(1, round(W / (2.1 * big))), ww = (W + 0.03) / m; for (let j = 0; j < m; j++) { const x0 = -W / 2 - 0.015 + (j + 0.5) * ww, low = y + h.dice(-0.015, 0.015), lift = h.dice(0, 0.012), turned = h.r() < 0.5 ? -1 : 1; h.lay(laid === 'scale' ? 'scalerow' : laid === 'shingle' ? 'shinglerow' : 'slaterow', { to: [ww, 0.055, l], c: S.c, k: h.dice(0.92, 1.12), by: (p, r, d) => { const s = low + l / 2 - d, f = pulled(low, k, l / 2 - d); return F.at(w / 2 + (x0 + turned * p) * f, min(s, L + 0.01), 0.010 + lift + r + (d / l + 0.5) * 0.034); } }); }
        for (let q = round(W * 0.35 * h.r()); q > 0; q--) single(y - h.dice(0.02, 0.09), h.dice(-W / 2 + 0.2, W / 2 - 0.2), h.dice(0.26, 0.4) * big, l, h.dice(0.02, 0.035), h.dice(-0.08, 0.08), k, 'slate', h.dice(0.85, 1.25)); continue;
      }
      for (let x = -W / 2 - (straw ? h.dice(0, 0.2) : h.dice(0, 0.15)); x < W / 2 - 0.04;) {
        const q = straw ? h.dice(0.7, 1.05) : h.dice(0.26, 0.42) * big, a = max(-W / 2 - 0.02, x), b = min(W / 2 + 0.02, x + q); x += straw ? q * 0.8 : q + 0.008; if (b - a < 0.07) continue; const x0 = (a + b) / 2, ww = b - a, lift = h.dice(0, 0.016), low = y + (straw ? h.dice(-0.08, 0.10) * (i ? 1 : 0.2) : h.dice(-0.02, 0.02)), skew = h.dice(-0.03, 0.03);
        single(low, x0, ww, l, lift, skew, k, turf ? 'turf' : straw ? 'mat' : laid === 'shingle' ? 'shingle' : 'slate', straw ? 1.02 : h.dice(0.78, 1.2));
        if (!i && !straw) h.lay('slate', { to: [l, 0.03, ww], c: S.c, k: 0.6, by: (p, r, d) => { const s = low + l / 2 - p, f = pulled(low, k, l / 2 - p); return F.at(w / 2 + (x0 + d) * f + skew * p, min(s, L + 0.01), -0.01 + lift - r + ((p / l) + 0.5) * 0.034); } });
      }
    }
  }
  /** Straw or stones lying flat. */
  flags(S: Solid, F: Face, thick: number): void {
    const { h } = this, { w, h: H } = F; if (this.lost(F, w / 2, H / 2, w, H, S) && this.lost(F, w / 2, H / 2, w * 0.6, H * 0.6, S)) return;
    if (h.far || w * H > 22) { h.sheet('masonry', 0, w, 0, H, S.c, (x, y, z) => F.at(x, y, z), { step: 4 }); return; }
    const nx = max(1, round(w / 0.95)), ny = max(1, round(H / 0.72)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = w / nx, b = H / ny, x = (i + 0.5) * a, y = (j + 0.5) * b; if (this.lost(F, x, y, a, b, S)) continue; h.lay('slab', { to: [a - 0.012, thick, b - 0.012], c: S.c, k: h.dice(0.86, 1.14), by: (p, r, d) => F.at(x + p, y + d, r - thick / 2) }); }
  }

  /** Posts of masonry set side by side, each as high as it likes: one wall with a broken top, or its joints would run from top to bottom. */
  columns(list: readonly Solid[]): void {
    const { h } = this, a = list[0]!, w = a.s[0], D = a.s[2], n = list.length, W = w * n, foot = list.map((q) => -q.s[1] / 2), top = max(...list.map((q) => q.s[1])), of = (x: number): Solid => list[max(0, min(n - 1, floor(x / w)))]!; void foot;
    for (const e of [-1, 1]) { const F: Face = { w: W, h: top, hi: (x) => of(e > 0 ? x : W - x).s[1], at: (x, y, out) => { const X = e > 0 ? x : W - x, q = of(X), i = list.indexOf(q); return q.at(X - (i + 0.5) * w, y - q.s[1] / 2, e * (D / 2 + out)); } }; this.courses({ ...a, kin: list }, F, min(0.30, D * 0.48), { field: a.stuff === 'field' }); }
    list.forEach((q, i) => {
      const H = q.s[1]; if (h.far) h.sheet('masonry', 0, w, 0, D, q.c, (x, y, z) => q.at(x - w / 2, H / 2 + z, D / 2 - y)); else { const m = max(1, round(D / 0.6)); for (let j = 0; j < m; j++) h.lay('block', { to: [D / m - 0.012, 0.30, w + 0.02], c: q.c, k: h.dice(0.86, 1.12), by: (x, y, z) => q.at(z, H / 2 - 0.13 + y + 0.02 * ((i + j) % 2), (j + 0.5) * D / m - D / 2 + x) }); }
      for (const e of [-1, 1]) { const next = list[i + e], low = next ? next.s[1] : 0; if (H - low > 0.12) this.courses({ ...q, kin: list }, { w: D, h: H - low, at: (x, y, out) => q.at(e * (w / 2 + (next ? out : min(out, 0.05))), low - H / 2 + y, (e > 0 ? -1 : 1) * (x - D / 2)) }, 0.26, { odd: 1 }); }
    });
  }

  /** The six faces of a block, each with its own up: the way that leads most upwards. */
  faces(S: Solid): { F: Face; flat: number; /** Its own ways: across, up, out. */ ax: readonly [number, number, number]; e: number }[] {
    const o = S.at(0, 0, 0), dir = [0, 1, 2].map((i) => { const e: [number, number, number] = [0, 0, 0]; e[i] = S.s[i]! / 2; const v = sub(S.at(...e), o), l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l] as V3; });
    return [0, 1, 2].flatMap((n) => [-1, 1].map((e) => { const [a, b] = [0, 1, 2].filter((i) => i !== n) as [number, number], flat = dir[n]![1] * e; let up = abs(dir[a]![1]) > abs(dir[b]![1]) ? a : b; if (abs(flat) > 0.8) up = S.s[a]! > S.s[b]! ? b : a; const u = up === a ? b : a, sg = dir[up]![1] < -0.01 ? -1 : 1, W = S.s[u]!, H = S.s[up]!;
      return { F: { w: W, h: H, at: (x: number, y: number, out: number): V3 => { const q: [number, number, number] = [0, 0, 0]; q[u] = x - W / 2; q[up] = sg * (y - H / 2); q[n] = e * (S.s[n]! / 2 + out); return S.at(...q); } }, flat, ax: [u, up, n] as const, e }; }));
  }
  /** A wall of clay: rounded at its corners and at its head, and no two hands' breadths of it quite level. */
  clay(S: Solid): boolean {
    const { h } = this, [W, H, D] = S.s; if (H < 0.12 || min(W, D) < 0.12) return false; const up = S.at(0, 1, 0)[1] - S.at(0, 0, 0)[1]; if (abs(up) < 0.9) return false;
    const r = min(0.42, W * 0.3, D * 0.3), sx = W - 2 * r, sz = D - 2 * r, q = (PI / 2) * r, P = 2 * (sx + sz) + 4 * q, cap = min(0.24, H * 0.4, min(W, D) * 0.36), s1 = this.s1, s2 = this.s2, big = min(W, D) > 1.5;
    /** Round its plan from the middle of nowhere: point and way out. */
    const plan = (t: number): [number, number, number, number] => { t = ((t % P) + P) % P; const legs: [number, (u: number) => [number, number, number, number]][] = [[sx, (u) => [-sx / 2 + u, D / 2, 0, 1]], [q, (u) => { const a = PI / 2 - u / r; return [sx / 2 + cos(a) * r, sz / 2 + sin(a) * r, cos(a), sin(a)]; }], [sz, (u) => [W / 2, sz / 2 - u, 1, 0]], [q, (u) => { const a = -u / r; return [sx / 2 + cos(a) * r, -sz / 2 + sin(a) * r, cos(a), sin(a)]; }], [sx, (u) => [sx / 2 - u, -D / 2, 0, -1]], [q, (u) => { const a = -PI / 2 - u / r; return [-sx / 2 + cos(a) * r, -sz / 2 + sin(a) * r, cos(a), sin(a)]; }], [sz, (u) => [-W / 2, -sz / 2 + u, -1, 0]], [q, (u) => { const a = PI - u / r; return [-sx / 2 + cos(a) * r, sz / 2 + sin(a) * r, cos(a), sin(a)]; }]]; for (const [l, f] of legs) { if (t <= l) return f(t); t -= l; } return legs[0]![1](0); };
    const F = (t: number, y: number, out: number): V3 => { const [x, z, nx, nz] = plan(t), wob = big ? 0.045 * sin(t * 1.1 + s1 + y * 0.7) + 0.030 * sin(t * 2.7 + s2 - y * 1.3) + 0.14 * max(0, 1 - y / 0.9) ** 2 : 0.012 * sin(t * 3 + s1), over = max(0, y - (H - cap)), a = over / (cap * 1.45), inn = cap * (1 - cos(a * PI / 2)), Y = over ? H - cap + cap * sin(a * PI / 2) : y; return S.at(x + nx * (out + wob - inn), Y - H / 2, z + nz * (out + wob - inn)); };
    h.sheet('plaster', 0, P, 0, H + cap * 0.4, S.c, F, { clear: true, k: 1.16, step: h.far ? 1.6 : 0.42 });
    const top = (x: number, z: number): V3 => S.at(x * (W - cap * 1.2), H / 2 - 0.015, z * (D - cap * 1.2)); if (!this.buried(S.at(0, H / 2 + 0.05, 0), S)) h.sheet('plaster', 0, W, 0, D, S.c, (x, y, z) => { const v = top(x / W - 0.5, 0.5 - y / D); return [v[0], v[1] + z, v[2]]; }, { step: 2, k: 1.1, mute: true }); return true;
  }
  /** One part as large as the whole of it, lying along its longest way, its broad side out. */
  single(S: Solid, part: string, o: { k?: number; turn?: boolean } = {}): void {
    const by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], [l, m, t] = by; const flat = o.turn ? [l, t, m] : [l, m, t];
    this.h.lay(part, { to: [S.s[flat[0]!]!, S.s[flat[1]!]!, S.s[flat[2]!]!], c: S.c, k: o.k ?? 1, by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[flat[0]!] = a; q[flat[1]!] = b; q[flat[2]!] = d; return S.at(...q); } });
  }
  block(S: Solid): boolean {
    if (this.room && S.stuff === 'field' && S.s[1] < 1.35) S = { ...S, stuff: 'ashlar' };
    if (S.stuff === 'clay') return this.clay(S); if (S.stuff === 'felt' || S.stuff === 'bone') return false;
    const [T, M, L] = [...S.s].sort((a, b) => a - b) as [number, number, number], { h } = this;
    if (S.stuff === 'slit') return this.frame(S) !== null || this.buried(S.at(0, 0, 0), S);
    if (S.stuff === 'glass') { const G = S.s[1] > 0.5 ? this.frame(S) : null; if (G) { const n = max(1, round(G.h / 0.95)); for (let j = 0; j < n; j++) h.lay('pane', { to: [G.w, G.h / n, null], c: S.c, glow: S.glow, by: (x, y, z) => G.at(G.w / 2 + x, (j + 0.5) * G.h / n + y, z + 0.03) }); return true; } let laid = 0; for (const { F, ax } of this.faces(S)) if (S.s[ax[2]]! === T && min(F.w, F.h) > 0.12) { const nx = max(1, round(F.w / 0.75)), ny = max(1, round(F.h / 0.95)); if (T > 0.4 || this.lost(F, F.w / 2, F.h / 2, F.w, F.h, S)) continue; laid++; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) h.lay('pane', { to: [F.w / nx, F.h / ny, null], c: S.c, glow: S.glow, by: (x, y, z) => F.at((i + 0.5) * F.w / nx + x, (j + 0.5) * F.h / ny + y, z) }); } return laid > 0; }
    // A slab as tall as a man, by itself among giants: it is one stone.
    if (this.whole && S.stuff === 'ashlar' && T < M * 0.45 && S.s[1] > T * 2.5 && S.s[1] > 1.2 && T > 0.5) return false;
    if (S.stuff === 'ashlar' || S.stuff === 'field') {
      const field = S.stuff === 'field'; if (this.merlon(S)) return true;
      if (this.age === 'ruined' && S.lo[1] > 2.6 && L < 1.4 && ![0.1, 0.35].some((e) => this.all.some((q) => q !== S && q.in([(S.lo[0] + S.hi[0]) / 2, S.lo[1] - e, (S.lo[2] + S.hi[2]) / 2])))) return true;
      // Thin plates on a wall stood for single stones that stand out; it has such of its own now.
      if (T < 0.17 && L < 1.1 && this.all.some((q) => q !== S && q.stuff === 'ashlar' && q.s[1] > 1.5 && (q.in(S.at(0, 0, T)) || q.in(S.at(0, 0, -T)) || q.in(S.at(T, 0, 0)) || q.in(S.at(-T, 0, 0))))) return true;
      // Upright and thin and all by itself: somebody has cut signs into it.
      if (this.signs && T < 0.34 && M > 0.42 && M < 1.5 && L > 0.5 && L < 3) { const f = this.faces(S).filter((q) => S.s[q.ax[2]]! === T && abs(q.flat) < 0.5); if (f.length === 2 && f[0]!.F.h > f[0]!.F.w * 0.9) { const q = f.find((e) => e.e > 0)!.F; for (const part of ['stele', 'steleback']) h.lay(part, { to: [q.w, q.h, T], c: S.c, k: 1.05, by: (x, y, z) => q.at(q.w / 2 + x, q.h / 2 + y, z - T / 2) }); return true; } }
      if (L < 1.3 && (T > 0.2 || L < 0.5) && !(this.room && M > 0.55)) { this.single(S, field && !this.room && T / L > 0.3 && L < 0.9 ? 'stone' : 'block', { k: h.dice(0.88, 1.12) }); return true; }
      if (T > 0.22 && M < 1.3 && L < 2.1 && !(this.room && M > 0.55)) { const by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], nl = max(1, round(L / 0.85)), nm = max(1, round(M / 0.62)); for (let i = 0; i < nl; i++) for (let j = 0; j < nm; j++) { const l = L / nl, m = M / nm, x = -L / 2 + (i + 0.5) * l, y = -M / 2 + (j + 0.5) * m, p: [number, number, number] = [0, 0, 0]; p[by[0]] = x; p[by[1]] = y; const t = h.dice(-0.01, 0.01); h.lay('block', { to: [l - 0.010, m - 0.010, T], c: S.c, k: h.dice(0.86, 1.14), by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = x + a; q[by[1]] = y + b; q[by[2]] = d + t; return S.at(...q); } }); } return true; }
      const F = this.faces(S), top = F.find((q) => q.flat > 0.8);
      // Flat: a floor, a step, a coping.
      if (T < 0.36 && M < 1.35) { const n = max(1, round(L / (T > 0.2 ? 0.95 : 1.15))), by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], thinUp = top ? top.ax[2] === by[2] : false; for (let i = 0; i < n; i++) { const l = L / n, x = -L / 2 + (i + 0.5) * l, t = h.dice(-0.008, 0.008); h.lay((thinUp || T < 0.16) && !this.room ? 'slab' : 'block', { to: [l - 0.012, thinUp || T < 0.16 ? T : M, thinUp || T < 0.16 ? M : T], c: S.c, k: h.dice(0.86, 1.14), by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = x + a; q[by[1]] = (thinUp || T < 0.16 ? d : b); q[by[2]] = (thinUp || T < 0.16 ? b : d) + t; return S.at(...q); } }); } return true; }
      if (top && S.s[top.ax[2]]! < 0.36) { this.flags(S, top.F, S.s[top.ax[2]]!); for (const q of F) if (abs(q.flat) < 0.8 && !this.lost(q.F, q.F.w / 2, q.F.h / 2, q.F.w, q.F.h, S)) { if (h.far) h.sheet('masonry', 0, q.F.w, 0, q.F.h, S.c, q.F.at); else { const n = max(1, round(q.F.w / 0.9)); for (let i = 0; i < n; i++) { const l = q.F.w / n, x = (i + 0.5) * l; h.lay('ashlar', { to: [l - 0.012, q.F.h, 0.3], c: S.c, k: h.dice(0.86, 1.14), by: (a, b, d) => q.F.at(x + a, q.F.h / 2 + b, d - 0.15) }); } } } return true; }
      // A wall: rows on every side of it, whose ends take turns at the corners.
      const sides = F.filter((q) => abs(q.flat) < 0.8), tall = S.s[sides[0]!.ax[1]]!;
      for (const q of sides) {
        const back = S.s[q.ax[2]]!, deep = min(0.30, back * 0.48), free = (e: -1 | 1): boolean => { const p = q.F.at(e < 0 ? -0.10 : q.F.w + 0.10, q.F.h * 0.6, -0.12); return !this.buried(p, S); }, corner: [boolean, boolean] = field || S.s[q.ax[0]]! < 1.9 || back < 0.5 ? [false, false] : [free(-1), free(1)];
        // Where the foot stands out on this side it does so on the next, and they meet.
        const G: Face = { ...q.F, at: (x, y, out) => { const u = (x / q.F.w) * 2 - 1, more = tall > 2.6 && back > 0.5 ? this.out(y, 1, tall) : 0; return q.F.at(x + u * abs(u) * more, y, out); } };
        this.courses(S, G, deep, { odd: q.ax[2] === sides[0]!.ax[2] ? 0 : 1, quoins: corner, field });
      }
      if (top && !(top.F.w < 0.62 || top.F.h < 0.62)) this.flags(S, { ...top.F, at: (x, y, out) => top.F.at(x, y, out - 0.01) }, 0.16); else if (top && h.far) h.sheet('masonry', 0, top.F.w, 0, top.F.h, S.c, top.F.at);
      return true;
    }
    if (S.stuff === 'wood' || S.stuff === 'round') {
      if (this.room && T / M > 0.7 && M < 0.13 && L > 0.5 && L < 1.2 && S.s[1] === L) { h.lay('turned', { to: [L, M * 1.25, T * 1.25], c: S.c, k: h.dice(0.95, 1.1), by: (x, y, z) => S.at(z, x, y) }); return true; }
      // A beam, a post, a rail.
      if (T / M > 0.42 && L / M > 1.35 && M < 0.75) { if (this.sunk(S)) return true; const n = max(1, round(L / 3.8)), by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], part = M > 0.17 ? (L > 1.7 ? 'beam' : 'brace') : L > 1.5 ? 'rail' : 'post'; for (let i = 0; i < n; i++) { const l = L / n, x = -L / 2 + (i + 0.5) * l; h.lay(part, { to: [l + (n > 1 ? 0.02 : 0), M, T], c: S.c, k: h.dice(0.92, 1.1), by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = x + a; q[by[1]] = b; q[by[2]] = d; return S.at(...q); } }); } return true; }
      if (L < 0.42) { this.single(S, 'post'); return true; }
      if (T < 0.16) {
        // A board, or as many side by side as it takes.
        const by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], F = this.faces(S).filter((q) => q.ax[2] === by[2]), n = this.signs && this.discs && M < 0.9 ? 1 : max(1, round(M / (h.far ? 0.9 : 0.27))), q0 = F.find((q) => q.e > 0)!, along = q0.ax[1] === by[0], bits = max(1, round(L / 3.6)), b = M / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < bits; j++) { const c = -M / 2 + (i + 0.5) * b, l = L / bits, m = -L / 2 + (j + 0.5) * l, slip = n > 1 ? h.dice(-0.015, 0.015) : 0; h.lay('plank', { to: [l, b - (n > 1 ? 0.010 : 0), T], c: S.c, k: n > 1 ? h.dice(0.84, 1.18) : 1, by: (p, r, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = m + p + slip; q[by[1]] = c + r; q[by[2]] = d; return S.at(...q); } }); }
        void along; return true;
      }
      // A chest, a counter, a barn: boards on every side, and posts at the corners.
      const big = L > 2.6, F = this.faces(S), t = min(0.07, T * 0.2); if (this.room && !h.far && L < 2.2 && T > 0.28) { const o = S.at(0, 0, 0), q = F.filter((e) => abs(e.flat) < 0.3 && e.F.w > 0.4 && e.F.h > 0.4 && !this.buried(e.F.at(e.F.w / 2, e.F.h / 2, 0.12), S)).sort((a, b) => b.F.w * b.F.h - a.F.w * a.F.h)[0]; void o; if (q) { const n = max(1, round(q.F.w / q.F.h)), m = max(1, round(q.F.h / q.F.w)), pw = q.F.w / n, ph = q.F.h / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) h.lay('panel', { to: [pw * 0.84, ph * 0.84, 0.05], c: S.c, k: 1.05, by: (x, y, z) => q.F.at((i + 0.5) * pw + x, (j + 0.5) * ph + y, z + 0.012) }); } } for (const q of F) { if (q.flat < -0.8 && q.F.at(0, 0, 0)[1] < 0.35) continue; this.boards(S, q.F, t, big && abs(q.flat) < 0.8, { wide: big ? 0.31 : 0.24 }); }
      const upright = F.find((q) => abs(q.flat) < 0.8)?.ax[1] ?? 1, [a, b] = [0, 1, 2].filter((i) => i !== upright) as [number, number]; if (!h.far || big) for (const x of [-1, 1]) for (const z of [-1, 1]) { const th = min(big ? 0.24 : 0.11, T * 0.3), H = S.s[upright]!, n = max(1, round(H / 3.6)); for (let i = 0; i < n; i++) h.lay(th > 0.17 ? 'beam' : 'post', { to: [H / n, th, th], c: S.c, k: 0.82, by: (p, r, d) => { const q: [number, number, number] = [0, 0, 0]; q[upright] = -H / 2 + (i + 0.5) * (H / n) + p; q[a] = x * (S.s[a]! / 2 - th * 0.36) + r; q[b] = z * (S.s[b]! / 2 - th * 0.36) + d; return S.at(...q); } }); }
      return true;
    }
    if (S.stuff === 'plaster') { if (L < 0.9) { if (T / L < 0.3) return false; this.single(S, 'sack', { k: 1.05 }); return true; } for (const q of this.faces(S)) { if (q.flat < -0.8 || this.lost(q.F, q.F.w / 2, q.F.h / 2, q.F.w, q.F.h, S)) continue; h.sheet('plaster', 0, q.F.w, 0, q.F.h, S.c, q.F.at, { k: 1.2 }); } return true; }
    if (S.stuff === 'slate' || S.stuff === 'straw') {
      const F = this.faces(S), out = F.filter((q) => q.flat > 0.12).sort((a, b) => b.F.w * b.F.h - a.F.w * a.F.h)[0]; if (!out || min(out.F.w, out.F.h) < 0.35) { if (S.stuff === 'slate' && L < 3) { this.single(S, T < 0.2 ? 'slab' : 'block'); return true; } if (S.stuff === 'straw') { this.single(S, 'sheaf', { turn: true }); return true; } return false; }
      this.tiles(S, out.F, S.stuff === 'straw'); for (const q of F) if (q !== out && q.flat < 0.8 && !this.lost(q.F, q.F.w / 2, q.F.h / 2, q.F.w, q.F.h, S)) this.boards({ ...S, c: '#6b5642' }, { ...q.F, at: (x, y, o) => q.F.at(x, y, o - 0.01) }, min(0.05, T * 0.4), false, { back: false }); return true;
    }
    if (S.stuff === 'iron') { if (M < 0.16 && T < 0.05 && L > 0.3) { for (const e of [0, 1]) if (!e || !h.far) this.strip(S, e ? -1 : 1); return true; } if (T < 0.16 && M > 0.34) { for (const q of this.faces(S)) if (S.s[q.ax[2]]! === T && !this.lost(q.F, q.F.w / 2, q.F.h / 2, q.F.w, q.F.h, S)) { const nx = max(1, round(q.F.w / 0.8)), ny = max(1, round(q.F.h / 0.8)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) h.lay('plate', { to: [q.F.w / nx - 0.004, q.F.h / ny - 0.004, null], c: S.c, by: (a, b, d) => q.F.at((i + 0.5) * q.F.w / nx + a, (j + 0.5) * q.F.h / ny + b, d - 0.012) }); } return true; } return false; }
    return false;
  }
  /** Boards on one face of a room: seen from in there, and not there at all from behind. */
  lining(a: V3, b: V3, c: V3, d: V3, colour: string, sheet: SheetName | null = null): void {
    const { h } = this, u = sub(b, a), v = sub(d, a), n0: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = len(n0); if (l < 1e-4) return; const n: V3 = [n0[0] / l, n0[1] / l, n0[2] / l], w = (len(u) + len(sub(c, d))) / 2, H = (len(v) + len(sub(c, b))) / 2;
    const F: Face = { w, h: H, at: (x, y, out) => { const s = x / w, t = y / H; return [0, 1, 2].map((i) => (a[i]! * (1 - s) + b[i]! * s) * (1 - t) + (d[i]! * (1 - s) + c[i]! * s) * t + n[i]! * out) as unknown as V3; } }, flat = abs(n[1]) > 0.4, upright = !flat && H < 3.4;
    if (sheet) { h.sheet(sheet, 0, w, 0, H, colour, (x, y, z) => F.at(x, y, z), { step: sheet === 'plaster' ? 0.9 : 2, k: sheet === 'plaster' ? 1.2 : 1.3 }); return; }
    const was = h.front; h.front = n; h.sheet('plaster', 0, w, 0, H, '#4a3828', (x, y, z) => F.at(x, y, z - 0.03), { mute: true, step: 9 });
    // Broad, quiet boards, and nowhere do two joints lie side by side.
    const across = upright ? w : flat && H > w ? w : H, along = across === w ? H : w, m = max(1, round(across / 0.36)), wide = across / m;
    for (let i = 0; i < m; i++) { let y = upright ? 0 : -h.dice(0, 2.2); while (y < along - 0.01) { const y1 = upright ? along : y + h.dice(2.4, 3.8), p0 = max(0, y), p1 = min(along, along - y1 < 0.5 ? along : y1); y = p1 === along ? along : y1; if (p1 - p0 < 0.05) continue; const mid = (p0 + p1) / 2, x = (i + 0.5) * wide, lift = h.dice(-0.004, 0.004); h.lay('plank', { to: [p1 - p0 - 0.008, wide - 0.008, 0.045], c: colour, k: h.dice(1.12, 1.34), by: (p, r, q) => (across === w ? F.at(x + r, mid + p, q - 0.0225 + lift) : F.at(mid + p, x + r, q - 0.0225 + lift)) }); } }
    h.front = was;
  }
  private strip(S: Solid, e: number): void { const by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number]; this.h.lay('iron', { to: [S.s[by[0]]!, S.s[by[2]]! * 0.55, S.s[by[1]]!], c: S.c, by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = a; q[by[1]] = d; q[by[2]] = e * (S.s[by[2]]! * 0.25 + b); return S.at(...q); } }); }
  private sunk(S: Solid): boolean { return [[0, 0, 0], [0.45, 0, 0], [-0.45, 0, 0], [0, 0.45, 0], [0, -0.45, 0], [0, 0, 0.45], [0, 0, -0.45]].every((k) => this.buried(S.at(k[0]! * S.s[0], k[1]! * S.s[1], k[2]! * S.s[2]), S)); }

  prism(S: Solid): boolean {
    const o = S.m.outline!, { h } = this, X = S.m.size[0], k = S.s[0] / X, area = o.reduce((a, q, i) => { const b = o[(i + 1) % o.length]!; return a + q[1] * b[0] - b[1] * q[0]; }, 0), pts = area < 0 ? [...o].reverse() : o;
    if (S.stuff !== 'slate' && S.stuff !== 'straw' && o.length === 4) { const q = hexed(S); if (q && [...q.s].sort((a, b) => a - b)[1]! < 0.6) return this.block(q); }
    const edges = pts.map((a, i) => ({ a, b: pts[(i + 1) % pts.length]! })).map(({ a, b }) => { const dy = b[0] - a[0], dz = b[1] - a[1], l = hypot(dy, dz); return { a, b, l, /** Out of it. */ ny: -dz / (l || 1), nz: dy / (l || 1) }; }).filter((e) => e.l > 0.02);
    // The rim: every edge of the outline, pushed along x.
    for (const e of edges) {
      const p0 = S.m.at(0, e.a[0], e.a[1]), p1 = S.m.at(0, (e.a[0] + e.ny * 0.1), (e.a[1] + e.nz * 0.1)), rise = (p1[1] - p0[1]) / (len(sub(p1, p0)) || 1), low = e.a[0] < e.b[0] ? e.a : e.b, high = low === e.a ? e.b : e.a, F: Face = { w: S.s[0], h: e.l * k, at: (x, y, out) => { const t = y / (e.l * k); return S.m.at(x / k - X / 2, low[0] + (high[0] - low[0]) * t + e.ny * out / k, low[1] + (high[1] - low[1]) * t + e.nz * out / k); } };
      if (S.stuff === 'slate' || S.stuff === 'straw') { if (rise > 0.12 && e.l * k > 0.3) this.tiles(S, F, S.stuff === 'straw'); else if (rise < -0.05 || e.l * k > 0.05) this.boards({ ...S, c: '#6b5642' }, F, 0.04, false, { back: false }); continue; }
      if (rise < -0.8) { if ((S.stuff === 'ashlar' || S.stuff === 'field') && S.m.at(0, e.a[0], e.a[1])[1] > 1.2) h.sheet('masonry', 0, F.w, 0, F.h, S.c, F.at, { k: 0.7, step: 9 }); continue; }
      if (S.stuff === 'wood' || S.stuff === 'round') this.boards(S, F, 0.06, false); else if (S.stuff === 'plaster') h.sheet('plaster', 0, F.w, 0, F.h, S.c, F.at, { k: 1.2 }); else if (S.stuff === 'iron') return false; else if (rise > 0.8) this.flags(S, F, 0.16); else if (rise > 0.2 && F.w > 1 && F.h > 0.5) this.tiles(S, F, false); else this.courses(S, F, min(0.28, S.s[2] * 0.45), { field: S.stuff === 'field' });
    }
    // Both ends, in the shape of the outline.
    const zs = pts.map((q) => q[1]), ys = pts.map((q) => q[0]), z0 = min(...zs), y0 = min(...ys), W = (max(...zs) - z0) * k, H = (max(...ys) - y0) * k, span = (x: number): [number, number] => { const z = z0 + min(max(x / k, 1e-4), W / k - 1e-4), hit: number[] = []; for (const { a, b } of edges) if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) hit.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])); return hit.length ? [(min(...hit) - y0) * k, (max(...hit) - y0) * k] : [0, 0]; };
    if (min(W, H) < 0.3) return true;
    for (const e of [-1, 1]) {
      const F: Face = { w: W, h: H, lo: (x) => span(x)[0], hi: (x) => span(x)[1], at: (x, y, out) => S.m.at(e * (X / 2 + out / k), y0 + y / k, z0 + x / k) };
      if (S.stuff === 'wood' || S.stuff === 'round') this.boards(S, F, min(0.06, S.s[0] * 0.4), W > 1.2); else if (S.stuff === 'plaster') { if (!this.buried(F.at(W / 2, H * 0.4, 0.02), S)) h.sheet('plaster', 0, W, 0, H, S.c, F.at, { top: F.hi!, foot: F.lo!, k: 1.2, step: 0.5 }); } else if (S.stuff === 'ashlar' || S.stuff === 'field') this.courses(S, F, min(0.28, S.s[0] * 0.45), { field: S.stuff === 'field', rake: true });
      else for (const r of edges) { const rise = (S.m.at(0, r.a[0] + r.ny * 0.1, r.a[1] + r.nz * 0.1)[1] - S.m.at(0, r.a[0], r.a[1])[1]) * 10 * k; if (rise < 0.12 || r.l * k < 0.3) continue; const l = r.l * k + 0.06; h.lay(l > 1.6 ? 'beam' : 'brace', { to: [l, 0.24, 0.09], c: '#7d654c', by: (a, b, d) => { const t = a / l + 0.5, out = (b - 0.05) / k; return S.m.at(e * (X / 2 + (0.03 + d) / k), r.a[0] + (r.b[0] - r.a[0]) * t + r.ny * out, r.a[1] + (r.b[1] - r.a[1]) * t + r.nz * out); } }); }
    }
    return true;
  }

  /** What was turned: towers, columns, poles, tubs, spires. */
  loft(S: Solid): boolean {
    const { h } = this, R = S.m.rings!, n = S.m.n ?? 8, y0 = min(...R.map((k) => k.y)), size = max(...R.map((k) => max(k.rx ?? k.r ?? 0, k.rz ?? k.r ?? 0))) * 2, k = S.s[0] / (size + 2 * max(...R.map((q) => max(abs(q.x ?? 0), abs(q.z ?? 0))))), ky = S.s[1] / (max(...R.map((q) => q.y)) - y0 || 1), flat = S.m.cut === true || n < 5, D = size * k, H = S.s[1];
    const ring = R.map((q) => ({ y: q.y, x: q.rx ?? q.r ?? 0, z: q.rz ?? q.r ?? 0, ox: q.x ?? 0, oz: q.z ?? 0, sq: q.sq ?? 0 })), up = R[R.length - 1]!.y >= R[0]!.y;
    const axle = S.m.at(0, y0 + 0.01, 0), axle2 = S.m.at(0, y0 + 1.01, 0), lying = abs(axle2[1] - axle[1]) < 0.3 * len(sub(axle2, axle));
    if ((S.stuff === 'wood' || S.stuff === 'round') && lying && H / D < 0.36 && D > 0.7 && D < 3 && n > 6) { if (this.discs) return false; if (up && !this.wheels.some((q) => len(sub(q, S.at(0, 0, 0))) < 0.15)) { this.wheels.push(S.at(0, 0, 0)); wheel(h, (x, y, z) => S.at(x, z * min(1.4, H / 0.1), y), D / 2); } return true; }
    if (!up || ring.some((q, i) => i > 0 && q.y < ring[i - 1]!.y - 1e-6)) return false;
    const first = S.m.phase ?? PI / n;
    /** Outwards from its middle at a height, by an angle: 0 is its front. */
    const at = (y: number, a: number, out: number): V3 => { const Y = y0 + y / ky; let i = 0; while (i + 2 < ring.length && Y > ring[i + 1]!.y) i++; const p = ring[i]!, q = ring[i + 1]!, t = min(1.2, max(-0.2, (Y - p.y) / (q.y - p.y || 1))), m = (u: number, v: number): number => u + (v - u) * t; let f = 1; const sq = m(p.sq, q.sq); if (n < 5) { const step = (2 * PI) / n, i0 = Math.floor((a - first) / step + 1e-9), u0 = first + i0 * step, u1 = u0 + step, ra = superR(u0, sq), rb = superR(u1, sq), ax = sin(u0) * ra, az = cos(u0) * ra, dx = sin(u1) * rb - ax, dz = cos(u1) * rb - az; f = (ax * dz - az * dx) / (sin(a) * dz - cos(a) * dx || 1); } else if (sq > 0.5) f = superR(a, sq); return S.m.at(m(p.ox, q.ox) + sin(a) * (m(p.x, q.x) * f + out / k), Y, m(p.oz, q.oz) + cos(a) * (m(p.z, q.z) * f + out / k)); };
    const rAt = (y: number): number => { const Y = y0 + y / ky; let i = 0; while (i + 2 < ring.length && Y > ring[i + 1]!.y) i++; const p = ring[i]!, q = ring[i + 1]!, t = min(1, max(0, (Y - p.y) / (q.y - p.y || 1))); return ((p.x + p.z) / 2 * (1 - t) + (q.x + q.z) / 2 * t) * k; };
    const secs = ring.slice(1).map((q, i) => ({ y0: (ring[i]!.y - y0) * ky, y1: (q.y - y0) * ky, r0: (ring[i]!.x + ring[i]!.z) / 2 * k, r1: (q.x + q.z) / 2 * k }));
    if (S.stuff === 'wood' || S.stuff === 'round') {
      if (this.sunk(S)) return true;
      if (!lying && D > 0.24 && D < 2.6 && H / D < 0.36 && n > 6) { const parts = secs.filter((q) => q.y1 - q.y0 > 0.02); if (parts.length === 1) { h.lay('lid', { to: [D, H, D], c: S.c, by: (x, y, z) => S.at(x, y, z) }); return true; } }
      if (H / D < 1.7 && D > 0.24 && !flat && H > 0.12) { const c = S.c, n1 = 3; for (let i = 0; i < n1; i++) h.lay('staves', { to: [H, null, null], c, by: (x, y, z) => { const a = Math.atan2(-y, z) + (i * 2 * PI) / n1, r = hypot(y, z) - 0.33; return at(x + H / 2, a, r); } }); if (!h.far) h.lay('lid', { to: [D * 0.9, null, D * 0.9], c, k: 0.8, by: (x, y, z) => { const a = Math.atan2(x, z), r = hypot(x, z); return at(max(0.02, H - 0.05) + y, a, r - rAt(H - 0.05)); } }); return true; }
      if (H / D < 1.2) return false;
      const long = secs.filter((s) => s.y1 - s.y0 > 0.03); if (long.length > 6) return false;
      const bark = S.stuff === 'round' && D > 0.2;
      for (const s of long) { const l = s.y1 - s.y0, bits = max(1, round(l / (bark ? 2.2 : 3.6))); for (let i = 0; i < bits; i++) { const q = l / bits, m = s.y0 + (i + 0.5) * q, part = bark ? 'log' : 'pole', R0 = bark ? 0.11 : 0.10; h.lay(part, { to: [q + (bits > 1 ? 0.02 : 0), null, null], c: S.c, k: h.dice(0.92, 1.1), by: (x, y, z) => { const a = Math.atan2(y, z), r = hypot(y, z) / R0; const Y = min(H, max(0, m + x)), p = at(m + x, a, 0), c = at(Y, 0, -rAt(Y)); return [c[0] + (p[0] - c[0]) * r, c[1] + (p[1] - c[1]) * r, c[2] + (p[2] - c[2]) * r]; } }); } }
      return true;
    }
    if (S.stuff === 'ashlar' || S.stuff === 'field') {
      if (D < 0.22 && S.stuff === 'field' || H < 0.05) return false;
      const field = S.stuff === 'field' && D < 3;
      if (this.whole) return false; if (D < 1.35 && !flat) { if (this.sunk(S)) return true; if (H / D < 0.45 && (lying || D < 0.5)) return false; if (this.age !== 'kept' || H < 2.5 || h.r() < 2) { const e = secs[secs.length - 1]!.r1; if (e > 0.12) this.lid(S, H, e, (a, r) => at(H - 0.012, a, r - e)); if (lying) this.lid(S, 0, secs[0]!.r0, (a, r) => at(0.012, -a, r - secs[0]!.r0)); } const old = this.age === 'sunk' ? 0.03 : 0.006, lx = h.dice(-old, old), lz = h.dice(-old, old); for (const s of secs) { const l = s.y1 - s.y0; if (l < 0.02) continue; const bits = max(1, round(l / max(0.45, D * 0.8))), flare = !h.far && s === secs[secs.length - 2] && s.r1 > s.r0 * 1.12 && l > 0.15; if (flare) { h.lay('capital', { to: [l, null, null], c: S.c, by: (x, y, z) => { const a = Math.atan2(y, z), r = hypot(y, z) / 0.45; return at(s.y0 + l / 2 + x, a, (r * 1.35 - 1) * rAt(s.y0 + l / 2)); } }); continue; } for (let i = 0; i < bits; i++) { const q = l / bits, m = s.y0 + (i + 0.5) * q, t = h.dice(0, 6), jx = h.dice(-1, 1) * (this.age === 'kept' ? 0.012 : 0.05) * D; h.lay('drum', { to: [q - 0.008, null, null], c: S.c, k: h.dice(0.92, 1.18), by: (x, y, z) => { const a = Math.atan2(y, z) + t, r = hypot(y, z) / 0.4, Y = m + x, v = at(Y, a, (r - 1) * rAt(Y) + jx * sin(a)); return [v[0] + lx * Y, v[1], v[2] + lz * Y]; } }); } } return true; }
      if (flat) { for (const s of secs) { const dy = s.y1 - s.y0; if (dy < 0.02) continue; const r = (s.r0 + s.r1) / 2; for (let i = 0; i < n; i++) { const half = PI / n, a = n < 5 ? first + (2 * i + 1) * half : ((i + 0.5) * 2 * PI) / n, mid = (s.y0 + s.y1) / 2, wide = n < 5 ? len(sub(at(mid, a + half * 0.999, 0), at(mid, a - half * 0.999, 0))) : 2 * r * sin(half); this.courses(S, { w: wide, h: dy, at: (x, y, out) => { const u = (x / wide - 0.5) * 2, b = Math.atan(u * Math.tan(half)); return at(s.y0 + y, a + b, out); } }, min(0.28, r * 0.4), { field, odd: i % 2, quoins: wide > 1.9 ? [true, true] : undefined }); } } const top = secs[secs.length - 1]!; if (top.r1 > 0.3) {
        // What stands on it hides its middle, seldom its rim.
        if (n === 4) { const q = [0, 1, 2, 3].map((i) => at(H, first + (i * PI) / 2, 0)) as [V3, V3, V3, V3], w = len(sub(q[1], q[0])), d = len(sub(q[3], q[0])), F = (x: number, y: number, z: number): V3 => { const u = x / w, v = y / d; return [0, 1, 2].map((c) => (q[0][c]! * (1 - u) + q[1][c]! * u) * (1 - v) + (q[3][c]! * (1 - u) + q[2][c]! * u) * v + (c === 1 ? z : 0)) as unknown as V3; }; if ([[0.5, 0.5], [0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94], [0.5, 0.05], [0.05, 0.5]].some(([u, v]) => !this.buried(F(u! * w, v! * d, 0.04), S))) h.sheet(field ? 'rubble' : 'masonry', 0, w, 0, d, S.c, F, { step: 2.5, k: 1.12 }); }
        else this.lid(S, H, top.r1, (a, rr) => at(H, a, rr - top.r1)); } return true; }
      this.tower(S, secs, at, H, field, (y) => S.m.at(0, y0 + y / ky, 0)[1]); return true;
    }
    if (S.stuff === 'slate' || S.stuff === 'straw') {
      if (D < (S.stuff === 'straw' ? 1.2 : 0.3) || this.whole && lying) return false; for (const s of secs) { const dy = s.y1 - s.y0, dr = s.r1 - s.r0, L = hypot(dy, dr); if (L < 0.08) continue; if (dr > 0.02 && dy < 0.3 && S.stuff === 'slate') { h.sheet('plaster', 0, 2 * PI * s.r1, 0, L, '#4a3b2d', (x, y) => at(s.y0 + (dy * y) / L, x / s.r1, 0), { step: 1.2 }); continue; }
        const n1 = flat ? n : 0, r = max(s.r0, s.r1), nar = (t: number): number => (s.r0 + (s.r1 - s.r0) * t) / r, co = dy / L;
        if (n1) for (let i = 0; i < n1; i++) { const half = PI / n1, a = n1 < 5 ? first + (2 * i + 1) * half : (i * 2 * PI) / n1 + half, low = s.r0 > s.r1 ? s.y0 : s.y1, wide = n1 < 5 ? len(sub(at(low, a + half * 0.999, 0), at(low, a - half * 0.999, 0))) : 2 * r * sin(half); this.tiles(S, { w: wide, h: L, at: (x, y, out) => { const t = min(1.08, y / L), w = max(0.02, wide * nar(min(1, t))), b = Math.atan(min(1.05, max(-1.05, ((x - wide / 2) / w) * 2)) * Math.tan(half)); return at(s.y0 + dy * t + out * abs(dr / L), a + b, out * co); } }, S.stuff === 'straw', nar); }
        else { const m = max(3, round((2 * PI * r) / 7)); for (let i = 0; i < m; i++) { const w = (2 * PI * r) / m, a0 = (i * 2 * PI) / m; this.tiles(S, { w, h: L, at: (x, y, out) => { const t = min(1.05, y / L), k1 = max(0.03, nar(min(1, t))); return at(s.y0 + dy * t + out * abs(dr / L), a0 + (w / 2 + (x - w / 2) / k1) / r, out * co); } }, S.stuff === 'straw', nar); } }
      } return true;
    }
    if (S.stuff === 'felt') { for (const [i, s] of secs.entries()) { const dy = s.y1 - s.y0, r = max(s.r0, s.r1), C = 2 * PI * r, L = hypot(dy, s.r1 - s.r0); if (L < 0.03) continue; h.sheet('felt', 0, C, 0, L, S.c, (x, y, z) => at(s.y0 + dy * y / L, x / r, z + (h.far ? 0 : 0.03 * sin(x * 2.6 + i) * sin(y * 2 + i))), { step: h.far ? r * 0.7 : 0.45, k: 1.1, laid: true }); } return true; }
    if (S.stuff === 'clay' && n < 6) { const s1 = this.s1, r = (y: number): number => rAt(y), C = 2 * PI * r(0) * 0.88, soft = (y: number, a: number): number => { const w = PI / 2, e = abs(((a % w) + w) % w - w / 2) / (w / 2), corner = max(0, 1 - e * 3.2); const big = min(1, r(y) / 2.6) ** 2; return -0.17 * min(1.6, r(y)) * corner * corner * (3 - 2 * corner) - 0.05 * big - 0.07 * (1 - big) + big * (0.05 * sin(a * 5 + s1 + y * 0.8) + 0.03 * sin(a * 13 - y * 1.7)) + big * 0.16 * max(0, 1 - y / 0.9) ** 2; }; h.sheet('plaster', 0, C, 0, H, S.c, (x, y, z) => at(y, (x / C) * 2 * PI, z + soft(y, (x / C) * 2 * PI)), { k: 1.16, clear: true, step: h.far ? 1 : 0.4 }); for (let i = 0; i < 8; i++) h.sheet('plaster', 0, 1, 0, 1, S.c, (x, y) => at(H, (i + x) * PI / 4, -rAt(H) * y * 0.999), { step: 9, mute: true, k: 1.1 }); return true; }
    if (S.stuff === 'plaster' || S.stuff === 'clay') { if (D < 0.9 && S.stuff !== 'clay') return false; if (S.stuff === 'clay' && D < 0.3) return false; for (const s of secs) { const dy = s.y1 - s.y0, r = (s.r0 + s.r1) / 2, C = 2 * PI * r, L = hypot(dy, s.r1 - s.r0); if (L < 0.03) continue; h.sheet('plaster', 0, C, 0, L, S.c, (x, y, z) => at(s.y0 + dy * y / L, x / r, z), { k: 1.2, step: max(0.3, r * 0.4), clear: S.stuff === 'clay' }); } return true; }
    return false;
  }
  /**
   * A tower. No two of its rows are as high, its foot spreads, it is not quite round and not quite upright; a band runs round it half way up, brackets
   * carry whatever stands out at its head, and where nobody has looked after it, it has lost pieces of that.
   */
  private tower(S: Solid, secs: readonly { y0: number; y1: number; r0: number; r1: number }[], at0: (y: number, a: number, out: number) => V3, H: number, field: boolean, high: (y: number) => number): void {
    const { h, age, s1, s2 } = this, R = max(...secs.map((s) => s.r0)), big = H > 2.6 && R > 0.9, k = age === 'kept' ? 0.6 : 1, tip = big ? h.dice(0.5, 1) * (age === 'kept' ? 0.004 : 0.013) : 0, way = h.dice(0, 6.28), last = secs[secs.length - 1]!, ruin = age === 'ruined' && big && H > 5;
    const belly = (y: number, a: number): number => (big ? 0.23 * max(0, 1 - y / 1.7) ** 2 + k * (R * (0.018 * sin(2 * a + s1) + 0.012 * sin(5 * a + s2)) + 0.05 * sin(y * 0.8 + a + s2)) : 0), at = (y: number, a: number, out: number): V3 => { const v = at0(y, a, out + belly(y, a)); return [v[0] + tip * cos(way) * y, v[1], v[2] + tip * sin(way) * y]; };
    /** How much of its head is gone, by where one stands: most of it on one side. */
    const bite = (a: number): number => (ruin ? max(0, 0.9 * sin(a + s1) + 0.5 * sin(3 * a + s2) + 0.35 * sin(7 * a + s1 * 3) - 0.15) * 1.0 : 0), deepest = ruin ? 1.5 : 0, inner = last.r1 - 0.52;
    for (const [n, s] of secs.entries()) {
      const dy = s.y1 - s.y0, dr = s.r1 - s.r0, r = (s.r0 + s.r1) / 2, C = 2 * PI * r, top = n === secs.length - 1; if (dy < 0.02 && abs(dr) < 0.05) continue;
      if (dy < 0.12 && abs(dr) > 0.05) { const q = max(s.r0, s.r1), m = max(8, round((2 * PI * q) / 0.85)); if (h.far) h.sheet('masonry', 0, 2 * PI * q, 0, abs(dr) + 0.01, S.c, (x, y) => at(s.y0 + dy * y / (abs(dr) + 0.01), x / q, 0), { step: s.r0 }); else for (let i = 0; i < m; i++) { const a0 = ((i + 0.5) * 2 * PI) / m; h.lay('slab', { to: [(2 * PI * q) / m, 0.15, abs(dr) + 0.12], c: S.c, k: h.dice(0.95, 1.18), by: (x, y, z) => at(s.y0 + y + (dr > 0 ? 0.02 : -0.06), a0 + x / q, z - abs(dr) / 2 + (dr > 0 ? 0 : 0)) }); } continue; }
      // Under what stands out: brackets.
      if (big && dr > 0.16 && dy < 1.6) { const m = max(8, round((2 * PI * s.r0) / 0.66)), long = dr + 0.20, tall = min(0.62, dy + 0.14); for (let i = 0; i < m; i++) { if (ruin && h.r() < 0.2) continue; const a0 = ((i + 0.5) * 2 * PI) / m; if (h.far && i % 2) continue; h.lay('corbel', { to: [long, tall, 0.28], c: S.c, k: h.dice(1.0, 1.2), by: (x, y, z) => at0(s.y1 - tall / 2 - 0.02 + y, a0 + z / s.r0, 0).map((v, c) => { const o = at0(s.y1 - tall / 2 - 0.02 + y, a0 + z / s.r0, 1)[c]! - v, t = (s.y1 - tall / 2 - 0.02 + y - s.y0) / dy; return v + o * (x + long / 2 - 0.06 - dr * min(1, max(0, t))); }) as unknown as V3 }); } }
      const F: Face = { w: C, h: dy, at: (x, y, out) => at(s.y0 + y, x / r, out), ...(top && ruin ? { hi: (x: number) => dy - bite(x / r) } : {}) }, hi = F.hi ?? (() => dy), bend = max(0.45, r * (h.far ? 0.62 : 0.40)), cut = h.far ? 0 : max(0, min(dy, high(s.y0 + dy) > HIGH_UP + 1 ? HIGH_UP - high(s.y0) : dy));
      if (cut < dy) h.sheet(field ? 'rubble' : 'masonry', 0, C, cut, dy, S.c, (x, y, z) => F.at(x, y, z - 0.01), { step: top && ruin ? 0.4 : bend, top: F.hi ?? null, k: 1.12 });
      // Up there only what stands out is a stone by itself; along a broken rim all of them are.
      const gaps = !h.far && cut < dy ? this.gaps(F) : [];
      if (!h.far && cut < dy) for (let i = round(min(150, C * (dy - cut) * 0.34)); i > 0; i--) { const x = h.dice(0, C), y = h.dice(cut + 0.15, dy - 0.15); if (y < hi(x) - 0.1 && this.around(gaps, x - 0.45, x + 0.45, y, 0.4).length === 1) this.stone(S, F, x, y, h.dice(0.4, 0.95), h.dice(0.3, 0.48), 0.22, h.dice(0.02, 0.075)); }
      if (top && ruin) { const m = round(C / 0.55); for (let i = 0; i < m; i++) { const x = (i + 0.5) * C / m; if (h.far && i % 2) continue; const gone = bite(x / r); if (gone > 0.05 || h.r() < 0.4) this.stone(S, F, x, hi(x) + h.dice(-0.12, 0.16), C / m * h.dice(0.8, 1.15), h.dice(0.26, 0.44), 0.46, h.dice(-0.06, 0.05), 'block'); } }
      if (cut > 0) this.rows(S, F, C, cut, hi, ruin, field, (y) => high(s.y0 + y), bend, true);
      if (big && dy > 4) for (const y of [dy * 0.40, ...(dy > 6 ? [dy * 0.74] : [])]) this.band(S, F, 0, C, y, 0.21, 0.10);
      if (big && n + 1 < secs.length && secs[n + 1]!.r1 - secs[n + 1]!.r0 > 0.16) this.band(S, F, 0, C, dy - 0.10, 0.20, 0.09);
    }
    if (last.r1 <= 0.3 || this.buried(at(H, 0, -last.r1 * 0.5).map((v, i) => (i === 1 ? v + 0.05 : v)) as unknown as V3, S)) return;
    // One looks over a broken rim into it.
    if (ruin && inner > 0.5) { h.sheet('masonry', 0, 2 * PI * inner, 0, deepest, S.c, (x, y, z) => at(H - deepest + y, -x / inner, inner - last.r1 - z), { step: max(0.5, inner * 0.45), k: 0.72 }); this.lid(S, H, inner, (a, r) => at(H - deepest, a, r - last.r1)); h.sheet('masonry', 0, 2 * PI * last.r1, 0, 0.52, S.c, (x, y) => at(H - bite(x / last.r1) - 0.02, x / last.r1, -y), { step: 0.4 }); }
    else this.lid(S, H, last.r1, (a, r) => at(H, a, r - last.r1));
  }
  /** Its rows, all the way round, or from one end to the other. */
  private rows(S: Solid, F: Face, C: number, cut: number, hi: (x: number) => number, ruin: boolean, field: boolean, high: (y: number) => number, bend: number, round_: boolean): void {
    const { h } = this, large = C > 18 ? max(1, min(1.7, Math.sqrt((C * cut) / 42))) : 1, holes = this.gaps(F); this.root(S, F, field ? 'rubble' : 'masonry', C, 0, cut, (high(cut) - high(0)) / (cut || 1), high(0), bend); h.sheet('plaster', 0, C, 0, cut, DARK, (x, y, z) => F.at(x, y, z - (ruin ? 0.17 : 0.09)), { k: 0.8, step: ruin ? 0.5 : bend * 1.3, mute: true, top: (x) => min(cut, hi(x)) - (ruin ? 0.05 : 0) });
    for (const [y, rh] of rowsOf(h, 0, cut, (field ? 0.66 : 1) * large)) { if (high(y) < -0.5) continue; const from = round_ ? h.dice(0, 0.7) : 0; let x = from; while (x < C + from - 0.02) { let q = (field ? h.dice(0.28, 0.6) : h.r() < 0.22 ? h.dice(0.30, 0.48) : h.dice(0.5, 1.1)) * large; if (C + from - x - q < 0.28) q = C + from - x; const a = x; x += q; for (const [p0, p1] of this.around(holes, a, a + q, y, rh)) { const m = (p0 + p1) / 2, ww = p1 - p0; if (y > hi(m) || this.lost(F, m, y, ww, rh, S) || (ruin && y > 1 && h.r() < 0.05)) continue; this.stone(S, F, m, y, ww, rh, 0.28, h.r() < (ruin ? 0.14 : 0.06) ? h.dice(0.03, 0.09) : h.dice(-0.024, 0.016), field ? 'stone' : 'ashlar'); } } }
  }
  /** What is left of a tower: its wall, from outside and from inside, and the broken edge of it. */
  shell(S: Solid): boolean {
    const { h, s1, s2 } = this, { r: R, thick, lean, y0, from, to, top } = S.m.wall!, H = S.s[1], arc = to - from, full = arc > 6.2, ri = R - thick, tall = H > 2.6, belly = (y: number, a: number): number => (tall ? 0.20 * max(0, 1 - (y + y0) / 1.6) ** 2 + R * (0.016 * sin(2 * a + s1) + 0.010 * sin(5 * a + s2)) : 0), polar = (a: number, y: number, r: number): V3 => S.m.at(sin(a) * r, y0 + y, cos(a) * r), high = (y: number): number => S.m.at(0, y0 + y, 0)[1];
    const O: Face = { w: arc * R, h: H, hi: (x) => top(from + x / R) - y0, at: (x, y, out) => { const a = from + x / R; return polar(a, y, R - lean * y + belly(y, a) + out); } }, I: Face = { w: arc * ri, h: H, hi: (x) => top(to - x / ri) - y0, at: (x, y, out) => { const a = to - x / ri; return polar(a, y, ri - lean * y - out); } };
    for (const F of [O, I]) { const cut = h.far ? 0 : max(0, min(H, (F === O ? HIGH_UP + 1 : 3.4) - high(0))), hi = F.hi!; if (cut < H) h.sheet('masonry', 0, F.w, cut, H, S.c, (x, y, z) => F.at(x, y, z - 0.01), { step: 0.45, top: hi, foot: (x) => min(cut, hi(x)), k: F === O ? 1.12 : 0.9 }); if (cut > 0) this.rows(S, F, F.w, cut, hi, true, S.stuff === 'field', high, 0.8, full); if (!h.far && F === O) for (let i = round(F.w * (H - cut) * 0.22); i > 0; i--) { const x = h.dice(0, F.w), y = h.dice(cut, H); if (y < hi(x) - 0.2) this.stone(S, F, x, y, h.dice(0.4, 0.95), h.dice(0.3, 0.48), 0.22, h.dice(0.02, 0.08)); } }
    if (tall) this.band(S, { ...O, hi: undefined as never }, 0, O.w, min(...Array.from({ length: 12 }, (_, i) => top(from + arc * i / 11) - y0)) * 0.62, 0.21, 0.10);
    h.sheet('masonry', 0, O.w, 0, thick, S.c, (x, y) => O.at(x, O.hi!(x) - 0.03, -y), { step: 0.45 });
    const rim = max(4, round(O.w / 0.55)); for (let i = 0; i < rim; i++) { const x = (i + 0.5) * O.w / rim, y = O.hi!(x); h.lay('block', { to: [O.w / rim * h.dice(0.85, 1.15), h.dice(0.28, 0.46), thick * h.dice(0.86, 1.06)], c: S.c, k: h.dice(0.95, 1.2), by: (p, r, d) => O.at(x + p, y - 0.10 + r, d - thick / 2) }); }
    if (!full) for (const [a, e] of [[from, 1], [to, -1]] as const) this.courses({ ...S, kin: this.all }, { w: thick, h: top(a) - y0, at: (x, y, out) => polar(a - e * out / R, y, e > 0 ? ri + x - lean * y : R - x - lean * y) }, 0.24, {});
    return true;
  }
  /** Flat stones on top of what is round. */
  private lid(S: Solid, _y: number, r: number, at: (a: number, r: number) => V3): void { if ([[0, 0], [0, 0.9], [1.6, 0.9], [3.1, 0.9], [4.7, 0.9]].every(([a, q]) => this.buried(at(a!, q! * r).map((v, i) => (i === 1 ? v + 0.03 : v)) as unknown as V3, S))) return; const n = 8; for (let i = 0; i < n; i++) this.h.sheet('masonry', 0, (2 * PI * r) / n, 0, r, S.c, (x, y) => at((i * 2 * PI) / n + (x / r) * (1), r - y), { step: 9 }); }

  tube(S: Solid): boolean {
    const { h } = this, line = S.m.line!, thick = S.m.thick!;
    if (S.stuff === 'bone') {
      const k0 = len(sub(S.m.at(1, 0, 0), S.m.at(0, 0, 0))), pts = line.map((p) => S.m.at(...p)), seg = pts.slice(1).map((p, i) => len(sub(p, pts[i]!))), all = seg.reduce((a, b) => a + b, 0), r0 = max(thick[0] ?? 0, (thick[1] ?? 0) * 0.9) * k0, tip = (thick[thick.length - 1] ?? r0) * k0; if (all < 0.2 || r0 < 0.02 || h.far && all < 0.6) return false;
      const on = (t: number): V3 => { let d = t * all; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]! || i === seg.length - 1) { const u = d / (seg[i]! || 1), a = pts[max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, e = pts[min(pts.length - 1, i + 2)]!; return [0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * u + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - e[j]!) * u * u + (3 * b[j]! - a[j]! - 3 * c[j]! + e[j]!) * u * u * u)) as unknown as V3; } d -= seg[i]!; } return pts[pts.length - 1]!; };
      const horn = tip < r0 * 0.4, part = horn ? 'tusk' : 'bone', R0 = horn ? 0.08 : 0.055; h.lay(part, { to: [all, null, null], c: S.c, k: 1.1, by: (x, y, z) => { const t = min(1, max(0, x / all + 0.5)), p = on(t), q = on(min(1, t + 0.02)), o = on(max(0, t - 0.02)), d = sub(q, o), l = len(d) || 1, u: V3 = [d[0] / l, d[1] / l, d[2] / l], v0: V3 = abs(u[1]) > 0.9 ? [1, 0, 0] : [-u[2], 0, u[0]], vl = len(v0), v: V3 = [v0[0] / vl, v0[1] / vl, v0[2] / vl], w: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], bow = horn ? 0.5 * (0.30 * t ** 1.9 - 0.10) : 0, Y = (y - bow) * (r0 / R0), Z = z * (r0 / R0); return [p[0] + w[0] * Y + v[0] * Z, p[1] + w[1] * Y + v[1] * Z, p[2] + w[2] * Y + v[2] * Z]; } }); return true;
    } const ribs = (S.stuff === 'ashlar' || S.stuff === 'field') && !this.whole && max(...thick) > 0.1; if (S.stuff !== 'wood' && S.stuff !== 'round' && !ribs || (S.m.flat ?? 1) !== 1) return false; const pts = line.map((p) => S.m.at(...p)), k = len(sub(S.m.at(1, 0, 0), S.m.at(0, 0, 0))), r = (i: number): number => (thick[min(i, thick.length - 1)] ?? 0.05) * k, most = max(...thick) * k; if (most < (this.room ? 0.024 : 0.045) || pts.length > 6) return false;
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!, d = sub(b, a), l = len(d); if (l < 0.05) continue; const u: V3 = [d[0] / l, d[1] / l, d[2] / l], s0: V3 = abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], v0: V3 = [u[1] * s0[2] - u[2] * s0[1], u[2] * s0[0] - u[0] * s0[2], u[0] * s0[1] - u[1] * s0[0]], vl = len(v0), v: V3 = [v0[0] / vl, v0[1] / vl, v0[2] / vl], w: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], r0 = r(i), r1 = r(i + 1), over = i + 2 < pts.length ? r1 * 0.5 : 0;
      const bits = ribs ? max(1, round(l / 0.7)) : 1, R0 = ribs ? 0.4 : 0.10; for (let j = 0; j < bits; j++) h.lay(ribs ? 'drum' : 'pole', { to: [(l + over) / bits - (ribs ? 0.008 : 0), null, null], c: S.c, by: (x, y, z) => { const t = x / (l + over) + (j + 0.5) / bits, q = (r0 + (r1 - r0) * t) / R0, m = t * (l + over); return [a[0] + u[0] * m + (v[0] * y + w[0] * z) * q, a[1] + u[1] * m + (v[1] * y + w[1] * z) * q, a[2] + u[2] * m + (v[2] * y + w[2] * z) * q]; } }); }
    return true;
  }
  rock(S: Solid): boolean { if (this.whole || max(...S.s) < 0.13 || (S.stuff !== 'field' && S.stuff !== 'ashlar') || max(...S.s) > 1.5) return false; const a = floor(this.h.r() * 4) * PI / 2, c = cos(a), s = sin(a); this.h.lay('stone', { to: [S.s[0] * 1.02, S.s[1] * 1.06, S.s[2] * 1.02], c: S.c, k: this.h.dice(0.9, 1.12), by: (x, y, z) => S.at((x * c - z * s * S.s[0] / S.s[2]) * 1, y, (x * s * S.s[2] / S.s[0] + z * c)) }); return true; }
}

/** A length of cloth where there was a board of it: it sags between its ends, ripples, and hangs down over its lower edge in a round flap. */
const flatOf = (m: Made): Made => { const [a, b, c, d] = m.outline! as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]], la = hypot(b[0] - a[0], b[1] - a[1]), lb = hypot(d[0] - a[0], d[1] - a[1]), g = (i: 0 | 1, u: number, v: number): number => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v; return { ...m, size: [m.size[0], la, lb], at: (x, y, z) => m.at(x, g(0, y / la + 0.5, z / lb + 0.5), g(1, y / la + 0.5, z / lb + 0.5)) }; };
function awning(m0: Made): Poly[] | null {
  // It hangs from its upper to its lower edge, whichever way it is longer.
  const m = m0, slopeOf = (i: number): number => { const e: [number, number, number] = [0, 0, 0], l: [number, number, number] = [0, 0, 0]; e[i] = m.size[i]! / 2; l[i] = -m.size[i]! / 2; return abs(m.at(...e)[1] - m.at(...l)[1]); };
  const by = [0, 1, 2].sort((a, b) => m.size[b]! - m.size[a]!) as [number, number, number], thin = by[2], down = slopeOf(by[0]) >= slopeOf(by[1]) ? by[0] : by[1]; if (down === by[1]) { by[1] = by[0]; by[0] = down; } void thin; const [L, M, T] = by.map((i) => m.size[i]!) as [number, number, number]; if (T > 0.16 || M < 0.35 || L < 0.9) return null; const at = (a: number, b: number, o: number): V3 => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = a; q[by[1]] = b; q[by[2]] = o; return m.at(...q); }, e0 = at(-L / 2, 0, 0), e1 = at(L / 2, 0, 0), up = at(0, 0, 0.1)[1] > at(0, 0, 0)[1] ? 1 : -1, s = e0[1] < e1[1] ? -1 : 1; if (abs(at(0, 0, 0.1)[1] - at(0, 0, 0)[1]) < 0.06) return null;
  const low = min(e0[1], e1[1]), flap = low > 0.6 ? 1 : 0; const N = 7, W = max(2, round(M / 0.22)); const seed = e0[0] * 3.1;
  return [1, -1].map((side) => { const out: Poly = { p: [], f: [], g: [], crease: 70 }, base = 0; for (let i = 0; i <= N + 2; i++) for (let j = 0; j <= W; j++) { const u = (j / W - 0.5) * M, t = min(1, i / N), a = -s * L / 2 + s * L * t, over = i > N ? (i - N) / 2 : 0, p = at(a, u, 0), sag = -0.055 * L * 4 * t * (1 - t) * 0.5 + 0.022 * sin(u * 9 + seed + t * 3) * t, hang = flap * over * (0.16 + 0.10 * Math.sqrt(max(0, 1 - (2 * j / W - 1) ** 2))); out.p.push(p[0], p[1] + sag - hang + side * 0.018, p[2] + (abs(e1[1] - e0[1]) > L * 0.7 ? side * 0.018 * Math.sign(p[2] || 1) : 0)); if (i && j) { const q = base + i * (W + 1) + j, r = q - W - 1; const g = (i - 1) * W + j; if (side * s * up > 0) out.f.push(r - 1, q - 1, q, r - 1, q, r); else out.f.push(r - 1, q, q - 1, r - 1, r, q); out.g.push(g, g); } }
    // The way round is settled by looking: one side has to look up, the other down.
    const [a, b, c] = [0, 1, 2].map((k) => { const i = out.f[k]! * 3; return [out.p[i]!, out.p[i + 1]!, out.p[i + 2]!] as V3; }) as [V3, V3, V3], ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (ny * side < 0) for (let i = 0; i < out.f.length; i += 3) { const k = out.f[i + 1]!; out.f[i + 1] = out.f[i + 2]!; out.f[i + 2] = k; } return out; });
}
/** Bulging in the middle, drawn in at the neck: something to put things in. */
function bagged(m: Made, surf: Surface | 'none'): 'pot' | 'sack' | null {
  if (m.as === 'rock') return surf === 'cloth' ? 'sack' : null; if (m.as !== 'loft' || m.rings!.length < 4 || m.rings!.length > 9 || (surf !== 'cloth' && surf !== 'none' && surf !== 'plaster' && surf !== 'sand')) return null;
  const r = m.rings!.map((q) => max(q.rx ?? q.r ?? 0, q.rz ?? q.r ?? 0)), y = m.rings!.map((q) => q.y), most = max(...r), i = r.indexOf(most), n = r.length, H = y[n - 1]! - y[0]!; if (i < 1 || i > n - 2 || y.some((v, j) => j > 0 && v < y[j - 1]! - 1e-6)) return null;
  const neck = min(...r.slice(i + 1)); return r[0]! > most * 0.4 && neck < most * 0.78 && r[n - 1]! > most * 0.15 && H > most * 1.1 && H < most * 4 ? (surf === 'cloth' ? 'sack' : r[n - 1]! >= neck ? 'pot' : null) : null;
}
/** Something flat that somebody has painted or nailed on a wall, or let into it: which way it looks and half how thick it is, or null if it is nothing of the kind. */
function marks(poly: Poly, paint: Paint): readonly [V3, number] | null {
  const { p, f } = poly; if (!p.length || poly.uv || paint.sway || paint.surf === 'cloth') return null; const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i++) { lo[i % 3] = min(lo[i % 3]!, p[i]!); hi[i % 3] = max(hi[i % 3]!, p[i]!); }
  const d = [0, 1, 2].map((i) => hi[i]! - lo[i]!) as [number, number, number]; if (d[1] < 0.5 || d[1] > 16 || max(d[0], d[2]) < 0.3) return null; const sum = [0, 0, 0]; let all = 0;
  for (let t = 0; t < f.length; t += 3) { const [a, b, c] = [f[t]! * 3, f[t + 1]! * 3, f[t + 2]! * 3] as const, ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!, vx = p[c]! - p[a]!, vy = p[c + 1]! - p[a + 1]!, vz = p[c + 2]! - p[a + 2]!, n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; all += hypot(...n); for (let k = 0; k < 3; k++) sum[k]! += n[k]!; }
  const l = hypot(...sum), n: V3 = l > all * 0.5 ? [sum[0]! / l, sum[1]! / l, sum[2]! / l] : d[0] < d[2] ? [1, 0, 0] : [0, 0, 1]; if (abs(n[1]) > 0.5) return null;
  let a = Infinity, b = -Infinity; for (let i = 0; i < p.length; i += 3) { const q = p[i]! * n[0] + p[i + 1]! * n[1] + p[i + 2]! * n[2]; a = min(a, q); b = max(b, q); } return b - a < ((paint.surf ?? 'none') === 'none' ? 1.3 : 0.35) ? [n, (b - a) / 2] : null;
}
/** The side of a tent, not the roof of a stall. */
const steep = ({ p }: Poly): boolean => { let lo = Infinity, hi = -Infinity, l = Infinity, r = -Infinity, f = Infinity, b = -Infinity; for (let i = 0; i < p.length; i += 3) { lo = min(lo, p[i + 1]!); hi = max(hi, p[i + 1]!); l = min(l, p[i]!); r = max(r, p[i]!); f = min(f, p[i + 2]!); b = max(b, p[i + 2]!); } return hi - lo > 1.2 && hi - lo > 0.8 * min(r - l, b - f); };
/** How far it reaches the second farthest way. */
const broad = ({ p }: Poly): number => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i++) { lo[i % 3] = min(lo[i % 3]!, p[i]!); hi[i % 3] = max(hi[i % 3]!, p[i]!); } return [0, 1, 2].map((i) => hi[i]! - lo[i]!).sort((a, b) => b - a)[1]!; };
/** Its corners, three by three, by the colour they are painted in; if it is dappled all over, in one. */
function shades(poly: Poly, paint: Paint): [string, number[]][] {
  const { f } = poly, by = new Map<string, number[]>(); if (typeof paint.c !== 'string') for (let t = 0; t < f.length / 3; t++) { const { c } = colourOf(poly, paint, t, t + 1), l = by.get(c) ?? []; l.push(f[t * 3]!, f[t * 3 + 1]!, f[t * 3 + 2]!); by.set(c, l); }
  return by.size && by.size <= 5 ? [...by] : [[colourOf(poly, paint, 0, f.length / 3).c, [...f]]];
}
/** What was told instead of built: a whole house, a roof, a door, a window, a chimney. */
function place(h: Heap, t: Told, m: Made, st: Style | null = null): void {
  const was = h.over;
  h.home = m.at;
  if (t.what === 'house') house(h, t.o, st); else if (t.what === 'part') h.lay(t.name, { to: t.to, c: t.c }); else if (t.what === 'roof') { among(st, () => { roof(h, { ...t.o, ...(st ? { color: t.o.kind === 'thatch' ? st.thatch[0] : dyed(st)(t.o.color), laid: ROOFING[st.id ?? '']?.[t.o.kind === 'thatch' ? 0 : 1] } : {}) }); }); } else if (t.what === 'door') doorIn(h, 0, t.w, t.h, 0.3, t.open); else if (t.what === 'window') windowIn(h, 0, 0, t.w, t.h, t.shutter === null || !st ? t.shutter : dyed(st)(t.shutter), sin(m.at(0, 0, 0)[0] * 12.9898 + m.at(0, 0, 0)[1] * 37.719 + m.at(0, 0, 0)[2] * 78.233) > -0.1 ? 3.05 : 3.12); else chimney(h, 0, 0, 0, t.h, max(t.w * 1.15, 0.5));
  h.over = was; h.frame = null; h.home = null;
}

/** Puts a whole model together: carved wherever there is a part for it. How much of it is new, as a share of its surface; the rest is laid down as it was. */
export function carve(h: Heap, prop: Prop, told: readonly Told[], signs = false, age: Age = 'kept', skip: (S: Solid) => boolean = () => false, o: { /** It grew, or a chisel made a figure of it. */ whole?: boolean; /** What has the look of bone here is dressed stone. */ dressed?: boolean; clay?: boolean; tent?: boolean; /** Somebody lives in it. */ room?: boolean; discs?: boolean } = {}): number {
  const solids: { S: Solid; part: number }[] = [], rest: Prop = [], bags: Solid[] = [], tell: { t: Told; m: Made; st: Style | null }[] = []; let fresh = 0, whole = 0;
  const open = prop.map((q, i) => {
    const { poly, paint } = q, T = poly.f.length / 3, done = new Uint8Array(T); if (poly.uv || !T && !poly.made) return done; const glow = typeof paint.glow === 'number' ? paint.glow : paint.glow ? 1 : 0;
    for (const m of poly.made ?? []) {
      if (m.as === 'told') { tell.push({ t: told[m.told!]!, m, st: (paint.people as Style | undefined) ?? null }); done.fill(1, m.from, m.to); fresh += 3; continue; } if (m.as === 'gone') { done.fill(1, m.from, m.to); continue; } if (paint.sway || paint.round) continue;
      const { c, hex } = colourOf(poly, paint, m.from, m.to), surf = paint.surf ?? surfaceOfPaint(hex); let stuff = STUFF[surf]; if (o.dressed && surf === 'bone') stuff = 'ashlar'; if (o.whole && (surf === 'cobble' || (surf === 'slate' || surf === 'thatch') && m.as === 'loft' && m.rings!.length > 4)) stuff = undefined; if (o.whole && surf === 'stone' && (m.as === 'block' || m.as === 'prism')) stuff = 'ashlar'; const bag = bagged(m, surf); if (bag) { const S = solidOf(poly, m, c, 'plaster', 0); if (S && max(...S.s) < 2.4 && min(...S.s) > (o.room ? 0.09 : 0.16)) { S.laid = o.room && m.as === 'rock' && S.s[1] < max(...S.s) * 0.55 ? 'cushion' : bag; S.lit = glow; bags.push(S); done.fill(1, m.from, m.to); continue; } } const laid = paint.laid ?? (o.clay && (surf === 'plaster' || surf === 'sand' || surf === 'mud' || surf === 'earth') && (m.as === 'loft' || m.as === 'block' && m.size[1] > 1.4) && !glow ? 'clay' : undefined); if (laid === 'clay' && (surf === 'plaster' || surf === 'sand' || surf === 'mud' || surf === 'earth')) stuff = 'clay'; else if (laid === 'felt' && surf === 'cloth' && m.as === 'loft') stuff = 'felt'; else if (laid) stuff = laid === 'straw' || laid === 'turf' ? 'straw' : 'slate'; if (o.room && surf === 'cloth' && m.as === 'block' && !paint.sway) { const S = solidOf(poly, m, c, 'plaster', 0), t = S ? [...S.s].sort((a, b) => a - b) : [0, 0, 0]; if (S && t[0]! > 0.055 && t[0]! < 0.42 && t[1]! > 0.3 && t[2]! < 2.6 && S.at(0, 1, 0)[1] - S.at(0, 0, 0)[1] > 0.9 && S.s[1] === t[0]) { S.laid = 'cushion'; S.lit = glow; bags.push(S); done.fill(1, m.from, m.to); continue; } }
      const dim = o.room && glow < 0.3; if (glow > 0 && !dim) stuff = surf === 'none' || surf === 'plaster' || surf === 'timber' ? (m.as === 'block' && glow > 0.3 && !o.room ? 'glass' : undefined) : undefined; if ((surf === 'cloth' || o.tent && surf === 'none' && m.as === 'prism') && !laid && !h.far && (m.as === 'block' || (m.as === 'prism' && m.outline!.length === 4))) { const a = awning(m.as === 'block' ? m : flatOf(m)); if (a) { for (const poly of a) if (steep(poly)) h.skin('felt', poly.p, poly.f, c); else rest.push({ poly, paint: { ...paint, c, surf, top: 0.05 } }); done.fill(1, m.from, m.to); fresh += 1; } continue; } if (!stuff && !o.room && surf === 'none' && !paint.glow && m.as === 'block' && m.size[1] > 0.6 && m.size[1] < 2.2 && Math.min(m.size[0], m.size[2]) < 0.6 && new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l < 0.16 && age !== 'sunk') stuff = 'slit'; if (!stuff) continue;
      const S = solidOf(poly, m, c, stuff, stuff === 'glass' ? 1 : 0); if (S && laid) S.laid = laid; if (S && dim) S.lit = glow; if (S) { if (skip(S)) done.fill(1, m.from, m.to); else solids.push({ S, part: i }); }
    }
    return done;
  });
  const C = new Carver(h, solids.map((q) => q.S), signs, age, o.whole === true, o.room === true, o.discs === true, prop.flatMap(({ poly, paint }) => { const { p } = poly; if (!p.length || !(paint.surf === 'cloth' && paint.sway) && ((paint.surf ?? 'none') !== 'none' || poly.made?.length || !marks(poly, paint))) return []; const lo: [number, number, number] = [Infinity, Infinity, Infinity], hi: [number, number, number] = [-Infinity, -Infinity, -Infinity]; for (let j = 0; j < p.length; j++) { lo[j % 3] = min(lo[j % 3]!, p[j]!); hi[j % 3] = max(hi[j % 3]!, p[j]!); } return [[lo, hi] as const]; })), rows = new Set<Solid>();
  for (let i = 0; i < solids.length;) {
    const a = solids[i]!; let j = i + 1; if (a.S.m.as === 'block' && (a.S.stuff === 'ashlar' || a.S.stuff === 'field') && a.S.s[0] < 0.85 && a.S.s[1] > 1 && a.S.s[2] > 0.3) { const step = a.S.s[0], o = a.S.at(0, -a.S.s[1] / 2, 0), e = a.S.at(1, -a.S.s[1] / 2, 0), d: V3 = sub(e, o); while (j < solids.length) { const b = solids[j]!, q = b.S; if (b.part !== a.part || q.m.as !== 'block' || abs(q.s[0] - step) > 0.03 || abs(q.s[2] - a.S.s[2]) > 0.05) break; const p = q.at(0, -q.s[1] / 2, 0), w = (step - 0.02) * (j - i); if (hypot(p[0] - o[0] - d[0] * w, p[1] - o[1] - d[1] * w, p[2] - o[2] - d[2] * w) > 0.12) break; j++; } }
    if (j - i >= 3) { h.ember = a.S.lit ?? 0; const run = solids.slice(i, j); C.columns(run.map((q) => q.S)); for (const q of run) { rows.add(q.S); open[q.part]!.fill(1, q.S.m.from, q.S.m.to); } } i = max(j, i + 1);
  }
  for (const { S, part } of solids) { if (rows.has(S)) continue; h.ember = S.lit ?? 0; let ok: boolean; if (S.m.as === 'cask') { cask(h, (x, y, z) => S.m.at(x * S.m.size[2] / 0.37, y * S.m.size[0] / 0.95, z * S.m.size[2] / 0.37), 1, S.c); ok = true; } else ok = S.m.as === 'block' ? C.block(S) : S.m.as === 'prism' ? C.prism(S) : S.m.as === 'loft' ? C.loft(S) : S.m.as === 'tube' ? C.tube(S) : S.m.as === 'rock' ? C.rock(S) : S.m.as === 'shell' && (S.stuff === 'ashlar' || S.stuff === 'field') ? C.shell(S) : false; if (ok) open[part]!.fill(1, S.m.from, S.m.to); }
  for (const S of bags) { const [w, H, d] = S.s; h.ember = S.lit ?? 0; if (S.laid === 'cushion') h.lay('cushion', { to: [w * 1.03, H * 1.06, d * 1.03], c: S.c, k: 1.1, by: S.at }); else if (S.laid === 'pot') h.lay('pot', { to: [H, w, d], c: S.c, k: 1.06, small: H < 0.36, by: (x, y, z) => S.at(y, x, z) }); else if (S.m.as === 'rock') { const by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number]; h.lay('sack', { to: [S.s[by[0]]! * 1.05, S.s[by[2]]!, S.s[by[1]]!], c: S.c, k: h.dice(0.92, 1.12), by: (x, y, z) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = x; q[by[2]] = y; q[by[1]] = z; return S.at(...q); } }); } else h.lay('sack', { to: [H * 1.02, d, w], c: S.c, k: h.dice(0.92, 1.12), by: (x, y, z) => S.at(z, x, y) }); }
  h.ember = o.room ? 0.12 : 0; for (const { t, m, st } of tell) place(h, t, m, st); h.ember = 0;
  prop.forEach((q, i) => {
    const { poly } = q, T = poly.f.length / 3, done = open[i]!, left: number[] = []; for (let t = 0; t < T; t++) if (done[t]) fresh++; else left.push(t); whole += T; if (!left.length) return;
    const surf = q.paint.surf ?? (typeof q.paint.c === 'string' ? surfaceOfPaint(q.paint.c) : 'none');
    // The walls of a room, its floor and the inside of its roof are single sheets that look inwards; from behind one sees through them.
    if (o.room && left.length === T && !poly.uv && !poly.made?.length && !q.paint.sway && (typeof q.paint.glow !== 'object' && (typeof q.paint.glow === 'number' ? q.paint.glow : 0) < 0.3) && broad(poly) > 0.8) {
      h.ember = typeof q.paint.glow === 'number' ? q.paint.glow : 0; const c = colourOf(poly, q.paint, 0, T).c, sheet: SheetName | null = surf === 'plaster' ? 'plaster' : surf === 'brick' ? 'masonry' : surf === 'stone' || surf === 'cobble' ? 'rubble' : null;
      if (sheet || (surf === 'timber' || surf === 'thatch') && T % 2 === 0) { const at = (i: number): V3 => [poly.p[i * 3]!, poly.p[i * 3 + 1]!, poly.p[i * 3 + 2]!]; let all = true; for (let t = 0; t < T; t += 2) if (T % 2 || poly.f[t * 3] !== poly.f[t * 3 + 3] || poly.f[t * 3 + 2] !== poly.f[t * 3 + 4]) all = false;
        if (all) { for (let t = 0; t < T; t += 2) C.lining(at(poly.f[t * 3]!), at(poly.f[t * 3 + 1]!), at(poly.f[t * 3 + 2]!), at(poly.f[t * 3 + 5]!), surf === 'thatch' ? '#8d7350' : c, sheet); fresh += T; h.ember = 0; return; }
        if (sheet) { h.skin(sheet, poly.p, poly.f, c); fresh += T; h.ember = 0; return; } }
      h.ember = 0;
    }
    // Loose sheets of masonry nobody gave a name: the same stones, painted on.
    if (left.length === T && !poly.uv && !poly.made?.length && (surf === 'brick' || (surf === 'plaster' && !q.paint.glow)) && !q.paint.sway) { h.skin(surf === 'brick' ? 'masonry' : 'plaster', poly.p, poly.f, colourOf(poly, q.paint, 0, T).c); fresh += T; return; }
    if (left.length === T && !poly.uv && !q.paint.sway && !q.paint.glow && !q.paint.round && (surf === 'cloth' || o.tent && surf === 'none' || !poly.made?.length && !o.whole && (surf === 'cobble' || surf === 'stone')) && broad(poly) > (surf === 'cloth' || surf === 'none' ? 1.3 : 0.8)) { for (const [c, f] of shades(poly, q.paint)) h.skin(surf === 'cloth' || surf === 'none' ? 'felt' : 'rubble', poly.p, f, c); fresh += T; return; }
    if (left.length === T) { rest.push(q); return; }
    if (surf === 'brick' && !poly.uv && !q.paint.sway && !q.paint.glow) { const named = new Uint8Array(T); for (const m of poly.made ?? []) named.fill(1, m.from, m.to); const bare = left.filter((t) => !named[t]); if (bare.length) { h.skin('masonry', poly.p, bare.flatMap((t) => [poly.f[t * 3]!, poly.f[t * 3 + 1]!, poly.f[t * 3 + 2]!]), colourOf(poly, q.paint, 0, T).c); fresh += bare.length; const gone = new Set(bare), stay = left.filter((t) => !gone.has(t)); left.length = 0; left.push(...stay); if (!left.length) return; } }
    const pick = <X,>(a: X[] | undefined): X[] | undefined => a && left.map((t) => a[t]!); rest.push({ poly: { ...poly, made: undefined, f: left.flatMap((t) => [poly.f[t * 3]!, poly.f[t * 3 + 1]!, poly.f[t * 3 + 2]!]), g: pick(poly.g)!, h: pick(poly.h), k: pick(poly.k) }, paint: q.paint });
  });
  const stones = solids.filter((q) => (q.S.stuff === 'ashlar' || q.S.stuff === 'field') && q.S.s[1] > 2.2); const boxOf = (p: readonly number[]): readonly [number[], number[]] => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let j = 0; j < p.length; j++) { lo[j % 3] = min(lo[j % 3]!, p[j]!); hi[j % 3] = max(hi[j % 3]!, p[j]!); } return [lo, hi]; }, cloths = rest.filter((q) => q.paint.surf === 'cloth' && q.paint.sway && q.poly.p.length).map((q) => boxOf(q.poly.p)).filter(([a, b]) => b[1]! - a[1]! > 0.8);
  if (stones.length) for (const [i, q] of rest.entries()) {
const p = q.poly.p, [lo, hi] = boxOf(p), c = [0, 1, 2].map((j) => (lo[j]! + hi[j]!) / 2) as unknown as V3, m = marks(q.poly, q.paint);
    // What is painted on a wall comes out as far as its stones do, and at its foot a little further.
    if (m) { const [n, t] = m, on = cloths.some(([a, b]) => [0, 1, 2].every((j) => c[j]! > a[j]! - 0.15 && c[j]! < b[j]! + 0.15)), at = (k: number): V3 => [c[0] + n[0] * k, c[1] + n[1] * k, c[2] + n[2] * k], way = [1, -1].find((e) => stones.some(({ S }) => [0.28, 0.5].some((b) => S.in(at((t - b) * e))) && !S.in(at((t + 0.30) * e)))); if (!way) continue; rest[i] = { poly: { ...q.poly, p: p.map((v, j) => { const y = p[j - (j % 3) + 1]!; return v + way * n[j % 3]! * (on ? 0.22 : 0.15 + 0.21 * max(0, 1 - max(0, y) / 1.5) ** 2); }) }, paint: q.paint }; continue; }
    if ((q.paint.surf ?? '') !== 'cloth' || !q.paint.sway) continue; const ax = hi[0]! - lo[0]! < hi[2]! - lo[2]! ? 0 : 2; if (hi[ax]! - lo[ax]! > 0.8 || lo[1]! < 0.8) continue; const wall = stones.map(({ S }) => S).find((S) => [-0.5, 0.5].some((e) => S.in(ax ? [c[0], c[1], c[2] + e] : [c[0] + e, c[1], c[2]]))); if (!wall) continue; const side = c[ax] > (wall.lo[ax] + wall.hi[ax]) / 2 ? 0.22 : -0.22; rest[i] = { poly: { ...q.poly, p: p.map((v, j) => (j % 3 === ax ? v + side : v)) }, paint: q.paint };
  }
  h.old(rest); return tell.length ? 1 : whole ? fresh / whole : 0;
}
