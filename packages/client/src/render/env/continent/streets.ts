import * as THREE from 'three';
import { BOOKS, REGION_IDS, contHeight, layTown, planOf, surfaceIn, townOf, type HubPlan, type RegionId } from '@frontier/shared';
import { cultureOf, type CultureId } from '@frontier/shared/settlements';
import { PATH_UP, STONES_UP, fromSpot, halfAt, madeOf, surfaceOf, toRim, widthAt, type Surface, type Town } from '@frontier/shared/town';
import type { Steps } from '../../../steps.ts';
import { toneOfLand } from './earth.ts';
import { createPavingMaterial, type LitBy } from './paving.ts';
import { climbsOf, onClimb, treadsOf } from './stairs.ts';

/**
 * What people walk on where they live, as something one can stumble over: earth with ruts, cobbles that get fewer towards the
 * house walls and one gutter down the middle, slabs before the doors,
 * trodden ground in the yards, and the strips of the open field, each of them ploughed up into a ridge. Where all of it lies says the
 * shared surface (town/surface.ts), which feet ask as well. Made when somebody comes near, a little in every frame.
 */
export interface StreetsView { readonly object: THREE.Group; look(eye: THREE.Vector3): void; work(until: number): boolean; /** Whether somebody who arrives here would stand on grass where there is a street. */ wants(): boolean; dispose(): void }
const NEAR_M = 330, GONE_M = 560, AHEAD_M = 2300, /** From so far one sees that a street has no stones. */ SEEN_M = 90;
/** Side of the squares the paving is cut into, and of the pieces it is drawn in. */
const G = 0.85, PIECE = 48;

interface P { x: number; z: number; e: number; o: number; /** So far inside of stairs or of a cliff. */ v: number }
type Tone = readonly [r: number, g: number, b: number];
/** What the land is coloured with at a point (earth.ts), and what in a town is made of that: paths, yards, dug soil, lanes (paving.ts). */
type Earth = (x: number, z: number) => Tone;
const EARTHEN: ReadonlySet<number> = new Set([4, 5, 6, 7, 9]);
/** Streets are laid with what lies about in a country: sandstone in the desert, slag where the earth burns. */
const TONES: Partial<Record<CultureId, Tone>> = { desert: [1.3, 1.06, 0.76], ash: [0.8, 0.74, 0.72], north: [0.98, 1.03, 1.1], jungle: [0.92, 1, 0.84], gloom: [0.9, 0.9, 0.98] };
class Sheet {
  readonly pos: number[] = []; readonly nor: number[] = []; readonly way: number[] = []; readonly sort: number[] = []; readonly col: number[] = []; readonly idx: number[] = [];
  readonly x0: number; readonly z0: number;
  readonly tone: Tone;
  readonly earth: Earth | null;
  constructor(x0: number, z0: number, tone: Tone, earth: Earth | null) { this.x0 = x0; this.z0 = z0; this.tone = tone; this.earth = earth; }
  v(x: number, y: number, z: number, n: readonly [number, number, number], sort: number, a = 0, b = 0, c = 0, d = 0, r?: number, g = this.tone[1], bl = this.tone[2]): number {
    if (r === undefined) { if (this.earth && EARTHEN.has(sort)) [r, g, bl] = this.earth(x, z); else r = this.tone[0]; }
    this.pos.push(x - this.x0, y, z - this.z0); this.nor.push(n[0], n[1], n[2]); this.way.push(a, b, c, d); this.sort.push(sort); this.col.push(r, g, bl); return this.sort.length - 1;
  }
  tri(a: number, b: number, c: number): void { this.idx.push(a, b, c); }
  /** The side of it that looks the way `a` looks, and only that one: nobody sees a stone from below. */
  face(a: number, b: number, c: number): void {
    const { pos: p, nor: n } = this, i = a * 3, j = b * 3, k = c * 3, ux = p[j]! - p[i]!, uy = p[j + 1]! - p[i + 1]!, uz = p[j + 2]! - p[i + 2]!, vx = p[k]! - p[i]!, vy = p[k + 1]! - p[i + 1]!, vz = p[k + 2]! - p[i + 2]!;
    if ((uy * vz - uz * vy) * n[i]! + (uz * vx - ux * vz) * n[i + 1]! + (ux * vy - uy * vx) * n[i + 2]! >= 0) this.idx.push(a, b, c); else this.idx.push(a, c, b);
  }
}
const UP = [0, 1, 0] as const;
/** What is left of an outline where `f` is not above zero. */
function cut(poly: readonly P[], f: (p: P) => number): P[] {
  const out: P[] = [];
  for (let i = 0; i < poly.length; i++) { const a = poly[i]!, b = poly[(i + 1) % poly.length]!, fa = f(a), fb = f(b); if (fa <= 0) out.push(a); if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, e: a.e + (b.e - a.e) * t, o: a.o + (b.o - a.o) * t, v: a.v + (b.v - a.v) * t }); } }
  return out;
}

function* build(t: Town, s: Surface, high: (x: number, z: number) => number = contHeight, earth: Earth | null = toneOfLand()): Steps<THREE.Group> {
  const [country = ''] = t.input.id.split(':'), tone: Tone = ((REGION_IDS as readonly string[]).includes(country) && TONES[cultureOf(country as RegionId).id]) || [1, 1, 1];
  const group = new THREE.Group(), sheets = new Map<string, Sheet>(), sheet = (x: number, z: number): Sheet => { const i = Math.floor(x / PIECE), k = Math.floor(z / PIECE), key = `${i},${k}`; let q = sheets.get(key); if (!q) sheets.set(key, q = new Sheet((i + 0.5) * PIECE, (k + 0.5) * PIECE, tone, earth)); return q; };
  const { stage } = t.input, tilt = (x: number, z: number): [number, number, number] => { const a = high(x + 0.8, z) - high(x - 0.8, z), b = high(x, z + 0.8) - high(x, z - 0.8), l = Math.hypot(a, b, 1.6); return [-a / l, 1.6 / l, -b / l]; };
  const n = Math.ceil((s.reach * 2) / G), x0 = s.x - s.reach, z0 = s.z - s.reach, W = n + 1;
  const dice = (a: number, b: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  // ── Strips: lanes, tracks and trodden paths; and paths of single slabs ──
  const strip = (pts: readonly { x: number; z: number }[], half: number, sort: number, up: number, cross: readonly number[] = [-1.25, -0.6, 0, 0.6, 1.25]): void => {
    let len = 0; const rows: number[][] = []; let g: Sheet | null = null;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l; if (i) len += Math.hypot(p.x - pts[i - 1]!.x, p.z - pts[i - 1]!.z); g ??= sheet(p.x, p.z);
      rows.push(cross.map((k) => { const w = k * half, x = p.x + uz * w, z = p.z - ux * w, e = Math.abs(w) - half; return g!.v(x, high(x, z) + up, z, tilt(x, z), sort, e, len, 0, 0); }));
      if (i) for (let k = 0; k + 1 < cross.length; k++) { const [q0, q1, q2, q3] = [rows[i - 1]![k]!, rows[i - 1]![k + 1]!, rows[i]![k + 1]!, rows[i]![k]!]; g!.face(q0, q1, q2); g!.face(q0, q2, q3); }
      // Long ones change the piece they are drawn in.
      if (i && i % 14 === 0) { g = sheet(p.x, p.z); rows[i] = cross.map((k) => { const w = k * half, x = p.x + uz * w, z = p.z - ux * w; return g!.v(x, high(x, z) + up, z, tilt(x, z), sort, Math.abs(w) - half, len, 0, 0); }); }
    });
  };
  /** A strip of ploughland is higher in its middle: every year the plough turns the earth that way. */
  const ridge = (pts: readonly { x: number; z: number }[], half: number, sort: number, up: number): void => {
    const cross = [-1, -0.93, -0.7, -0.35, 0, 0.35, 0.7, 0.93, 1]; let len = 0, last: number[] = [], g = sheet(pts[0]!.x, pts[0]!.z);
    const row = (i: number): number[] => { const p = pts[i]!, a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, tip = Math.min(1, Math.min(i, pts.length - 1 - i) / 1.5); return cross.map((k) => { const w = k * half * (0.86 + 0.14 * tip), x = p.x + uz * w, z = p.z - ux * w, rise = up * Math.cos(k * 1.5) * (0.25 + 0.75 * tip); return g.v(x, high(x, z) + 0.02 + rise, z, tilt(x, z), sort, Math.max((Math.abs(k) - 1) * half, tip < 1 ? -0.1 - tip : -9), len, w, 0); }); };
    for (let i = 0; i < pts.length; i++) { if (i) len += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z); const now = row(i); if (i) for (let k = 0; k + 1 < cross.length; k++) { g.face(last[k]!, now[k + 1]!, last[k + 1]!); g.face(last[k]!, now[k]!, now[k + 1]!); } last = now; if (i && i % 10 === 0) { g = sheet(pts[i]!.x, pts[i]!.z); last = row(i); } }
  };
  const step = (pts: readonly { x: number; z: number }[], d: number): { x: number; z: number }[] => { const out = [pts[0]!]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, m = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / d)); for (let k = 1; k <= m; k++) out.push({ x: a.x + ((b.x - a.x) * k) / m, z: a.z + ((b.z - a.z) * k) / m }); } return out; };
  // ── Where the hill is too steep for a cart ──
  const gated = t.input.wall !== null, climbs = climbsOf(t, high), steps = climbs.map((c) => onClimb(c, gated)), within = (x: number, z: number): number => { let v = -9; for (const c of steps) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) v = Math.max(v, c.in(x, z)); return v; };
  yield 0.86;
  for (const c of climbs) {
    if (c.sheer) continue; const l = c.street.line, treads = treadsOf(c, high, gated), cross = [-1, -0.5, 0, 0.5, 1], row = (s: number, half: number): { x: number; z: number }[] => { const p = l.on(s), { ux, uz } = l.dir(s, 1); return cross.map((k) => ({ x: p.x + uz * k * half, z: p.z - ux * k * half })); };
    let was: { at: { x: number; z: number }[]; y: number[] } | null = null; const riser = (at: readonly { x: number; z: number }[], y0: readonly number[], y1: readonly number[], ux: number, uz: number, s: number): void => { const g = sheet(at[2]!.x, at[2]!.z), down = y0[2]! > y1[2]! ? 1 : -1, co = 0.5 + dice(s, 3) * 0.08, n = [ux * down, 0.15, uz * down] as const; const top = at.map((p, i) => g.v(p.x, Math.max(y0[i]!, y1[i]!), p.z, n, 1, 0, 0, 0, 0, tone[0] * 0.2 * co * 1.7, tone[1] * 0.186 * co * 1.7, tone[2] * 0.158 * co * 1.7)), low = at.map((p, i) => g.v(p.x, Math.min(y0[i]!, y1[i]!) - 0.02, p.z, n, 1, 0, 0, 0, 0, tone[0] * 0.09, tone[1] * 0.082, tone[2] * 0.07)); for (let i = 0; i < 4; i++) { g.face(low[i]!, top[i]!, top[i + 1]!); g.face(low[i]!, top[i + 1]!, low[i + 1]!); } };
    treads.forEach((q, i) => {
      // A finger's breadth off the straight, each of them, and none quite like the last.
      const a = row(q.a + (i ? (dice(q.a, 7) - 0.5) * 0.04 : 0), q.half + 0.06), b = row(q.b, q.half + 0.06), m = row((q.a + q.b) / 2, q.half + 0.06), /* Level with the ground where it is highest, or grass would look out of the stone. */ y = m.map((p, k) => { const o = high(p.x, p.z); return Math.max(o + 0.06, Math.max(o, high(a[k]!.x, a[k]!.z), high(b[k]!.x, b[k]!.z)) + 0.025); }), g = sheet(m[2]!.x, m[2]!.z), pale = 0.74 + dice(q.a, 5) * 0.16, { ux, uz } = l.dir((q.a + q.b) / 2, 1);
      const va = a.map((p, k) => g.v(p.x, y[k]!, p.z, UP, 8, 0.21 + i * 0.42, cross[k]! * q.half + i * 0.23, 0, 0, tone[0] * pale, tone[1] * pale, tone[2] * pale)), vb = b.map((p, k) => g.v(p.x, y[k]!, p.z, UP, 8, 0.21 + i * 0.42, cross[k]! * q.half + i * 0.23, 0, 0, tone[0] * pale, tone[1] * pale, tone[2] * pale)); for (let k = 0; k < 4; k++) { g.face(va[k]!, va[k + 1]!, vb[k + 1]!); g.face(va[k]!, vb[k + 1]!, vb[k]!); }
      riser(a, was ? was.y : a.map((p) => high(p.x, p.z) - 0.05), y, ux, uz, q.a); if (i === treads.length - 1) riser(b, y, b.map((p) => high(p.x, p.z) - 0.05), ux, uz, q.b); was = { at: b, y };
    });
    // Kerbstones on both sides, except where somebody comes in from the side.
    for (const side of [-1, 1]) for (let s = c.from; s < c.to - 0.3; s += 0.82) {
      const e = Math.min(c.to, s + 0.82), half = widthAt(c.street, (s + e) / 2, gated), at = (d: number, w: number): { x: number; z: number } => { const p = l.on(d), { ux, uz } = l.dir(d, 1); return { x: p.x + uz * side * w, z: p.z - ux * side * w }; }, mid = at((s + e) / 2, half + 0.3); if (t.streets.some((o) => o !== c.street && o.line.near(mid).d < halfAt(o, 0) + 0.5) || (t.market && toRim(t.market.rim, mid) < 0.6)) continue;
      const r = dice(s, side + 2), up = 0.2 + r * 0.05, gap = 0.02, quad = [at(s + gap, half - 0.02), at(e - gap, half - 0.02), at(e - gap, half + 0.42), at(s + gap, half + 0.42)], y = quad.map((p) => high(p.x, p.z) + STONES_UP + up), g = sheet(mid.x, mid.z), co = [0.2 + r * 0.05, 0.184 + r * 0.045, 0.152 + r * 0.035].map((v, i) => v * tone[i]!) as [number, number, number], cx = (quad[0]!.x + quad[2]!.x) / 2, cz = (quad[0]!.z + quad[2]!.z) / 2;
      const top = quad.map((p, i) => g.v(cx + (p.x - cx) * 0.94, y[i]!, cz + (p.z - cz) * 0.94, UP, 1, 0, 0, 0, 0, ...co)), low = quad.map((p, i) => g.v(p.x, y[i]! - 0.42, p.z, [p.x - cx, 0.3, p.z - cz], 1, 0, 0, 0, 0, co[0] * 0.55, co[1] * 0.52, co[2] * 0.48)); g.face(top[0]!, top[1]!, top[2]!); g.face(top[0]!, top[2]!, top[3]!); for (let i = 0; i < 4; i++) { const f = (i + 1) % 4; g.face(low[i]!, top[i]!, low[f]!); g.face(low[f]!, top[i]!, top[f]!); }
    }
    yield 0.87;
  }
  // ── Earth worn in by everybody, and on it, in a town, the stones ──
  {
    const A = new Float32Array(W * W), C = new Float32Array(W * W), D = new Float32Array(W * W), V = new Float32Array(W * W).fill(-9), town = stage >= 5;
    for (let k = 0; k <= n; k++) { for (let i = 0; i <= n; i++) { const x = x0 + i * G, z = z0 + k * G, at = k * W + i; A[at] = s.worn(x, z); C[at] = town && A[at]! < 6 ? s.stones(x, z) : 9; D[at] = A[at]! < 2 ? s.middle(x, z) : 9; if (steps.length) V[at] = within(x, z); } if (k % 12 === 11) yield 0.88; }
    /** How far the earth goes beyond the edge: under the eaves in a town. Where nobody builds the ground itself frays into the grass, as beside every road outside, and the sheet ends before that. */
    const over = town ? 0.95 : earth ? 0.45 : 0.7;
    const sheetOf = (sq: readonly P[], limit: number, sort: number, up: (e: number) => number): void => { let poly = cut(sq, (p) => p.e - limit); if (poly.length > 2 && poly.some((p) => p.v > 0)) poly = cut(poly, (p) => p.v); if (poly.length < 3) return; const g = sheet(poly[0]!.x, poly[0]!.z), vs = poly.map((p) => g.v(p.x, high(p.x, p.z) + up(p.e), p.z, tilt(p.x, p.z), sort, p.e - (sort === 9 ? over : 0), p.o, 0, 0)); for (let i = 1; i + 1 < vs.length; i++) g.tri(vs[0]!, vs[i + 1]!, vs[i]!); };
    for (let k = 0; k < n; k++) { for (let i = 0; i < n; i++) {
      const a = k * W + i, sq = (F: Float32Array): P[] => { const x = x0 + i * G, z = z0 + k * G; return [{ x, z, e: F[a]!, o: D[a]!, v: V[a]! }, { x: x + G, z, e: F[a + 1]!, o: D[a + 1]!, v: V[a + 1]! }, { x: x + G, z: z + G, e: F[a + W + 1]!, o: D[a + W + 1]!, v: V[a + W + 1]! }, { x, z: z + G, e: F[a + W]!, o: D[a + W]!, v: V[a + W]! }]; }, low = (F: Float32Array): number => Math.min(F[a]!, F[a + 1]!, F[a + W]!, F[a + W + 1]!), high_ = (F: Float32Array): number => Math.max(F[a]!, F[a + 1]!, F[a + W]!, F[a + W + 1]!);
      // Where stones lie close together nobody sees the earth.
      if (low(A) < over && !(town && high_(C) < -1.1)) sheetOf(sq(A), over, 9, () => 0.03);
      if (low(C) < 0.3) sheetOf(sq(C), 0.3, 10, (e) => 0.034 + (STONES_UP - 0.034) * Math.min(1, Math.max(0, -e / 0.5)));
    } if (k % 10 === 9) yield 0.89; }
    // One gutter, in the middle, where everything runs together; it ends where it meets an older one.
    if (town) for (const q of t.streets) if (madeOf(q.kind, stage) === 'stones') {
      let run: { x: number; z: number }[] = []; const flush = (): void => { if (run.length > 3) strip(run, 0.3, 11, STONES_UP + 0.012, [-1.25, 0, 1.25]); run = []; };
      for (let at = 0.8; at < q.line.length - 0.8; at += 1.2) { const p = q.line.on(at), { ux, uz } = q.line.dir(at, 5), off = 0.16 * Math.sin(at * 0.21 + q.id), c = { x: p.x + uz * off, z: p.z - ux * off }; if (within(c.x, c.z) > 0 || t.streets.some((o) => o.id < q.id && o.line.near(c).d < halfAt(o, 0) * 0.9)) flush(); else run.push(c); } flush();
    }
  }
  // ── The open field ──
  for (const f of t.strips) { ridge(step(f.points, 2.4), f.half, f.crop === 'stubble' || f.crop === 'corn' ? 13 : f.crop === 'hay' || f.crop === 'green' ? 14 : 12, f.crop === 'hay' ? 0.05 : 0.15); yield 0.9; }
  // A track outside is the land's own, like every other one (realm.ts, townYards): nothing is laid over the ground there.
  for (const p of t.paths) if (!p.laid && !(p.track && earth)) strip(step(p.points, 1.1), p.half + 0.12, 4, stage >= 5 ? 0.05 : 0.04);
  yield 0.9;
  for (const p of t.paths) if (p.laid) for (let i = 1; i < p.points.length; i++) {
    const a = p.points[i - 1]!, b = p.points[i]!, l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, m = Math.max(1, Math.round(l / 0.62));
    for (let k = 0; k < m; k++) { const two = p.half > 0.75, parts = two ? 2 : 1; for (let h = 0; h < parts; h++) { const r = dice(a.x + k * 3.1 + h, a.z), at = (l * (k + 0.5)) / m, off = two ? (h ? 1 : -1) * p.half * 0.5 : (r - 0.5) * 0.1, cx = a.x + ux * at + uz * off, cz = a.z + uz * at - ux * off, hw = (two ? p.half * 0.5 : p.half) * (0.9 + r * 0.06), hl = (l / m / 2) * 0.93, w = (r - 0.5) * 0.08, c = Math.cos(w), q = Math.sin(w), g = sheet(cx, cz), sh = 0.235 + r * 0.05, y = high(cx, cz) + PATH_UP + 0.012 * r, co = [sh, sh * 0.93, sh * 0.79] as const;
      const vs = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => { const pu = u * hw * c - v * hl * q, pv = u * hw * q + v * hl * c, x = cx + uz * pu + ux * pv, z = cz - ux * pu + uz * pv; return { x, z, y: y + (high(x, z) - high(cx, cz)) }; }), top = vs.map((v) => g.v(cx + (v.x - cx) * 0.95, v.y, cz + (v.z - cz) * 0.95, UP, 1, 0, 0, 0, 0, ...co)), low = vs.map((v) => g.v(v.x, v.y - 0.07, v.z, [(v.x - cx), 0.5, (v.z - cz)], 1, 0, 0, 0, 0, co[0] * 0.55, co[1] * 0.52, co[2] * 0.46)); g.face(top[0]!, top[1]!, top[2]!); g.face(top[0]!, top[2]!, top[3]!); for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; g.face(low[e]!, top[e]!, low[f]!); g.face(low[f]!, top[e]!, top[f]!); } } }
  }
  yield 0.93;
  // ── Yards ──
  for (const p of t.patches) {
    if (p.of === 'lawn') continue; const sort = p.of === 'yard' ? 7 : p.of === 'mud' ? 9 : p.of === 'gravel' ? 5 : 6, nu = Math.max(2, Math.ceil(p.hx / 0.55)), nv = Math.max(2, Math.ceil(p.hz / 0.55)), g = sheet(p.x, p.z), rows: number[][] = [];
    for (let k = 0; k <= nv; k++) { rows.push([]); for (let i = 0; i <= nu; i++) { const u = (-1 + (2 * i) / nu) * (p.hx + 0.2), v = (-1 + (2 * k) / nv) * (p.hz + 0.2), q = fromSpot(p, u, v); rows[k]!.push(g.v(q.x, high(q.x, q.z) + 0.025, q.z, tilt(q.x, q.z), sort, Math.max(Math.abs(u) - p.hx, Math.abs(v) - p.hz), sort === 9 ? 9 : 0, 0, 0)); if (i && k) { const [a, b, c, d] = [rows[k - 1]![i - 1]!, rows[k - 1]![i]!, rows[k]![i]!, rows[k]![i - 1]!]; g.tri(a, c, b); g.tri(a, d, c); } } }
  }
  yield 0.95;
  // ── Rings of stone round what stands in the middle, and the way across at every corner ──
  for (const q of t.structures) if (stage >= 5 && ['statue', 'fountain', 'well'].includes(q.kind) && q.plot === undefined) {
    const base = STONES_UP;
    const R = q.kind === 'fountain' ? 4.3 : q.kind === 'statue' ? 3.3 : 2.5, g = sheet(q.x, q.z), rings = 7, m = 40, vs: number[][] = [];
    for (let k = 0; k <= rings; k++) vs.push(Array.from({ length: m + 1 }, (_, i) => { const a = (i / m) * Math.PI * 2, r = (R * k) / rings, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; return g.v(x, high(x, z) + base + 0.035, z, UP, 8, r, a * 2.4, 0, 0); }));
    for (let k = 0; k < rings; k++) for (let i = 0; i < m; i++) { const [a, b, c, d] = [vs[k]![i]!, vs[k]![i + 1]!, vs[k + 1]![i + 1]!, vs[k + 1]![i]!]; g.tri(a, c, b); g.tri(a, d, c); }
    // Its rim, a step one does not stumble over.
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, b = ((i + 1) / m) * Math.PI * 2, o = [a, b].flatMap((w) => [base + 0.035, base - 0.06].map((y) => { const x = q.x + Math.sin(w) * R, z = q.z + Math.cos(w) * R; return g.v(x, high(x, z) + y, z, [Math.sin(w), 0.2, Math.cos(w)], 1, 0, 0, 0, 0, 0.24, 0.222, 0.186); })); g.tri(o[0]!, o[1]!, o[3]!); g.tri(o[0]!, o[3]!, o[2]!); }
  }
  for (const q of sheets.values()) {
    if (!q.idx.length) continue; const geo = new THREE.BufferGeometry(), f = (a: readonly number[], k: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(a), k);
    geo.setAttribute('position', f(q.pos, 3)); geo.setAttribute('normal', f(q.nor, 3)); geo.setAttribute('aWay', f(q.way, 4)); geo.setAttribute('aSort', f(q.sort, 1)); geo.setAttribute('color', f(q.col, 3)); geo.setIndex(q.sort.length > 65535 ? new THREE.BufferAttribute(new Uint32Array(q.idx), 1) : new THREE.BufferAttribute(new Uint16Array(q.idx), 1)); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo); mesh.position.set(q.x0, 0, q.z0); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); group.add(mesh); yield 0.97;
  }
  return group;
}

/** The same for villages that stand somewhere else: Briarvale has a land of its own. */
export function* villageSteps(all: readonly Town[], high: (x: number, z: number) => number, lit: LitBy): Steps<{ object: THREE.Group; dispose(): void }> {
  const object = new THREE.Group(), material = createPavingMaterial(lit); object.name = 'village ground';
  for (const [i, t] of all.entries()) { const job = build(t, surfaceOf(t), high, null); let group: THREE.Group; for (;;) { const q = job.next(); if (q.done) { group = q.value; break; } yield (i + q.value) / all.length; } for (const m of group.children) (m as THREE.Mesh).material = material; object.add(group); }
  return { object, dispose() { for (const g of object.children) for (const m of g.children) (m as THREE.Mesh).geometry.dispose(); material.dispose(); } };
}
/** For whoever wants to see it without a browser. */
export function streetsNow(t: Town, s: Surface): THREE.Group { for (const job = build(t, s); ;) { const q = job.next(); if (q.done) return q.value; } }

/** Towns that grow are there one day and larger the next: whoever lays them out says so here, and whoever draws streets looks here. */
interface Grown { readonly town: Town; readonly surface: Surface }
const grown = new Map<string, Grown>(), told = new Set<(id: string) => void>();
export function growTown(id: string, town: Town | null, surface: Surface | null): void { if (town && surface && town.streets.length > 0) grown.set(id, { town, surface }); else grown.delete(id); for (const f of told) f(id); }

export function createStreets(): StreetsView {
  const object = new THREE.Group(), all: { hub?: HubPlan; id?: string; x: number; z: number; r: number; made: THREE.Group | null; laid?: boolean }[] = [], material = createPavingMaterial(); let job: { of: (typeof all)[number]; steps: Steps<THREE.Group> } | null = null; let laying: { hub: HubPlan; steps: Generator<void, void, void> } | null = null;
  object.name = 'streets';
  for (const b of BOOKS) for (const p of planOf(b.id)?.places.values() ?? []) if (p.hub?.town) all.push({ hub: p.hub, x: p.hub.square.x, z: p.hub.square.z, r: p.hub.far ?? p.hub.r, made: null });
  const eye = new THREE.Vector3(1e9, 0, 0), far = (t: (typeof all)[number]): number => Math.hypot(t.x - eye.x, t.z - eye.z) - t.r;
  const drop = (t: (typeof all)[number]): void => { t.made?.removeFromParent(); for (const m of t.made?.children ?? []) (m as THREE.Mesh).geometry.dispose(); t.made = null; };
  // The old streets stay until somebody comes to lay the new ones; what is half laid is of no use to anybody.
  const news = (id: string): void => {
    const i = all.findIndex((t) => t.id === id), was = all[i], g = grown.get(id); if (job && was && job.of === was) job = null;
    if (was) { drop(was); all.splice(i, 1); } if (g) all.push({ id, x: g.town.x, z: g.town.z, r: g.town.out, made: null, laid: true });
  };
  for (const id of grown.keys()) news(id); told.add(news);
  return {
    object,
    look(at) { eye.copy(at); for (const t of all) if (t.made && far(t) > GONE_M) drop(t); },
    work(until) {
      do {
        // Whoever comes near finds the town laid out: long before anything of it can be seen it is worked out, a little in every picture.
        // Unless one stands in front of it already: then its stones come first, and the towns beyond the hills can wait.
        const first = !job && all.some((q) => !q.made && far(q) < SEEN_M);
        if (!job && !laying && !first) { const t = all.filter((q) => !q.laid && far(q) < AHEAD_M).sort((a, b) => far(a) - far(b))[0]; if (t?.hub) { t.laid = true; const steps = layTown(t.hub); if (steps) laying = { hub: t.hub, steps }; } }
        if (laying && !job && !first) { if (laying.steps.next().done) laying = null; continue; }
        if (!job) { if (!all.length) return false; const t = all.filter((q) => !q.made && far(q) < NEAR_M).sort((a, b) => far(a) - far(b))[0]; if (!t) return false; const g = t.id === undefined ? null : grown.get(t.id)!; job = { of: t, steps: g ? build(g.town, g.surface) : build(townOf(t.hub!)!, surfaceIn(t.hub!)!) }; }
        const q = job.steps.next(); if (!q.done) continue;
        for (const m of q.value.children) (m as THREE.Mesh).material = material; job.of.made = q.value; object.add(q.value); job = null;
      } while (performance.now() < until);
      return true;
    },
    wants: () => all.some((q) => !q.made && far(q) < SEEN_M),
    dispose() { told.delete(news); for (const t of all) drop(t); material.dispose(); },
  };
}
