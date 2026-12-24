import type { Poly, Ring, V3 } from './poly.ts';

/**
 * Nothing that has been outdoors for a year has a sharp edge. Whatever is built for the eye close by
 * goes through here: blocks lose their corners, what was meant to be round gets as many sides as its
 * size asks for, profiles bend instead of breaking. Seen from afar none of it would show, so far
 * models are built as they were; `finely` says which of the two is being made. A body has more parts than
 * a house and moves in every one of them: it gets rounder limbs, and nothing for what no eye will find.
 */
export type Finish = 'plain' | 'near' | 'body';
let finish: Finish = 'plain';
export const isFine = (): boolean => finish !== 'plain', onBody = (): boolean => finish === 'body';
export function finely<T>(how: Finish, make: () => T): T { const was = finish; finish = how; try { return make(); } finally { finish = was; } }

/** So many sides that the flats stay a few millimetres off the true curve. A pole needs seven, a barrel fourteen, a tower twenty. */
export function sides(n: number, r: number): number {
  if (!isFine() || n < 5 || r < 0.03) return n;
  // What is thin gets a few more, however few it had: nobody counts the sides of a stake.
  const off = 0.004 + 0.012 * r, most = finish === 'body' ? Math.min(14, Math.ceil(n * 1.5)) : r < 0.3 ? Math.round(n * 1.4) : r > 2 ? 30 : 22;
  return Math.max(n, Math.min(most, Math.round(Math.PI / Math.acos(1 - Math.min(1, off / r)))));
}

/** A ring of more sides is wider between its corners. Drawn in by this much it holds as much as the old one, and what was laid on its flats still lies on them. */
export const drawnIn = (n0: number, n: number): number => (n === n0 ? 1 : Math.sqrt((n0 * Math.sin((2 * Math.PI) / n0)) / (n * Math.sin((2 * Math.PI) / n))));

/** The outline of a shield or a lid with its soft corners drawn out. `from`: which of the old sides each new one was. */
export function roundOutline(line: readonly (readonly [number, number])[]): { line: [number, number][]; from: number[] } {
  const n = line.length, at = (i: number): readonly [number, number] => line[(i + n) % n]!, bend = (i: number): number => { const [a, b, c] = [at(i - 1), at(i), at(i + 1)], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)); }, soft = line.map((_, i) => { const b = bend(i); return b > 0.12 && b < 0.9; });
  const out: [number, number][] = [], from: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = soft[i]!, e = soft[(i + 1) % n]!;
    out.push([a[0], a[1]]); from.push(i);
    if (!s && !e || l < 0.05) continue;
    // Out along the tangents at both ends; a hard corner has none but the side itself.
    const tan = (p: readonly [number, number], q: readonly [number, number]): [number, number] => { const k = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / k, (q[1] - p[1]) / k]; }, ta = s ? tan(at(i - 1), b) : tan(a, b), tb = e ? tan(a, at(i + 2)) : tan(a, b);
    out.push([(a[0] + b[0]) / 2 + ((ta[0] - tb[0]) * l) / 8, (a[1] + b[1]) / 2 + ((ta[1] - tb[1]) * l) / 8]); from.push(i);
  }
  return { line: out, from };
}

// ── Blocks ──
/** How much of an edge is worn away, by the thinnest side of the block. Boards of less than three centimetres keep theirs. */
export const wear = (least: number): number => (least < (finish === 'body' ? 0.06 : 0.035) ? 0 : Math.min(0.06, 0.007 + 0.085 * least, 0.28 * least));

/** Three points at every corner, one on each face: number = axis * 8 + which corner. */
const BOX = ((): { f: number[]; h: number[]; side: number[] } => {
  const f: number[] = [], h: number[] = [], side: number[] = [], of = (axis: number, c: number): number => axis * 8 + c, at = (i: number): V3 => { const a = i >> 3, c = i & 7, s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]; return [s[0]! * (a === 0 ? 1 : 0.8), s[1]! * (a === 1 ? 1 : 0.8), s[2]! * (a === 2 ? 1 : 0.8)]; };
  // Face of the plain block: +x 0, -z 1, -x 2, +z 3, underside 4, top 5.
  const plain = (axis: number, up: boolean): number => (axis === 0 ? (up ? 0 : 2) : axis === 2 ? (up ? 3 : 1) : up ? 5 : 4);
  let n = 0;
  const face = (ids: number[], group: number): void => {
    const p = ids.map(at), u = p[1]!.map((x, i) => x - p[0]![i]!), v = p[2]!.map((x, i) => x - p[0]![i]!), out = (u[1]! * v[2]! - u[2]! * v[1]!) * p[0]![0] + (u[2]! * v[0]! - u[0]! * v[2]!) * p[0]![1] + (u[0]! * v[1]! - u[1]! * v[0]!) * p[0]![2];
    const q = out < 0 ? [...ids].reverse() : ids;
    for (let i = 1; i + 1 < q.length; i++) { f.push(q[0]!, q[i]!, q[i + 1]!); h.push(n); side.push(group); }
    n++;
  };
  for (const a of [0, 1, 2]) for (const up of [false, true]) { const [b, c] = [1 << ((a + 1) % 3), 1 << ((a + 2) % 3)], s = up ? 1 << a : 0; face([of(a, s), of(a, s | b), of(a, s | b | c), of(a, s | c)], plain(a, up)); }
  // Along the edges. Those of the top belong to the top, the upright ones and those below to their side.
  for (const c of [0, 1, 2]) { const a = (c + 1) % 3, b = (c + 2) % 3; for (const s of [0, 1, 2, 3]) { const k = (s & 1 ? 1 << a : 0) | (s & 2 ? 1 << b : 0), e = k | (1 << c), y = a === 1 ? s & 1 : b === 1 ? s & 2 : 0, main = y ? 1 : a === 1 ? b : b === 1 ? a : a; face([of(a, k), of(b, k), of(b, e), of(a, e)], plain(main, (k & (1 << main)) !== 0)); } }
  for (let k = 0; k < 8; k++) face([of(0, k), of(1, k), of(2, k)], k & 2 ? 5 : plain(0, (k & 1) !== 0));
  return { f, h, side };
})();

/** A block all of whose edges are worn: as many points as a plain one has corners of faces, so it costs next to nothing more. `banded`: groups numbered as if it had three rows of facets. */
export function wornBlock(w: number, h: number, d: number, b: number, o: { tx: number; tz: number; y0: number; sx: number; sz: number }, banded: boolean): Poly {
  const p: number[] = [];
  for (let i = 0; i < 24; i++) {
    const axis = i >> 3, c = i & 7, up = (c & 2) !== 0, y = axis === 1 ? (up ? h : 0) : up ? h - b : b, t = y / h, X = (w / 2) * (1 + (o.tx - 1) * t), Z = (d / 2) * (1 + (o.tz - 1) * t);
    p.push(o.sx * t + (c & 1 ? 1 : -1) * (axis === 0 ? X : Math.max(0, X - b)), o.y0 + y, o.sz * t + (c & 4 ? 1 : -1) * (axis === 2 ? Z : Math.max(0, Z - b)));
  }
  return { p, f: BOX.f.slice(), h: BOX.h.slice(), g: banded ? BOX.side.map((s) => (s > 3 ? s + 8 : s + 4)) : BOX.side.slice(), crease: 75 };
}

/** Face of the plain block: +x 0, -z 1, -x 2, +z 3, underside 4, top 5. */
const FACE = [[2, 0], [4, 5], [1, 3]] as const;
/** For boards and rails: only the edges along it are worn. Nobody sees the corners of its ends. */
export function wornBar(w: number, h: number, d: number, c: number, y0: number, banded: boolean): Poly {
  const size = [w, h, d], L = w >= h && w >= d ? 0 : h >= d ? 1 : 2, a = (L + 1) % 3, b = (L + 2) % 3, A = size[a]! / 2, B = size[b]! / 2, H = size[L]! / 2;
  const ring = [[A, c - B], [A, B - c], [A - c, B], [c - A, B], [-A, B - c], [-A, c - B], [c - A, -B], [A - c, -B]] as const, p: number[] = [], f: number[] = [], g: number[] = [], h2: number[] = [];
  for (const e of [-H, H]) for (const [u, v] of ring) { const q: [number, number, number] = [0, 0, 0]; q[L] = e; q[a] = u; q[b] = v; p.push(q[0], q[1] + y0 + h / 2, q[2]); }
  const flat = [FACE[a]![1], FACE[b]![1], FACE[a]![0], FACE[b]![0]], put = (n: number, face: number, ...t: number[]): void => { f.push(...t); for (let i = 0; i < t.length; i += 3) { h2.push(n); g.push(banded ? (face > 3 ? face + 8 : face + 4) : face); } };
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, one = flat[i >> 1]!, two = flat[((i >> 1) + 1) % 4]!; put(i, i % 2 === 0 ? one : one === 5 || two === 5 ? 5 : one === 4 ? two : one, i, j, j + 8, i, j + 8, i + 8); }
  for (let i = 1; i < 7; i++) { put(8, FACE[L]![0], 0, i + 1, i); put(9, FACE[L]![1], 8, 8 + i, 9 + i); }
  return { p, f, g, h: h2, crease: 75 };
}

// ── Profiles ──
type Full = { y: number; rx: number; rz: number; x: number; z: number; sq: number; tz: number; tx: number; open?: number };
const KEYS = ['y', 'rx', 'rz', 'x', 'z', 'sq', 'tz', 'tx'] as const;
const full = (k: Ring): Full => ({ y: k.y, rx: k.rx ?? k.r ?? 0, rz: k.rz ?? k.r ?? 0, x: k.x ?? 0, z: k.z ?? 0, sq: k.sq ?? 0, tz: k.tz ?? 0, tx: k.tx ?? 0, ...(k.open === undefined ? {} : { open: k.open }) });
const mix = (a: Full, b: Full, t: number): Full => { const o = {} as Full; for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; if (a.open !== undefined && b.open !== undefined) o.open = a.open + (b.open - a.open) * t; return o; };
/** Where the profile runs, seen from four sides. */
const rims = (k: Full): V3[] => [[k.x, k.y + k.rz * k.tz, k.z + k.rz], [k.x + k.rx, k.y + k.rx * k.tx, k.z], [k.x, k.y - k.rz * k.tz, k.z - k.rz], [k.x - k.rx, k.y - k.rx * k.tx, k.z]];
const away = (a: Full, b: Full): V3[] => { const p = rims(a), q = rims(b); return p.map((v, i): V3 => [q[i]![0] - v[0], q[i]![1] - v[1], q[i]![2] - v[2]]); };
const long = (v: V3): number => Math.hypot(v[0], v[1], v[2]);
const run = (a: Full, b: Full): number => Math.max(...away(a, b).map(long));
/** The sharpest turn of the profile where two bands meet, in degrees. */
function turn(a: Full, b: Full, c: Full): number {
  const u = away(a, b), v = away(b, c); let most = 0;
  for (let i = 0; i < 4; i++) { const l = long(u[i]!) * long(v[i]!); if (l > 1e-9) most = Math.max(most, Math.acos(Math.max(-1, Math.min(1, (u[i]![0] * v[i]![0] + u[i]![1] * v[i]![1] + u[i]![2] * v[i]![2]) / l)))); }
  return (most * 180) / Math.PI;
}

/** More of a corner than this is an edge somebody has made; less than that is a curve drawn with too few lines. */
const EDGE = 60, BOW = 42, FLAT = 9;
/** The same stack of rings with its curves drawn out and its edges broken. `band` says which band of the old ones each new one lies in; -1 the underside, -2 the top. */
export function roundRings(src: readonly Ring[], bot: boolean, top: boolean): { rings: Ring[]; band: number[] } {
  const R = src.map(full), size = Math.max(...R.map((k) => Math.max(k.rx, k.rz)));
  const body = finish === 'body';
  if (size < 0.045 || (src.some((k) => k.open !== undefined) && src.some((k) => k.open === undefined))) return { rings: [...src], band: R.slice(1).map((_, i) => i) };
  const knots: { k: Full; soft: boolean }[] = [], band: number[] = [], worn = (k: Full, ...runs: number[]): number => (size < 0.13 || body ? 0 : Math.min(0.04, 0.2 * Math.max(k.rx, k.rz), ...runs.map((l) => l * 0.3)));
  R.forEach((k, j) => {
    const a = R[j - 1], c = R[j + 1];
    if (a) band.push(j - 1);
    if (a && c) {
      const t = turn(a, k, c), la = run(a, k), lc = run(k, c), b = t >= EDGE ? worn(k, la, lc) : 0;
      if (b < 0.006) { knots.push({ k, soft: t > FLAT && t < BOW }); return; }
      knots.push({ k: mix(a, k, 1 - b / la), soft: false }, { k: mix(k, c, b / lc), soft: false }); band.push(j - 1);
      return;
    }
    const o = a ?? c, b = o && Math.min(k.rx, k.rz) > 0.03 && (a ? top : bot) ? worn(k, run(o, k)) : 0;
    // A cone runs out into its rim: there is an edge only where the wall comes up steeply.
    const steep = o ? turn(o, k, { ...k, rx: 0, rz: 0, tx: 0, tz: 0, y: k.y }) : 0;
    if (b < 0.006 || steep < EDGE) { knots.push({ k, soft: false }); return; }
    const inner = { ...k, rx: k.rx - b, rz: k.rz - b }, along = { k: mix(o!, k, 1 - b / run(o!, k)), soft: false };
    if (a) { knots.push(along, { k: inner, soft: false }); band.push(-2); } else { knots.push({ k: inner, soft: false }, along); band.push(-1); }
  });
  const rings: Ring[] = [knots[0]!.k], out: number[] = [];
  for (let j = 0; j + 1 < knots.length; j++) {
    const A = knots[j]!, B = knots[j + 1]!, l = run(A.k, B.k);
    // What people wear is cut to fit what is under it: only what stands open, a hood or a collar, is drawn out on them.
    if ((A.soft || B.soft) && l > (body ? (A.k.open === undefined ? Infinity : 0.05) : Math.max(0.07, size * 0.22))) {
      const P = knots[j - 1]?.k, N = knots[j + 2]?.k, lp = P ? run(P, A.k) : 1, ln = N ? run(B.k, N) : 1, n = l > size * 1.1 && size > 0.12 && !body ? 3 : 2;
      for (let i = 1; i < n; i++) {
        const t = i / n, q = {} as Full, h1 = t * t * (3 - 2 * t), h2 = t * (1 - t) * (1 - t), h3 = t * t * (t - 1);
        for (const k of KEYS) {
          const s = (B.k[k] - A.k[k]) / l, before = P ? (A.k[k] - P[k]) / lp : s, after = N ? (N[k] - B.k[k]) / ln : s;
          // Never past the points it was given: a waist stays a waist, a rim stays where it was.
          const slope = (x: number, y: number): number => (x * y <= 0 ? 0 : (2 * x * y) / (x + y)), da = A.soft ? slope(before, s) : s, db = B.soft ? slope(s, after) : s;
          q[k] = A.k[k] + (B.k[k] - A.k[k]) * h1 + da * l * h2 + db * l * h3;
        }
        if (A.k.open !== undefined && B.k.open !== undefined) q.open = A.k.open + (B.k.open - A.k.open) * t;
        rings.push(q); out.push(band[j]!);
      }
    }
    rings.push(B.k); out.push(band[j]!);
  }
  return { rings, band: out };
}

/** A bent path drawn out: branches, horns and handles run through their points in a curve. `from` says between which of the old points each new piece lies. */
export function roundPath(path: readonly V3[], radii: readonly number[]): { path: V3[]; radii: number[]; from: number[] } {
  const m = path.length, r = (i: number): number => radii[i] ?? radii[radii.length - 1]!, out: V3[] = [path[0]!], rad = [r(0)], from: number[] = [], most = Math.max(...radii);
  const gap = (a: V3, b: V3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const bent = (i: number): boolean => { if (i < 1 || i > m - 2) return false; const a = path[i - 1]!, b = path[i]!, c = path[i + 1]!, l = gap(a, b) * gap(b, c); if (l < 1e-9) return false; const k = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) + (b[2] - a[2]) * (c[2] - b[2])) / l; return k < 0.97 && k > 0.3; };
  for (let i = 0; i + 1 < m; i++) {
    const a = path[i]!, b = path[i + 1]!, l = gap(a, b);
    if (most > (finish === 'body' ? 0.06 : 0.045) && l > Math.max(0.16, most * 1.8) && (bent(i) || bent(i + 1))) {
      const p = path[i - 1], n = path[i + 2], tan = (e: 0 | 1 | 2, end: boolean): number => { const s = (b[e] - a[e]) / l, q = end ? (bent(i + 1) && n ? (n[e] - b[e]) / gap(b, n) : s) : bent(i) && p ? (a[e] - p[e]) / gap(p, a) : s; return (s + q) / 2; };
      const at = (e: 0 | 1 | 2): number => (a[e] + b[e]) / 2 + ((tan(e, false) - tan(e, true)) * l) / 8;
      out.push([at(0), at(1), at(2)]); rad.push((r(i) + r(i + 1)) / 2); from.push(i);
    }
    out.push(b); rad.push(r(i + 1)); from.push(i);
  }
  return { path: out, radii: rad, from };
}

// ── Stone ──
const balls: { v: Float64Array; f: number[] }[] = [];
/** A ball of triangles, halved `detail` times. */
export function ball(detail: number): { v: Float64Array; f: number[] } {
  if (balls[detail]) return balls[detail]!;
  const t = (1 + Math.sqrt(5)) / 2, unit = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
  const verts: V3[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map((v) => unit(...v));
  let faces = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let d = 0; d < detail; d++) {
    const mids = new Map<number, number>(), next: number[] = [], mid = (a: number, b: number): number => { const key = a < b ? a * 65536 + b : b * 65536 + a; let i = mids.get(key); if (i === undefined) { const p = verts[a]!, q = verts[b]!; i = verts.push(unit(p[0] + q[0], p[1] + q[1], p[2] + q[2])) - 1; mids.set(key, i); } return i; };
    for (let i = 0; i < faces.length; i += 3) { const a = faces[i]!, b = faces[i + 1]!, c = faces[i + 2]!, x = mid(a, b), y = mid(b, c), z = mid(c, a); next.push(a, x, z, b, y, x, c, z, y, x, y, z); }
    faces = next;
  }
  return (balls[detail] = { v: Float64Array.from(verts.flat()), f: faces });
}

/** The skin of a cube, each side cut at `cuts` (-1..1): what lies flat keeps broad faces, and the points gather where it bends. */
export function crate(cuts: readonly number[]): { v: Float64Array; f: number[] } {
  const n = cuts.length, v: number[] = [], f: number[] = [], known = new Map<string, number>(), id = (p: V3): number => { const key = p.join(); let i = known.get(key); if (i === undefined) { i = v.length / 3; v.push(...p); known.set(key, i); } return i; };
  for (const a of [0, 1, 2]) for (const s of [-1, 1]) for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < n; j++) {
    const at = (x: number, y: number): number => { const p: [number, number, number] = [0, 0, 0]; p[a] = s; p[(a + 1) % 3] = cuts[x]!; p[(a + 2) % 3] = cuts[y]!; return id(p); }, q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    if (s < 0) q.reverse();
    // The short way across, or a corner would be cut off.
    if ((i < (n - 1) / 2) === (j < (n - 1) / 2)) f.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!); else f.push(q[1]!, q[2]!, q[3]!, q[1]!, q[3]!, q[0]!);
  }
  return { v: Float64Array.from(v), f };
}

/** A plane something was cut along: where it looks and how far from the middle it passes. */
export interface Cut { n: V3; d: number }
/**
 * What frost and rain leave of a block: broad faces where it was cut, and no edge between them that
 * would hurt. `rough` bends the faces a little, so that none of them is as flat as a table.
 */
export function weathered(skin: { v: Float64Array; f: number[] }, cuts: readonly Cut[], ball: number, rough: number, rnd: () => number): Poly {
  const { v, f } = skin, p = new Array<number>(v.length), w = [0, 1, 2].map((i) => { const k = 2.1 + i * 1.3; return [(rnd() - 0.5) * k * 2, (rnd() - 0.5) * k * 2, (rnd() - 0.5) * k * 2, rnd() * 6.28] as const; });
  for (let i = 0; i < v.length; i += 3) {
    const l = Math.hypot(v[i]!, v[i + 1]!, v[i + 2]!), x = v[i]! / l, y = v[i + 1]! / l, z = v[i + 2]! / l, bulge = 1 + rough * (Math.sin(x * w[0]![0] + y * w[0]![1] + z * w[0]![2] + w[0]![3]) + 0.8 * Math.sin(x * w[1]![0] + y * w[1]![1] + z * w[1]![2] + w[1]![3]) + 0.5 * Math.sin(x * w[2]![0] + y * w[2]![1] + z * w[2]![2] + w[2]![3]));
    // The eighth root of a sum of eighth powers: the smallest of all distances, except where two are nearly alike.
    let sum = ball > 0 ? 1 / ball ** 8 : 0;
    for (const c of cuts) { const q = (x * c.n[0] + y * c.n[1] + z * c.n[2]) / c.d; if (q > 0.2) { const a = q * q, b = a * a; sum += b * b; } }
    const r = bulge / Math.sqrt(Math.sqrt(Math.sqrt(sum)));
    p[i] = x * r; p[i + 1] = y * r; p[i + 2] = z * r;
  }
  return { p, f: f.slice(), g: Array.from({ length: f.length / 3 }, (_, i) => i), crease: 80 };
}
