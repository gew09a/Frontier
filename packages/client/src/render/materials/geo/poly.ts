/**
 * Tiny polygon kit. A Poly is a face-group soup: `g` says which triangles form one facet, so a
 * facet gets one normal and one colour however it is triangulated. Everything returns new
 * Polys; shapes are built once and cached, so clarity beats speed here.
 */
export type V3 = readonly [number, number, number];
export interface Poly { p: number[]; f: number[]; g: number[]; /** Degrees between facets that still count as one round surface; only the world's mesh builder asks. */ crease?: number; /** Foliage cards: u, v and card number per vertex. */ uv?: number[] }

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

/** Scale, then rotate about X, Y, Z in that order, then translate. Mirroring scales flip winding. */
export function xf(a: Poly, t: Xform): Poly {
  const s: V3 = typeof t.s === 'number' ? [t.s, t.s, t.s] : t.s ?? [1, 1, 1];
  const r = t.r ?? [0, 0, 0], q = t.p ?? [0, 0, 0];
  const p: number[] = [];
  for (let i = 0; i < a.p.length; i += 3) {
    const v = rotate([a.p[i]! * s[0], a.p[i + 1]! * s[1], a.p[i + 2]! * s[2]], r);
    p.push(v[0] + q[0], v[1] + q[1], v[2] + q[2]);
  }
  const f = a.f.slice();
  if (s[0] * s[1] * s[2] < 0) for (let i = 0; i < f.length; i += 3) { const k = f[i + 1]!; f[i + 1] = f[i + 2]!; f[i + 2] = k; }
  return { p, f, g: a.g.slice(), crease: a.crease, uv: a.uv };
}

export const mirrorX = (a: Poly): Poly => xf(a, { s: [-1, 1, 1] });

export function warp(a: Poly, fn: (x: number, y: number, z: number) => V3): Poly {
  const p: number[] = [];
  for (let i = 0; i < a.p.length; i += 3) p.push(...fn(a.p[i]!, a.p[i + 1]!, a.p[i + 2]!));
  return { p, f: a.f.slice(), g: a.g.slice(), crease: a.crease, uv: a.uv };
}

/** Cards join cards; what is not a card may not be among them. */
export function join(...list: Poly[]): Poly {
  const out: Poly = { p: [], f: [], g: [] };
  if (list[0]?.uv) out.uv = list.flatMap((a) => a.uv ?? []);
  let base = 0, gBase = 0;
  for (const a of list) {
    for (const v of a.p) out.p.push(v);
    for (const i of a.f) out.f.push(i + base);
    let gm = -1;
    for (const g of a.g) { out.g.push(g + gBase); if (g > gm) gm = g; }
    base += a.p.length / 3;
    gBase += gm + 1;
    if (a.crease !== undefined) out.crease = Math.max(out.crease ?? 0, a.crease);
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
}

const superR = (a: number, sq: number): number => {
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
  const n = o.n ?? 8;
  if (o.arc) return openLoft(rings, n, o.arc, o.thick ?? 0.02);
  const phase = o.phase ?? Math.PI / n;
  // Meant to be round, whatever the number of sides: only what is as good as a corner stays one.
  const out: Poly = { p: [], f: [], g: [], ...(n >= 5 && rings.every((k) => (k.sq ?? 0) < 0.6) ? { crease: ROUND } : {}) };
  let g = 0;
  for (const k of rings) for (let i = 0; i < n; i++) out.p.push(...sectionPoint(k, phase + (i / n) * Math.PI * 2));
  for (let j = 0; j + 1 < rings.length; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n;
      // Angles grow from +z toward +x, so a→b→d is counter-clockwise seen from outside.
      out.f.push(a, b, d, a, d, c); out.g.push(g, g); g++;
    }
  }
  const cap = (j: number, up: boolean) => {
    for (let i = 1; i + 1 < n; i++) {
      if (up) out.f.push(j * n, j * n + i, j * n + i + 1); else out.f.push(j * n, j * n + i + 1, j * n + i);
      out.g.push(g);
    }
    g++;
  };
  if (o.capBot !== false) cap(0, false);
  if (o.capTop !== false) cap(rings.length - 1, true);
  return out;
}

function openLoft(rings: readonly Ring[], n: number, arc: readonly [number, number], thick: number): Poly {
  const out: Poly = { p: [], f: [], g: [] };
  let g = 0;
  const m = n + 1, R = rings.length;
  for (const inset of [0, thick]) {
    for (const k of rings) for (let i = 0; i <= n; i++) {
      const a0 = k.open ?? arc[0], a1 = k.open === undefined ? arc[1] : Math.PI * 2 - k.open;
      out.p.push(...sectionPoint(k, a0 + ((a1 - a0) * i) / n, inset));
    }
  }
  const quad = (a: number, b: number, c: number, d: number) => { out.f.push(a, b, c, a, c, d); out.g.push(g, g); g++; };
  const off = m * R;
  for (let j = 0; j + 1 < R; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * m + i;
      quad(a, a + 1, a + 1 + m, a + m);
      quad(off + a + 1, off + a, off + a + m, off + a + 1 + m);
    }
    const l = j * m, r = j * m + n;
    quad(off + l, l, l + m, off + l + m);
    quad(r, off + r, off + r + m, r + m);
  }
  const t = (R - 1) * m;
  for (let i = 0; i < n; i++) {
    quad(off + i, off + i + 1, i + 1, i);
    quad(t + i, t + i + 1, off + t + i + 1, off + t + i);
  }
  return out;
}

/** Tapered, optionally bevelled block centred on x/z, spanning y0..y0+h. The bevel is what stops it reading as a cube. */
export function block(w: number, h: number, d: number, o: { bev?: number; tx?: number; tz?: number; y0?: number; sx?: number; sz?: number; n?: number } = {}): Poly {
  const b = o.bev ?? 0, y0 = o.y0 ?? -h / 2;
  const tx = o.tx ?? 1, tz = o.tz ?? 1;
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
export function tube(path: readonly V3[], radii: readonly number[], n = 5, flat = 1): Poly {
  const out: Poly = { p: [], f: [], g: [], ...(n >= 5 ? { crease: ROUND } : {}) };
  let g = 0;
  let side: V3 = [0, 0, 0];
  path.forEach((c, i) => {
    const dir = norm(sub(path[Math.min(path.length - 1, i + 1)]!, path[Math.max(0, i - 1)]!));
    if (i === 0) side = norm(cross(dir, Math.abs(dir[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]));
    // Parallel transport: re-project the previous side so the section never flips.
    const d = side[0] * dir[0] + side[1] * dir[1] + side[2] * dir[2];
    side = norm([side[0] - dir[0] * d, side[1] - dir[1] * d, side[2] - dir[2] * d]);
    const up = cross(side, dir);
    const r = radii[i] ?? radii[radii.length - 1]!;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r * flat;
      out.p.push(c[0] + side[0] * x + up[0] * y, c[1] + side[1] * x + up[1] * y, c[2] + side[2] * x + up[2] * y);
    }
  });
  const m = path.length;
  for (let j = 0; j + 1 < m; j++) for (let k = 0; k < n; k++) {
    const a = j * n + k, b = j * n + ((k + 1) % n);
    out.f.push(a, a + n, b + n, a, b + n, b); out.g.push(g, g); g++;
  }
  for (let k = 1; k + 1 < n; k++) { out.f.push(0, k, k + 1); out.g.push(g); }
  g++;
  if ((radii[m - 1] ?? 0) > 1e-4) { const t = (m - 1) * n; for (let k = 1; k + 1 < n; k++) { out.f.push(t, t + k + 1, t + k); out.g.push(g); } }
  return out;
}

/** Concentric dome over an outline in the XY plane, facing +z: shields, buckles, lids. Outline is counter-clockwise from the front. */
export function dome(outline: readonly (readonly [number, number])[], layers: readonly { s: number; z: number }[], back = 0): Poly {
  const n = outline.length, out: Poly = { p: [], f: [], g: [] };
  let g = 0;
  let cx = 0, cy = 0;
  for (const [x, y] of outline) { cx += x / n; cy += y / n; }
  for (const l of layers) for (const [x, y] of outline) out.p.push(cx + (x - cx) * l.s, cy + (y - cy) * l.s, l.z);
  for (let j = 0; j + 1 < layers.length; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + ((i + 1) % n);
    out.f.push(a, b, b + n, a, b + n, a + n); out.g.push(g, g); g++;
  }
  const last = (layers.length - 1) * n, c = out.p.length / 3;
  out.p.push(cx, cy, layers[layers.length - 1]!.z);
  for (let i = 0; i < n; i++) { out.f.push(last + i, last + ((i + 1) % n), c); out.g.push(g); }
  g++;
  const bc = out.p.length / 3;
  out.p.push(cx, cy, layers[0]!.z - back);
  for (let i = 0; i < n; i++) { out.f.push((i + 1) % n, i, bc); out.g.push(g); }
  return out;
}

/** One station of a blade: left/right edge offsets and half thickness. Uneven edges make it jagged. */
export interface BladeStation { y: number; l: number; r: number; t: number; /** Bevel width taken from each edge. */ b?: number }

/** Blade along +Y, flat facing ±z. Section is a flattened hexagon so edges catch a separate tone. */
export function blade(st: readonly BladeStation[]): Poly {
  const out: Poly = { p: [], f: [], g: [] };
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

/** Low-poly boulder: subdivided icosahedron, lumped by noise and then sliced by a few planes for flat chisel facets. */
export function rock(rand: () => number, r: number, o: { detail?: number; squash?: V3; cuts?: number; rough?: number; /** Nearest a chisel plane may pass to the centre; lower = blockier. */ depth?: number } = {}): Poly {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts: V3[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map(norm);
  let faces = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let d = 0; d < (o.detail ?? 1); d++) {
    const mids = new Map<string, number>(), next: number[] = [];
    const mid = (a: number, b: number) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      let i = mids.get(key);
      if (i === undefined) { const p = verts[a]!, q = verts[b]!; i = verts.push(norm([p[0] + q[0], p[1] + q[1], p[2] + q[2]])) - 1; mids.set(key, i); }
      return i;
    };
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i]!, b = faces[i + 1]!, c = faces[i + 2]!, x = mid(a, b), y = mid(b, c), z = mid(c, a);
      next.push(a, x, z, b, y, x, c, z, y, x, y, z);
    }
    faces = next;
  }
  const rough = o.rough ?? 0.16, sq = o.squash ?? [1, 1, 1];
  const planes: { n: V3; d: number }[] = [];
  for (let i = 0; i < (o.cuts ?? 5); i++) planes.push({ n: norm([rand() * 2 - 1, rand() * 1.4 - 0.4, rand() * 2 - 1]), d: (o.depth ?? 0.72) + rand() * 0.18 });
  verts = verts.map((v) => {
    const k = 1 + (rand() - 0.5) * 2 * rough;
    let q: V3 = [v[0] * k, v[1] * k, v[2] * k];
    for (const c of planes) {
      const over = q[0] * c.n[0] + q[1] * c.n[1] + q[2] * c.n[2] - c.d;
      if (over > 0) q = [q[0] - c.n[0] * over, q[1] - c.n[1] * over, q[2] - c.n[2] * over];
    }
    return [q[0] * r * sq[0], q[1] * r * sq[1], q[2] * r * sq[2]];
  });
  return { p: verts.flat() as number[], f: faces, g: faces.filter((_, i) => i % 3 === 0).map((_, i) => i) };
}

/** Leaning crystal/obsidian splinter standing on y=0. */
export function shard(rand: () => number, h: number, r: number, n = 5, lean = 0.2): Poly {
  const a = rand() * Math.PI * 2, lx = Math.sin(a) * lean * h, lz = Math.cos(a) * lean * h, ph = rand() * 6;
  return loft([
    { y: -0.12 * h, r: r * 0.85 }, { y: h * (0.28 + rand() * 0.2), rx: r, rz: r * (0.75 + rand() * 0.25), x: lx * 0.35, z: lz * 0.35 },
    { y: h * (0.7 + rand() * 0.1), r: r * 0.55, x: lx * 0.75, z: lz * 0.75, tx: 0.5 - rand(), tz: 0.5 - rand() }, { y: h, r: r * 0.04, x: lx, z: lz },
  ], { n, phase: ph });
}
