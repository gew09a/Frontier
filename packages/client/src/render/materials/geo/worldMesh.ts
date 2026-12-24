import * as THREE from 'three';
import { PAINTED } from '../look.ts';
import { tone } from '../palette.ts';
import { BLOOM_LAYER, CARD_LAYER, COURSED, GRAINED, surfaceId, surfaceOfPaint, type Surface } from '../surfaces.ts';
import type { Facet, MeshBuilder, Paint } from './mesh.ts';
import { rotate, type Poly, type V3, type Xform } from './poly.ts';

/**
 * The mesh builder for everything that is not a character. Facets that meet at a shallow angle are
 * shaded as one round surface, sharp corners stay sharp; big faces keep their own normal, so a
 * bevel reads as a worn edge and not as a pillow. Every vertex also knows where it lies in its
 * surface texture: each log, plank and boulder has its own piece, with the grain along its length.
 */

/** Facets closer than this are one surface, unless paint or shape say otherwise. Degrees. */
const CREASE = PAINTED ? 40 : 50;

const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
type Frame = readonly [x: V3, y: V3, z: V3, off: V3];
const UPRIGHT: readonly [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Which vertices hang together: every log of a pile, every slat of a fence. */
function pieces(poly: Poly): Int32Array {
  const root = new Int32Array(poly.p.length / 3).map((_, i) => i);
  const find = (i: number): number => { while (root[i] !== i) { root[i] = root[root[i]!]!; i = root[i]!; } return i; };
  for (let t = 0; t < poly.f.length; t += 3) { const a = find(poly.f[t]!); root[find(poly.f[t + 1]!)] = a; root[find(poly.f[t + 2]!)] = a; }
  for (let i = 0; i < root.length; i++) root[i] = find(i);
  return root;
}

/** The axes of a piece: y along its longest side, x along the next. Things about as long as they are wide stand upright. */
function grainAxes(p: readonly number[], of: Int32Array, piece: number): readonly [V3, V3, V3] {
  let n = 0, cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < of.length; i++) if (of[i] === piece) { n++; cx += p[i * 3]!; cy += p[i * 3 + 1]!; cz += p[i * 3 + 2]!; }
  if (n < 4) return UPRIGHT;
  cx /= n; cy /= n; cz /= n;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let i = 0; i < of.length; i++) if (of[i] === piece) { const x = p[i * 3]! - cx, y = p[i * 3 + 1]! - cy, z = p[i * 3 + 2]! - cz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  const turn = (v: V3): V3 => [xx * v[0] + xy * v[1] + xz * v[2], xy * v[0] + yy * v[1] + yz * v[2], xz * v[0] + yz * v[1] + zz * v[2]];
  let y: V3 = unit([xx + 0.01, yy + 0.02, zz + 0.015]);
  for (let i = 0; i < 14; i++) y = unit(turn(y));
  const long = dot(turn(y), y);
  let x: V3 = unit(cross(y, Math.abs(y[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0]));
  for (let i = 0; i < 10; i++) { const v = turn(x), k = dot(v, y), w: V3 = [v[0] - k * y[0], v[1] - k * y[1], v[2] - k * y[2]]; if (Math.hypot(...w) < 1e-9) break; x = unit(w); }
  if (dot(turn(x), x) * 1.7 > long) return UPRIGHT;
  return [x, y, cross(x, y)];
}

/** Courses run level, and down the slope. */
function courseAxes(n: V3): readonly [V3, V3, V3] {
  if (Math.abs(n[1]) > 0.985) return [[1, 0, 0], [0, 0, 1], [0, -1, 0]];
  const y = unit([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]);
  return [cross(y, n), y, n];
}

/**
 * Painted look: every flat four-cornered face that ends in corners on all sides knows how far it is to its own edges, so that the
 * shader can round them off and let them catch the light. Across and up from its middle, -1 … 1, and half its size in metres.
 */
function rims(f: readonly number[], facetOf: Int32Array, facets: readonly Lit[], p: readonly number[], start: Int32Array, meets: Int32Array, fold: number): Map<number, readonly [corner: Map<number, readonly [number, number]>, hw: number, hh: number]> {
  const out = new Map<number, readonly [Map<number, readonly [number, number]>, number, number]>(), tris = new Map<number, number[]>();
  for (let t = 0; t < facetOf.length; t++) { const l = facetOf[t]!; if (l >= 0) { const q = tris.get(l); if (q) q.push(t); else tris.set(l, [t]); } }
  for (const [l, ts] of tris) {
    if (ts.length !== 2) continue;
    const a = f.slice(ts[0]! * 3, ts[0]! * 3 + 3), b = f.slice(ts[1]! * 3, ts[1]! * 3 + 3), lone = a.findIndex((v) => !b.includes(v)), far = b.find((v) => !a.includes(v));
    if (lone < 0 || far === undefined) continue;
    // Round the face: the corner only the first triangle has, a shared one, the far one, the other shared one.
    const ring = [a[lone]!, a[(lone + 1) % 3]!, far, a[(lone + 2) % 3]!], me = facets[l]!;
    if (new Set(ring).size !== 4 || ring.some((v) => { for (let i = start[v]!; i < start[v + 1]!; i++) { const m = facets[meets[i]!]!; if (m !== me && m.nx * me.nx + m.ny * me.ny + m.nz * me.nz >= fold) return true; } return false; })) continue;
    const side = (i: number, j: number): number => Math.hypot(p[ring[i]! * 3]! - p[ring[j]! * 3]!, p[ring[i]! * 3 + 1]! - p[ring[j]! * 3 + 1]!, p[ring[i]! * 3 + 2]! - p[ring[j]! * 3 + 2]!);
    out.set(l, [new Map([[ring[0]!, [-1, -1]], [ring[1]!, [1, -1]], [ring[2]!, [1, 1]], [ring[3]!, [-1, 1]]]), (side(0, 1) + side(2, 3)) / 4, (side(1, 2) + side(3, 0)) / 4]);
  }
  return out;
}

interface Lit extends Facet { id: number; area: number; r: number; gr: number; b: number; glow: number; frame: number }

export function createWorldMeshBuilder(): MeshBuilder {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], fx: number[] = [], tex: number[] = [], texN: number[] = [], idx: number[] = [], edge: number[] = [], solid: boolean[] = [];
  let parts = 0;
  const c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };

  const add = (poly: Poly, paint: Paint, at: V3, t: Xform | null): void => {
    const { p, f, g } = poly, seed = ++parts * 17.13, k0 = (t?.s as number | undefined) ?? 1, turn = t?.r, o = t?.p ?? at;
    const crease = paint.crease ?? poly.crease ?? CREASE, fold = Math.cos((crease * Math.PI) / 180) - 1e-6;
    const of = pieces(poly);

    // ── Facets: normal, middle, colour ──
    const facets: Lit[] = [], byGroup = new Map<number, Lit>(), facetOf = new Int32Array(f.length / 3).fill(-1);
    for (let q = 0; q < f.length; q += 3) {
      const a = f[q]! * 3, b = f[q + 1]! * 3, d = f[q + 2]! * 3;
      const ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!, vx = p[d]! - p[a]!, vy = p[d + 1]! - p[a + 1]!, vz = p[d + 2]! - p[a + 2]!;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (Math.hypot(nx, ny, nz) < 1e-9) continue;
      const id = g[q / 3]!;
      let l = byGroup.get(id);
      if (!l) { l = { g: id, id: facets.length, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, area: 0, r: 0, gr: 0, b: 0, glow: 0, frame: 0 }; byGroup.set(id, l); facets.push(l); }
      facetOf[q / 3] = l.id;
      l.nx += nx; l.ny += ny; l.nz += nz; l.area++;
      l.x += (p[a]! + p[b]! + p[d]!) / 3; l.y += (p[a + 1]! + p[b + 1]! + p[d + 1]!) / 3; l.z += (p[a + 2]! + p[b + 2]! + p[d + 2]!) / 3;
    }
    const votes = new Map<Surface, number>(), firstOf = new Map<number, number>();
    for (let q = 0; q < f.length; q += 3) { const l = facetOf[q / 3]!; if (l >= 0 && !firstOf.has(l)) firstOf.set(l, of[f[q]!]!); }
    for (const l of facets) {
      const len = Math.hypot(l.nx, l.ny, l.nz) || 1, n = l.area;
      l.nx /= len; l.ny /= len; l.nz /= len; l.x /= n; l.y /= n; l.z /= n; l.area = len / 2;
      const hex = typeof paint.c === 'string' ? paint.c : paint.c(l);
      c.copy(tone(hex));
      l.glow = typeof paint.glow === 'function' ? paint.glow(l) : paint.glow ?? 0;
      // A faint glow is still painted stone; only real lights are flat.
      if (l.glow < 0.3) {
        const v = paint.v ?? 0.05, top = paint.top ?? 0.13;
        c.getHSL(hsl);
        // Mostly from piece to piece: one board is darker than the next, not one corner of it.
        const j = (hash(seed + firstOf.get(l.id)! * 1.37) - 0.5) * 1.5 + (hash(seed + l.g * 3.7) - 0.5) * 0.5;
        c.setHSL(hsl.h + (hash(seed + l.g * 9.1) - 0.5) * v * 0.12 + (l.ny < 0 ? 0.012 : 0), Math.min(1, hsl.s * (1 + j * v)), Math.min(0.96, hsl.l * (1 + j * v * 1.6) * (1 + l.ny * top)));
        if (!paint.surf) { const s = surfaceOfPaint(hex); votes.set(s, (votes.get(s) ?? 0) + l.area); }
      }
      l.r = c.r; l.gr = c.g; l.b = c.b;
    }
    let surf: Surface = paint.surf ?? 'none', most = 0;
    if (!paint.surf) for (const [s, a] of votes) if (a > most) { surf = s; most = a; }

    // ── Where each facet lies in its texture ──
    const frames: Frame[] = [], frameOf = new Map<string, number>();
    const frameFor = (l: Lit, piece: number): number => {
      const key = COURSED.has(surf) ? `${Math.round(l.nx * 40)},${Math.round(l.ny * 40)},${Math.round(l.nz * 40)}` : GRAINED.has(surf) || surf === 'stone' ? `${piece}` : '';
      let i = frameOf.get(key);
      if (i !== undefined) return i;
      const axes = COURSED.has(surf) ? courseAxes([l.nx, l.ny, l.nz]) : GRAINED.has(surf) ? grainAxes(p, of, piece) : UPRIGHT, r = seed + piece * 2.31;
      const off: V3 = key === '' || COURSED.has(surf) ? [0, 0, 0] : [hash(r) * 7, hash(r + 1.7) * 7, hash(r + 3.1) * 7];
      i = frames.push([...axes, off]) - 1;
      frameOf.set(key, i);
      return i;
    };
    const cards = poly.uv, bloom = paint.bloom ? tone(paint.bloom) : null, petal = bloom ? [bloom.r, bloom.g, bloom.b].map((k) => Math.max(1, Math.round(Math.sqrt(k) * 127))) : null;
    if (surf !== 'none' && !cards) for (const l of facets) l.frame = frameFor(l, firstOf.get(l.id)!);
    const layer = cards ? 0 : surfaceId(surf);

    // ── Which facets meet at each vertex ──
    const count = p.length / 3, start = new Int32Array(count + 1);
    for (let q = 0; q < f.length; q++) if (facetOf[(q / 3) | 0]! >= 0) start[f[q]! + 1]!++;
    for (let i = 0; i < count; i++) start[i + 1]! += start[i]!;
    const meets = new Int32Array(start[count]!), fill = start.slice(0, count);
    for (let q = 0; q < f.length; q++) { const l = facetOf[(q / 3) | 0]!; if (l >= 0) meets[fill[f[q]!]!++] = l; }

    const rimmed = PAINTED && surf !== 'none' && !cards && !paint.flatUp ? rims(f, facetOf, facets, p, start, meets, fold) : null;
    // Painted look: each piece is a shade lighter at its upper end.
    const span = PAINTED && !cards && !paint.flatUp ? new Map<number, [number, number]>() : null, high = (i: number): number => (turn ? rotate([p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!], turn)[1] : p[i * 3 + 1]!);
    if (span) for (let i = 0; i < count; i++) { const h = high(i), q = span.get(of[i]!); if (!q) span.set(of[i]!, [h, h]); else { if (h < q[0]) q[0] = h; if (h > q[1]) q[1] = h; } }

    let mid: V3 | null = null;
    if (paint.round === true) { let x = 0, y = 0, z = 0; for (let i = 0; i < p.length; i += 3) { x += p[i]!; y += p[i + 1]!; z += p[i + 2]!; } mid = [x / count, y / count, z / count]; } else if (paint.round) mid = paint.round;

    // ── Corners. Vertices already made from this one, to be shared where they came out the same. ──
    const made: (number[] | undefined)[] = new Array<number[] | undefined>(count), madeFrame: number[] = [], base = pos.length / 3;
    for (let q = 0; q < f.length; q++) {
      const li = facetOf[(q / 3) | 0]!;
      if (li < 0) continue;
      const l = facets[li]!, vi = f[q]!, x = p[vi * 3]!, y = p[vi * 3 + 1]!, z = p[vi * 3 + 2]!;
      let nx = 0, ny = 0, nz = 0, r = 0, gr = 0, b = 0, sum = 0;
      for (let i = start[vi]!; i < start[vi + 1]!; i++) {
        const m = facets[meets[i]!]!;
        if (m !== l && (crease === 0 || m.nx * l.nx + m.ny * l.ny + m.nz * l.nz < fold || (m.glow >= 0.3) !== (l.glow >= 0.3))) continue;
        const w = m.area;
        nx += m.nx * w; ny += m.ny * w; nz += m.nz * w; r += m.r * w; gr += m.gr * w; b += m.b * w; sum += w;
      }
      const smooth = Math.hypot(nx, ny, nz) || 1;
      nx /= smooth; ny /= smooth; nz /= smooth;
      const tx = nx, ty = ny, tz = nz;
      if (mid) { const d = Math.hypot(x - mid[0], y - mid[1], z - mid[2]) || 1; nx = (x - mid[0]) / d; ny = (y - mid[1]) / d; nz = (z - mid[2]) / d; }
      if (paint.flatUp) { nx = 0; ny = 1; nz = 0; }
      const n: readonly number[] = turn && !paint.flatUp ? rotate([nx, ny, nz], turn) : [nx, ny, nz];
      let out = -1;
      const others = (made[vi] ??= []);
      for (const v of others) if (madeFrame[v - base] === l.frame && nor[v * 3]! * n[0]! + nor[v * 3 + 1]! * n[1]! + nor[v * 3 + 2]! * n[2]! > 0.9998 && fx[v * 3] === l.glow) { out = v; break; }
      if (out < 0) {
        out = pos.length / 3;
        others.push(out); madeFrame.push(l.frame);
        const w = turn ? rotate([x * k0, y * k0, z * k0], turn) : [x * k0, y * k0, z * k0];
        pos.push(w[0]! + o[0], w[1]! + o[1], w[2]! + o[2]);
        nor.push(n[0]!, n[1]!, n[2]!);
        let m = 1 / sum;
        if (paint.fade) { const [y0, y1, deep] = paint.fade, k = PAINTED && !cards && deep < 1 ? 0.45 + 0.55 * deep : deep; m *= k + (1 - k) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); }
        if (span) { const [y0, y1] = span.get(of[vi]!)!; if (y1 - y0 > 0.02 && l.glow < 0.3) m *= 0.89 + 0.2 * ((high(vi) - y0) / (y1 - y0)); }
        col.push(r * m, gr * m, b * m);
        if (PAINTED) { const rim = rimmed?.get(li), at = rim?.[0].get(vi), mm = (v: number): number => Math.min(32000, Math.round(v * k0 * 1000)); if (rim && at) edge.push(at[0] * 1000, at[1] * 1000, mm(rim[1]), mm(rim[2])); else edge.push(0, 0, 0, 0); solid.push(!cards && !paint.flatUp && !paint.sway && l.glow < 0.3); }
        fx.push(l.glow, paint.sway ? paint.sway(x, y, z) : paint.cast ?? 0, 1);
        const fr = layer > 0 ? frames[l.frame]! : null;
        if (cards) { tex.push(cards[vi * 3]!, cards[vi * 3 + 1]!, cards[vi * 3 + 2]!); if (petal) texN.push(petal[0]!, petal[1]!, petal[2]!, BLOOM_LAYER); else texN.push(0, 127, 0, CARD_LAYER); } else if (!fr || l.glow >= 0.3) { tex.push(0, 0, 0); texN.push(0, 0, 0, 0); } else {
          const v: V3 = [x * k0, y * k0, z * k0], w3: V3 = [tx, ty, tz], off = fr[3];
          tex.push(dot(v, fr[0]) + off[0], dot(v, fr[1]) + off[1], dot(v, fr[2]) + off[2]);
          texN.push(Math.round(dot(w3, fr[0]) * 127), Math.round(dot(w3, fr[1]) * 127), Math.round(dot(w3, fr[2]) * 127), layer);
        }
      }
      idx.push(out);
    }
  };

  return {
    get triangles() { return idx.length / 3; },
    place(poly, paint, t) { add(poly, paint, [0, 0, 0], t); },
    add(poly, paint, at = [0, 0, 0]) { add(poly, paint, at, null); },
    build() {
      const geo = new THREE.BufferGeometry(), n = pos.length / 3;
      if (PAINTED) {
        // Whatever stands on the ground is darker and cooler where it stands: up to a man's height, or half its own.
        let top = 0; for (let i = 0; i < n; i++) if (solid[i] && pos[i * 3 + 1]! > top) top = pos[i * 3 + 1]!;
        if (top > 0.7) { const up = Math.min(2.1, top * 0.55); for (let i = 0; i < n; i++) if (solid[i]) { const t = Math.min(1, Math.max(0, (pos[i * 3 + 1]! + 0.15) / up)), k = t * t * (3 - 2 * t); col[i * 3]! *= 0.74 + 0.26 * k; col[i * 3 + 1]! *= 0.75 + 0.25 * k; col[i * 3 + 2]! *= 0.82 + 0.18 * k; } }
        geo.setAttribute('aEdge', new THREE.Int16BufferAttribute(edge, 4));
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('aFx', new THREE.Float32BufferAttribute(fx, 3));
      geo.setAttribute('aTex', new THREE.Float32BufferAttribute(tex, 3));
      geo.setAttribute('aTexN', new THREE.Int8BufferAttribute(texN, 4));
      geo.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      return geo;
    },
  };
}
