import * as THREE from 'three';
import { BOOKS, contHeight, layTown, planOf, surfaceIn, townOf, type HubPlan } from '@frontier/shared';
import { CROWN, KERB, KERB_W, PATH_UP, STONES_UP, fromSpot, halfAt, madeOf, roadAt, surfaceOf, toRim, type Surface, type Town } from '@frontier/shared/town';
import type { Steps } from '../../../steps.ts';
import { createPavingMaterial } from './paving.ts';

/**
 * What people walk on where they live, as something one can stumble over: earth with ruts, cobbles that get fewer towards the
 * house walls and one gutter down the middle, in the great streets of a city kerbs and a footway, slabs before the doors,
 * trodden ground in the yards, and the strips of the open field, each of them ploughed up into a ridge. Where all of it lies says the
 * shared surface (town/surface.ts), which feet ask as well. Made when somebody comes near, a little in every frame.
 */
export interface StreetsView { readonly object: THREE.Group; look(eye: THREE.Vector3): void; work(until: number): boolean; dispose(): void }
const NEAR_M = 330, GONE_M = 560, AHEAD_M = 2300;
/** Side of the squares the paving is cut into, and of the pieces it is drawn in. */
const G = 0.85, PIECE = 48;

interface P { x: number; z: number; e: number; o: number }
class Sheet {
  readonly pos: number[] = []; readonly nor: number[] = []; readonly way: number[] = []; readonly sort: number[] = []; readonly col: number[] = []; readonly idx: number[] = [];
  readonly x0: number; readonly z0: number;
  constructor(x0: number, z0: number) { this.x0 = x0; this.z0 = z0; }
  v(x: number, y: number, z: number, n: readonly [number, number, number], sort: number, a = 0, b = 0, c = 0, d = 0, r = 1, g = 1, bl = 1): number {
    this.pos.push(x - this.x0, y, z - this.z0); this.nor.push(n[0], n[1], n[2]); this.way.push(a, b, c, d); this.sort.push(sort); this.col.push(r, g, bl); return this.sort.length - 1;
  }
  tri(a: number, b: number, c: number): void { this.idx.push(a, b, c); }
}
const UP = [0, 1, 0] as const;
/** What is left of an outline where `f` is not above zero. */
function cut(poly: readonly P[], f: (p: P) => number): P[] {
  const out: P[] = [];
  for (let i = 0; i < poly.length; i++) { const a = poly[i]!, b = poly[(i + 1) % poly.length]!, fa = f(a), fb = f(b); if (fa <= 0) out.push(a); if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, e: a.e + (b.e - a.e) * t, o: a.o + (b.o - a.o) * t }); } }
  return out;
}
/** The kerb as a string of points, smooth, 0.94 metres apart. */
interface Kerb { pts: { x: number; z: number }[]; at: number[]; closed: boolean }

function* build(t: Town, s: Surface, high: (x: number, z: number) => number = contHeight): Steps<THREE.Group> {
  const group = new THREE.Group(), sheets = new Map<string, Sheet>(), sheet = (x: number, z: number): Sheet => { const i = Math.floor(x / PIECE), k = Math.floor(z / PIECE), key = `${i},${k}`; let q = sheets.get(key); if (!q) sheets.set(key, q = new Sheet((i + 0.5) * PIECE, (k + 0.5) * PIECE)); return q; };
  const { stage } = t.input, tilt = (x: number, z: number): [number, number, number] => { const a = high(x + 0.8, z) - high(x - 0.8, z), b = high(x, z + 0.8) - high(x, z - 0.8), l = Math.hypot(a, b, 1.6); return [-a / l, 1.6 / l, -b / l]; };
  const n = Math.ceil((s.reach * 2) / G), x0 = s.x - s.reach, z0 = s.z - s.reach, W = n + 1;
  const E = new Float32Array(W * W), O = new Float32Array(W * W), M = new Float32Array(W * W).fill(9), { market } = s;
  // ── How far it is to the kerb, corner by corner ──
  for (let k = 0; k <= n; k++) { for (let i = 0; i <= n; i++) { const x = x0 + i * G, z = z0 + k * G, at = k * W + i; E[at] = s.kerb(x, z); O[at] = s.beside(x, z); if (market && Math.abs(x - market.x) < 60 && Math.abs(z - market.z) < 60) M[at] = toRim(market.rim, { x, z }); } if (k % 12 === 11) yield 0.02 + (0.4 * k) / n; }
  // ── The line of the kerb ──
  const kerbs: Kerb[] = []; {
    const next = new Map<string, { x: number; z: number; to: string }>(), key = (x: number, z: number): string => `${Math.round(x * 50)},${Math.round(z * 50)}`, heads = new Set<string>();
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) {
      const c = [E[k * W + i]!, E[k * W + i + 1]!, E[(k + 1) * W + i + 1]!, E[(k + 1) * W + i]!]; if (Math.min(...c) > 0 || Math.max(...c) < 0 || Math.max(...c) > 5) continue;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]], cross: { x: number; z: number; down: boolean }[] = [];
      for (let a = 0; a < 4; a++) { const b = (a + 1) % 4, fa = c[a]!, fb = c[b]!; if ((fa <= 0) === (fb <= 0)) continue; const u = fa / (fa - fb); cross.push({ x: x0 + (i + q[a]![0]! + (q[b]![0]! - q[a]![0]!) * u) * G, z: z0 + (k + q[a]![1]! + (q[b]![1]! - q[a]![1]!) * u) * G, down: fa > 0 }); }
      // Always with the carriageway to the same hand.
      for (let a = 0; a + 1 < cross.length; a += 2) { const [p, r] = cross[a]!.down ? [cross[a]!, cross[a + 1]!] : [cross[a + 1]!, cross[a]!], kp = key(p.x, p.z), kr = key(r.x, r.z); if (kp === kr) continue; next.set(kp, { x: p.x, z: p.z, to: kr }); if (!next.has(kr)) next.set(`end ${kr}`, { x: r.x, z: r.z, to: '' }); heads.add(kp); }
    }
    yield 0.46;
    const reached = new Set([...next.values()].map((v) => v.to)), starts = [...heads].filter((h) => !reached.has(h)), seen = new Set<string>();
    const walk = (from: string): void => {
      const pts: { x: number; z: number }[] = []; let k = from, closed = false;
      for (;;) { const p = next.get(k); if (!p || !p.to) { const e = next.get(`end ${k}`); if (e) pts.push({ x: e.x, z: e.z }); break; } if (seen.has(k)) { closed = k === from; break; } seen.add(k); pts.push({ x: p.x, z: p.z }); k = p.to; }
      if (pts.length < 6) return;
      let q = pts; for (let r = 0; r < 3; r++) q = q.map((p, i) => { if (!closed && (i === 0 || i === q.length - 1)) return p; const a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!; return { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 }; });
      if (closed) q = [...q, q[0]!];
      const at = [0]; for (let i = 1; i < q.length; i++) at.push(at[i - 1]! + Math.hypot(q[i]!.x - q[i - 1]!.x, q[i]!.z - q[i - 1]!.z));
      const len = at[at.length - 1]!, m = Math.max(2, Math.round(len / 0.94)), out: typeof pts = []; let j = 0; for (let i = 0; i <= m; i++) { const d = (len * i) / m; while (j < at.length - 2 && at[j + 1]! < d) j++; const u = (d - at[j]!) / (at[j + 1]! - at[j]! || 1), a = q[j]!, b = q[j + 1]!; out.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }); }
      kerbs.push({ pts: out, at: out.map((_, i) => (len * i) / m), closed });
    };
    for (const h of starts) walk(h); for (const h of heads) if (!seen.has(h)) walk(h);
  }
  yield 0.5;
  // Where on a kerb the nearest stone is: slabs are laid along it, round every corner.
  const near = new Map<number, { x: number; z: number; ux: number; uz: number; at: number }[]>(), cell = (x: number, z: number): number => Math.floor(x / 3) * 65536 + Math.floor(z / 3); let run = 0;
  for (const q of kerbs) { for (let i = 0; i + 1 < q.pts.length; i++) { const a = q.pts[i]!, b = q.pts[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, o = { x: a.x, z: a.z, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l, at: run + q.at[i]! }, c = cell(a.x, a.z), h = near.get(c); if (h) h.push(o); else near.set(c, [o]); } run += q.at[q.at.length - 1]! + 20; }
  const along = (x: number, z: number): number => { let d = 1e9, at = 0; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const q of near.get(cell(x + i * 3, z + k * 3)) ?? []) { const w = Math.max(0, Math.min(1, (x - q.x) * q.ux + (z - q.z) * q.uz)), e = (x - q.x - q.ux * w) ** 2 + (z - q.z - q.uz * w) ** 2; if (e < d) { d = e; at = q.at + (x - q.x) * q.ux + (z - q.z) * q.uz; } } return at; };
  const lanes = t.streets.filter((q) => madeOf(q.kind, stage) !== 2), yards = t.paths.filter((p) => p.laid && p.half > 0.85);
  // ── Carriageway, pavement and market place, square by square ──
  const lay = (poly: readonly P[], sort: 0 | 2 | 3): void => {
    if (poly.length < 3) return; const g = sheet(poly[0]!.x, poly[0]!.z);
    const vs = poly.map((p) => { const y = high(p.x, p.z) + (sort === 0 ? roadAt(p.e) : KERB); if (sort === 3) { const c = Math.cos(market!.yaw), q = Math.sin(market!.yaw), dx = p.x - market!.x, dz = p.z - market!.z, u = dx * c - dz * q, v = dx * q + dz * c, m = toRim(market!.rim, p); return g.v(p.x, y, p.z, tilt(p.x, p.z), 3, u, v, m, market!.hx - Math.abs(u) < market!.hz - Math.abs(v) ? 1 : 0); } return g.v(p.x, y, p.z, tilt(p.x, p.z), sort, p.e, along(p.x, p.z), p.o); });
    for (let i = 1; i + 1 < vs.length; i++) g.tri(vs[0]!, vs[i + 1]!, vs[i]!);
  };
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      const a = k * W + i, e0 = Math.min(E[a]!, E[a + 1]!, E[a + W]!, E[a + W + 1]!), o0 = Math.min(O[a]!, O[a + 1]!, O[a + W]!, O[a + W + 1]!), m0 = Math.min(M[a]!, M[a + 1]!, M[a + W]!, M[a + W + 1]!); if (e0 > 0.05 && o0 > 0 && m0 > 0) continue;
      const x = x0 + i * G, z = z0 + k * G, sq: P[] = [{ x, z, e: E[a]!, o: O[a]! }, { x: x + G, z, e: E[a + 1]!, o: O[a + 1]! }, { x: x + G, z: z + G, e: E[a + W + 1]!, o: O[a + W + 1]! }, { x, z: z + G, e: E[a + W]!, o: O[a + W]! }];
      if (e0 < 0.05) lay(cut(sq, (p) => p.e - 0.04), 0);
      if (o0 < 0) { const p = cut(cut(sq, (q) => KERB_W * 0.7 - q.e), (q) => q.o); lay(p, 2); }
      // Its own ground begins where the pavement of the street ends.
      if (m0 < 0 && market) { const rim = (p: P): number => toRim(market.rim, p); lay(cut(cut(cut(sq, rim), (q) => -q.o), (q) => KERB_W * 0.7 - q.e), 3); }
      // Down to the grass at the outer edge.
      const edge = (f: (p: P) => number, skip: (p: P) => number): void => { const p = sq.map(f); for (const [u, v, w] of [[0, 1, 2], [0, 2, 3]] as const) { const T = [sq[u], sq[v], sq[w]] as [P, P, P], fs = [p[u]!, p[v]!, p[w]!], c: { x: number; z: number; e: number }[] = []; for (let q = 0; q < 3; q++) { const A = fs[q]!, B = fs[(q + 1) % 3]!; if ((A <= 0) !== (B <= 0)) { const r = A / (A - B), P0 = T[q]!, P1 = T[(q + 1) % 3]!; c.push({ x: P0.x + (P1.x - P0.x) * r, z: P0.z + (P1.z - P0.z) * r, e: P0.e + (P1.e - P0.e) * r }); } } if (c.length === 2 && c.every((q) => q.e > KERB_W * 0.6 && skip(q as P) > -0.05)) skirt(c[0]!, c[1]!, T[fs[0]! <= 0 ? 0 : fs[1]! <= 0 ? 1 : 2]); } };
      if (o0 < 0 && Math.max(O[a]!, O[a + 1]!, O[a + W]!, O[a + W + 1]!) > 0) edge((p) => p.o, (p) => (market ? toRim(market.rim, p) : 9));
      if (m0 < 0 && Math.max(M[a]!, M[a + 1]!, M[a + W]!, M[a + W + 1]!) > 0) edge((p) => toRim(market!.rim, p), (p) => s.beside(p.x, p.z));
    }
    if (k % 8 === 7) yield 0.5 + (0.3 * k) / n;
  }
  function skirt(a: { x: number; z: number }, b: { x: number; z: number }, inside: { x: number; z: number }): void {
    const l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.02) return; let nx = (b.z - a.z) / l, nz = -(b.x - a.x) / l; if ((inside.x - a.x) * nx + (inside.z - a.z) * nz > 0) { nx = -nx; nz = -nz; [a, b] = [b, a]; }
    const g = sheet(a.x, a.z), c = 0.215, nn = [nx, 0, nz] as const, ya = high(a.x, a.z), yb = high(b.x, b.z), q = [g.v(a.x, ya + KERB, a.z, nn, 1, 0, 0, 0, 0, c, c * 0.92, c * 0.77), g.v(b.x, yb + KERB, b.z, nn, 1, 0, 0, 0, 0, c, c * 0.92, c * 0.77), g.v(b.x, yb - 0.25, b.z, nn, 1, 0, 0, 0, 0, c * 0.6, c * 0.55, c * 0.46), g.v(a.x, ya - 0.25, a.z, nn, 1, 0, 0, 0, 0, c * 0.6, c * 0.55, c * 0.46)]; g.tri(q[0]!, q[2]!, q[1]!); g.tri(q[0]!, q[3]!, q[2]!); g.tri(q[0]!, q[1]!, q[2]!); g.tri(q[0]!, q[2]!, q[3]!);
  }
  // ── Kerbs, stone by stone ──
  const dice = (a: number, b: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  let count = 0;
  for (const q of kerbs) for (let i = 0; i + 1 < q.pts.length; i++) {
    const a = q.pts[i]!, b = q.pts[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; let nx = uz, nz = -ux; if (s.kerb(mx + nx * 0.2, mz + nz * 0.2) < s.kerb(mx - nx * 0.2, mz - nz * 0.2)) { nx = -nx; nz = -nz; }
    // Low where a lane or a yard comes out: a cart has to get over it.
    const p = { x: mx, z: mz }, low = lanes.some((o) => o.line.near(p).d < o.half + o.more + 0.35) || yards.some((o) => o.points.some((c) => Math.hypot(c.x - mx, c.z - mz) < 2.4 + o.half)), r1 = dice(mx, mz), r2 = dice(mz, mx), top = (low ? 0.085 : KERB + 0.012) + (r1 - 0.5) * 0.022, shade = (0.325 + (r2 - 0.5) * 0.06) * (r1 > 0.8 ? 0.9 : 1), g = sheet(mx, mz), gap = 0.013, A = { x: a.x + ux * gap, z: a.z + uz * gap }, B = { x: b.x - ux * gap, z: b.z - uz * gap }, col = [shade, shade * 0.925, shade * 0.78] as const;
    // Its face, its worn edge, its back.
    const prof: [number, number, readonly [number, number, number]][] = [[0, -0.22, [-nx, 0, -nz]], [0, top - 0.05, [-nx, 0.15, -nz]], [0.05, top, [-nx * 0.5, 0.86, -nz * 0.5]], [KERB_W - 0.02, top + 0.004, UP], [KERB_W, top - 0.02, [nx, 0.4, nz]]];
    const ring = (o: { x: number; z: number }): number[] => prof.map(([w, y, nn], j) => { const px = o.x + nx * w, pz = o.z + nz * w, f = j === 0 ? 0.62 : j === 1 ? 0.94 : 1; return g.v(px, high(px, pz) + y, pz, nn, 1, 0, 0, 0, 0, col[0] * f, col[1] * f, col[2] * f); });
    const ra = ring(A), rb = ring(B), flip = ux * nz - uz * nx > 0;
    for (let j = 0; j + 1 < prof.length; j++) { const [p0, p1, p2, p3] = [ra[j]!, rb[j]!, rb[j + 1]!, ra[j + 1]!]; if (flip) { g.tri(p0, p2, p1); g.tri(p0, p3, p2); } else { g.tri(p0, p1, p2); g.tri(p0, p2, p3); } }
    if (++count % 160 === 0) yield 0.82;
  }
  // ── Strips: lanes, tracks and trodden paths; and paths of single slabs ──
  const strip = (pts: readonly { x: number; z: number }[], half: number, sort: number, up: number): void => {
    let len = 0; const rows: number[][] = []; let g: Sheet | null = null;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l; if (i) len += Math.hypot(p.x - pts[i - 1]!.x, p.z - pts[i - 1]!.z); g ??= sheet(p.x, p.z);
      rows.push([-1.25, -0.6, 0, 0.6, 1.25].map((k) => { const w = k * half, x = p.x + uz * w, z = p.z - ux * w, e = Math.abs(w) - half; return g!.v(x, high(x, z) + up, z, tilt(x, z), sort, e, len, 0, 0); }));
      if (i) for (let k = 0; k < 4; k++) { const [q0, q1, q2, q3] = [rows[i - 1]![k]!, rows[i - 1]![k + 1]!, rows[i]![k + 1]!, rows[i]![k]!]; g!.tri(q0, q1, q2); g!.tri(q0, q2, q3); g!.tri(q0, q2, q1); g!.tri(q0, q3, q2); }
      // Long ones change the piece they are drawn in.
      if (i && i % 14 === 0) { g = sheet(p.x, p.z); rows[i] = [-1.25, -0.6, 0, 0.6, 1.25].map((k) => { const w = k * half, x = p.x + uz * w, z = p.z - ux * w; return g!.v(x, high(x, z) + up, z, tilt(x, z), sort, Math.abs(w) - half, len, 0, 0); }); }
    });
  };
  /** A strip of ploughland is higher in its middle: every year the plough turns the earth that way. */
  const ridge = (pts: readonly { x: number; z: number }[], half: number, sort: number, up: number): void => {
    const cross = [-1, -0.93, -0.7, -0.35, 0, 0.35, 0.7, 0.93, 1]; let len = 0, last: number[] = [], g = sheet(pts[0]!.x, pts[0]!.z);
    const row = (i: number): number[] => { const p = pts[i]!, a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, tip = Math.min(1, Math.min(i, pts.length - 1 - i) / 1.5); return cross.map((k) => { const w = k * half * (0.86 + 0.14 * tip), x = p.x + uz * w, z = p.z - ux * w, rise = up * Math.cos(k * 1.5) * (0.25 + 0.75 * tip); return g.v(x, high(x, z) + 0.02 + rise, z, tilt(x, z), sort, Math.max((Math.abs(k) - 1) * half, tip < 1 ? -0.1 - tip : -9), len, w, 0); }); };
    for (let i = 0; i < pts.length; i++) { if (i) len += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z); const now = row(i); if (i) for (let k = 0; k + 1 < cross.length; k++) { g.tri(last[k]!, now[k + 1]!, last[k + 1]!); g.tri(last[k]!, now[k]!, now[k + 1]!); g.tri(last[k]!, last[k + 1]!, now[k + 1]!); g.tri(last[k]!, now[k + 1]!, now[k]!); } last = now; if (i && i % 10 === 0) { g = sheet(pts[i]!.x, pts[i]!.z); last = row(i); } }
  };
  const step = (pts: readonly { x: number; z: number }[], d: number): { x: number; z: number }[] => { const out = [pts[0]!]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, m = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / d)); for (let k = 1; k <= m; k++) out.push({ x: a.x + ((b.x - a.x) * k) / m, z: a.z + ((b.z - a.z) * k) / m }); } return out; };
  // ── Earth worn in by everybody, and on it, in a town, the stones ──
  {
    const A = new Float32Array(W * W), C = new Float32Array(W * W), D = new Float32Array(W * W), town = stage >= 5;
    for (let k = 0; k <= n; k++) { for (let i = 0; i <= n; i++) { const x = x0 + i * G, z = z0 + k * G, at = k * W + i; A[at] = s.worn(x, z); C[at] = town && A[at]! < 6 ? s.stones(x, z) : 9; D[at] = A[at]! < 2 ? s.middle(x, z) : 9; } if (k % 12 === 11) yield 0.88; }
    /** How far the earth goes beyond the edge: under the eaves in a town, and where nobody builds as far as people step aside. */
    const over = town ? 0.95 : 0.7;
    const sheetOf = (sq: readonly P[], limit: number, sort: number, up: (e: number) => number): void => { const poly = cut(sq, (p) => p.e - limit); if (poly.length < 3) return; const g = sheet(poly[0]!.x, poly[0]!.z), vs = poly.map((p) => g.v(p.x, high(p.x, p.z) + up(p.e), p.z, tilt(p.x, p.z), sort, p.e - (sort === 9 ? over : 0), p.o, 0, 0)); for (let i = 1; i + 1 < vs.length; i++) g.tri(vs[0]!, vs[i + 1]!, vs[i]!); };
    for (let k = 0; k < n; k++) { for (let i = 0; i < n; i++) {
      const a = k * W + i, sq = (F: Float32Array): P[] => { const x = x0 + i * G, z = z0 + k * G; return [{ x, z, e: F[a]!, o: D[a]! }, { x: x + G, z, e: F[a + 1]!, o: D[a + 1]! }, { x: x + G, z: z + G, e: F[a + W + 1]!, o: D[a + W + 1]! }, { x, z: z + G, e: F[a + W]!, o: D[a + W]! }]; }, low = (F: Float32Array): number => Math.min(F[a]!, F[a + 1]!, F[a + W]!, F[a + W + 1]!), high_ = (F: Float32Array): number => Math.max(F[a]!, F[a + 1]!, F[a + W]!, F[a + W + 1]!);
      // Where stones lie close together nobody sees the earth.
      if (low(A) < over && !(town && high_(C) < -1.1)) sheetOf(sq(A), over, 9, () => 0.03);
      if (low(C) < 0.3) sheetOf(sq(C), 0.3, 10, (e) => 0.034 + (STONES_UP - 0.034) * Math.min(1, Math.max(0, -e / 0.5)));
    } if (k % 10 === 9) yield 0.89; }
    // One gutter, in the middle, where everything runs together; it ends where it meets an older one.
    if (town) for (const q of t.streets) if (madeOf(q.kind, stage) === 3) {
      let run: { x: number; z: number }[] = []; const flush = (): void => { if (run.length > 3) strip(run, 0.3, 11, STONES_UP + 0.012); run = []; };
      for (let at = 0.8; at < q.line.length - 0.8; at += 1.2) { const p = q.line.on(at), { ux, uz } = q.line.dir(at, 5), off = 0.16 * Math.sin(at * 0.21 + q.id), c = { x: p.x + uz * off, z: p.z - ux * off }; if (s.kerb(c.x, c.z) < 0.4 || t.streets.some((o) => o.id < q.id && o.line.near(c).d < halfAt(o, 0) * 0.9)) flush(); else run.push(c); } flush();
    }
  }
  // ── The open field ──
  for (const f of t.strips) { ridge(step(f.points, 2.4), f.half, f.crop === 'stubble' || f.crop === 'corn' ? 13 : f.crop === 'hay' || f.crop === 'green' ? 14 : 12, f.crop === 'hay' ? 0.05 : 0.15); yield 0.9; }
  for (const p of t.paths) if (!p.laid) strip(step(p.points, 1.1), p.half + 0.12, 4, stage >= 5 ? 0.05 : 0.04);
  yield 0.9;
  for (const p of t.paths) if (p.laid) for (let i = 1; i < p.points.length; i++) {
    const a = p.points[i - 1]!, b = p.points[i]!, l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, m = Math.max(1, Math.round(l / 0.62));
    for (let k = 0; k < m; k++) { const two = p.half > 0.75, parts = two ? 2 : 1; for (let h = 0; h < parts; h++) { const r = dice(a.x + k * 3.1 + h, a.z), at = (l * (k + 0.5)) / m, off = two ? (h ? 1 : -1) * p.half * 0.5 : (r - 0.5) * 0.1, cx = a.x + ux * at + uz * off, cz = a.z + uz * at - ux * off, hw = (two ? p.half * 0.5 : p.half) * (0.9 + r * 0.06), hl = (l / m / 2) * 0.93, w = (r - 0.5) * 0.08, c = Math.cos(w), q = Math.sin(w), g = sheet(cx, cz), sh = 0.235 + r * 0.05, y = high(cx, cz) + PATH_UP + 0.012 * r, co = [sh, sh * 0.93, sh * 0.79] as const; if (s.edge(cx, cz) < 0.02) continue;
      const vs = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => { const pu = u * hw * c - v * hl * q, pv = u * hw * q + v * hl * c, x = cx + uz * pu + ux * pv, z = cz - ux * pu + uz * pv; return { x, z, y: y + (high(x, z) - high(cx, cz)) }; }), top = vs.map((v) => g.v(cx + (v.x - cx) * 0.95, v.y, cz + (v.z - cz) * 0.95, UP, 1, 0, 0, 0, 0, ...co)), low = vs.map((v) => g.v(v.x, v.y - 0.07, v.z, [(v.x - cx), 0.5, (v.z - cz)], 1, 0, 0, 0, 0, co[0] * 0.55, co[1] * 0.52, co[2] * 0.46)); g.tri(top[0]!, top[2]!, top[1]!); g.tri(top[0]!, top[3]!, top[2]!); g.tri(top[0]!, top[1]!, top[2]!); g.tri(top[0]!, top[2]!, top[3]!); for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; g.tri(top[e]!, low[e]!, low[f]!); g.tri(top[e]!, low[f]!, top[f]!); g.tri(top[e]!, low[f]!, low[e]!); g.tri(top[e]!, top[f]!, low[f]!); } } }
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
    const base = stage >= 6 ? KERB : STONES_UP;
    const R = q.kind === 'fountain' ? 4.3 : q.kind === 'statue' ? 3.3 : 2.5, g = sheet(q.x, q.z), rings = 7, m = 40, vs: number[][] = [];
    for (let k = 0; k <= rings; k++) vs.push(Array.from({ length: m + 1 }, (_, i) => { const a = (i / m) * Math.PI * 2, r = (R * k) / rings, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; return g.v(x, high(x, z) + base + 0.035, z, UP, 8, r, a * 2.4, 0, 0); }));
    for (let k = 0; k < rings; k++) for (let i = 0; i < m; i++) { const [a, b, c, d] = [vs[k]![i]!, vs[k]![i + 1]!, vs[k + 1]![i + 1]!, vs[k + 1]![i]!]; g.tri(a, c, b); g.tri(a, d, c); }
    // Its rim, a step one does not stumble over.
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, b = ((i + 1) / m) * Math.PI * 2, o = [a, b].flatMap((w) => [base + 0.035, base - 0.06].map((y) => { const x = q.x + Math.sin(w) * R, z = q.z + Math.cos(w) * R; return g.v(x, high(x, z) + y, z, [Math.sin(w), 0.2, Math.cos(w)], 1, 0, 0, 0, 0, 0.24, 0.222, 0.186); })); g.tri(o[0]!, o[1]!, o[3]!); g.tri(o[0]!, o[3]!, o[2]!); }
  }
  for (const q of t.streets) if (madeOf(q.kind, stage) === 2 && q.kind !== 'main') for (const end of [0, 1]) {
    const tip = q.line.on(end ? q.line.length : 0), other = t.streets.find((o) => o !== q && o.kind === 'main' && o.line.near(tip).d < 1.5); if (!other) continue;
    const at = end ? q.line.length - other.half - other.pave / 2 : other.half + other.pave / 2, p = q.line.on(at), l = q.half - 0.12, w = other.pave * 0.42, m = Math.max(3, Math.round((l * 2) / 0.62));
    for (let i = 0; i < m; i++) for (const side of [-1, 1]) { const u = -l + ((i + 0.5) * 2 * l) / m, r = dice(p.x + i, p.z + side), cx = p.x + p.uz * u + p.ux * side * w * 0.5, cz = p.z - p.ux * u + p.uz * side * w * 0.5, e = s.kerb(cx, cz); if (e > -0.2) continue; const g = sheet(cx, cz), hw = (l / m) * 0.95, hl = w * 0.47, sh = 0.262 + (r - 0.5) * 0.04, y = high(cx, cz) + roadAt(e) + 0.012, v = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const x = cx + p.uz * a * hw + p.ux * b * hl, z = cz - p.ux * a * hw + p.uz * b * hl; return g.v(x, y + high(x, z) - high(cx, cz), z, UP, 1, 0, 0, 0, 0, sh, sh * 0.925, sh * 0.78); }); g.tri(v[0]!, v[1]!, v[2]!); g.tri(v[0]!, v[2]!, v[3]!); g.tri(v[0]!, v[2]!, v[1]!); g.tri(v[0]!, v[3]!, v[2]!); }
  }
  for (const q of sheets.values()) {
    if (!q.idx.length) continue; const geo = new THREE.BufferGeometry(), f = (a: readonly number[], k: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(a), k);
    geo.setAttribute('position', f(q.pos, 3)); geo.setAttribute('normal', f(q.nor, 3)); geo.setAttribute('aWay', f(q.way, 4)); geo.setAttribute('aSort', f(q.sort, 1)); geo.setAttribute('color', f(q.col, 3)); geo.setIndex(q.sort.length > 65535 ? new THREE.BufferAttribute(new Uint32Array(q.idx), 1) : new THREE.BufferAttribute(new Uint16Array(q.idx), 1)); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo); mesh.position.set(q.x0, 0, q.z0); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); group.add(mesh); yield 0.97;
  }
  return group;
}
void CROWN;

/** For whoever wants to see it without a browser. */
/** The same for villages that stand somewhere else: Briarvale has a land of its own. */
export function* villageSteps(all: readonly Town[], high: (x: number, z: number) => number): Steps<{ object: THREE.Group; dispose(): void }> {
  const object = new THREE.Group(), material = createPavingMaterial(); object.name = 'village ground';
  for (const t of all) { const group = yield* build(t, surfaceOf(t), high); for (const m of group.children) (m as THREE.Mesh).material = material; object.add(group); }
  return { object, dispose() { for (const g of object.children) for (const m of g.children) (m as THREE.Mesh).geometry.dispose(); material.dispose(); } };
}
export function streetsNow(t: Town, s: Surface): THREE.Group { for (const job = build(t, s); ;) { const q = job.next(); if (q.done) return q.value; } }

export function createStreets(): StreetsView {
  const object = new THREE.Group(), all: { hub: HubPlan; x: number; z: number; r: number; made: THREE.Group | null; laid?: boolean }[] = [], material = createPavingMaterial(); let job: { of: (typeof all)[number]; steps: Steps<THREE.Group> } | null = null; let laying: { hub: HubPlan; steps: Generator<void, void, void> } | null = null;
  object.name = 'streets';
  for (const b of BOOKS) for (const p of planOf(b.id)?.places.values() ?? []) if (p.hub?.town) all.push({ hub: p.hub, x: p.hub.square.x, z: p.hub.square.z, r: p.hub.far ?? p.hub.r, made: null });
  const eye = new THREE.Vector3(1e9, 0, 0), far = (t: (typeof all)[number]): number => Math.hypot(t.x - eye.x, t.z - eye.z) - t.r;
  const drop = (t: (typeof all)[number]): void => { t.made?.removeFromParent(); for (const m of t.made?.children ?? []) (m as THREE.Mesh).geometry.dispose(); t.made = null; };
  return {
    object,
    look(at) { eye.copy(at); for (const t of all) if (t.made && far(t) > GONE_M) drop(t); },
    work(until) {
      do {
        // Whoever comes near finds the town laid out: long before anything of it can be seen it is worked out, a little in every picture.
        if (!job && !laying) { const t = all.filter((q) => !q.laid && far(q) < AHEAD_M).sort((a, b) => far(a) - far(b))[0]; if (t) { t.laid = true; const steps = layTown(t.hub); if (steps) laying = { hub: t.hub, steps }; } }
        if (laying && !job) { if (laying.steps.next().done) laying = null; continue; }
        if (!job) { if (!all.length) return false; const t = all.filter((q) => !q.made && far(q) < NEAR_M).sort((a, b) => far(a) - far(b))[0]; if (!t) return false; job = { of: t, steps: build(townOf(t.hub)!, surfaceIn(t.hub)!) }; }
        const q = job.steps.next(); if (!q.done) continue;
        for (const m of q.value.children) (m as THREE.Mesh).material = material; job.of.made = q.value; object.add(q.value); job = null;
      } while (performance.now() < until);
      return true;
    },
    dispose() { for (const t of all) drop(t); material.dispose(); },
  };
}
