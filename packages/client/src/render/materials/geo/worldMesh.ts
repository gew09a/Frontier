import * as THREE from 'three';
import { PLAIN } from '../../graphics.ts';
import { PAINTED } from '../look.ts';
import { drifted, LAMP, OTHER, PANE } from '../way.ts';
import { tone } from '../palette.ts';
import { BLOOM_LAYER, CARD_LAYER, COURSED, GRAINED, surfaceId, surfaceOfPaint, type Surface } from '../surfaces.ts';
import type { Facet, MeshBuilder, Paint } from './mesh.ts';
import { turning, type Poly, type V3, type Xform } from './poly.ts';

/**
 * The mesh builder for everything that is not a character. Facets that meet at a shallow angle are
 * shaded as one round surface, sharp corners stay sharp; big faces keep their own normal, so a
 * bevel reads as a worn edge and not as a pillow. Every vertex also knows where it lies in its
 * surface texture: each log, plank and boulder has its own piece, with the grain along its length.
 */

/** Facets closer than this are one surface, unless paint or shape say otherwise. Degrees. */
const CREASE = 50;
const folds = new Map<number, number>();
const foldOf = (deg: number): number => { let c = folds.get(deg); if (c === undefined) folds.set(deg, (c = deg <= 0 ? 2 : Math.cos((deg * Math.PI) / 180) - 1e-6)); return c; };

const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
type Frame = readonly [x: V3, y: V3, z: V3, off: V3];
const UPRIGHT: readonly [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ── Room to work in, kept from one part to the next: a town has fifty thousand of them ──
type Ints = Int32Array<ArrayBuffer>;
const room = (n: number, was: Ints): Ints => (was.length >= n ? was : new Int32Array(Math.max(n, was.length * 2)));
let root = new Int32Array(4096), start = new Int32Array(4097), fill = new Int32Array(4096), meets = new Int32Array(16384), facetOf = new Int32Array(8192), known = new Int32Array(8192), made = new Int32Array(4096), last = new Int32Array(4096), lastOut = new Int32Array(4096), framed = new Int32Array(4096);
/** Per facet: normal, middle, area, colour, light, fold. */
let F = new Float64Array(12 * 4096);
const NX = 0, NY = 1, NZ = 2, X = 3, Y = 4, Z = 5, AREA = 6, R = 7, G = 8, B = 9, GLOW = 10, FOLD = 11, ROW = 12;
let paintOf = new Int32Array(4096), pieceOf = new Int32Array(4096), frameOf = new Int32Array(4096), count = new Int32Array(4096);

/** Per facet: its two triangles, and half its size if the shader may round its edges off. Per piece: how low and how high it reaches. */
let two = new Int32Array(8192), half = new Float32Array(8192), reach = new Float32Array(8192);
const ring = [0, 0, 0, 0], ACROSS = [-1, 1, 1, -1], UP = [-1, -1, 1, 1];

/** Round a face of two triangles: the corner only the first one has, a shared one, the far one, the other shared one. */
function ringOf(f: readonly number[], a: number, b: number): boolean {
  for (let i = 0; i < 3; i++) {
    const v = f[a + i]!;
    if (v === f[b] || v === f[b + 1] || v === f[b + 2]) continue;
    const n = f[a + (i + 1) % 3]!, l = f[a + (i + 2) % 3]!;
    let far = -1;
    for (let j = 0; j < 3; j++) { const w = f[b + j]!; if (w !== n && w !== l) { if (far >= 0) return false; far = w; } }
    ring[0] = v; ring[1] = n; ring[2] = far; ring[3] = l;
    return far >= 0 && far !== v;
  }
  return false;
}

/** Which vertices hang together: every log of a pile, every slat of a fence. */
function pieces(poly: Poly, n: number): void {
  const find = (i: number): number => { while (root[i] !== i) { root[i] = root[root[i]!]!; i = root[i]!; } return i; }, f = poly.f;
  for (let i = 0; i < n; i++) root[i] = i;
  for (let t = 0; t < f.length; t += 3) { const a = find(f[t]!); root[find(f[t + 1]!)] = a; root[find(f[t + 2]!)] = a; }
  for (let i = 0; i < n; i++) root[i] = find(i);
}

/** The axes of a piece: y along its longest side, x along the next. Things about as long as they are wide stand upright. */
function grainAxes(p: readonly number[], mine: Int32Array, from: number, to: number): readonly [V3, V3, V3] {
  let cx = 0, cy = 0, cz = 0; const n = to - from;
  if (n < 4) return UPRIGHT;
  for (let q = from; q < to; q++) { const i = mine[q]! * 3; cx += p[i]!; cy += p[i + 1]!; cz += p[i + 2]!; }
  cx /= n; cy /= n; cz /= n;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let q = from; q < to; q++) { const i = mine[q]! * 3, x = p[i]! - cx, y = p[i + 1]! - cy, z = p[i + 2]! - cz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  const turn = (v: V3): V3 => [xx * v[0] + xy * v[1] + xz * v[2], xy * v[0] + yy * v[1] + yz * v[2], xz * v[0] + yz * v[1] + zz * v[2]];
  let y: V3 = unit([xx + 0.01, yy + 0.02, zz + 0.015]);
  for (let i = 0; i < 14; i++) y = unit(turn(y));
  const long = dot(turn(y), y);
  let x: V3 = unit(cross(y, Math.abs(y[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0]));
  for (let i = 0; i < 10; i++) { const v = turn(x), k = dot(v, y), w: V3 = [v[0] - k * y[0], v[1] - k * y[1], v[2] - k * y[2]]; if (Math.hypot(w[0], w[1], w[2]) < 1e-9) break; x = unit(w); }
  if (dot(turn(x), x) * 1.7 > long) return UPRIGHT;
  return [x, y, cross(x, y)];
}

/** Courses run level, and down the slope. */
function courseAxes(n: V3): readonly [V3, V3, V3] {
  if (Math.abs(n[1]) > 0.985) return [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
  const y = unit([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]);
  return [cross(y, n), y, n];
}

/** A paint as numbers: hue, saturation, lightness, and what it is made of. */
const tins = new Map<string, readonly [number, number, number, Surface, number, number, number]>();
const pot = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
function tin(hex: string, on = ''): readonly [number, number, number, Surface, number, number, number] {
  const key = OTHER ? hex + on : hex; let t = tins.get(key);
  if (!t) { pot.copy(tone(hex)); if (OTHER && on !== 'glass') drifted(pot, on || surfaceOfPaint(hex)); pot.getHSL(hsl); t = [hsl.h, hsl.s, hsl.l, surfaceOfPaint(hex), pot.r, pot.g, pot.b]; tins.set(key, t); }
  return t;
}
/** Panes of windows, and the glass of lamps. */
const PANES: ReadonlySet<string> = new Set(['#ffc766', '#ffd27a', '#ffcf74', '#7fd3c8']), LAMPS: ReadonlySet<string> = new Set(['#ffb457', '#ffc070', '#ffb765', '#ffd98a']);
const rgb = [0, 0, 0];
const shade = (p: number, q: number, t: number): number => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * 6 * (2 / 3 - t) : p; };
/** As THREE.Color does it, without the object. */
function mixed(h: number, s: number, l: number): void {
  h -= Math.floor(h); s = s < 0 ? 0 : s > 1 ? 1 : s; l = l < 0 ? 0 : l > 1 ? 1 : l;
  if (s === 0) { rgb[0] = rgb[1] = rgb[2] = l; return; }
  const q = l <= 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  rgb[0] = shade(p, q, h + 1 / 3); rgb[1] = shade(p, q, h); rgb[2] = shade(p, q, h - 1 / 3);
}

/** Numbers that go to the card, growing as they come. */
class Heap<T extends Float32Array<ArrayBuffer> | Int16Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint32Array<ArrayBuffer>> {
  n = 0;
  constructor(public a: T) {}
  need(more: number): void { if (this.n + more <= this.a.length) return; const b = new (this.a.constructor as new (n: number) => T)(Math.max(this.a.length * 2, this.n + more)); b.set(this.a); this.a = b; }
  cut(): T { return this.a.slice(0, this.n) as T; }
}

export function createWorldMeshBuilder(): MeshBuilder {
  const pos = new Heap(new Float32Array(3072)), nor = new Heap(new Float32Array(3072)), col = new Heap(new Float32Array(3072)), fx = new Heap(new Float32Array(3072)), tex = new Heap(new Float32Array(3072)), texN = new Heap(new Int8Array(4096)), idx = new Heap(new Uint32Array(6144)), edge = new Heap(new Int16Array(4096)), solid = new Heap(new Int8Array(1024));
  let parts = 0;
  const seen: { -readonly [K in keyof Facet]: Facet[K] } = { g: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };

  const add = (poly: Poly, paint: Paint, at: V3, t: Xform | null): void => {
    const { p, f, g } = poly, ids = poly.h ?? g, seed = ++parts * 17.13, k0 = (t?.s as number | undefined) ?? 1, turn = t?.r ? turning(t.r) : null, o = t?.p ?? at, verts = p.length / 3, tris = f.length / 3;
    const set = paint.crease ?? poly.crease, flatly = set === 0, one = foldOf(set ?? CREASE), each = set === undefined ? poly.k : undefined;
    if (root.length < verts + 1) { root = room(verts + 1, root); start = room(verts + 1, start); fill = room(verts + 1, fill); made = room(verts + 1, made); last = room(verts + 1, last); lastOut = room(verts + 1, lastOut); framed = room(verts + 1, framed); }
    facetOf = room(tris, facetOf); meets = room(f.length, meets);
    if (paintOf.length < tris) { paintOf = room(tris, paintOf); pieceOf = room(tris, pieceOf); frameOf = room(tris, frameOf); count = room(tris, count); }
    if (F.length < tris * ROW) F = new Float64Array(tris * ROW * 2);
    pieces(poly, verts);

    // ── Facets: normal, middle, colour ──
    let facets = 0, most = 0;
    for (let q = 0; q < tris; q++) if (ids[q]! > most) most = ids[q]!;
    const many = most > tris * 8 + 4096 ? new Map<number, number>() : null;
    if (!many) { known = room(most + 1, known); known.fill(-1, 0, most + 1); }
    for (let q = 0; q < tris; q++) {
      const a = f[q * 3]! * 3, b = f[q * 3 + 1]! * 3, d = f[q * 3 + 2]! * 3, ax = p[a]!, ay = p[a + 1]!, az = p[a + 2]!, bx = p[b]!, by = p[b + 1]!, bz = p[b + 2]!, dx = p[d]!, dy = p[d + 1]!, dz = p[d + 2]!;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = dx - ax, vy = dy - ay, vz = dz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < 1e-18) { facetOf[q] = -1; continue; }
      const id = ids[q]!;
      let l = many ? many.get(id) ?? -1 : known[id]!;
      if (l < 0) {
        l = facets++; if (many) many.set(id, l); else known[id] = l;
        F.fill(0, l * ROW, l * ROW + ROW); paintOf[l] = g[q]!; pieceOf[l] = root[a / 3]!; count[l] = 0;
        F[l * ROW + FOLD] = each ? foldOf(each[q]!) : one;
      }
      facetOf[q] = l; count[l]!++;
      const e = l * ROW;
      F[e + NX]! += nx; F[e + NY]! += ny; F[e + NZ]! += nz;
      F[e + X]! += (ax + bx + dx) / 3; F[e + Y]! += (ay + by + dy) / 3; F[e + Z]! += (az + bz + dz) / 3;
    }
    const cards = poly.uv, votes = new Map<Surface, number>(), v = paint.v ?? 0.05, top = paint.top ?? 0.13;
    for (let l = 0; l < facets; l++) {
      const e = l * ROW, len = Math.hypot(F[e]!, F[e + 1]!, F[e + 2]!) || 1, n = count[l]!, id = paintOf[l]!;
      seen.g = id; seen.nx = F[e] = F[e]! / len; seen.ny = F[e + 1] = F[e + 1]! / len; seen.nz = F[e + 2] = F[e + 2]! / len; seen.x = F[e + 3] = F[e + 3]! / n; seen.y = F[e + 4] = F[e + 4]! / n; seen.z = F[e + 5] = F[e + 5]! / n; F[e + AREA] = len / 2;
      let hexed = ''; const was = typeof paint.glow === 'function' ? paint.glow(seen) : paint.glow ?? 0, [h, s, li, made0, r0, g0, b0] = tin(hexed = typeof paint.c === 'string' ? paint.c : paint.c(seen), was >= 0.3 ? 'glass' : cards ? 'leaf' : paint.surf), glow = !OTHER || was < 0.3 ? was : PANES.has(hexed) ? PANE + 0.9 * hash(Math.round(seen.x * 0.7) * 3.1 + Math.round(seen.y * 0.7) * 7.7 + Math.round(seen.z * 0.7) * 1.3) : LAMPS.has(hexed) ? LAMP : was;
      F[e + GLOW] = glow;
      // A faint glow is still painted stone; only real lights are flat.
      if (glow < 0.3) {
        // Mostly from piece to piece: one board is darker than the next, not one corner of it.
        const j = (hash(seed + pieceOf[l]! * 1.37) - 0.5) * 1.5 + (hash(seed + id * 3.7) - 0.5) * 0.5;
        mixed(h + (hash(seed + id * 9.1) - 0.5) * v * 0.12 + (seen.ny < 0 ? 0.012 : 0), Math.min(1, s * (1 + j * v)), Math.min(0.96, li * (1 + j * v * 1.6) * (1 + seen.ny * top)));
        F[e + R] = rgb[0]!; F[e + G] = rgb[1]!; F[e + B] = rgb[2]!;
        if (!paint.surf) votes.set(made0, (votes.get(made0) ?? 0) + len / 2);
      } else { F[e + R] = r0; F[e + G] = g0; F[e + B] = b0; }
    }
    let surf: Surface = paint.surf ?? 'none', big = 0;
    if (!paint.surf) for (const [s, a] of votes) if (a > big) { surf = s; big = a; }

    // ── Where each facet lies in its texture ──
    const layer = cards ? 0 : surfaceId(surf), frames: Frame[] = [], coursed = COURSED.has(surf), grained = GRAINED.has(surf);
    if (surf !== 'none' && !cards) {
      const byWay = new Map<number, number>();
      framed.fill(-1, 0, verts);
      if (grained) {
        // Every piece with its own vertices, one after the other.
        start.fill(0, 0, verts + 1);
        for (let i = 0; i < verts; i++) start[root[i]! + 1]!++;
        for (let i = 0; i < verts; i++) { start[i + 1]! += start[i]!; fill[i] = start[i]!; }
        meets = room(Math.max(verts, f.length), meets);
        for (let i = 0; i < verts; i++) meets[fill[root[i]!]!++] = i;
      }
      for (let l = 0; l < facets; l++) {
        const e = l * ROW, piece = pieceOf[l]!, r = seed + piece * 2.31;
        let i: number;
        if (coursed && poly.lie) { if (!frames.length) frames.push([...courseAxes(poly.lie), [0, 0, 0]]); i = 0; } else if (coursed) {
          const key = ((Math.round(F[e]! * 40) + 64) * 256 + Math.round(F[e + 1]! * 40) + 64) * 256 + Math.round(F[e + 2]! * 40) + 64;
          i = byWay.get(key) ?? -1;
          if (i < 0) { i = frames.push([...courseAxes([F[e]!, F[e + 1]!, F[e + 2]!]), [0, 0, 0]]) - 1; byWay.set(key, i); }
        } else if (grained || surf === 'stone') {
          i = framed[piece]!;
          if (i < 0) { i = frames.push([...(grained ? grainAxes(p, meets, start[piece]!, start[piece + 1]!) : UPRIGHT), [hash(r) * 7, hash(r + 1.7) * 7, hash(r + 3.1) * 7]]) - 1; framed[piece] = i; }
        } else { if (!frames.length) frames.push([...UPRIGHT, [0, 0, 0]]); i = 0; }
        frameOf[l] = i;
      }
    } else frameOf.fill(0, 0, facets);
    const bloom = paint.bloom ? (OTHER ? drifted(new THREE.Color(paint.bloom), 'bloom').multiplyScalar(0.82) : tone(paint.bloom)) : null, petal = bloom ? [bloom.r, bloom.g, bloom.b].map((k) => Math.max(1, Math.round(Math.sqrt(k) * 127))) : null;

    // ── Which facets meet at each vertex ──
    start.fill(0, 0, verts + 1);
    for (let q = 0; q < f.length; q++) if (facetOf[(q / 3) | 0]! >= 0) start[f[q]! + 1]!++;
    for (let i = 0; i < verts; i++) { start[i + 1]! += start[i]!; fill[i] = start[i]!; }
    for (let q = 0; q < f.length; q++) { const l = facetOf[(q / 3) | 0]!; if (l >= 0) meets[fill[f[q]!]!++] = l; }

    // ── Painted look: a flat four-cornered face that ends in hard corners on all sides knows how far it is to its own edges, so that the
    // shader can round them off and let them catch the light. Faces with a real bevel do without: there the light finds the bevel itself. ──
    const painted = PAINTED && !cards && !paint.flatUp, rimmed = painted && !PLAIN && surf !== 'none';
    if (rimmed) {
      if (two.length < facets * 2) { two = room(facets * 2, two); half = new Float32Array(two.length); }
      two.fill(-1, 0, facets * 2); half.fill(0, 0, facets * 2);
      for (let q = 0; q < tris; q++) { const l = facetOf[q]!; if (l >= 0 && count[l] === 2) two[two[l * 2]! < 0 ? l * 2 : l * 2 + 1] = q * 3; }
      for (let l = 0; l < facets; l++) {
        if (count[l] !== 2 || !ringOf(f, two[l * 2]!, two[l * 2 + 1]!)) continue;
        const e = l * ROW, fold = F[e + FOLD]!;
        let bent = false;
        for (let c = 0; c < 4 && !bent; c++) for (let i = start[ring[c]!]!, end = start[ring[c]! + 1]!; i < end; i++) { const m = meets[i]! * ROW; if (m !== e && F[m]! * F[e]! + F[m + 1]! * F[e + 1]! + F[m + 2]! * F[e + 2]! >= fold) { bent = true; break; } }
        if (bent) continue;
        const side = (i: number, j: number): number => Math.hypot(p[ring[i]! * 3]! - p[ring[j]! * 3]!, p[ring[i]! * 3 + 1]! - p[ring[j]! * 3 + 1]!, p[ring[i]! * 3 + 2]! - p[ring[j]! * 3 + 2]!);
        half[l * 2] = (side(0, 1) + side(2, 3)) / 4; half[l * 2 + 1] = (side(1, 2) + side(3, 0)) / 4;
      }
    }
    // … and each piece is a shade lighter at its upper end.
    const high = (i: number): number => (turn ? turn[3]! * p[i * 3]! + turn[4]! * p[i * 3 + 1]! + turn[5]! * p[i * 3 + 2]! : p[i * 3 + 1]!);
    if (painted) {
      if (reach.length < verts * 2) reach = new Float32Array(verts * 4);
      for (let i = 0; i < verts; i++) { reach[i * 2] = Infinity; reach[i * 2 + 1] = -Infinity; }
      for (let i = 0; i < verts; i++) { const r = root[i]! * 2, h = high(i); if (h < reach[r]!) reach[r] = h; if (h > reach[r + 1]!) reach[r + 1] = h; }
    }

    let mid: V3 | null = null;
    if (paint.round === true) { let x = 0, y = 0, z = 0; for (let i = 0; i < p.length; i += 3) { x += p[i]!; y += p[i + 1]!; z += p[i + 2]!; } mid = [x / verts, y / verts, z / verts]; } else if (paint.round) mid = paint.round;

    // ── Corners. Vertices already made from this one are shared where they came out the same: a chain per vertex, newest first. ──
    const base = pos.n / 3, most3 = f.length, link: number[] = [], linkFrame: number[] = [];
    pos.need(most3 * 3); nor.need(most3 * 3); col.need(most3 * 3); fx.need(most3 * 3); tex.need(most3 * 3); texN.need(most3 * 4); idx.need(most3); if (PAINTED) { edge.need(most3 * 4); solid.need(most3); }
    made.fill(-1, 0, verts); last.fill(-1, 0, verts);
    const P = pos.a, N = nor.a, C = col.a, E = fx.a, T = tex.a, W = texN.a, I = idx.a, D = edge.a, S = solid.a;
    let to = base;
    for (let q = 0; q < f.length; q++) {
      const li = facetOf[(q / 3) | 0]!;
      if (li < 0) continue;
      const vi = f[q]!;
      if (last[vi] === li) { I[idx.n++] = lastOut[vi]!; continue; }
      const e = li * ROW, lx = F[e]!, ly = F[e + 1]!, lz = F[e + 2]!, lit = F[e + GLOW]!, fold = F[e + FOLD]!;
      let nx = 0, ny = 0, nz = 0, r = 0, gr = 0, b = 0, sum = 0;
      if (flatly) { nx = lx; ny = ly; nz = lz; r = F[e + R]!; gr = F[e + G]!; b = F[e + B]!; sum = 1; } else for (let i = start[vi]!, end = start[vi + 1]!; i < end; i++) {
        const mi = meets[i]!, m = mi * ROW, mx = F[m]!, my = F[m + 1]!, mz = F[m + 2]!;
        if (mi !== li && (mx * lx + my * ly + mz * lz < fold || (F[m + GLOW]! >= 0.3) !== (lit >= 0.3))) continue;
        const w = F[m + AREA]!;
        nx += mx * w; ny += my * w; nz += mz * w; r += F[m + R]! * w; gr += F[m + G]! * w; b += F[m + B]! * w; sum += w;
      }
      const smooth = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, x = p[vi * 3]!, y = p[vi * 3 + 1]!, z = p[vi * 3 + 2]!;
      nx /= smooth; ny /= smooth; nz /= smooth;
      const tx = nx, ty = ny, tz = nz;
      if (mid) { const d = Math.hypot(x - mid[0], y - mid[1], z - mid[2]) || 1; nx = (x - mid[0]) / d; ny = (y - mid[1]) / d; nz = (z - mid[2]) / d; }
      if (paint.flatUp) { nx = 0; ny = 1; nz = 0; } else if (turn) { const ax = nx, ay = ny, az = nz; nx = turn[0]! * ax + turn[1]! * ay + turn[2]! * az; ny = turn[3]! * ax + turn[4]! * ay + turn[5]! * az; nz = turn[6]! * ax + turn[7]! * ay + turn[8]! * az; }
      const frame = frameOf[li]!;
      let out = made[vi]!;
      while (out >= 0 && !(linkFrame[out - base] === frame && N[out * 3]! * nx + N[out * 3 + 1]! * ny + N[out * 3 + 2]! * nz > 0.9998 && E[out * 3] === Math.fround(lit))) out = link[out - base]!;
      if (out < 0) {
        out = to++; link.push(made[vi]!); linkFrame.push(frame); made[vi] = out;
        const sx = x * k0, sy = y * k0, sz = z * k0, i = out * 3;
        if (turn) { P[i] = turn[0]! * sx + turn[1]! * sy + turn[2]! * sz + o[0]; P[i + 1] = turn[3]! * sx + turn[4]! * sy + turn[5]! * sz + o[1]; P[i + 2] = turn[6]! * sx + turn[7]! * sy + turn[8]! * sz + o[2]; } else { P[i] = sx + o[0]; P[i + 1] = sy + o[1]; P[i + 2] = sz + o[2]; }
        N[i] = nx; N[i + 1] = ny; N[i + 2] = nz;
        let m = 1 / sum;
        if (paint.fade) { const [y0, y1, deep] = paint.fade, k = PAINTED && !cards && deep < 1 ? 0.45 + 0.55 * deep : deep; m *= k + (1 - k) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); }
        if (painted && lit < 0.3) { const e = root[vi]! * 2, y0 = reach[e]!, y1 = reach[e + 1]!; if (y1 - y0 > 0.02) m *= 0.95 + 0.09 * ((high(vi) - y0) / (y1 - y0)); }
        C[i] = r * m; C[i + 1] = gr * m; C[i + 2] = b * m;
        if (PAINTED) {
          const j = out * 4;
          D[j] = D[j + 1] = D[j + 2] = D[j + 3] = 0;
          if (rimmed && half[li * 2]! > 0) {
            ringOf(f, two[li * 2]!, two[li * 2 + 1]!);
            for (let c = 0; c < 4; c++) if (ring[c] === vi) { D[j] = ACROSS[c]! * 1000; D[j + 1] = UP[c]! * 1000; D[j + 2] = Math.min(32000, Math.round(half[li * 2]! * k0 * 1000)); D[j + 3] = Math.min(32000, Math.round(half[li * 2 + 1]! * k0 * 1000)); break; }
          }
          S[out] = painted && !paint.sway && lit < 0.3 ? 1 : 0;
        }
        E[i] = lit; E[i + 1] = paint.sway ? paint.sway(x, y, z) : paint.cast ?? 0; E[i + 2] = paint.clear ? 5 + paint.clear : typeof paint.foot === 'function' ? paint.foot(x, y, z) : paint.foot ?? 1;
        const fr = layer > 0 ? frames[frame]! : null, j = out * 4;
        if (cards) { T[i] = cards[vi * 3]!; T[i + 1] = cards[vi * 3 + 1]!; T[i + 2] = cards[vi * 3 + 2]!; W[j] = petal ? petal[0]! : 0; W[j + 1] = petal ? petal[1]! : 127; W[j + 2] = petal ? petal[2]! : 0; W[j + 3] = petal ? BLOOM_LAYER : CARD_LAYER; } else if (!fr || lit >= 0.3) { T[i] = T[i + 1] = T[i + 2] = 0; W[j] = W[j + 1] = W[j + 2] = W[j + 3] = 0; } else {
          const [a, c, d, off] = fr;
          T[i] = sx * a[0] + sy * a[1] + sz * a[2] + off[0]; T[i + 1] = sx * c[0] + sy * c[1] + sz * c[2] + off[1]; T[i + 2] = sx * d[0] + sy * d[1] + sz * d[2] + off[2];
          W[j] = Math.round((tx * a[0] + ty * a[1] + tz * a[2]) * 127); W[j + 1] = Math.round((tx * c[0] + ty * c[1] + tz * c[2]) * 127); W[j + 2] = Math.round((tx * d[0] + ty * d[1] + tz * d[2]) * 127); W[j + 3] = layer;
        }
      }
      last[vi] = li; lastOut[vi] = out;
      I[idx.n++] = out;
    }
    pos.n = nor.n = col.n = fx.n = tex.n = to * 3; texN.n = to * 4; if (PAINTED) { edge.n = to * 4; solid.n = to; }
  };

  return {
    get triangles() { return idx.n / 3; },
    place(poly, paint, t) { add(poly, paint, [0, 0, 0], t); },
    add(poly, paint, at = [0, 0, 0]) { add(poly, paint, at, null); },
    build() {
      const geo = new THREE.BufferGeometry(), n = pos.n / 3;
      if (PAINTED) {
        // Whatever stands on the ground is darker and cooler where it stands: up to a man's height, or half its own.
        const P = pos.a, C = col.a, S = solid.a;
        let top = 0; for (let i = 0; i < n; i++) if (S[i] && P[i * 3 + 1]! > top) top = P[i * 3 + 1]!;
        if (top > 0.7) { const up = Math.min(2.1, top * 0.55); for (let i = 0; i < n; i++) if (S[i]) { const t = Math.min(1, Math.max(0, (P[i * 3 + 1]! + 0.15) / up)), k = t * t * (3 - 2 * t); C[i * 3]! *= 0.74 + 0.26 * k; C[i * 3 + 1]! *= 0.75 + 0.25 * k; C[i * 3 + 2]! *= 0.82 + 0.18 * k; } }
        // Worn edges are drawn by the long shaders only.
        if (!PLAIN) geo.setAttribute('aEdge', new THREE.BufferAttribute(edge.cut(), 4));
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos.cut(), 3));
      if (PLAIN) {
        // Four bytes for where a corner looks and six for its colour, instead of twelve each: on a small machine the card's memory is everybody's memory.
        const N = nor.a, C = col.a, look = new Int8Array(n * 4), paint = new Uint16Array(n * 3);
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { look[i * 4 + k] = Math.round(N[i * 3 + k]! * 127); paint[i * 3 + k] = Math.min(65535, Math.max(0, C[i * 3 + k]! * 65535)); }
        geo.setAttribute('normal', new THREE.BufferAttribute(look, 4, true)); geo.setAttribute('color', new THREE.BufferAttribute(paint, 3, true));
      } else { geo.setAttribute('normal', new THREE.BufferAttribute(nor.cut(), 3)); geo.setAttribute('color', new THREE.BufferAttribute(col.cut(), 3)); }
      geo.setAttribute('aFx', new THREE.BufferAttribute(fx.cut(), 3));
      geo.setAttribute('aTex', new THREE.BufferAttribute(tex.cut(), 3));
      geo.setAttribute('aTexN', new THREE.BufferAttribute(texN.cut(), 4));
      geo.setIndex(new THREE.BufferAttribute(n > 65535 ? idx.cut() : Uint16Array.from(idx.a.subarray(0, idx.n)), 1));
      geo.computeBoundingSphere();
      return geo;
    },
  };
}
