import * as THREE from 'three';
import type { Facet, Made, Paint, Poly, V3 } from '../../../materials/geo/index.ts';
import { surfaceOfPaint, type Surface } from '../../../materials/surfaces.ts';
import type { Prop } from '../prop.ts';
import type { Heap, SheetName } from './heap.ts';
import { chimney, doorIn, house, roof, windowIn } from './house.ts';
import type { Told } from '../carpentry.ts';
import { cask, wheel } from './things.ts';

/**
 * Everything else that is built of stone, timber, plaster, slate, straw or iron. Its builder (kit/*.ts) is asked for the model as ever, and every block,
 * post and roof in it says what it was meant as (`Made` in geo/poly.ts). Where a block of masonry lay, courses of stones are laid; where there was a
 * board as wide as a door, boards; and so on. What nobody has a part for stays as it was. Sizes never change: whoever plays bumps into the same things.
 */
const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math;
type Stuff = 'ashlar' | 'field' | 'wood' | 'round' | 'plaster' | 'slate' | 'straw' | 'iron' | 'glass';
const STUFF: Readonly<Partial<Record<Surface, Stuff>>> = { brick: 'ashlar', stone: 'field', timber: 'wood', bark: 'round', plaster: 'plaster', slate: 'slate', thatch: 'straw', metal: 'iron' };
/** Rows of masonry are as high as on the sheet of it, so that nobody sees where stones end and the sheet begins. */
const ROW = 0.4, /** Above this nobody comes near enough to see a single stone. */ HIGH_UP = 7.5, DARK = '#4b4336';

interface Solid { m: Made; c: string; stuff: Stuff; /** Metres, along its own three ways. */ s: V3; /** From its middle, in metres. */ at: (x: number, y: number, z: number) => V3; glow: number; /** What it is part of: that does not hide it. */ kin?: readonly Solid[]; lo: V3; hi: V3; in: (p: V3) => boolean }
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
  const mid: V3 = m.as === 'loft' ? [0, min(...m.rings!.map((k) => k.y)) + size[1] / 2, 0] : m.as === 'prism' ? [0, min(...m.outline!.map((q) => q[0])) + size[1] / 2, min(...m.outline!.map((q) => q[1])) + size[2] / 2] : m.as === 'cask' ? [0, size[1] / 2, 0] : [0, 0, 0];
  const o = m.at(...mid), ax = [0, 1, 2].map((i) => { const e: [number, number, number] = [...mid], l: [number, number, number] = [...mid]; e[i]! += size[i]! / 2; l[i]! -= size[i]! / 2; const a = m.at(...e), b = m.at(...l); return sub(a, b); }) as [V3, V3, V3], s: V3 = [len(ax[0]), len(ax[1]), len(ax[2])];
  if (s.some((v) => !(v > 1e-4) || !Number.isFinite(v))) return null;
  const k = [0, 1, 2].map((i) => size[i]! / s[i]!) as [number, number, number], at = (x: number, y: number, z: number): V3 => m.at(mid[0] + x * k[0], mid[1] + y * k[1], mid[2] + z * k[2]);
  const lo: [number, number, number] = [Infinity, Infinity, Infinity], hi: [number, number, number] = [-Infinity, -Infinity, -Infinity]; for (let t = m.from * 3; t < m.to * 3; t++) for (let j = 0; j < 3; j++) { const v = poly.p[poly.f[t]! * 3 + j]!; lo[j] = min(lo[j]!, v); hi[j] = max(hi[j]!, v); }
  // Does it still lie where it says?
  const slack = 0.06 + max(...s) * 0.06, l2: [number, number, number] = [Infinity, Infinity, Infinity], h2: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  if (m.as === 'block') for (let i = 0; i < 8; i++) at((i & 1 ? 0.5 : -0.5) * s[0], (i & 2 ? 0.5 : -0.5) * s[1], (i & 4 ? 0.5 : -0.5) * s[2]).forEach((v, j) => { l2[j] = min(l2[j]!, v); h2[j] = max(h2[j]!, v); });
  else if (m.as === 'prism') for (const x of [-0.5, 0.5]) for (const [y, z] of m.outline!) m.at(x * m.size[0], y, z).forEach((v, j) => { l2[j] = min(l2[j]!, v); h2[j] = max(h2[j]!, v); });
  if (l2[0] !== Infinity && [0, 1, 2].some((j) => abs(l2[j]! - lo[j]!) > slack || abs(h2[j]! - hi[j]!) > slack)) return null;
  const u = ax.map((a, i) => [a[0] / s[i]!, a[1] / s[i]!, a[2] / s[i]!] as V3), dot = (p: V3, i: number): number => p[0] * u[i]![0] + p[1] * u[i]![1] + p[2] * u[i]![2], E = 0.01;
  const rad = (y: number): number => { const q = m.rings!; const Y = mid[1] + y * k[1]; for (let i = 0; i + 1 < q.length; i++) if (Y >= q[i]!.y && Y <= q[i + 1]!.y) { const t = (Y - q[i]!.y) / (q[i + 1]!.y - q[i]!.y || 1), a = q[i]!, b = q[i + 1]!; return ((a.r ?? min(a.rx ?? 0, a.rz ?? 0)) * (1 - t) + (b.r ?? min(b.rx ?? 0, b.rz ?? 0)) * t) / k[0]; } return 0; };
  return { m, c, stuff, s, at, glow, lo, hi, in: (p) => { const d = sub(p, o), x = dot(d, 0), y = dot(d, 1), z = dot(d, 2); if (abs(y) > s[1] / 2 - E) return false; if (m.as === 'loft') return hypot(x, z) < rad(y) * 0.93 - E; if (abs(x) > s[0] / 2 - E || abs(z) > s[2] / 2 - E) return false; if (m.as === 'prism') return inPoly(m.outline!, mid[1] + y * k[1], mid[2] + z * k[2]); return true; } };
}

/** A block out of a piece of outline with four corners, so that it can be told what a block is told. */
const hexed = (S: Solid): Solid | null => {
  const o = S.m.outline!; if (o.length !== 4) return null; const [a, b, c, d] = o as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]], L = S.m.size[0], la = (hypot(b[0] - a[0], b[1] - a[1]) + hypot(c[0] - d[0], c[1] - d[1])) / 2, lb = (hypot(d[0] - a[0], d[1] - a[1]) + hypot(c[0] - b[0], c[1] - b[1])) / 2; if (min(la, lb) < 0.01) return null;
  const kx = L / S.s[0], g = (i: 0 | 1, u: number, v: number): number => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v; const k = S.s[0] / L;
  return { ...S, s: [S.s[0], la * k, lb * k], at: (x, y, z) => S.m.at(x * kx, g(0, y / (la * k) + 0.5, z / (lb * k) + 0.5), g(1, y / (la * k) + 0.5, z / (lb * k) + 0.5)) };
};

class Carver {
  private readonly wheels: V3[] = [];
  constructor(readonly h: Heap, readonly all: readonly Solid[], readonly signs: boolean) {}
  /** Is that point inside anything else? Then nobody will ever see it. */
  buried(p: V3, self: Solid): boolean { for (const q of this.all) if (q !== self && !self.kin?.includes(q) && q.stuff !== 'glass' && p[0] > q.lo[0] && p[0] < q.hi[0] && p[1] > q.lo[1] && p[1] < q.hi[1] && p[2] > q.lo[2] && p[2] < q.hi[2] && q.in(p)) return true; return p[1] < -0.95; }
  private lost(F: Face, x: number, y: number, w: number, hh: number, S: Solid): boolean { return this.buried(F.at(x, y, 0.02), S) && [-1, 1].every((a) => [-1, 1].every((b) => this.buried(F.at(x + a * w * 0.42, y + b * hh * 0.42, 0.02), S))); }

  /** Stones in rows on a face, as deep as `deep`. From afar, and higher than one can see it, a sheet. */
  courses(S: Solid, F: Face, deep: number, o: { odd?: number; field?: boolean; end?: number } = {}): void {
    const { h } = this, { w, h: H } = F, lo = F.lo ?? (() => 0), hi = F.hi ?? (() => H), sheet: SheetName = o.field ? 'rubble' : 'masonry', foot = F.at(w / 2, 0, 0)[1], head = F.at(w / 2, H, 0)[1], up = (head - foot) / H, y1 = h.far ? 0 : up > 0.7 ? max(0, min(H, (HIGH_UP - foot) / up)) : H;
    if (this.lost(F, w / 2, H / 2, w, H, S) && this.lost(F, w / 2, H / 2, w * 0.5, H * 0.5, S)) return;
    const cut = H - y1 < 0.8 && !h.far ? H : y1;
    if (cut < H) h.sheet(sheet, 0, w, cut, H, S.c, (x, y, z) => F.at(x, y, z - 0.01), { top: F.hi ?? null, foot: (x) => max(cut, lo(x)) });
    if (cut <= 0) return;
    h.sheet('plaster', 0, w, 0, cut, DARK, (x, y, z) => F.at(x, y, z - min(0.09, deep * 0.5)), { top: (x) => min(cut, hi(x)) - (F.hi ? 0.12 : 0), foot: lo, k: 0.8, step: F.hi ? 0.3 : 9, mute: true });
    const many = o.field && w * cut > 14 ? 1.4 : 1, small = o.field ? 0.27 * many : ROW, rows = max(1, round(cut / small)), rh = cut / rows, deepest = (-0.5 - foot) / max(0.2, up);
    for (let j = 0; j < rows; j++) {
      if ((j + 1) * rh < deepest) continue;
      const y = (j + 0.5) * rh, end = (o.end ?? 0) * ((j + (o.odd ?? 0)) % 2); let x = end; const to = w - end;
      while (x < to - 0.02) {
        let q = o.field ? h.dice(0.28, 0.62) * many : h.dice(0.50, 1.02); if (to - x - q < 0.24) q = to - x; let a = x, b = min(to, x + q); x += q;
        // Where the wall runs to a point its rows get shorter.
        if (F.hi || F.lo) { const inside = (v: number): boolean => y <= hi(v) + rh * 0.2 && y >= lo(v) - rh * 0.2; if (!inside((a + b) / 2) && !inside(a) && !inside(b)) continue; for (let i = 0; i < 8 && !inside(a); i++) a += (b - a) * 0.18; for (let i = 0; i < 8 && !inside(b); i++) b -= (b - a) * 0.18; if (b - a < 0.1) continue; }
        const mid = (a + b) / 2, ww = b - a; if (this.lost(F, mid, y, ww, rh, S)) continue;
        const t = h.dice(-0.012, 0.012), out = h.dice(-0.022, 0.014), turned = h.r() < 0.5 ? -1 : 1;
        h.lay(o.field ? 'stone' : 'ashlar', { to: [ww - 0.012, o.field ? rh * h.dice(1.0, 1.12) : rh - 0.012, deep], c: S.c, k: h.dice(0.84, 1.17), by: (p, r, d) => F.at(mid + turned * p, y + r + t * p, d - deep / 2 + out) });
      }
    }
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
    const { h } = this, { w, h: L } = F; if (this.lost(F, w / 2, L / 2, w, L, S)) return;
    h.sheet(h.far ? (straw ? 'thatched' : 'shingled') : 'plaster', 0, w, 0, L, h.far ? S.c : '#2f2720', (x, y, z) => { const t = y / L, k = narrow ? narrow(t) : 1; return F.at(w / 2 + (x - w / 2) * k, y, z + (h.far ? 0.03 : -0.01)); }, { laid: true, step: h.far ? 3 : 2, mute: !h.far });
    if (!this.buried(F.at(w / 2, L * 0.4, -0.22), S)) h.sheet('plaster', 0, w, -0.08, L, '#54432f', (x, y, z) => { const t = y / L, k = narrow ? narrow(t) : 1; return F.at(w / 2 + (x - w / 2) * k, y, -0.03 - z); }, { laid: true, step: h.far ? 3 : 2, mute: true });
    if (h.far) return;
    const big = min(1.7, max(1, Math.sqrt((w * L) / 34))), e = straw ? 0.42 : 0.32 * big, n = max(1, ceil(L / e)), k0 = (L / n / e) * (straw ? 1 : big);
    for (let i = 0; i < n; i++) {
      const y = i * (L / n), k = narrow ? narrow(min(1, (y + 0.1) / L)) : 1, W = w * k; for (let x = -W / 2 - (straw ? h.dice(0, 0.2) : h.dice(0, 0.15)); x < W / 2 - 0.04;) {
        const q = straw ? h.dice(0.7, 1.05) : h.dice(0.26, 0.42) * big, a = max(-W / 2 - 0.02, x), b = min(W / 2 + 0.02, x + q); x += straw ? q * 0.8 : q + 0.008; if (b - a < 0.07) continue; const mid = w / 2 + (a + b) / 2, ww = b - a, lift = h.dice(0, 0.016), low = y + (straw ? h.dice(-0.08, 0.10) * (i ? 1 : 0.2) : h.dice(-0.02, 0.02)), skew = h.dice(-0.03, 0.03), l = straw ? 1.0 : 0.58 * k0, pull = (r: number): number => (narrow ? narrow(min(1, max(0, (low + r) / L))) / k : 1);
        h.lay(straw ? 'mat' : 'slate', { to: [l, straw ? 0.12 : 0.045, straw ? ww * 1.14 : ww], c: S.c, k: straw ? 1.02 : h.dice(0.78, 1.2), calm: straw, by: (p, r, d) => { const s = low + l / 2 - p, f = pull(l / 2 - p); return F.at(w / 2 + (mid - w / 2 + d) * f + skew * p, min(s, L + 0.01), (straw ? 0.03 : 0.012) + lift + r + ((p / l) + 0.5) * (straw ? 0.02 : 0.034)); } });
        if (!i && !straw) h.lay('slate', { to: [l, 0.03, ww], c: S.c, k: 0.6, by: (p, r, d) => { const s = low + l / 2 - p, f = pull(l / 2 - p); return F.at(w / 2 + (mid - w / 2 + d) * f + skew * p, min(s, L + 0.01), -0.01 + lift - r + ((p / l) + 0.5) * 0.034); } });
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
      for (const e of [-1, 1]) { const next = list[i + e], low = next ? next.s[1] : 0; if (H - low > 0.12) this.courses({ ...q, kin: list }, { w: D, h: H - low, at: (x, y, out) => q.at(e * (w / 2 + out), low - H / 2 + y, (e > 0 ? -1 : 1) * (x - D / 2)) }, 0.26, { end: next ? 0 : 0.26, odd: 1 }); }
    });
  }

  /** The six faces of a block, each with its own up: the way that leads most upwards. */
  faces(S: Solid): { F: Face; flat: number; /** Its own ways: across, up, out. */ ax: readonly [number, number, number]; e: number }[] {
    const o = S.at(0, 0, 0), dir = [0, 1, 2].map((i) => { const e: [number, number, number] = [0, 0, 0]; e[i] = S.s[i]! / 2; const v = sub(S.at(...e), o), l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l] as V3; });
    return [0, 1, 2].flatMap((n) => [-1, 1].map((e) => { const [a, b] = [0, 1, 2].filter((i) => i !== n) as [number, number], flat = dir[n]![1] * e; let up = abs(dir[a]![1]) > abs(dir[b]![1]) ? a : b; if (abs(flat) > 0.8) up = S.s[a]! > S.s[b]! ? b : a; const u = up === a ? b : a, sg = dir[up]![1] < -0.01 ? -1 : 1, W = S.s[u]!, H = S.s[up]!;
      return { F: { w: W, h: H, at: (x: number, y: number, out: number): V3 => { const q: [number, number, number] = [0, 0, 0]; q[u] = x - W / 2; q[up] = sg * (y - H / 2); q[n] = e * (S.s[n]! / 2 + out); return S.at(...q); } }, flat, ax: [u, up, n] as const, e }; }));
  }
  /** One part as large as the whole of it, lying along its longest way, its broad side out. */
  single(S: Solid, part: string, o: { k?: number; turn?: boolean } = {}): void {
    const by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], [l, m, t] = by; const flat = o.turn ? [l, t, m] : [l, m, t];
    this.h.lay(part, { to: [S.s[flat[0]!]!, S.s[flat[1]!]!, S.s[flat[2]!]!], c: S.c, k: o.k ?? 1, by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[flat[0]!] = a; q[flat[1]!] = b; q[flat[2]!] = d; return S.at(...q); } });
  }
  block(S: Solid): boolean {
    const [T, M, L] = [...S.s].sort((a, b) => a - b) as [number, number, number], { h } = this;
    if (S.stuff === 'glass') { for (const { F, ax } of this.faces(S)) if (S.s[ax[2]]! === T && min(F.w, F.h) > 0.12) { const nx = max(1, round(F.w / 0.75)), ny = max(1, round(F.h / 0.95)); if (T > 0.4 || this.lost(F, F.w / 2, F.h / 2, F.w, F.h, S)) continue; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) h.lay('pane', { to: [F.w / nx, F.h / ny, null], c: S.c, glow: S.glow, by: (x, y, z) => F.at((i + 0.5) * F.w / nx + x, (j + 0.5) * F.h / ny + y, z) }); } return T <= 0.4; }
    if (S.stuff === 'ashlar' || S.stuff === 'field') {
      const field = S.stuff === 'field';
      // Upright and thin and all by itself: somebody has cut signs into it.
      if (this.signs && T < 0.34 && M > 0.42 && M < 1.5 && L > 0.5 && L < 3) { const f = this.faces(S).filter((q) => S.s[q.ax[2]]! === T && abs(q.flat) < 0.5); if (f.length === 2 && f[0]!.F.h > f[0]!.F.w * 0.9) { const q = f.find((e) => e.e > 0)!.F; for (const part of ['stele', 'steleback']) h.lay(part, { to: [q.w, q.h, T], c: S.c, k: 1.05, by: (x, y, z) => q.at(q.w / 2 + x, q.h / 2 + y, z - T / 2) }); return true; } }
      if (L < 1.3 && (T > 0.2 || L < 0.5)) { this.single(S, field && T / L > 0.3 && L < 0.9 ? 'stone' : 'block', { k: h.dice(0.88, 1.12) }); return true; }
      if (T > 0.22 && M < 1.3 && L < 2.1) { const by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], nl = max(1, round(L / 0.85)), nm = max(1, round(M / 0.62)); for (let i = 0; i < nl; i++) for (let j = 0; j < nm; j++) { const l = L / nl, m = M / nm, x = -L / 2 + (i + 0.5) * l, y = -M / 2 + (j + 0.5) * m, p: [number, number, number] = [0, 0, 0]; p[by[0]] = x; p[by[1]] = y; const t = h.dice(-0.01, 0.01); h.lay('block', { to: [l - 0.010, m - 0.010, T], c: S.c, k: h.dice(0.86, 1.14), by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = x + a; q[by[1]] = y + b; q[by[2]] = d + t; return S.at(...q); } }); } return true; }
      const F = this.faces(S), top = F.find((q) => q.flat > 0.8);
      // Flat: a floor, a step, a coping.
      if (T < 0.36 && M < 1.35) { const n = max(1, round(L / (T > 0.2 ? 0.95 : 1.15))), by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], thinUp = top ? top.ax[2] === by[2] : false; for (let i = 0; i < n; i++) { const l = L / n, x = -L / 2 + (i + 0.5) * l, t = h.dice(-0.008, 0.008); h.lay(thinUp || T < 0.16 ? 'slab' : 'block', { to: [l - 0.012, thinUp || T < 0.16 ? T : M, thinUp || T < 0.16 ? M : T], c: S.c, k: h.dice(0.86, 1.14), by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = x + a; q[by[1]] = (thinUp || T < 0.16 ? d : b); q[by[2]] = (thinUp || T < 0.16 ? b : d) + t; return S.at(...q); } }); } return true; }
      if (top && S.s[top.ax[2]]! < 0.36) { this.flags(S, top.F, S.s[top.ax[2]]!); for (const q of F) if (abs(q.flat) < 0.8 && !this.lost(q.F, q.F.w / 2, q.F.h / 2, q.F.w, q.F.h, S)) { if (h.far) h.sheet('masonry', 0, q.F.w, 0, q.F.h, S.c, q.F.at); else { const n = max(1, round(q.F.w / 0.9)); for (let i = 0; i < n; i++) { const l = q.F.w / n, x = (i + 0.5) * l; h.lay('ashlar', { to: [l - 0.012, q.F.h, 0.3], c: S.c, k: h.dice(0.86, 1.14), by: (a, b, d) => q.F.at(x + a, q.F.h / 2 + b, d - 0.15) }); } } } return true; }
      // A wall: rows on every side of it, whose ends take turns at the corners.
      const sides = F.filter((q) => abs(q.flat) < 0.8), broad = max(...sides.map((q) => q.F.w));
      for (const q of sides) { const back = S.s[q.ax[2]]!, deep = min(0.30, back * 0.48), other = S.s[q.ax[0]]!, lead = q.F.w === broad ? 0 : 1; if (other < 0.05) continue; const corner = q.F.w > 0.9 && sides.some((e) => e.ax[2] !== q.ax[2] && !this.buried(e.F.at(e.F.w / 2, e.F.h * 0.6, 0.03), S)); this.courses(S, q.F, deep, { odd: lead, end: !corner ? 0 : other > 1.2 ? min(0.28, deep) : lead ? min(0.28, other * 0.4) : 0, field }); }
      if (top && !(top.F.w < 0.62 || top.F.h < 0.62)) this.flags(S, { ...top.F, at: (x, y, out) => top.F.at(x, y, out - 0.01) }, 0.16); else if (top && h.far) h.sheet('masonry', 0, top.F.w, 0, top.F.h, S.c, top.F.at);
      return true;
    }
    if (S.stuff === 'wood' || S.stuff === 'round') {
      // A beam, a post, a rail.
      if (T / M > 0.42 && L / M > 1.35 && M < 0.75) { if (this.sunk(S)) return true; const n = max(1, round(L / 3.8)), by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], part = M > 0.17 ? (L > 1.7 ? 'beam' : 'brace') : L > 1.5 ? 'rail' : 'post'; for (let i = 0; i < n; i++) { const l = L / n, x = -L / 2 + (i + 0.5) * l; h.lay(part, { to: [l + (n > 1 ? 0.02 : 0), M, T], c: S.c, k: h.dice(0.92, 1.1), by: (a, b, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = x + a; q[by[1]] = b; q[by[2]] = d; return S.at(...q); } }); } return true; }
      if (L < 0.42) { this.single(S, 'post'); return true; }
      if (T < 0.16) {
        // A board, or as many side by side as it takes.
        const by = [0, 1, 2].sort((a, b) => S.s[b]! - S.s[a]!) as [number, number, number], F = this.faces(S).filter((q) => q.ax[2] === by[2]), n = max(1, round(M / (h.far ? 0.9 : 0.27))), q0 = F.find((q) => q.e > 0)!, along = q0.ax[1] === by[0], bits = max(1, round(L / 3.6)), b = M / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < bits; j++) { const c = -M / 2 + (i + 0.5) * b, l = L / bits, m = -L / 2 + (j + 0.5) * l, slip = n > 1 ? h.dice(-0.015, 0.015) : 0; h.lay('plank', { to: [l, b - (n > 1 ? 0.010 : 0), T], c: S.c, k: n > 1 ? h.dice(0.84, 1.18) : 1, by: (p, r, d) => { const q: [number, number, number] = [0, 0, 0]; q[by[0]] = m + p + slip; q[by[1]] = c + r; q[by[2]] = d; return S.at(...q); } }); }
        void along; return true;
      }
      // A chest, a counter, a barn: boards on every side, and posts at the corners.
      const big = L > 2.6, F = this.faces(S), t = min(0.07, T * 0.2); for (const q of F) { if (q.flat < -0.8 && q.F.at(0, 0, 0)[1] < 0.35) continue; this.boards(S, q.F, t, big && abs(q.flat) < 0.8, { wide: big ? 0.31 : 0.24 }); }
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
      if (rise < -0.8) continue;
      if (S.stuff === 'wood' || S.stuff === 'round') this.boards(S, F, 0.06, false); else if (S.stuff === 'plaster') h.sheet('plaster', 0, F.w, 0, F.h, S.c, F.at, { k: 1.2 }); else if (S.stuff === 'iron') return false; else if (rise > 0.8) this.flags(S, F, 0.16); else if (rise > 0.2 && F.w > 1 && F.h > 0.5) this.tiles(S, F, false); else this.courses(S, F, min(0.28, S.s[2] * 0.45), { field: S.stuff === 'field' });
    }
    // Both ends, in the shape of the outline.
    const zs = pts.map((q) => q[1]), ys = pts.map((q) => q[0]), z0 = min(...zs), y0 = min(...ys), W = (max(...zs) - z0) * k, H = (max(...ys) - y0) * k, span = (x: number): [number, number] => { const z = z0 + min(max(x / k, 1e-4), W / k - 1e-4), hit: number[] = []; for (const { a, b } of edges) if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) hit.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])); return hit.length ? [(min(...hit) - y0) * k, (max(...hit) - y0) * k] : [0, 0]; };
    if (min(W, H) < 0.3) return true;
    for (const e of [-1, 1]) {
      const F: Face = { w: W, h: H, lo: (x) => span(x)[0], hi: (x) => span(x)[1], at: (x, y, out) => S.m.at(e * (X / 2 + out / k), y0 + y / k, z0 + x / k) };
      if (S.stuff === 'wood' || S.stuff === 'round') this.boards(S, F, min(0.06, S.s[0] * 0.4), W > 1.2); else if (S.stuff === 'plaster') { if (!this.buried(F.at(W / 2, H * 0.4, 0.02), S)) h.sheet('plaster', 0, W, 0, H, S.c, F.at, { top: F.hi!, foot: F.lo!, k: 1.2, step: 0.5 }); } else if (S.stuff === 'ashlar' || S.stuff === 'field') this.courses(S, F, min(0.28, S.s[0] * 0.45), { field: S.stuff === 'field' });
      else for (const r of edges) { const rise = (S.m.at(0, r.a[0] + r.ny * 0.1, r.a[1] + r.nz * 0.1)[1] - S.m.at(0, r.a[0], r.a[1])[1]) * 10 * k; if (rise < 0.12 || r.l * k < 0.3) continue; const l = r.l * k + 0.06; h.lay(l > 1.6 ? 'beam' : 'brace', { to: [l, 0.24, 0.09], c: '#7d654c', by: (a, b, d) => { const t = a / l + 0.5, out = (b - 0.05) / k; return S.m.at(e * (X / 2 + (0.03 + d) / k), r.a[0] + (r.b[0] - r.a[0]) * t + r.ny * out, r.a[1] + (r.b[1] - r.a[1]) * t + r.nz * out); } }); }
    }
    return true;
  }

  /** What was turned: towers, columns, poles, tubs, spires. */
  loft(S: Solid): boolean {
    const { h } = this, R = S.m.rings!, n = S.m.n ?? 8, y0 = min(...R.map((k) => k.y)), size = max(...R.map((k) => max(k.rx ?? k.r ?? 0, k.rz ?? k.r ?? 0))) * 2, k = S.s[0] / (size + 2 * max(...R.map((q) => max(abs(q.x ?? 0), abs(q.z ?? 0))))), ky = S.s[1] / (max(...R.map((q) => q.y)) - y0 || 1), flat = S.m.cut === true || n < 5, D = size * k, H = S.s[1];
    const ring = R.map((q) => ({ y: q.y, x: q.rx ?? q.r ?? 0, z: q.rz ?? q.r ?? 0, ox: q.x ?? 0, oz: q.z ?? 0, sq: q.sq ?? 0 })), up = R[R.length - 1]!.y >= R[0]!.y;
    const axle = S.m.at(0, y0 + 0.01, 0), axle2 = S.m.at(0, y0 + 1.01, 0), lying = abs(axle2[1] - axle[1]) < 0.3 * len(sub(axle2, axle));
    if ((S.stuff === 'wood' || S.stuff === 'round') && lying && H / D < 0.36 && D > 0.7 && D < 3 && n > 6) { if (up && !this.wheels.some((q) => len(sub(q, S.at(0, 0, 0))) < 0.15)) { this.wheels.push(S.at(0, 0, 0)); wheel(h, (x, y, z) => S.at(x, z * min(1.4, H / 0.1), y), D / 2); } return true; }
    if (!up || ring.some((q, i) => i > 0 && q.y < ring[i - 1]!.y - 1e-6)) return false;
    /** Outwards from its middle at a height, by an angle: 0 is its front. */
    const at = (y: number, a: number, out: number): V3 => { const Y = y0 + y / ky; let i = 0; while (i + 2 < ring.length && Y > ring[i + 1]!.y) i++; const p = ring[i]!, q = ring[i + 1]!, t = min(1.2, max(-0.2, (Y - p.y) / (q.y - p.y || 1))), m = (u: number, v: number): number => u + (v - u) * t; let f = 1; const sq = m(p.sq, q.sq); if (n < 5 || sq > 0.5) { const e = 2 + sq * sq * 10, w = n < 5 ? a : a; f = n < 5 && sq < 0.5 ? cos(PI / n) / cos(((a % (2 * PI / n)) + 2 * PI / n) % (2 * PI / n) - PI / n) : Math.pow(Math.pow(abs(cos(w)), e) + Math.pow(abs(sin(w)), e), -1 / e); } return S.m.at(m(p.ox, q.ox) + sin(a) * (m(p.x, q.x) * f + out / k), Y, m(p.oz, q.oz) + cos(a) * (m(p.z, q.z) * f + out / k)); };
    const rAt = (y: number): number => { const Y = y0 + y / ky; let i = 0; while (i + 2 < ring.length && Y > ring[i + 1]!.y) i++; const p = ring[i]!, q = ring[i + 1]!, t = min(1, max(0, (Y - p.y) / (q.y - p.y || 1))); return ((p.x + p.z) / 2 * (1 - t) + (q.x + q.z) / 2 * t) * k; };
    const secs = ring.slice(1).map((q, i) => ({ y0: (ring[i]!.y - y0) * ky, y1: (q.y - y0) * ky, r0: (ring[i]!.x + ring[i]!.z) / 2 * k, r1: (q.x + q.z) / 2 * k }));
    if (S.stuff === 'wood' || S.stuff === 'round') {
      if (this.sunk(S)) return true;
      if (H / D < 1.7 && D > 0.24 && !flat && H > 0.12) { const c = S.c, n1 = 3; for (let i = 0; i < n1; i++) h.lay('staves', { to: [H, null, null], c, by: (x, y, z) => { const a = Math.atan2(-y, z) + (i * 2 * PI) / n1, r = hypot(y, z) - 0.33; return at(x + H / 2, a, r); } }); if (!h.far) h.lay('lid', { to: [D * 0.9, null, D * 0.9], c, k: 0.8, by: (x, y, z) => { const a = Math.atan2(x, z), r = hypot(x, z); return at(max(0.02, H - 0.05) + y, a, r - rAt(H - 0.05)); } }); return true; }
      if (H / D < 1.2) return false;
      const long = secs.filter((s) => s.y1 - s.y0 > 0.03); if (long.length > 6) return false;
      const bark = S.stuff === 'round' && D > 0.2;
      for (const s of long) { const l = s.y1 - s.y0, bits = max(1, round(l / (bark ? 2.2 : 3.6))); for (let i = 0; i < bits; i++) { const q = l / bits, m = s.y0 + (i + 0.5) * q, part = bark ? 'log' : 'pole', R0 = bark ? 0.11 : 0.10; h.lay(part, { to: [q + (bits > 1 ? 0.02 : 0), null, null], c: S.c, k: h.dice(0.92, 1.1), by: (x, y, z) => { const a = Math.atan2(y, z), r = hypot(y, z) / R0; const Y = min(H, max(0, m + x)), p = at(m + x, a, 0), c = at(Y, 0, -rAt(Y)); return [c[0] + (p[0] - c[0]) * r, c[1] + (p[1] - c[1]) * r, c[2] + (p[2] - c[2]) * r]; } }); } }
      return true;
    }
    if (S.stuff === 'ashlar' || S.stuff === 'field') {
      if (D < 0.22 && S.stuff === 'field' || H < 0.05) return false;
      const sides = flat ? n : 0, field = S.stuff === 'field' && D < 3;
      if (D < 1.35 && !flat) { if (this.sunk(S)) return true; for (const s of secs) { const l = s.y1 - s.y0; if (l < 0.02) continue; const bits = max(1, round(l / max(0.45, D * 0.8))), flare = !h.far && s === secs[secs.length - 2] && s.r1 > s.r0 * 1.12 && l > 0.15; if (flare) { h.lay('capital', { to: [l, null, null], c: S.c, by: (x, y, z) => { const a = Math.atan2(y, z), r = hypot(y, z) / 0.45; return at(s.y0 + l / 2 + x, a, (r * 1.35 - 1) * rAt(s.y0 + l / 2)); } }); continue; } for (let i = 0; i < bits; i++) { const q = l / bits, m = s.y0 + (i + 0.5) * q, t = h.dice(0, 6), jx = h.dice(-0.01, 0.01) * D; h.lay('drum', { to: [q - 0.008, null, null], c: S.c, k: h.dice(0.88, 1.12), by: (x, y, z) => { const a = Math.atan2(y, z) + t, r = hypot(y, z) / 0.4; return at(m + x, a, (r - 1) * rAt(m + x) + jx * sin(a)); } }); } } return true; }
      for (const s of secs) {
        const dy = s.y1 - s.y0, dr = s.r1 - s.r0;
        // A ledge: flat stones all round it.
        if (dy < 0.12 && abs(dr) > 0.05) { if (!h.far) { const r = max(s.r0, s.r1), m = max(8, round((2 * PI * r) / 0.85)); for (let i = 0; i < m; i++) { const a0 = ((i + 0.5) * 2 * PI) / m; h.lay('slab', { to: [(2 * PI * r) / m, 0.15, abs(dr) + 0.12], c: S.c, k: h.dice(0.88, 1.12), by: (x, y, z) => at(s.y0 + y + (dr > 0 ? 0.02 : -0.06), a0 + x / r, z - abs(dr) / 2 + (r - rAt(s.y0 + y))) }); } } else h.sheet('masonry', 0, 2 * PI * max(s.r0, s.r1), 0, abs(dr) + 0.01, S.c, (x, y) => at(s.y0 + dy * y / (abs(dr) + 0.01), x / max(s.r0, s.r1), 0), { step: s.r0 }); continue; }
        if (dy < 0.02) continue;
        const r = (s.r0 + s.r1) / 2, C = 2 * PI * r, slope = hypot(dy, dr); void slope;
        if (sides) for (let i = 0; i < sides; i++) { const a = ((i + 0.5) * 2 * PI) / n + (n < 5 ? PI / n + (PI / 4 - PI / n) : 0), half = PI / n, wide = 2 * r * Math.tan(half) * (n < 5 ? 1 : cos(half)); this.courses(S, { w: wide, h: dy, at: (x, y, out) => { const u = (x / wide - 0.5) * 2, b = Math.atan(u * Math.tan(half)); return at(s.y0 + y, a + b, out); } }, min(0.28, r * 0.4), { field, odd: i % 2 }); }
        else { const parts_ = max(3, round(C / 9)); for (let i = 0; i < parts_; i++) { const w = C / parts_, a0 = (i * 2 * PI) / parts_; this.round(S, s.y0, dy, w, (x, y, out) => at(s.y0 + y, a0 + x / r, out), r, field); } }
      }
      const last = secs[secs.length - 1]!; if (last.r1 > 0.3) this.lid(S, H, last.r1, (a, rr) => at(H, a, rr - last.r1)); return true;
    }
    if (S.stuff === 'slate' || S.stuff === 'straw') {
      if (D < 0.3) return false; for (const s of secs) { const dy = s.y1 - s.y0, dr = s.r1 - s.r0, L = hypot(dy, dr); if (L < 0.08) continue; if (dr > 0.02 && dy < 0.3 && S.stuff === 'slate') { h.sheet('plaster', 0, 2 * PI * s.r1, 0, L, '#4a3b2d', (x, y) => at(s.y0 + (dy * y) / L, x / s.r1, 0), { step: 1.2 }); continue; }
        const n1 = flat ? n : 0, r = max(s.r0, s.r1), nar = (t: number): number => (s.r0 + (s.r1 - s.r0) * t) / r, co = dy / L;
        if (n1) for (let i = 0; i < n1; i++) { const half = PI / n1, a = (i * 2 * PI) / n1 + (n1 < 5 ? 0 : half), wide = 2 * r * Math.tan(half) * (n1 < 5 ? 1 : cos(half)); this.tiles(S, { w: wide, h: L, at: (x, y, out) => { const t = min(1.08, y / L), w = max(0.02, wide * nar(min(1, t))), b = Math.atan(min(1.05, max(-1.05, ((x - wide / 2) / w) * 2)) * Math.tan(half)); return at(s.y0 + dy * t + out * abs(dr / L), a + b, out * co); } }, S.stuff === 'straw', nar); }
        else { const m = max(3, round((2 * PI * r) / 7)); for (let i = 0; i < m; i++) { const w = (2 * PI * r) / m, a0 = (i * 2 * PI) / m; this.tiles(S, { w, h: L, at: (x, y, out) => { const t = min(1.05, y / L), k1 = max(0.03, nar(min(1, t))); return at(s.y0 + dy * t + out * abs(dr / L), a0 + (w / 2 + (x - w / 2) / k1) / r, out * co); } }, S.stuff === 'straw', nar); } }
      } return true;
    }
    if (S.stuff === 'plaster') { if (D < 0.9) return false; for (const s of secs) { const dy = s.y1 - s.y0, r = (s.r0 + s.r1) / 2, C = 2 * PI * r, L = hypot(dy, s.r1 - s.r0); if (L < 0.03) continue; h.sheet('plaster', 0, C, 0, L, S.c, (x, y, z) => at(s.y0 + dy * y / L, x / r, z), { k: 1.2, step: max(0.4, r * 0.4) }); } return true; }
    return false;
  }
  /** A piece of a round wall. */
  private round(S: Solid, _y: number, dy: number, w: number, at: Face['at'], r: number, field: boolean): void {
    const { h } = this, foot = at(0, 0, 0)[1], cut = h.far ? 0 : foot + dy > HIGH_UP + 0.8 ? max(0, HIGH_UP - foot) : dy, bend = max(0.5, r * 0.42);
    if (cut < dy) h.sheet(field ? 'rubble' : 'masonry', 0, w, cut, dy, S.c, at, { step: h.far ? max(1, r * 0.7) : bend }); if (cut > 0) { h.sheet('plaster', 0, w, 0, cut, DARK, (x, y, z) => at(x, y, z - 0.09), { k: 0.8, step: bend * 1.4, mute: true }); const small = field ? 0.27 : ROW, rows = max(1, round(cut / small)), rh = cut / rows, F: Face = { w, h: dy, at }; for (let j = 0; j < rows; j++) { const y = (j + 0.5) * rh; let x = (j % 2) * 0.2; const to = w + x; while (x < to - 0.02) { let q = field ? h.dice(0.28, 0.6) : h.dice(0.48, 0.95); if (to - x - q < 0.26) q = to - x; const m = x + q / 2; x += q; if (this.lost(F, m, y, q, rh, S)) continue; const out = h.dice(-0.022, 0.014); h.lay(field ? 'stone' : 'ashlar', { to: [q - 0.012, field ? rh * 1.05 : rh - 0.012, 0.28], c: S.c, k: h.dice(0.84, 1.17), by: (a, b, d) => at(m + a, y + b, d - 0.14 + out) }); } } }
  }
  /** Flat stones on top of what is round. */
  private lid(S: Solid, _y: number, r: number, at: (a: number, r: number) => V3): void { if (this.buried(at(0, 0).map((v, i) => (i === 1 ? v + 0.03 : v)) as unknown as V3, S)) return; const n = 8; for (let i = 0; i < n; i++) this.h.sheet('masonry', 0, (2 * PI * r) / n, 0, r, S.c, (x, y) => at((i * 2 * PI) / n + (x / r) * (1), r - y), { step: 9 }); }

  tube(S: Solid): boolean {
    const { h } = this, line = S.m.line!, thick = S.m.thick!; if (S.stuff !== 'wood' && S.stuff !== 'round' || (S.m.flat ?? 1) !== 1) return false; const pts = line.map((p) => S.m.at(...p)), k = len(sub(S.m.at(1, 0, 0), S.m.at(0, 0, 0))), r = (i: number): number => (thick[min(i, thick.length - 1)] ?? 0.05) * k, most = max(...thick) * k; if (most < 0.045 || pts.length > 6) return false;
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!, d = sub(b, a), l = len(d); if (l < 0.05) continue; const u: V3 = [d[0] / l, d[1] / l, d[2] / l], s0: V3 = abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], v0: V3 = [u[1] * s0[2] - u[2] * s0[1], u[2] * s0[0] - u[0] * s0[2], u[0] * s0[1] - u[1] * s0[0]], vl = len(v0), v: V3 = [v0[0] / vl, v0[1] / vl, v0[2] / vl], w: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], r0 = r(i), r1 = r(i + 1), over = i + 2 < pts.length ? r1 * 0.5 : 0;
      h.lay('pole', { to: [l + over, null, null], c: S.c, by: (x, y, z) => { const t = x / (l + over) + 0.5, q = (r0 + (r1 - r0) * t) / 0.10, m = t * (l + over); return [a[0] + u[0] * m + (v[0] * y + w[0] * z) * q, a[1] + u[1] * m + (v[1] * y + w[1] * z) * q, a[2] + u[2] * m + (v[2] * y + w[2] * z) * q]; } }); }
    return true;
  }
  rock(S: Solid): boolean { if (max(...S.s) < 0.13 || (S.stuff !== 'field' && S.stuff !== 'ashlar') || max(...S.s) > 2) return false; const a = floor(this.h.r() * 4) * PI / 2, c = cos(a), s = sin(a); this.h.lay('stone', { to: [S.s[0] * 1.02, S.s[1] * 1.06, S.s[2] * 1.02], c: S.c, k: this.h.dice(0.9, 1.12), by: (x, y, z) => S.at((x * c - z * s * S.s[0] / S.s[2]) * 1, y, (x * s * S.s[2] / S.s[0] + z * c)) }); return true; }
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
/** What was told instead of built: a whole house, a roof, a door, a window, a chimney. */
function place(h: Heap, t: Told, m: Made): void {
  h.home = m.at;
  if (t.what === 'house') house(h, t.o); else if (t.what === 'roof') { roof(h, { ...t.o }); } else if (t.what === 'door') doorIn(h, 0, t.w, t.h, 0.3, t.open); else if (t.what === 'window') windowIn(h, 0, 0, t.w, t.h, t.shutter, sin(m.at(0, 0, 0)[0] * 12.9898 + m.at(0, 0, 0)[1] * 37.719 + m.at(0, 0, 0)[2] * 78.233) > -0.1 ? 3.05 : 3.12); else chimney(h, 0, 0, 0, t.h, max(t.w * 1.15, 0.5));
  h.over = null; h.frame = null; h.home = null;
}

/** Puts a whole model together: carved wherever there is a part for it. How much of it is new, as a share of its surface; the rest is laid down as it was. */
export function carve(h: Heap, prop: Prop, told: readonly Told[], signs = false): number {
  const solids: { S: Solid; part: number }[] = [], rest: Prop = [], tell: { t: Told; m: Made }[] = []; let fresh = 0, whole = 0;
  const open = prop.map((q, i) => {
    const { poly, paint } = q, T = poly.f.length / 3, done = new Uint8Array(T); if (poly.uv || !T && !poly.made) return done; const glow = typeof paint.glow === 'number' ? paint.glow : paint.glow ? 1 : 0;
    for (const m of poly.made ?? []) {
      if (m.as === 'told') { tell.push({ t: told[m.told!]!, m }); done.fill(1, m.from, m.to); fresh += 3; continue; } if (m.as === 'gone') { done.fill(1, m.from, m.to); continue; } if (paint.sway || paint.round) continue;
      const { c, hex } = colourOf(poly, paint, m.from, m.to), surf = paint.surf ?? surfaceOfPaint(hex); let stuff = STUFF[surf]; if (glow > 0) stuff = surf === 'none' || surf === 'plaster' || surf === 'timber' ? (m.as === 'block' && glow > 0.3 ? 'glass' : undefined) : undefined; if (surf === 'cloth' && !h.far && (m.as === 'block' || (m.as === 'prism' && m.outline!.length === 4))) { const a = awning(m.as === 'block' ? m : flatOf(m)); if (a) { for (const poly of a) rest.push({ poly, paint: { ...paint, c, surf, top: 0.05 } }); done.fill(1, m.from, m.to); fresh += 1; } continue; } if (!stuff) continue;
      const S = solidOf(poly, m, c, stuff, stuff === 'glass' ? 1 : 0); if (S) solids.push({ S, part: i });
    }
    return done;
  });
  const C = new Carver(h, solids.map((q) => q.S), signs), rows = new Set<Solid>();
  for (let i = 0; i < solids.length;) {
    const a = solids[i]!; let j = i + 1; if (a.S.m.as === 'block' && (a.S.stuff === 'ashlar' || a.S.stuff === 'field') && a.S.s[0] < 0.85 && a.S.s[1] > 1 && a.S.s[2] > 0.3) { const step = a.S.s[0], o = a.S.at(0, -a.S.s[1] / 2, 0), e = a.S.at(1, -a.S.s[1] / 2, 0), d: V3 = sub(e, o); while (j < solids.length) { const b = solids[j]!, q = b.S; if (b.part !== a.part || q.m.as !== 'block' || abs(q.s[0] - step) > 0.03 || abs(q.s[2] - a.S.s[2]) > 0.05) break; const p = q.at(0, -q.s[1] / 2, 0), w = (step - 0.02) * (j - i); if (hypot(p[0] - o[0] - d[0] * w, p[1] - o[1] - d[1] * w, p[2] - o[2] - d[2] * w) > 0.12) break; j++; } }
    if (j - i >= 3) { const run = solids.slice(i, j); C.columns(run.map((q) => q.S)); for (const q of run) { rows.add(q.S); open[q.part]!.fill(1, q.S.m.from, q.S.m.to); } } i = max(j, i + 1);
  }
  for (const { S, part } of solids) { if (rows.has(S)) continue; let ok: boolean; if (S.m.as === 'cask') { cask(h, (x, y, z) => S.m.at(x * S.m.size[2] / 0.37, y * S.m.size[0] / 0.95, z * S.m.size[2] / 0.37), 1, S.c); ok = true; } else ok = S.m.as === 'block' ? C.block(S) : S.m.as === 'prism' ? C.prism(S) : S.m.as === 'loft' ? C.loft(S) : S.m.as === 'tube' ? C.tube(S) : S.m.as === 'rock' ? C.rock(S) : false; if (ok) open[part]!.fill(1, S.m.from, S.m.to); }
  for (const { t, m } of tell) place(h, t, m);
  prop.forEach((q, i) => {
    const { poly } = q, T = poly.f.length / 3, done = open[i]!, left: number[] = []; for (let t = 0; t < T; t++) if (done[t]) fresh++; else left.push(t); whole += T; if (!left.length) return;
    const surf = q.paint.surf ?? (typeof q.paint.c === 'string' ? surfaceOfPaint(q.paint.c) : 'none');
    // Loose sheets of masonry nobody gave a name: the same stones, painted on.
    if (left.length === T && !poly.uv && !poly.made?.length && (surf === 'brick' || (surf === 'plaster' && !q.paint.glow)) && !q.paint.sway) { h.skin(surf === 'brick' ? 'masonry' : 'plaster', poly.p, poly.f, colourOf(poly, q.paint, 0, T).c); fresh += T; return; }
    if (left.length === T) { rest.push(q); return; }
    if (surf === 'brick' && !poly.uv && !q.paint.sway && !q.paint.glow) { const named = new Uint8Array(T); for (const m of poly.made ?? []) named.fill(1, m.from, m.to); const bare = left.filter((t) => !named[t]); if (bare.length) { h.skin('masonry', poly.p, bare.flatMap((t) => [poly.f[t * 3]!, poly.f[t * 3 + 1]!, poly.f[t * 3 + 2]!]), colourOf(poly, q.paint, 0, T).c); fresh += bare.length; const gone = new Set(bare), stay = left.filter((t) => !gone.has(t)); left.length = 0; left.push(...stay); if (!left.length) return; } }
    const pick = <X,>(a: X[] | undefined): X[] | undefined => a && left.map((t) => a[t]!); rest.push({ poly: { ...poly, made: undefined, f: left.flatMap((t) => [poly.f[t * 3]!, poly.f[t * 3 + 1]!, poly.f[t * 3 + 2]!]), g: pick(poly.g)!, h: pick(poly.h), k: pick(poly.k) }, paint: q.paint });
  });
  h.old(rest); return tell.length ? 1 : whole ? fresh / whole : 0;
}
