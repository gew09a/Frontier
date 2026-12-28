import type { Steps } from '../../../../steps.ts';
import type { Field, Solid } from './field.ts';

/**
 * From a solid to its skin. Every cell the skin passes through gets one corner, put where the planes it touches meet: so an edge stays an
 * edge and a broken face a plane, however coarse the cells are. (Laid between the points as usual, all rock would look like soap.)
 */
export interface Skin {
  /** Corners, one for each cell. */
  readonly pos: Float32Array;
  /** Four corners each, turned to look out of the stone. */
  readonly quads: Uint32Array;
  /** For each four: which piece of the world it belongs to. */
  readonly part: Uint16Array;
}
/** How strongly a corner is drawn to the middle of its cell where the planes leave it a choice. */
const LAZY = 0.08;

export function* contourSteps(f: Field, solid: Solid, /** Which piece of the world a place belongs to; -1: nobody ever sees it. */ part: (x: number, y: number, z: number) => number): Steps<Skin> {
  const { nx, ny, nz, d, cell, box } = f, layer = nx * ny, pos: number[] = [], quads: number[] = [], parts: number[] = [];
  // Corners of this row of cells and of the one before.
  let was = new Int32Array(layer).fill(-1), now = new Int32Array(layer).fill(-1);
  const n = new Float64Array(3), P = new Float64Array(36), N = new Float64Array(36);
  /** Where the skin crosses an edge between two points, and which way it looks there. Asked for by up to four cells. */
  const H: number[] = [];
  let hits = [new Map<number, number>(), new Map<number, number>()];
  const cross = (row: number, i: number, j: number, k: number, way: 0 | 1 | 2): number => {
    const map = hits[row]!, key = (j * nx + i) * 3 + way, had = map.get(key);
    if (had !== undefined) return had;
    const c = k * layer + j * nx + i, e = c + (way === 0 ? 1 : way === 1 ? nx : layer), a = d[c]!, b = d[e]!;
    const x0 = box.x0 + i * cell, y0 = box.y0 + j * cell, z0 = box.z0 + k * cell, dx = way === 0 ? cell : 0, dy = way === 1 ? cell : 0, dz = way === 2 ? cell : 0;
    let lo = 0, hi = 1, dlo = a, dhi = b, t = a / (a - b);
    // Broken rock jumps from one plane to the next: a look or two between tells on which of them the crossing is.
    for (let s = 0; s < 2; s++) { const v = solid(x0 + dx * t, y0 + dy * t, z0 + dz * t); if (Math.abs(v) < cell * 0.02) break; if (v > 0 === dlo > 0) { lo = t; dlo = v; } else { hi = t; dhi = v; } t = lo + (hi - lo) * (dlo / (dlo - dhi)); }
    const at = H.length, x = x0 + dx * t, y = y0 + dy * t, z = z0 + dz * t;
    solid(x, y, z, n);
    H.push(x, y, z, n[0]!, n[1]!, n[2]!); map.set(key, at);
    return at;
  };
  let m = 0;
  const take = (at: number): void => { for (let q = 0; q < 3; q++) { P[m * 3 + q] = H[at + q]!; N[m * 3 + q] = H[at + 3 + q]!; } m++; };
  for (let k = 0; k < nz - 1; k++) {
    // hits[0] is this layer of points with the edges that lead on from it, hits[1] the next one.
    if (H.length > 6e5) { H.length = 0; hits[0]!.clear(); hits[1]!.clear(); }
    now.fill(-1);
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const c = k * layer + j * nx + i;
      const s0 = d[c]! > 0, s1 = d[c + 1]! > 0, s2 = d[c + nx]! > 0, s3 = d[c + nx + 1]! > 0, s4 = d[c + layer]! > 0, s5 = d[c + layer + 1]! > 0, s6 = d[c + layer + nx]! > 0, s7 = d[c + layer + nx + 1]! > 0;
      const sum = +s0 + +s1 + +s2 + +s3 + +s4 + +s5 + +s6 + +s7;
      if (sum === 0 || sum === 8) continue;
      m = 0;
      if (s0 !== s1) take(cross(0, i, j, k, 0)); if (s2 !== s3) take(cross(0, i, j + 1, k, 0)); if (s0 !== s2) take(cross(0, i, j, k, 1)); if (s1 !== s3) take(cross(0, i + 1, j, k, 1));
      if (s4 !== s5) take(cross(1, i, j, k + 1, 0)); if (s6 !== s7) take(cross(1, i, j + 1, k + 1, 0)); if (s4 !== s6) take(cross(1, i, j, k + 1, 1)); if (s5 !== s7) take(cross(1, i + 1, j, k + 1, 1));
      if (s0 !== s4) take(cross(0, i, j, k, 2)); if (s1 !== s5) take(cross(0, i + 1, j, k, 2)); if (s2 !== s6) take(cross(0, i, j + 1, k, 2)); if (s3 !== s7) take(cross(0, i + 1, j + 1, k, 2));
      let mx = 0, my = 0, mz = 0;
      for (let q = 0; q < m; q++) { mx += P[q * 3]!; my += P[q * 3 + 1]!; mz += P[q * 3 + 2]!; }
      mx /= m; my /= m; mz /= m;
      let a = LAZY, b = 0, e = 0, g = LAZY, h = 0, o = LAZY, r0 = 0, r1 = 0, r2 = 0;
      for (let q = 0; q < m; q++) { const u = N[q * 3]!, v = N[q * 3 + 1]!, w = N[q * 3 + 2]!, r = u * (P[q * 3]! - mx) + v * (P[q * 3 + 1]! - my) + w * (P[q * 3 + 2]! - mz); a += u * u; b += u * v; e += u * w; g += v * v; h += v * w; o += w * w; r0 += u * r; r1 += v * r; r2 += w * r; }
      const c0 = g * o - h * h, c1 = e * h - b * o, c2 = b * h - e * g, det = a * c0 + b * c1 + e * c2;
      let x = 0, y = 0, z = 0;
      if (Math.abs(det) > 1e-9) { x = (c0 * r0 + c1 * r1 + c2 * r2) / det; y = (c1 * r0 + (a * o - e * e) * r1 + (b * e - a * h) * r2) / det; z = (c2 * r0 + (b * e - a * h) * r1 + (a * g - b * b) * r2) / det; }
      // Out of its own cell a corner goes only a little way.
      const keep = (v: number, mid: number, at: number): number => Math.max(at - cell * 0.1, Math.min(at + cell * 1.1, mid + v));
      now[j * nx + i] = pos.length / 3;
      pos.push(keep(x, mx, box.x0 + i * cell), keep(y, my, box.y0 + j * cell), keep(z, mz, box.z0 + k * cell));
    }
    // Where the skin crosses an edge, the four cells round it are a face.
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const c = k * layer + j * nx + i, s = d[c]! > 0, q = j * nx + i, x1 = s !== d[c + 1]! > 0, y1 = s !== d[c + nx]! > 0, z1 = s !== d[c + layer]! > 0;
      if (!x1 && !y1 && !z1) continue;
      const put = (a: number, b: number, e: number, g: number, flip: boolean): void => {
        if (a < 0 || b < 0 || e < 0 || g < 0) return;
        const p = part((pos[a * 3]! + pos[e * 3]!) / 2, (pos[a * 3 + 1]! + pos[e * 3 + 1]!) / 2, (pos[a * 3 + 2]! + pos[e * 3 + 2]!) / 2);
        if (p < 0) return;
        if (flip) quads.push(a, g, e, b); else quads.push(a, b, e, g);
        parts.push(p);
      };
      if (x1 && j > 0 && k > 0) put(was[q - nx]!, was[q]!, now[q]!, now[q - nx]!, s);
      if (y1 && i > 0 && k > 0) put(was[q - 1]!, now[q - 1]!, now[q]!, was[q]!, s);
      if (z1 && i > 0 && j > 0) put(now[q - nx - 1]!, now[q - nx]!, now[q]!, now[q - 1]!, s);
    }
    [was, now] = [now, was];
    hits = [hits[1]!, hits[0]!]; hits[1]!.clear();
    if (k % 3 === 0) yield k / nz;
  }
  return { pos: Float32Array.from(pos), quads: Uint32Array.from(quads), part: Uint16Array.from(parts) };
}

/** One piece of skin with its own corners: what folds more sharply than `fold` gets an edge. */
/**
 * Rock breaks along planes, and beside a steep drop such a plane can cut a lump out of the air above it, or a bubble out of the stone behind it. What hangs
 * together with nothing and is closed all round is one or the other: gone, up to so many faces. Whatever has an open end was cut there and belongs to something.
 */
export function withoutLumps(s: Skin, most = 700): Skin {
  const { quads, part } = s, faces = part.length, up = new Uint32Array(s.pos.length / 3).map((_, i) => i), find = (a: number): number => { while (up[a] !== a) { up[a] = up[up[a]!]!; a = up[a]!; } return a; };
  for (let q = 0; q < faces; q++) for (let i = 1; i < 4; i++) { const a = find(quads[q * 4]!), b = find(quads[q * 4 + i]!); if (a !== b) up[b] = a; }
  const size = new Map<number, number>(); for (let q = 0; q < faces; q++) { const r = find(quads[q * 4]!); size.set(r, (size.get(r) ?? 0) + 1); }
  const small = new Set([...size].filter(([, n]) => n <= most).map(([r]) => r)); if (!small.size) return s;
  const edges = new Map<string, number>(), open = new Set<number>();
  for (let q = 0; q < faces; q++) { if (!small.has(find(quads[q * 4]!))) continue; for (let i = 0; i < 4; i++) { const a = quads[q * 4 + i]!, b = quads[q * 4 + ((i + 1) & 3)]!; if (a === b) continue; const k = a < b ? `${a},${b}` : `${b},${a}`; edges.set(k, (edges.get(k) ?? 0) + 1); } }
  for (const [k, n] of edges) if (n % 2) open.add(find(Number(k.slice(0, k.indexOf(',')))));
  const keep: number[] = []; for (let q = 0; q < faces; q++) { const r = find(quads[q * 4]!); if (!small.has(r) || open.has(r)) keep.push(q); }
  if (keep.length === faces) return s;
  const Q = quads.slice(0, keep.length * 4), P = part.slice(0, keep.length); keep.forEach((q, n) => { for (let i = 0; i < 4; i++) Q[n * 4 + i] = quads[q * 4 + i]!; P[n] = part[q]!; });
  return { ...s, quads: Q, part: P };
}

export interface Piece3 { pos: number[]; nor: number[]; idx: number[] }
export function* piecesOf(s: Skin, count: number, fold = 32): Steps<Piece3[]> {
  const { pos, quads, part } = s, faces = part.length, cos = Math.cos((fold * Math.PI) / 180), fn = new Float32Array(faces * 3), verts = pos.length / 3;
  const start = new Uint32Array(verts + 1);
  for (let q = 0; q < faces; q++) {
    const a = quads[q * 4]! * 3, b = quads[q * 4 + 1]! * 3, c = quads[q * 4 + 2]! * 3, e = quads[q * 4 + 3]! * 3;
    const ux = pos[c]! - pos[a]!, uy = pos[c + 1]! - pos[a + 1]!, uz = pos[c + 2]! - pos[a + 2]!, vx = pos[e]! - pos[b]!, vy = pos[e + 1]! - pos[b + 1]!, vz = pos[e + 2]! - pos[b + 2]!;
    // As long as the face is large: large planes say how a corner is lit.
    fn[q * 3] = uy * vz - uz * vy; fn[q * 3 + 1] = uz * vx - ux * vz; fn[q * 3 + 2] = ux * vy - uy * vx;
    for (let i = 0; i < 4; i++) start[quads[q * 4 + i]! + 1]!++;
  }
  for (let i = 0; i < verts; i++) start[i + 1]! += start[i]!;
  const fill = start.slice(0, verts), meets = new Uint32Array(faces * 4);
  for (let q = 0; q < faces; q++) for (let i = 0; i < 4; i++) meets[fill[quads[q * 4 + i]!]!++] = q;
  yield 0.2;
  const out: Piece3[] = Array.from({ length: count }, () => ({ pos: [], nor: [], idx: [] })), made: { p: number; v: number; n: readonly [number, number, number] }[][] = new Array(verts);
  const corner = (q: number, v: number): number => {
    const p = part[q]!, l0 = Math.hypot(fn[q * 3]!, fn[q * 3 + 1]!, fn[q * 3 + 2]!) || 1, fx = fn[q * 3]! / l0, fy = fn[q * 3 + 1]! / l0, fz = fn[q * 3 + 2]! / l0;
    let x = 0, y = 0, z = 0;
    for (let i = start[v]!, e = start[v + 1]!; i < e; i++) { const m = meets[i]! * 3, l = Math.hypot(fn[m]!, fn[m + 1]!, fn[m + 2]!) || 1; if ((fn[m]! * fx + fn[m + 1]! * fy + fn[m + 2]! * fz) / l < cos) continue; x += fn[m]!; y += fn[m + 1]!; z += fn[m + 2]!; }
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const list = (made[v] ??= []);
    for (const o of list) if (o.p === p && o.n[0] * x + o.n[1] * y + o.n[2] * z > 0.997) return o.v;
    const w = out[p]!, at = w.pos.length / 3;
    w.pos.push(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!); w.nor.push(x, y, z); list.push({ p, v: at, n: [x, y, z] });
    return at;
  };
  for (let q = 0; q < faces; q++) {
    const v0 = quads[q * 4]!, v1 = quads[q * 4 + 1]!, v2 = quads[q * 4 + 2]!, v3 = quads[q * 4 + 3]!, a = corner(q, v0), b = corner(q, v1), c = corner(q, v2), e = corner(q, v3), w = out[part[q]!]!;
    // Split along the shorter way across.
    const across = (i: number, j: number): number => (pos[i * 3]! - pos[j * 3]!) ** 2 + (pos[i * 3 + 1]! - pos[j * 3 + 1]!) ** 2 + (pos[i * 3 + 2]! - pos[j * 3 + 2]!) ** 2;
    if (across(v0, v2) <= across(v1, v3)) w.idx.push(a, b, c, a, c, e); else w.idx.push(a, b, e, b, c, e);
    if (q % 9000 === 8999) yield 0.2 + 0.8 * (q / faces);
  }
  return out;
}
