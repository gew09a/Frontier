import { PAL } from '../../materials/palette.ts';
import { block, cloth, clothRow, join, loft, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, type Prop } from './prop.ts';

/**
 * Building blocks shared by every structure. All of them take a detail flag: far versions keep the
 * silhouette, the big colour masses and the lit windows, and drop everything else.
 */
export type Detail = 0 | 1;

export const PLASTER = '#e6d3a8', PLASTER_WARM = '#d9b98a', THATCH = '#c79a4e', THATCH_DARK = '#9c7238', WINDOW = '#ffc766';
export const lit: Paint = { c: WINDOW, glow: 0.75, v: 0.05, top: 0 };
export const timber: Paint = { c: PAL.woodDark, v: 0.09, top: 0.12 };
export const plank: Paint = { c: PAL.wood, v: 0.1, top: 0.14 };
export const iron: Paint = { c: PAL.steelDark, v: 0.06, top: 0.2 };
export const brass: Paint = { c: PAL.brass, v: 0.05, top: 0.22 };
export const stone = (h: number, a: string = PAL.stone, b: string = PAL.stoneShade): Paint => ({ v: 0.08, top: 0.15, c: (f) => (f.g % 3 === 0 ? b : a), fade: [-0.3, h * 0.45, 0.74] });

export const moved = (prop: Prop, t: { p?: V3; r?: V3; s?: number }): Prop => prop.map((q) => part(xf(q.poly, t), q.paint));

/** Convex profile in the (z, y) plane pushed along x. Winding is sorted out here. */
export function extrude(profile: readonly (readonly [number, number])[], x0: number, x1: number): Poly {
  const n = profile.length, out: Poly = { p: [], f: [], g: [] };
  let area = 0;
  profile.forEach(([z, y], i) => { const [z2, y2] = profile[(i + 1) % n]!; area += z * y2 - z2 * y; });
  const pts = area > 0 ? [...profile].reverse() : profile;
  for (const x of [x0, x1]) for (const [z, y] of pts) out.p.push(x, y, z);
  let g = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.f.push(i, j, n + j, i, n + j, n + i); out.g.push(g, g); g++; }
  for (let i = 1; i + 1 < n; i++) { out.f.push(0, i + 1, i); out.g.push(g); out.f.push(n, n + i, n + i + 1); out.g.push(g + 1); }
  return out;
}

export interface RoofSpec {
  /** Ridge length, span across it, eave height, rise. The ridge runs along x. */
  len: number; span: number; eave: number; rise: number;
  over?: number; ends?: number;
  kind: 'thatch' | 'shingle' | 'slate';
  color: string;
}

/** Gable roof in stepped courses, so the slope has thickness and a scale. */
export function gableRoof(r: RoofSpec, d: Detail): Prop {
  const thatch = r.kind === 'thatch', over = r.over ?? 0.45, ends = r.ends ?? 0.4, th = thatch ? 0.42 : 0.2;
  const D = r.span / 2 + over, slope = r.rise / (r.span / 2), low = r.eave - over * slope, x1 = r.len / 2 + ends;
  const at = (t: number): [number, number] => [D * (1 - t), low + (r.rise + over * slope) * t];
  const n = d ? 1 : 3, shade = thatch ? THATCH_DARK : r.color, polys: Poly[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const [z0, y0] = at(i / n), [z1, y1] = at((i + 1) / n), lift = th * (1 + 0.28 * (n - 1 - i) * 0), step = d ? 0 : 0.09;
    const wob = d ? 0 : (i % 2 ? 0.05 : -0.03);
    // Each course laps the one below: thick at its lower edge, thin where it tucks under the next.
    polys.push(extrude([[s * (z0 + 0.06), y0], [s * (z0 + 0.06), y0 + lift + step], [s * z1, y1 + lift - 0.01], [s * z1, y1]], -x1 + wob, x1 + wob));
  }
  const paint: Paint = {
    v: thatch ? 0.11 : 0.09, top: 0.16,
    c: (f) => (Math.abs(f.nx) > 0.8 ? (thatch ? THATCH_DARK : PAL.woodDark) : f.ny < 0 ? PAL.leatherDark : thatch ? (f.g % 3 ? THATCH : '#b98a42') : f.y > low + (r.rise + over * slope) * 0.33 && f.y < low + (r.rise + over * slope) * 0.66 ? shadeOf(shade) : r.color),
  };
  const out: Prop = [part(join(...polys), paint)];
  const top = low + r.rise + over * slope + th;
  if (thatch) out.push(part(xf(loft([{ y: -x1 * 0.98, rx: 0.2, rz: 0.24 }, { y: x1 * 0.98, rx: 0.2, rz: 0.24 }], { n: 6 }), { r: [0, 0, Math.PI / 2], p: [0, top - 0.1, 0] }), { c: '#8c652f', v: 0.12 }));
  else out.push(part(xf(block(x1 * 2.02, 0.17, 0.3, d ? {} : { bev: 0.04 }), { p: [0, top - 0.04, 0] }), { c: PAL.brassDark, v: 0.06, top: 0.2 }));
  return out;
}
const shades = new Map<string, string>();
function shadeOf(c: string): string {
  let s = shades.get(c);
  if (!s) { const n = parseInt(c.slice(1), 16), k = (v: number) => Math.round(v * 0.86); s = `#${((k(n >> 16) << 16) | (k((n >> 8) & 255) << 8) | k(n & 255)).toString(16).padStart(6, '0')}`; shades.set(c, s); }
  return s;
}

/** Triangular wall under a gable. */
export const gableEnd = (len: number, span: number, eave: number, rise: number): Poly => extrude([[-span / 2, eave - 0.05], [span / 2, eave - 0.05], [0, eave + rise * 0.98]], -len / 2, len / 2);

export function door(w: number, h: number, p: V3, yaw = 0, arch = false): Prop {
  const t = { p, r: [0, yaw, 0] as V3 };
  return [
    part(xf(join(xf(block(0.2, h + 0.18, 0.2, { y0: 0 }), { p: [-w / 2 - 0.08, 0, 0] }), xf(block(0.2, h + 0.18, 0.2, { y0: 0 }), { p: [w / 2 + 0.08, 0, 0] }), xf(block(w + 0.52, 0.24, 0.26, { bev: 0.04 }), { p: [0, h + 0.14 + (arch ? 0.1 : 0), 0.02] })), t), timber),
    part(xf(block(w, h, 0.12, { y0: 0 }), t), { c: PAL.leather, v: 0.06 }),
    part(xf(join(block(w * 0.96, 0.1, 0.16, { y0: h * 0.22 }), block(w * 0.96, 0.1, 0.16, { y0: h * 0.72 }), xf(block(0.1, 0.1, 0.14, { bev: 0.03 }), { p: [w * 0.34, h * 0.48, 0.08] })), t), iron),
    part(xf(block(w + 0.7, 0.16, 0.6, { bev: 0.04, y0: -0.12 }), { p: [p[0] + Math.sin(yaw) * 0.28, p[1], p[2] + Math.cos(yaw) * 0.28], r: [0, yaw, 0] }), stone(0.3)),
  ];
}

/** Lit window with frame, sill and shutters. Far version is just the light. */
export function windowAt(w: number, h: number, p: V3, yaw: number, d: Detail, shutter: string | null = PAL.teal): Prop {
  const t = { p, r: [0, yaw, 0] as V3 };
  if (d) return [part(xf(block(w * 1.15, h * 1.1, 0.12), t), lit)];
  const out: Prop = [
    part(xf(block(w, h, 0.1), t), lit),
    part(xf(join(block(0.07, h, 0.15), xf(block(w + 0.3, 0.13, 0.26), { p: [0, -h / 2 - 0.05, 0.04] }), xf(block(w + 0.24, 0.11, 0.2), { p: [0, h / 2 + 0.05, 0.02] })), t), timber),
  ];
  if (shutter) out.push(part(xf(join(...[-1, 1].map((s) => xf(block(w * 0.42, h * 1.04, 0.07), { p: [s * w * 0.74, 0, 0.05], r: [0, s * 0.16, 0] }))), t), { c: shutter, v: 0.06 }));
  return out;
}

export function chimney(p: V3, h: number, w = 0.62): Prop {
  return [part(xf(join(block(w, h, w, { y0: 0, tx: 0.86, tz: 0.86 }), block(w * 1.12, 0.18, w * 1.12, { bev: 0.04, y0: h - 0.05 })), { p }), stone(h))];
}

export interface HouseSpec {
  w: number; d: number; wall: number; rise: number;
  roof: Pick<RoofSpec, 'kind' | 'color'> & { over?: number; ends?: number };
  plaster?: string;
  /** Upper floor overhang in metres; also draws a floor beam at `floor`. */
  jetty?: number; floor?: number;
  footing?: number;
  shutter?: string | null;
  /** Ridge runs front to back instead of side to side. */
  gableFront?: boolean;
  doorX?: number; doorW?: number; doorH?: number;
  windows: readonly (readonly [number, number])[];
  side?: readonly (readonly [number, number])[];
  chimney?: readonly [number, number, number];
}

/** Timber-framed building, door on +z, body inside w x d. */
export function house(o: HouseSpec, d: Detail): Prop {
  const out: Prop = [], foot = o.footing ?? 0.55, plaster = o.plaster ?? PLASTER, jet = o.jetty ?? 0, floor = o.floor ?? o.wall;
  const W = o.w - 0.3, D = o.d - 0.3;
  out.push(part(block(o.w, foot + 0.35, o.d, d ? { y0: -0.35 } : { bev: 0.07, y0: -0.35 }), stone(foot + 0.4)));
  const wallPaint: Paint = { c: plaster, v: 0.04, top: 0.05, fade: [foot, foot + 1.4, 0.8] };
  out.push(part(block(W, floor - foot, D, { y0: foot }), wallPaint));
  const W2 = W + jet * 1.2, D2 = D + jet * 2;
  if (jet > 0 || floor < o.wall) out.push(part(block(W2, o.wall - floor, D2, { y0: floor }), { ...wallPaint, fade: [floor, floor + 0.8, 0.86] }));
  const ridgeX = !o.gableFront, len = ridgeX ? W2 : D2, span = ridgeX ? D2 : W2;
  const turn = (prop: Prop): Prop => (ridgeX ? prop : moved(prop, { r: [0, Math.PI / 2, 0] }));
  out.push(...turn([part(gableEnd(len - 0.04, span, o.wall, o.rise), { c: plaster, v: 0.05, top: 0.05 })]));
  out.push(...turn(gableRoof({ len, span, eave: o.wall, rise: o.rise, ...o.roof }, d)));

  const zf = D2 / 2, zg = D / 2;
  if (!d) {
    const beams: Poly[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      beams.push(xf(block(0.24, floor - foot + 0.1, 0.24, { y0: foot }), { p: [(sx * W) / 2, 0, (sz * D) / 2] }));
      if (jet > 0) beams.push(xf(block(0.24, o.wall - floor, 0.24, { y0: floor }), { p: [(sx * W2) / 2, 0, (sz * D2) / 2] }), xf(block(0.18, 0.8, 0.18), { p: [(sx * W) / 2, floor - 0.35, sz * (D / 2 + jet * 0.5)], r: [sz * 0.55, 0, 0] }));
    }
    const rail = (y: number, w: number, dd: number) => { for (const s of [-1, 1]) beams.push(xf(block(w + 0.1, 0.18, 0.16), { p: [0, y, (s * dd) / 2] }), xf(block(0.16, 0.18, dd + 0.1), { p: [(s * w) / 2, y, 0] })); };
    rail(o.wall - 0.06, W2, D2);
    if (floor < o.wall) rail(floor + 0.05, W2, D2);
    // Braces: always outward and down from the corner, so the frame looks like it is holding something up.
    for (const s of [-1, 1]) {
      beams.push(xf(block(0.14, 1.5, 0.12), { p: [s * (W2 / 2 - 0.55), o.wall - 0.8, zf], r: [0, 0, s * 0.62] }));
      if (floor < o.wall) beams.push(xf(block(0.12, 1.4, 0.14), { p: [(s * W2) / 2, o.wall - 0.8, D2 / 2 - 0.6], r: [-0.62, 0, 0] }));
    }
    if (o.gableFront) beams.push(xf(block(0.16, o.rise * 0.86, 0.14, { y0: o.wall }), { p: [0, 0, zf] }), xf(block(span * 0.5, 0.15, 0.14), { p: [0, o.wall + o.rise * 0.42, zf] }));
    out.push(part(join(...beams), timber));
  }
  const dh = o.doorH ?? 2.45, dw = o.doorW ?? 1.3, dx = o.doorX ?? 0;
  if (d) out.push(part(xf(block(dw, dh, 0.14, { y0: 0 }), { p: [dx, 0.05, zg] }), { c: PAL.leatherDark })); else out.push(...door(dw, dh, [dx, 0.05, zg + 0.04]));
  const sh = o.shutter === undefined ? PAL.teal : o.shutter;
  for (const [x, y] of o.windows) out.push(...windowAt(0.72, 0.82, [x, y, (y > floor ? zf : zg) + 0.03], 0, d, sh));
  for (const [z, y] of o.side ?? []) for (const s of [-1, 1]) if (!d || s > 0) out.push(...windowAt(0.7, 0.8, [s * ((y > floor ? W2 : W) / 2 + 0.03), y, z], (s * Math.PI) / 2, d, sh));
  if (o.chimney) out.push(...chimney([o.chimney[0], o.wall * 0.8, o.chimney[1]], o.chimney[2] - o.wall * 0.8));
  return out;
}

/** Merlons along x at height y, centred, one per `gap` metres. */
export function merlons(len: number, y: number, z: number, d: Detail, k = 0.62): Poly {
  const n = Math.max(2, Math.round(len / (k * (d ? 2.6 : 1.75)))), out: Poly[] = [];
  for (let i = 0; i < n; i++) out.push(xf(block(k, k * 1.05, k * 0.72, { y0: 0, tx: 0.94, tz: 0.94 }), { p: [-len / 2 + ((i + 0.5) * len) / n, y, z] }));
  return join(...out);
}

/** Merlons around a round tower top. */
export function crownTeeth(r: number, y: number, n: number, k: number): Poly {
  return join(...Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return xf(block(k, k * 1.05, k * 0.6, { y0: 0 }), { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0] }); }));
}

/** Flag flying sideways from a mast top. */
export function pennant(p: V3, h: number, w: number, c: string, d: Detail): Prop {
  const mast = xf(loft([{ y: 0, r: 0.07 }, { y: h, r: 0.045 }], { n: 5 }), { p });
  const flag: Poly = xf(cloth({ w0: w * 0.55, w1: w * 0.1, len: w, cols: 2, rows: d ? 2 : 4, thick: 0.03 }), { r: [0, 0, Math.PI / 2], p: [p[0] + 0.05, p[1] + h - w * 0.3, p[2]] });
  return [part(mast, { c: PAL.woodDark, top: 0.1 }), part(flag, { c: (f: Facet) => (clothRow(f.g, 2) === 0 ? PAL.brass : c), v: 0.07, sway: (x) => Math.abs(x - p[0]) * 0.13 })];
}

/** Coursed stone texture for big walls: a few proud blocks, not a brick wall. */
export function quoins(w: number, h: number, dd: number, y0: number): Poly {
  const out: Poly[] = [], n = Math.max(2, Math.round(h / 1.5));
  for (let i = 0; i < n; i++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(xf(block(i % 2 ? 0.62 : 0.42, (h / n) * 0.94, i % 2 ? 0.42 : 0.62, { y0: 0 }), { p: [sx * (w / 2 - 0.12), y0 + (i * h) / n, sz * (dd / 2 - 0.12)] }));
  return join(...out);
}
export const rope = (pts: readonly V3[], r = 0.04): Poly => tube(pts, pts.map(() => r), 4);
