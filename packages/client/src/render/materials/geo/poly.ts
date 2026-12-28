import { GROWS } from '../way.ts';
import { ball, drawnIn, isFine, onBody, roundOutline, roundPath, roundRings, sides, weathered, wear, wornBar, wornBlock, type Cut } from './round.ts';

/**
 * Tiny polygon kit. A Poly is a face-group soup: `g` says which triangles form one facet, so a
 * facet gets one normal and one colour however it is triangulated. Everything returns new
 * Polys; shapes are built once and cached, so clarity beats speed here.
 */
export type V3 = readonly [number, number, number];
export interface Poly {
  p: number[]; f: number[];
  /** What paint knows a facet by. */
  g: number[];
  /** Which facet a triangle belongs to, where one of `g` has been drawn out into several that do not lie in one plane. */
  h?: number[];
  /** Degrees between facets that still count as one round surface. */
  crease?: number;
  /** The same per triangle, where shapes of different kinds have been joined and nobody has said otherwise for all of them. */
  k?: number[];
  /** Foliage cards: u, v and card number per vertex. */
  uv?: number[];
  /** What is laid in courses: where the whole of it looks. Without it every facet lies by itself, and the courses of a bent roof do not meet. */
  lie?: V3;
  /** What it was before it was turned, bent and joined to others; only while `making.on`. */
  made?: Made[];
}
/**
 * A block, a post, a stone, as it was meant. Whoever puts models together out of carved parts (kit/modelled) lays one where it lay: `at` leads from
 * its own space, in the middle of it, to where it has ended up, and `from`..`to` are the triangles it has become.
 */
export interface Made {
  as: 'block' | 'loft' | 'tube' | 'rock' | 'prism' | 'cask' | 'shell' | 'told' | 'gone'; size: V3; from: number; to: number; at: (x: number, y: number, z: number) => V3;
  rings?: readonly Ring[]; n?: number; /** Where its first corner is. */ phase?: number; cut?: boolean; line?: readonly V3[]; thick?: readonly number[]; flat?: number; /** Of a prism: its outline, y and z, pushed along x. */ outline?: readonly (readonly [number, number])[]; /** What somebody was told (carpentry.ts). */ told?: number; /** Of what is left of a round wall: radius, thickness, how far it draws in per metre; from where to where; how high it still stands there. */ wall?: { r: number; thick: number; lean: number; y0: number; from: number; to: number; top: (a: number) => number };
}
export const making = { on: false };
const same = (x: number, y: number, z: number): V3 => [x, y, z];
/** Say what a shape is. Costs nothing unless somebody asks. */
export function known(a: Poly, m: Omit<Made, 'from' | 'to' | 'at'> & { at?: Made['at'] }): Poly { if (making.on) a.made = [{ ...m, at: m.at ?? same, from: 0, to: a.f.length / 3 }]; return a; }
const carried = (a: Poly, o: Poly, fn: Made['at']): Poly => { if (a.made) o.made = a.made.map((m) => ({ ...m, at: (x, y, z) => { const v = m.at(x, y, z); return fn(v[0], v[1], v[2]); } })); return o; };
/** The same skin over other points. */
const like = (a: Poly, p: number[], f = a.f.slice()): Poly => { const o: Poly = { p, f, g: a.g.slice(), crease: a.crease, uv: a.uv }; if (a.h) o.h = a.h.slice(); if (a.k) o.k = a.k.slice(); if (a.lie) o.lie = a.lie; return o; };

export interface Xform { p?: V3; /** Euler XYZ radians. */ r?: V3; s?: number | V3 }

export function rotate(v: V3, r: V3): [number, number, number] {
  let [x, y, z] = v;
  let c = Math.cos(r[0]), s = Math.sin(r[0]);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(r[1]); s = Math.sin(r[1]);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(r[2]); s = Math.sin(r[2]);
  [x, y] = [x * c - y * s, x * s + y * c];
  return [x, y, z];
}

const NONE: V3 = [0, 0, 0];
/** The same turn as nine numbers, row by row, for whoever turns many points. */
export function turning(r: V3): number[] { const x = rotate([1, 0, 0], r), y = rotate([0, 1, 0], r), z = rotate([0, 0, 1], r); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; }

/** Scale, then rotate about X, Y, Z in that order, then translate. Mirroring scales flip winding. */
export function xf(a: Poly, t: Xform): Poly {
  const s: V3 = typeof t.s === 'number' ? [t.s, t.s, t.s] : t.s ?? [1, 1, 1];
  const r = t.r ?? NONE, q = t.p ?? NONE, m = r === NONE ? null : turning(r), p = new Array<number>(a.p.length);
  for (let i = 0; i < p.length; i += 3) {
    const x = a.p[i]! * s[0], y = a.p[i + 1]! * s[1], z = a.p[i + 2]! * s[2];
    if (m) { p[i] = m[0]! * x + m[1]! * y + m[2]! * z + q[0]; p[i + 1] = m[3]! * x + m[4]! * y + m[5]! * z + q[1]; p[i + 2] = m[6]! * x + m[7]! * y + m[8]! * z + q[2]; } else { p[i] = x + q[0]; p[i + 1] = y + q[1]; p[i + 2] = z + q[2]; }
  }
  const f = a.f.slice();
  if (s[0] * s[1] * s[2] < 0) for (let i = 0; i < f.length; i += 3) { const k = f[i + 1]!; f[i + 1] = f[i + 2]!; f[i + 2] = k; }
  const o = like(a, p, f);
  if (a.lie) o.lie = norm(rotate([a.lie[0] * Math.sign(s[0]), a.lie[1] * Math.sign(s[1]), a.lie[2] * Math.sign(s[2])], r));
  return a.made ? carried(a, o, (x, y, z) => { x *= s[0]; y *= s[1]; z *= s[2]; return m ? [m[0]! * x + m[1]! * y + m[2]! * z + q[0], m[3]! * x + m[4]! * y + m[5]! * z + q[1], m[6]! * x + m[7]! * y + m[8]! * z + q[2]] : [x + q[0], y + q[1], z + q[2]]; }) : o;
}

export const mirrorX = (a: Poly): Poly => xf(a, { s: [-1, 1, 1] });

export function warp(a: Poly, fn: (x: number, y: number, z: number) => V3): Poly {
  const p: number[] = [];
  for (let i = 0; i < a.p.length; i += 3) p.push(...fn(a.p[i]!, a.p[i + 1]!, a.p[i + 2]!));
  return carried(a, like(a, p), fn);
}

/** Cards join cards; what is not a card may not be among them. */
export function join(...list: Poly[]): Poly {
  const out: Poly = { p: [], f: [], g: [] }, drawn = list.some((a) => a.h), first = list[0]?.crease, mixed = list.some((a) => a.k || a.crease !== first);
  if (list[0]?.uv) out.uv = list.flatMap((a) => a.uv ?? []);
  if (drawn) out.h = [];
  if (list[0]?.lie && list.every((a) => a.lie && Math.hypot(a.lie[0] - list[0]!.lie![0], a.lie[1] - list[0]!.lie![1], a.lie[2] - list[0]!.lie![2]) < 0.05)) out.lie = list[0].lie;
  if (mixed) out.k = []; else if (first !== undefined) out.crease = first;
  let base = 0, gBase = 0, hBase = 0;
  if (making.on) { let n = 0; out.made = []; for (const a of list) { for (const m of a.made ?? []) out.made.push({ ...m, from: m.from + n, to: m.to + n }); n += a.f.length / 3; } }
  for (const a of list) {
    for (const v of a.p) out.p.push(v);
    for (const i of a.f) out.f.push(i + base);
    let gm = -1, hm = -1;
    for (const g of a.g) { out.g.push(g + gBase); if (g > gm) gm = g; }
    if (drawn) for (const h of a.h ?? a.g) { out.h!.push(h + hBase); if (h > hm) hm = h; }
    // Fifty degrees is what a shape gets that says nothing.
    if (mixed) for (let i = 0; i < a.g.length; i++) out.k!.push(a.k?.[i] ?? a.crease ?? 50);
    base += a.p.length / 3;
    gBase += gm + 1; hBase += hm + 1;
  }
  return out;
}

/** One cross-section of a loft, perpendicular to +Y. */
export interface Ring {
  y: number;
  /** Half extents. `r` sets both. */
  r?: number; rx?: number; rz?: number;
  x?: number; z?: number;
  /** 0 = ellipse … 1 = box. */
  sq?: number;
  /** Tips the ring: extra height per unit of z (front) and x. Gives slanted collars, brims, soles. */
  tz?: number; tx?: number;
  /** Open shells only: half-angle of the front opening at this ring (hoods that close at the top). */
  open?: number;
}

export interface LoftOpts {
  n?: number;
  /** Rotates the section; default puts a flat side forward. */
  phase?: number;
  capTop?: boolean; capBot?: boolean;
  /** Partial sweep [from, to] in radians, 0 = +z, for open shells (capes, collars). Double-sided. */
  arc?: readonly [number, number];
  /** Thickness for open shells. */
  thick?: number;
  /** Cut, not turned: a crystal, a post of six sides. It keeps the corners it was given. */
  cut?: boolean;
  /** Straight from ring to ring, only rounder: poles and stakes, of which there are hundreds. */
  straight?: boolean;
}

export const superR = (a: number, sq: number): number => {
  if (sq <= 0) return 1;
  const p = 2 + sq * sq * 10;
  return Math.pow(Math.pow(Math.abs(Math.cos(a)), p) + Math.pow(Math.abs(Math.sin(a)), p), -1 / p);
};

/** Section angle 0 = +z (front), increasing toward +x. */
function sectionPoint(k: Ring, a: number, inset = 0): V3 {
  const m = superR(a, k.sq ?? 0);
  const rx = Math.max(0, (k.rx ?? k.r ?? 0) - inset), rz = Math.max(0, (k.rz ?? k.r ?? 0) - inset);
  const dx = Math.sin(a) * m * rx, dz = Math.cos(a) * m * rz;
  return [(k.x ?? 0) + dx, k.y + dz * (k.tz ?? 0) + dx * (k.tx ?? 0), (k.z ?? 0) + dz];
}

const ROUND = 78;

/** The workhorse: skin a stack of rings (bottom to top). Every limb, helm, robe and rock starts here. */
export function loft(rings: readonly Ring[], o: LoftOpts = {}): Poly {
  const n0 = o.n ?? 8, soft = n0 >= 5 && rings.every((k) => (k.sq ?? 0) < 0.6);
  if (o.arc) return openLoft(rings, n0, o.arc, o.thick ?? 0.02);
  const phase0 = o.phase ?? Math.PI / n0, bot = o.capBot !== false, top = o.capTop !== false, R0 = rings.length;
  let n = n0, phase = phase0, stack = rings, band: number[] | null = null;
  if (isFine() && n0 >= 5 && !o.cut) {
    const size = Math.max(...rings.map((k) => Math.max(k.rx ?? k.r ?? 0, k.rz ?? k.r ?? 0))), want = sides(n0, size);
    // What is nearly a box has its points at the corners: they may be divided, never moved.
    n = rings.some((k) => (k.sq ?? 0) > 0.15) ? n0 * Math.max(1, Math.round(want / n0)) : want;
    if (n !== n0 && o.phase === undefined && n % n0 !== 0) phase = Math.PI / n;
    const r = o.straight ? { rings: [...rings], band: rings.slice(1).map((_, i) => i) } : roundRings(rings, bot, top);
    if (r.rings.length !== R0 || n !== n0) { stack = r.rings; band = r.band; }
  }
  // Meant to be round, whatever the number of sides: only what is as good as a corner stays one.
  const out: Poly = { p: [], f: [], g: [], ...(soft ? { crease: ROUND } : {}) }, under = (R0 - 1) * n0, over = under + (bot ? 1 : 0);
  if (band) out.h = [];
  let g = 0;
  const skin = (paint: number): void => { out.g.push(paint); out.h?.push(g); };
  const thin = drawnIn(n0, n), snug = (k: Ring): Ring => (thin === 1 ? k : { ...k, rx: (k.rx ?? k.r ?? 0) * thin, rz: (k.rz ?? k.r ?? 0) * thin });
  for (const k of stack) { const q = snug(k); for (let i = 0; i < n; i++) out.p.push(...sectionPoint(q, phase + (i / n) * Math.PI * 2)); }
  for (let j = 0; j + 1 < stack.length; j++) {
    const b0 = band ? band[j]! : j;
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n;
      // Angles grow from +z toward +x, so a→b→d is counter-clockwise seen from outside.
      const old = n === n0 ? i : (Math.floor((((phase - phase0) / (Math.PI * 2)) + (i + 0.5) / n) * n0) + n0) % n0, paint = b0 === -1 ? under : b0 === -2 ? over : b0 * n0 + old;
      out.f.push(a, b, d, a, d, c); skin(paint); skin(paint); g++;
    }
  }
  const cap = (j: number, up: boolean) => {
    for (let i = 1; i + 1 < n; i++) {
      if (up) out.f.push(j * n, j * n + i, j * n + i + 1); else out.f.push(j * n, j * n + i + 1, j * n + i);
      skin(up ? over : under);
    }
    g++;
  };
  if (bot) cap(0, false);
  if (top) cap(stack.length - 1, true);
  return making.on ? known(out, { as: 'loft', size: NONE, rings, n: n0, phase: phase0, cut: o.cut === true || rings.some((k) => (k.sq ?? 0) > 0.6) }) : out;
}

function openLoft(src: readonly Ring[], n0: number, arc: readonly [number, number], thick: number): Poly {
  const out: Poly = { p: [], f: [], g: [] }, more = isFine() ? Math.max(1, Math.round((sides(Math.max(5, n0), Math.max(...src.map((k) => Math.max(k.rx ?? k.r ?? 0, k.rz ?? k.r ?? 0)))) * Math.abs(arc[1] - arc[0])) / (Math.PI * 2 * n0))) : 1, n = n0 * more, wide = 2 * n0 + 2, round = isFine() ? roundRings(src, false, false) : null, rings = round?.rings ?? src;
  if (more > 1 || rings.length !== src.length) { out.h = []; out.crease = 50; }
  let g = 0;
  const m = n + 1, R = rings.length;
  for (const inset of [0, thick]) {
    for (const k of rings) for (let i = 0; i <= n; i++) {
      const a0 = k.open ?? arc[0], a1 = k.open === undefined ? arc[1] : Math.PI * 2 - k.open;
      out.p.push(...sectionPoint(k, a0 + ((a1 - a0) * i) / n, inset));
    }
  }
  const quad = (a: number, b: number, c: number, d: number, paint: number) => { out.f.push(a, b, c, a, c, d); out.g.push(paint, paint); out.h?.push(g, g); g++; };
  const off = m * R;
  for (let j = 0; j + 1 < R; j++) {
    const b0 = round ? round.band[j]! : j;
    for (let i = 0; i < n; i++) {
      const a = j * m + i, q = b0 * wide + 2 * Math.floor(i / more);
      quad(a, a + 1, a + 1 + m, a + m, q);
      quad(off + a + 1, off + a, off + a + m, off + a + 1 + m, q + 1);
    }
    const l = j * m, r = j * m + n, q = b0 * wide + 2 * n0;
    quad(off + l, l, l + m, off + l + m, q);
    quad(r, off + r, off + r + m, r + m, q + 1);
  }
  const t = (R - 1) * m, last = (src.length - 1) * wide;
  for (let i = 0; i < n; i++) {
    const q = last + 2 * Math.floor(i / more);
    quad(off + i, off + i + 1, i + 1, i, q);
    quad(t + i, t + i + 1, off + t + i + 1, off + t + i, q + 1);
  }
  return out;
}

/** Tapered block centred on x/z, spanning y0..y0+h. The bevel is what stops it reading as a cube: near at hand every block has one, by its size; `bev: 0` for what lies flush against its neighbour. */
export function block(w: number, h: number, d: number, o: { bev?: number; tx?: number; tz?: number; y0?: number; sx?: number; sz?: number; n?: number } = {}): Poly {
  const b = o.bev ?? 0, y0 = o.y0 ?? -h / 2;
  const tx = o.tx ?? 1, tz = o.tz ?? 1;
  if (making.on) { making.on = false; const a = block(w, h, d, o); making.on = true; return known(a, { as: 'block', size: [w, h, d], at: (x, y, z) => { const t = y / h + 0.5; return [x * (1 + (tx - 1) * t) + (o.sx ?? 0) * t, y0 + t * h, z * (1 + (tz - 1) * t) + (o.sz ?? 0) * t]; } }); }
  if (isFine() && o.bev !== 0 && o.n !== 8) {
    const least = Math.min(w * Math.min(1, tx), Math.abs(h), d * Math.min(1, tz)), worn = Math.min(least * 0.42, Math.max(b, wear(least)));
    if (worn > 0.004 && h > 0 && least < 0.13 && tx === 1 && tz === 1 && !o.sx && !o.sz) return wornBar(w, h, d, worn, y0, b > 0);
    if (worn > 0.004 && h > 0) return wornBlock(w, h, d, worn, { tx, tz, y0, sx: o.sx ?? 0, sz: o.sz ?? 0 }, b > 0);
  }
  const at = (t: number, inset: number): Ring => ({
    y: y0 + t * h, sq: 1,
    rx: Math.max(0.001, (w / 2) * (1 + (tx - 1) * t) - inset), rz: Math.max(0.001, (d / 2) * (1 + (tz - 1) * t) - inset),
    x: (o.sx ?? 0) * t, z: (o.sz ?? 0) * t,
  });
  if (b <= 0) return loft4([at(0, 0), at(1, 0)]);
  const e = Math.min(0.45, b / h);
  return (o.n === 8 ? loft : loft4)([at(0, b), at(e, 0), at(1 - e, 0), at(1, b)]);
}

/** Four-sided loft with true rectangular corners. */
export function loft4(rings: readonly Ring[]): Poly {
  // At 45° the superellipse with sq=1 lands within 6% of the corner; correct to exact extents.
  const k = 1 / (Math.SQRT1_2 * superR(Math.PI / 4, 1));
  return loft(rings.map((r) => ({ ...r, sq: 1, rx: (r.rx ?? r.r ?? 0) * k, rz: (r.rz ?? r.r ?? 0) * k })), { n: 4 });
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Sweep an n-gon along a polyline: horns, claws, branches, bow limbs, straps. A radius of 0 makes a tip. */
export function tube(line: readonly V3[], thick: readonly number[], n0 = 5, flat = 1): Poly {
  const drawn = isFine() && n0 >= 5 && line.length > 1, bent = drawn ? roundPath(line, thick) : null, path = bent?.path ?? line, radii = bent?.radii ?? thick, n = drawn ? sides(n0, Math.max(...thick)) : n0;
  const out: Poly = { p: [], f: [], g: [], ...(n >= 5 ? { crease: ROUND } : {}) };
  if (drawn && (n !== n0 || path.length !== line.length)) out.h = [];
  let g = 0;
  const thin = drawnIn(n0, n);
  let side: V3 = [0, 0, 0];
  path.forEach((c, i) => {
    const dir = norm(sub(path[Math.min(path.length - 1, i + 1)]!, path[Math.max(0, i - 1)]!));
    if (i === 0) side = norm(cross(dir, Math.abs(dir[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]));
    // Parallel transport: re-project the previous side so the section never flips.
    const d = side[0] * dir[0] + side[1] * dir[1] + side[2] * dir[2];
    side = norm([side[0] - dir[0] * d, side[1] - dir[1] * d, side[2] - dir[2] * d]);
    const up = cross(side, dir);
    const r = (radii[i] ?? radii[radii.length - 1]!) * thin;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r * flat;
      out.p.push(c[0] + side[0] * x + up[0] * y, c[1] + side[1] * x + up[1] * y, c[2] + side[2] * x + up[2] * y);
    }
  });
  const m = path.length;
  for (let j = 0; j + 1 < m; j++) for (let k = 0; k < n; k++) {
    const a = j * n + k, b = j * n + ((k + 1) % n);
    const paint = out.h ? bent!.from[j]! * n0 + Math.floor(((k + 0.5) / n) * n0) : g;
    out.f.push(a, a + n, b + n, a, b + n, b); out.g.push(paint, paint); out.h?.push(g, g); g++;
  }
  const end = (line.length - 1) * n0;
  for (let k = 1; k + 1 < n; k++) { out.f.push(0, k, k + 1); out.g.push(end); out.h?.push(g); }
  g++;
  if ((radii[m - 1] ?? 0) > 1e-4) { const t = (m - 1) * n; for (let k = 1; k + 1 < n; k++) { out.f.push(t, t + k + 1, t + k); out.g.push(end + 1); out.h?.push(g); } }
  return making.on ? known(out, { as: 'tube', size: NONE, line, thick, flat }) : out;
}

/** Concentric dome over an outline in the XY plane, facing +z: shields, buckles, lids. Outline is counter-clockwise from the front. */
export function dome(shape: readonly (readonly [number, number])[], layers: readonly { s: number; z: number }[], back = 0): Poly {
  const n0 = shape.length, drawn = isFine() && n0 > 4 ? roundOutline(shape) : null, outline = drawn?.line ?? shape, n = outline.length, out: Poly = { p: [], f: [], g: [] };
  if (n !== n0) out.h = [];
  let g = 0;
  const skin = (paint: number): void => { out.g.push(paint); out.h?.push(g); };
  let cx = 0, cy = 0;
  for (const [x, y] of shape) { cx += x / n0; cy += y / n0; }
  for (const l of layers) for (const [x, y] of outline) out.p.push(cx + (x - cx) * l.s, cy + (y - cy) * l.s, l.z);
  for (let j = 0; j + 1 < layers.length; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + ((i + 1) % n), paint = j * n0 + (drawn ? drawn.from[i]! : i);
    out.f.push(a, b, b + n, a, b + n, a + n); skin(paint); skin(paint); g++;
  }
  const last = (layers.length - 1) * n, c = out.p.length / 3, face = (layers.length - 1) * n0;
  out.p.push(cx, cy, layers[layers.length - 1]!.z);
  for (let i = 0; i < n; i++) { out.f.push(last + i, last + ((i + 1) % n), c); skin(face); }
  g++;
  const bc = out.p.length / 3;
  out.p.push(cx, cy, layers[0]!.z - back);
  for (let i = 0; i < n; i++) { out.f.push((i + 1) % n, i, bc); skin(face + 1); }
  return out;
}

/** One station of a blade: left/right edge offsets and half thickness. Uneven edges make it jagged. */
export interface BladeStation { y: number; l: number; r: number; t: number; /** Bevel width taken from each edge. */ b?: number }

/** Blade along +Y, flat facing ±z. Section is a flattened hexagon so edges catch a separate tone. */
export function blade(st: readonly BladeStation[]): Poly {
  const out: Poly = { p: [], f: [], g: [], crease: 10 };
  let g = 0;
  for (const s of st) {
    const w = s.l + s.r, b = Math.min(s.b ?? w * 0.28, w * 0.49);
    out.p.push(-s.l, s.y, 0, -s.l + b, s.y, s.t, s.r - b, s.y, s.t, s.r, s.y, 0, s.r - b, s.y, -s.t, -s.l + b, s.y, -s.t);
  }
  const n = 6;
  for (let j = 0; j + 1 < st.length; j++) for (let k = 0; k < n; k++) {
    const a = j * n + k, b = j * n + ((k + 1) % n);
    out.f.push(a, b, b + n, a, b + n, a + n); out.g.push(g, g); g++;
  }
  const t = (st.length - 1) * n;
  for (let k = 1; k + 1 < n; k++) { out.f.push(0, k + 1, k); out.g.push(g); out.f.push(t, t + k, t + k + 1); out.g.push(g + 1); }
  return out;
}
/** Facet index → is it a cutting edge? (matches `blade` winding) */
export const isBladeEdge = (group: number): boolean => { const k = group % 6; return k !== 1 && k !== 4; };

/**
 * Boulder: a ball with a few planes knocked off it and everything worn round again. Without `cuts` it is a
 * lump: a sack, a loaf, a fist. Draws as many numbers from `rand` as it always did, whatever its detail.
 */
export function rock(rand: () => number, r: number, o: { detail?: number; squash?: V3; cuts?: number; rough?: number; /** Nearest a chisel plane may pass to the centre; lower = blockier. */ depth?: number; /** How big it will be, if somebody scales it afterwards. */ size?: number } = {}): Poly {
  const d0 = o.detail ?? 1, rough = o.rough ?? 0.16, sq = o.squash ?? [1, 1, 1], cuts: Cut[] = [];
  for (let i = 0; i < (o.cuts ?? 5); i++) cuts.push({ n: norm([rand() * 2 - 1, rand() * 1.4 - 0.4, rand() * 2 - 1]), d: (o.depth ?? 0.72) + rand() * 0.18 });
  let seed = 0;
  for (let i = 10 * 4 ** d0 + 2; i > 0; i--) seed = (seed * 0.37 + rand()) % 1;
  // Near at hand a stone as large as a head is a round thing, not twenty triangles.
  const big = o.size ?? r, detail = isFine() && !onBody() && (d0 === 0 ? cuts.length && big > 0.14 : d0 === 1 && big > (cuts.length ? 0.3 : 0.23)) ? d0 + 1 : d0, wave = (): number => (seed = (seed * 9301.7 + 0.4929) % 1);
  const out = weathered(ball(detail), cuts, 1, rough * (cuts.length ? 0.42 : 0.5), wave);
  // Broken stone has edges, whoever has worn them.
  if (GROWS && cuts.length > 1 && !onBody()) out.crease = 26;
  for (let i = 0; i < out.p.length; i += 3) { out.p[i] = out.p[i]! * r * sq[0]; out.p[i + 1] = out.p[i + 1]! * r * sq[1]; out.p[i + 2] = out.p[i + 2]! * r * sq[2]; }
  return making.on ? known(out, { as: 'rock', size: [2 * r * sq[0], 2 * r * sq[1], 2 * r * sq[2]] }) : out;
}

/** Leaning crystal/obsidian splinter standing on y=0. */
export function shard(rand: () => number, h: number, r: number, n = 5, lean = 0.2): Poly {
  const a = rand() * Math.PI * 2, lx = Math.sin(a) * lean * h, lz = Math.cos(a) * lean * h, ph = rand() * 6;
  return loft([
    { y: -0.12 * h, r: r * 0.85 }, { y: h * (0.28 + rand() * 0.2), rx: r, rz: r * (0.75 + rand() * 0.25), x: lx * 0.35, z: lz * 0.35 },
    { y: h * (0.7 + rand() * 0.1), r: r * 0.55, x: lx * 0.75, z: lz * 0.75, tx: 0.5 - rand(), tz: 0.5 - rand() }, { y: h, r: r * 0.04, x: lx, z: lz },
  ], { n, phase: ph, cut: true });
}
