import { mulberry32 } from '@frontier/shared';
import { PAL } from './palette.ts';
import { block, cloth, clothRow, isFine, join, known, loft, making, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, type Prop } from './prop.ts';
import { BUILDS } from '../../materials/way.ts';
import * as craft from './ways/craft.ts';

/**
 * Building blocks shared by every structure. All of them take a detail flag: far versions keep the
 * silhouette, the big colour masses and the lit windows, and drop everything else.
 */
export type Detail = 0 | 1;

export const PLASTER = '#a2977f', PLASTER_WARM = '#8c7c62', THATCH = '#78633f', THATCH_DARK = '#5a4932', WINDOW = '#ffc766';
export const lit: Paint = { c: WINDOW, glow: 0.75, v: 0.05, top: 0 };
export const timber: Paint = { c: PAL.woodDark, v: 0.07, top: 0.12, surf: 'timber' };
export const plank: Paint = { c: PAL.wood, v: 0.08, top: 0.14, surf: 'timber' };
export const iron: Paint = { c: PAL.steelDark, v: 0.06, top: 0.2, surf: 'metal' };
export const brass: Paint = { c: PAL.brass, v: 0.05, top: 0.22, surf: 'metal' };
export const stone = (h: number, a: string = PAL.stone, b: string = PAL.stoneShade): Paint => ({ v: 0.05, top: 0.15, c: (f) => (f.g % 3 === 0 ? b : a), fade: [-0.3, h * 0.45, 0.62], surf: 'brick' });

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
  return making.on ? known(out, { as: 'prism', size: [x1 - x0, 0, 0], outline: profile.map(([z, y]) => [y, z] as const), at: (x, y, z) => [x + (x0 + x1) / 2, y, z] }) : out;
}

export interface RoofSpec {
  /** Ridge length, span across it, eave height, rise. The ridge runs along x. */
  len: number; span: number; eave: number; rise: number;
  over?: number; ends?: number;
  kind: 'thatch' | 'shingle' | 'slate';
  color: string;
}

/** How far a ridge has settled in its middle, as a share of its length. Old roofs hang like old horses. */
const SAG = 0.028;

/** A skin over a grid of points, `cols` + 1 across and `rows` + 1 along: `at(i, j)`. It looks to the side from which i runs right and j up. `holds`: rows after which the skin breaks into an edge. */
export function skin(cols: number, rows: number, at: (i: number, j: number) => V3, crease = 40, flip = false): Poly {
  const out: Poly = { p: [], f: [], g: [], crease }, m = rows + 1;
  for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) out.p.push(...at(i, j));
  let g = 0;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = i * m + j, b = a + m, c = b + 1, e = a + 1; if (flip) out.f.push(a, c, b, a, e, c); else out.f.push(a, b, c, a, c, e); out.g.push(g, g); g++; }
  return out;
}

interface Lie { D: number; low: number; full: number; slope: number; x1: number; th: number; seed: number }
/** One side of a tiled roof: courses that hang over each other from end to end, none of them quite straight, and a lowest one as thick as the roof. `s`: which side. */
function tiled(o: Lie, s: number): Poly {
  const { D, low, full, slope, x1, th, seed } = o, N = Math.max(3, Math.min(7, Math.round(Math.hypot(D, full) / 0.72))), m = Math.max(4, Math.min(9, Math.round(x1 * 1.7))), under = -0.02, out: Poly[] = [];
  for (let c = 0; c < N; c++) {
    const t0 = c / N, t1 = (c + 1) / N, drop = (x: number): number => 0.05 * Math.sin(x * 1.9 + seed + c * 2.3) + 0.03 * Math.sin(x * 4.7 + seed * 2 + c), foot = (x: number): [number, number] => { const z = D * (1 - t0) + 0.05 + drop(x) * (c ? 0.7 : 1); return [z, low + full * t0 - (z - D * (1 - t0)) * slope]; };
    out.push(skin(m, 3, (i, j) => {
      const x = (-x1 + (2 * x1 * i) / m) * 1, [z, y] = foot(x);
      if (j === 0) return [x * s, y + (c ? th + under : 0), s * (z - 0.015)];
      if (j === 1) return [x * s, y + th + 0.045, s * z];
      if (j === 2) return [x * s, y + th + 0.075 + 0.035 * slope, s * (z - 0.035)];
      return [x * s, low + full * t1 + th, s * D * (1 - t1)];
    }, 38));
  }
  const p = join(...out); p.lie = unit([0, 1, s * slope]);
  return p;
}

/** One side of a thatched roof: a cushion as thick as an arm is long, round at the eaves and round where it ends. */
function thatched(o: Lie, s: number, top: number): Poly {
  const { D, low, full, slope, x1, th, seed } = o, U = [-1, -0.99, -0.955, -0.88, -0.6, -0.3, 0, 0.3, 0.6, 0.88, 0.955, 0.99, 1], h = Math.hypot(1, slope), nose = [[-0.5, 0], [-0.1, -0.03], [0.05, 0.12], [0.06, 0.5], [-0.06, 0.86], [-0.24, 1.02]] as const, up = 4;
  const p = skin(U.length - 1, nose.length + up - 1, (i, j) => {
    const u = U[i]!, x = u * x1, e = Math.max(0, (Math.abs(u) - 0.86) / 0.14), round = Math.sqrt(Math.max(0, 1 - e * e * 0.86)), wave = 0.05 * Math.sin(x * 1.3 + seed) + 0.03 * Math.sin(x * 3.1 + seed * 1.7), thick = th * round;
    if (j < nose.length) { const [a, b] = nose[j]!, z = D + a + wave - 0.1 * e; return [x * s, low - (z - D) * slope + b * thick * h * 0.94 + (1 - round) * th * 0.35, s * z]; }
    const t = 0.1 + 0.9 * ((j - nose.length + 1) / up), z = D * (1 - t);
    return [x * s, Math.min(top + 0.02, low + full * t + thick * 1.04 + 0.07 * Math.sin(Math.PI * t) + 0.02 * Math.sin(x * 2.3 + t * 5 + seed)) , s * z];
  }, 80);
  p.lie = unit([0, 1, s * slope]);
  return p;
}
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** While somebody else puts things together out of carved parts (kit/modelled), he is told here what is wanted, and what he gives back is only the place where it goes. */
export type Told = { what: 'house'; o: HouseSpec } | { what: 'roof'; o: RoofSpec } | { what: 'door'; w: number; h: number; open: boolean } | { what: 'window'; w: number; h: number; shutter: string | null } | { what: 'chimney'; h: number; w: number } | /** A single carved part, as long, high and deep as this. */ { what: 'part'; name: string; to: V3; c: string };
export const carver: { told: ((t: Told, p?: V3, yaw?: number) => Prop) | null; /** Everything that has been told for this model. */ all: readonly Told[] } = { told: null, all: [] };

/** Gable roof. It sags, its eaves wander, and here and there it has been mended with whatever was at hand. */
export function gableRoof(r: RoofSpec, d: Detail): Prop {
  if (carver.told) return carver.told({ what: 'roof', o: r });
  if (BUILDS) return craft.gableRoof(r, d);
  const thatch = r.kind === 'thatch', over = r.over ?? 0.45, ends = r.ends ?? 0.4, th = thatch ? 0.42 : 0.2;
  const D = r.span / 2 + over, slope = r.rise / (r.span / 2), low = r.eave - over * slope, x1 = r.len / 2 + ends, full = r.rise + over * slope, top = low + full + th;
  const at = (t: number): [number, number] => [D * (1 - t), low + full * t];
  const seed = mulberry32(Math.round(r.len * 31 + r.span * 17 + r.rise * 7));
  const sag = (p: Poly): Poly => (d ? p : warp(p, (x, y, z) => { const q = Math.min(1, Math.abs(x) / x1); return [x, y - r.len * SAG * (1 - q * q) * Math.max(0, (y - low) / full) - 0.07 * q ** 6, z]; }));
  const shell: Paint = {
    v: thatch ? 0.09 : 0.07, top: 0.14, surf: thatch ? 'thatch' : 'slate',
    c: (f) => (Math.abs(f.nx) > 0.8 ? (thatch ? THATCH_DARK : PAL.woodDark) : f.ny < 0 ? PAL.leatherDark : thatch ? THATCH : r.color),
  };
  const out: Prop = [];
  if (d) out.push(part(join(...[-1, 1].map((s) => extrude([[s * D, low], [s * D, low + th], [0, top - 0.01], [0, top - th]], -x1 - 0.01, x1 + 0.01))), shell));
  else {
    const o: Lie = { D, low, full, slope, x1, th, seed: seed() * 6 }, paint: Paint = { ...shell, v: thatch ? 0.05 : 0.06, c: thatch ? (f) => (f.ny < -0.15 ? THATCH_DARK : THATCH) : r.color };
    for (const s of [-1, 1]) out.push(part(sag(thatch ? thatched(o, s, top) : tiled(o, s)), paint));
    // What one sees from under the eaves: boards.
    out.push(part(sag(join(...[-1, 1].map((s) => skin(6, 1, (i, j) => [(-x1 + (x1 * i) / 3) * s, low + full * j + 0.01, s * D * (1 - j)], 40, true)))), { c: PAL.leatherDark, v: 0.06, surf: 'timber' }));
    // Now and then a few boards where the tiles have gone.
    const mends: Poly[] = [];
    for (let i = 0; i < 2; i++) {
      if (seed() > 0.62) continue;
      const s = seed() > 0.5 ? 1 : -1, t = 0.28 + seed() * 0.42, [z, y] = at(t), w = 0.7 + seed() * 0.8, l = 0.6 + seed() * 0.5, x = (seed() - 0.5) * (x1 * 1.3);
      for (let k = 0; k < 3; k++) mends.push(xf(block(w / 3 - 0.02, 0.05, l * (0.9 + seed() * 0.2), { bev: 0.012 }), { r: [s * Math.atan(slope), 0, 0], p: [x + (k - 1) * (w / 3), y + (thatch ? th + 0.1 : th + 0.1), s * z] }));
    }
    if (mends.length) out.push(part(sag(join(...mends)), { c: (f) => (f.g % 3 ? '#4a3d30' : '#5a4c3c'), v: 0.1, top: 0.1, surf: 'timber' }));
  }
  const ridge = (p: Poly): Poly => (d ? p : warp(p, (x, y, z) => [x, y - r.len * SAG * (1 - Math.min(1, Math.abs(x) / x1) ** 2), z]));
  if (d) out.push(part(thatch ? xf(loft([{ y: -x1, rx: 0.19, rz: 0.26 }, { y: x1, rx: 0.19, rz: 0.26 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [0, top - 0.12, 0] }) : xf(block(x1 * 2, 0.16, 0.3), { p: [0, top - 0.05, 0] }), thatch ? { c: THATCH_DARK, v: 0.08, surf: 'thatch' } : { c: '#3f3a36', v: 0.05, top: 0.15, surf: 'slate' }));
  else if (thatch) {
    // A second layer over the ridge, its edge cut in scallops, and rods that hold it down.
    const m = Math.max(8, Math.round(x1 * 2.4)), saddle = [-1, -0.93, -0.5, 0, 0.5, 0.93, 1];
    out.push(part(ridge(skin(m, saddle.length - 1, (i, j) => { const x = -x1 * 0.985 + (x1 * 1.97 * i) / m, k = saddle[j]!, a = Math.abs(k), w = 0.62 + (i % 2 ? 0.13 : 0), z = -k * w; return [x, top + 0.1 - a * w * slope * 0.94 + (a > 0.95 ? -0.1 : a > 0.6 ? 0.01 : a < 0.1 ? 0.02 : 0.03), z]; }, 60)), { c: THATCH_DARK, v: 0.05, surf: 'thatch' }));
    out.push(part(ridge(join(...[-1, 1].map((s) => tube(Array.from({ length: 5 }, (_, i): V3 => [-x1 * 0.96 + (x1 * 1.92 * i) / 4, top + 0.13 - 0.4 * slope * 0.94, s * 0.4]), [0.022], 4)))), { c: PAL.woodDark, v: 0.05 }));
  } else {
    // Ridge tiles, each a hand over the next.
    const n = Math.max(5, Math.round(x1 * 1.5)), len = (x1 * 2) / n;
    out.push(part(ridge(join(...Array.from({ length: n }, (_, k) => xf(loft([{ y: 0, rx: 0.115, rz: 0.17 }, { y: len + 0.05, rx: 0.135, rz: 0.2 }], { n: 8, cut: true }), { r: [0, 0, -Math.PI / 2], p: [-x1 + k * len, top - 0.02, 0] })))), { c: '#3f3a36', v: 0.09, top: 0.15, surf: 'slate' }));
  }
  // Boards up both gables, paler than the roof and darker than the wall, so that a roof ends somewhere. Country carpenters let them cross over the ridge.
  const boards: Poly[] = [], cross = r.kind === 'slate' ? 0 : 0.34 / D, tails: Poly[] = [], [y0b, y1b] = thatch && !d ? [-0.2, 0.16] : [-0.12, th + 0.13];
  for (const e of [-1, 1]) for (const s of [-1, 1]) {
    const [z0, y0] = at(thatch && !d ? 0.02 : -0.02), [z1, y1] = at(1 + cross), a = e * (x1 - (thatch && !d ? 0.14 : 0) + (s > 0 ? 0 : 0.045)), b = a + e * 0.1;
    boards.push(extrude([[s * z0, y0 + y0b], [s * z0, y0 + y1b], [s * z1, y1 + (thatch && !d ? th + 0.2 : y1b)], [s * z1, y1 + (thatch && !d ? th - 0.06 : -0.02)]], Math.min(a, b), Math.max(a, b)));
  }
  out.push(part(sag(join(...boards)), { c: thatch ? '#7d6748' : '#8a7354', v: 0.08, top: 0.16, surf: d ? undefined : 'timber' }));
  // The ends of the rafters look out under the eaves.
  if (!d) {
    const count = Math.max(3, Math.round((x1 * 2) / 0.95)), [z0, y0] = at(0);
    for (const s of [-1, 1]) for (let k = 0; k < count; k++) tails.push(xf(block(0.12, 0.13, 0.62, { bev: 0 }), { r: [s * Math.atan(slope), 0, 0], p: [-x1 + ((k + 0.5) * 2 * x1) / count, y0 - 0.06 + 0.2 * slope, s * (z0 - 0.2)] }));
    out.push(part(sag(join(...tails)), { c: '#5a4632', v: 0.08 }));
  }
  return out;
}

/** Triangular walls under both ends of a gable. Hollow between them: the ridge above may sag. */
export const gableEnd = (len: number, span: number, eave: number, rise: number): Poly => {
  const profile = [[-span / 2, eave - 0.05], [span / 2, eave - 0.05], [0, eave + rise * 0.98]] as const;
  return join(extrude(profile, -len / 2, -len / 2 + 0.3), extrude(profile, len / 2 - 0.3, len / 2));
};

/** Order matters to openDoor: frame, leaf, iron, step. */
export function door(w: number, h: number, p: V3, yaw = 0, arch = false): Prop {
  if (carver.told) { const q = carver.told({ what: 'door', w, h, open: false }, p, yaw), none = part({ p: [], f: [], g: [] }, { c: '#000000' }); return [...q, none, none, none]; }
  if (BUILDS) return craft.door(w, h, p, yaw, arch);
  const t = { p, r: [0, yaw, 0] as V3 }, n = Math.max(4, Math.round(w / 0.27)), b = w / n;
  // Boards next to each other, no two of them quite as long, on two straps with a ring to pull.
  const leaf = isFine() ? join(...Array.from({ length: n }, (_, i) => xf(block(b - 0.006, h - (i % 3) * 0.012, 0.1, { y0: 0, bev: 0.016 }), { p: [-w / 2 + (i + 0.5) * b, 0, (i % 2) * 0.006] }))) : block(w, h, 0.12, { y0: 0 });
  const ring = isFine() ? [xf(tube(Array.from({ length: 9 }, (_, i): V3 => [Math.sin((i / 8) * Math.PI * 2) * 0.075, Math.cos((i / 8) * Math.PI * 2) * 0.075, 0]), [0.016], 4), { p: [w * 0.34, h * 0.45, 0.085] })] : [];
  return [
    part(xf(join(xf(block(0.2, h + 0.18, 0.2, { y0: 0 }), { p: [-w / 2 - 0.08, 0, 0] }), xf(block(0.2, h + 0.18, 0.2, { y0: 0 }), { p: [w / 2 + 0.08, 0, 0] }), xf(block(w + 0.52, 0.24, 0.26, { bev: 0.04 }), { p: [0, h + 0.14 + (arch ? 0.1 : 0), 0.02] })), t), timber),
    part(xf(leaf, t), { c: PAL.leather, v: 0.09, surf: 'timber' }),
    part(xf(join(block(w * 0.96, 0.1, 0.15, { y0: h * 0.22 }), block(w * 0.96, 0.1, 0.15, { y0: h * 0.72 }), xf(block(0.1, 0.1, 0.14, { bev: 0.03 }), { p: [w * 0.34, h * 0.48, 0.06] }), ...ring), t), iron),
    part(xf(block(w + 0.7, 0.16, 0.6, { bev: 0.04, y0: -0.12 }), { p: [p[0] + Math.sin(yaw) * 0.28, p[1], p[2] + Math.cos(yaw) * 0.28], r: [0, yaw, 0] }), stone(0.3)),
  ];
}

/**
 * Window with frame, sill and shutters. People keep them closed: about half show light, the others
 * only a line of it between the boards. Which is which depends on where in the wall it sits.
 */
export function windowAt(w: number, h: number, p: V3, yaw: number, d: Detail, shutter: string | null = PAL.teal): Prop {
  if (carver.told) return carver.told({ what: 'window', w, h, shutter }, p, yaw);
  if (BUILDS) return craft.windowAt(w, h, p, yaw, d, shutter);
  const t = { p, r: [0, yaw, 0] as V3 }, shut = shutter !== null && Math.sin(p[0] * 12.9898 + p[1] * 37.719 + p[2] * 78.233 + yaw) > 0.1;
  if (d) return [shut ? part(xf(join(...[-1, 1].map((s) => xf(block(w * 0.47, h * 1.04, 0.09), { p: [s * w * 0.255, 0, 0.05], r: [0, 0, s * 0.012] }))), t), { c: shutter!, v: 0.05 }) : part(xf(block(w * 1.1, h * 1.05, 0.12), t), lit)];
  // A frame of four timbers that stands out from the wall, the glass deep in it, and a sill to lean on.
  const sides = [-1, 1].map((s) => xf(block(0.1, h + 0.06, 0.2, { bev: 0.018 }), { p: [s * (w / 2 + 0.03), 0, 0.02] }));
  const frame = [...sides, xf(block(w + 0.34, 0.12, 0.32, { bev: 0.03 }), { p: [0, -h / 2 - 0.05, 0.07] }), xf(block(w + 0.26, 0.13, 0.25, { bev: 0.025 }), { p: [0, h / 2 + 0.06, 0.04] })];
  if (shut) return [
    part(xf(block(w * 0.9, h * 0.94, 0.06, { bev: 0 }), t), { ...lit, glow: 0.55 }),
    part(xf(join(...[-1, 1].map((s) => xf(block(w * 0.47, h * 0.99, 0.06, { bev: 0.014 }), { p: [s * w * 0.245, 0, 0.075], r: [0, 0, s * 0.012] }))), t), { c: shutter!, v: 0.08, surf: 'timber' }),
    part(xf(join(...frame, xf(block(w * 0.94, 0.075, 0.04, { bev: 0.01 }), { p: [0, h * 0.1, 0.12], r: [0, 0, 0.05] })), t), timber),
  ];
  const out: Prop = [part(xf(block(w, h, 0.05, { bev: 0 }), t), lit), part(xf(join(...frame, block(0.055, h, 0.1, { bev: 0 }), block(w, 0.05, 0.09, { bev: 0 })), t), timber)];
  // One shutter hangs straight, the other has lost a hinge.
  if (shutter) out.push(part(xf(join(xf(block(w * 0.42, h * 1.04, 0.07), { p: [-w * 0.8, 0, 0.07], r: [0, -0.16, 0] }), xf(block(w * 0.42, h * 1.04, 0.07), { p: [w * 0.82, -0.05, 0.07], r: [0, 0.2, -0.1] })), t), { c: shutter, v: 0.08, surf: 'timber' }));
  return out;
}

/** Four walls round nothing, with a gap in the front to walk through. */
export function hollow(w: number, dd: number, y0: number, y1: number, th: number, gap: readonly [x: number, w: number, h: number]): Poly {
  const [x, g, top] = gap, z = dd / 2 - th / 2, l = x - g / 2, r = x + g / 2, wall = (cx: number, cz: number, ww: number, d2: number, a: number, b: number): Poly => xf(block(ww, b - a, d2, { y0: 0, bev: 0 }), { p: [cx, a, cz] });
  return join(wall(0, -z, w, th, y0, y1), wall(-w / 2 + th / 2, 0, th, dd - th * 2, y0, y1), wall(w / 2 - th / 2, 0, th, dd - th * 2, y0, y1), wall((-w / 2 + l) / 2, z, l + w / 2, th, y0, y1), wall((r + w / 2) / 2, z, w / 2 - r, th, y0, y1), ...(top < y1 && y0 < top ? [wall(x, z, g, th, top, y1)] : []));
}
/** A door that stands open: the frame, the step, and the leaf against the wall. */
export function openDoor(w: number, h: number, p: V3): Prop {
  if (carver.told) return carver.told({ what: 'door', w, h, open: true }, p);
  if (BUILDS) return craft.openDoor(w, h, p);
  const [frame, leaf, bands, step] = door(w, h, [0, 0, 0]), swing = { r: [0, -2.25, 0] as V3, p: [p[0] - w / 2 - 0.02, p[1], p[2] + 0.06] as V3 };
  return [part(xf(frame!.poly, { p }), frame!.paint), ...[leaf!, bands!].map((q) => part(xf(xf(q.poly, { p: [w / 2, 0, 0] }), swing), q.paint)), part(xf(step!.poly, { p }), step!.paint)];
}

/** Staves bent over a fire: `r` at its ends, `belly` in its middle. The lid lies a finger deep in it. Wood and hoops. */
export function cask(h: number, r: number, belly: number, d: Detail): { wood: Poly; hoops: Poly } {
  if (making.on) { making.on = false; const c = cask(h, r, belly, d); making.on = true; return { wood: known(c.wood, { as: 'cask', size: [h, r, belly] }), hoops: known(c.hoops, { as: 'gone', size: [h, r, belly] }) }; }
  const at = (t: number): number => r + (belly - r) * (1 - (t * 2 - 1) ** 2), n = d ? 7 : 16;
  if (d) return { wood: loft([0, 0.5, 1].map((t) => ({ y: h * t, r: at(t) })), { n }), hoops: join() };
  const rows = [0, 0.14, 0.32, 0.5, 0.68, 0.86, 1].map((t) => ({ y: h * t, r: at(t) })), hoop = (t: number, w: number): Poly => loft([{ y: h * t - 0.001, r: at(t) * 0.99 }, { y: h * t, r: at(t) + 0.013 }, { y: h * t + w, r: at(t + w / h) + 0.013 }, { y: h * t + w + 0.001, r: at(t + w / h) * 0.99 }], { n, cut: true, capTop: false, capBot: false });
  return { wood: loft([{ y: h * 0.03, r: r * 0.9 }, { y: 0, r: r * 0.93 }, ...rows, { y: h, r: r * 0.92 }, { y: h * 0.965, r: r * 0.9 }], { n, cut: true }), hoops: join(hoop(0.06, h * 0.05), hoop(0.27, h * 0.05), hoop(0.68, h * 0.05), hoop(0.89, h * 0.05)) };
}

/** Drawn in on the way up, two courses standing out at the head of it, and a pot on top. */
export function chimney(p: V3, h: number, w = 0.62): Prop {
  if (carver.told) return carver.told({ what: 'chimney', h, w }, p);
  if (BUILDS) return craft.chimney(p, h, w);
  const k = w * 0.86, out: Prop = [part(xf(join(block(w, h, w, { y0: 0, tx: 0.86, tz: 0.86 }), block(k * 1.16, 0.13, k * 1.16, { bev: 0.03, y0: h - 0.17 }), block(k * 1.36, 0.14, k * 1.36, { bev: 0.04, y0: h - 0.03 })), { p }), stone(h))];
  if (isFine()) out.push(part(xf(loft([{ y: 0, r: k * 0.3 }, { y: 0.05, r: k * 0.33 }, { y: 0.26, r: k * 0.25 }, { y: 0.32, r: k * 0.31 }, { y: 0.34, r: k * 0.24 }, { y: 0.2, r: k * 0.18 }], { n: 9, capBot: false }), { p: [p[0], p[1] + h + 0.1, p[2]] }), { c: '#6d4736', v: 0.08, top: 0.12, fade: [p[1] + h + 0.42, p[1] + h + 0.2, 0.5], surf: 'plaster' }));
  return out;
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
  doorX?: number; doorW?: number; doorH?: number; noDoor?: boolean;
  windows: readonly (readonly [number, number])[];
  side?: readonly (readonly [number, number])[];
  /** Behind: x, y. Left out, the upper floor looks out at the back as it does at the front: nobody builds a wall he cannot see through towards the street behind. */
  rear?: readonly (readonly [number, number])[];
  chimney?: readonly [number, number, number];
  /** One can go in: walls instead of a block, and the door stands open. What is inside is drawn by kit/vale/rooms.ts. */
  open?: boolean;
}

/** How far foundations go down. */
const DEEP = 0.9;
/** A course of flat stones on top of a footing, and big ones at its corners. The footing stays as wide as it was: they stand out by the breadth of a finger. */
function plinth(w: number, dd: number, foot: number, gap: readonly [number, number, number] | null): Poly {
  const out: Poly[] = [], y = foot - 0.1, t = 0.36, add = (cx: number, cz: number, ww: number, d2: number): void => { if (ww > 0.2) out.push(xf(block(ww, 0.13, d2, { y0: 0, bev: 0.03 }), { p: [cx, y, cz] })); };
  add(0, -dd / 2 + t / 2 - 0.03, w + 0.06, t); add(-w / 2 + t / 2 - 0.03, 0, t, dd - 0.6); add(w / 2 - t / 2 + 0.03, 0, t, dd - 0.6);
  if (gap) { const l = gap[0] - gap[1] / 2 - 0.02, r = gap[0] + gap[1] / 2 + 0.02; add((-w / 2 - 0.03 + l) / 2, dd / 2 - t / 2 + 0.03, l + w / 2 + 0.03, t); add((r + w / 2 + 0.03) / 2, dd / 2 - t / 2 + 0.03, w / 2 + 0.03 - r, t); } else add(0, dd / 2 - t / 2 + 0.03, w + 0.06, t);
  const rows = Math.max(1, Math.round((foot + 0.1) / 0.36)), h = (foot + 0.08) / rows;
  for (let i = 0; i < rows; i++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lie = (i + (sx * sz > 0 ? 1 : 0)) % 2 === 0; out.push(xf(block(lie ? 0.62 : 0.4, h * 0.96, lie ? 0.4 : 0.62, { y0: 0, bev: 0.035 }), { p: [sx * (w / 2 - (lie ? 0.275 : 0.165)), -0.16 + i * h, sz * (dd / 2 - (lie ? 0.165 : 0.275))], r: [0, sx * sz * 0.02, 0] })); }
  return join(...out);
}

/** Timber-framed building, door on +z, body inside w x d. */
export function house(o: HouseSpec, d: Detail): Prop {
  if (carver.told) return carver.told({ what: 'house', o });
  if (BUILDS) return craft.house(o, d);
  const out: Prop = [], foot = o.footing ?? 0.55, plaster = o.plaster ?? PLASTER, jet = o.jetty ?? 0, floor = o.floor ?? o.wall;
  const W = o.w - 0.3, D = o.d - 0.3;
  const gap = [o.doorX ?? 0, (o.doorW ?? 1.3) + 0.1, (o.doorH ?? 2.45) + 0.05] as const, open = o.open === true && !d && !o.noDoor;
  // Down into the ground, for where it falls away under one corner.
  out.push(part(open ? hollow(o.w, o.d, -DEEP, foot, 0.34, [gap[0], gap[1] + 0.1, gap[2]]) : block(o.w, foot + DEEP, o.d, d ? { y0: -DEEP } : { bev: 0.05, y0: -DEEP }), stone(foot + 0.4)));
  if (!d) out.push(part(plinth(o.w, o.d, foot, open ? gap : null), { ...stone(foot + 0.4), surf: 'stone' }));
  // Splash and soot: the lower wall is always the darker one.
  const wallPaint: Paint = { c: plaster, v: 0.03, top: 0.05, fade: [foot, foot + 1.7, 0.6], surf: 'plaster' };
  out.push(part(open ? hollow(W, D, foot, floor, 0.2, gap) : block(W, floor - foot, D, { y0: foot }), wallPaint));
  const W2 = W + jet * 1.2, D2 = D + jet * 2;
  if (jet > 0 || floor < o.wall) out.push(part(block(W2, o.wall - floor, D2, { y0: floor }), { ...wallPaint, fade: [floor, floor + 0.8, 0.86] }));
  const ridgeX = !o.gableFront, len = ridgeX ? W2 : D2, span = ridgeX ? D2 : W2;
  const turn = (prop: Prop): Prop => (ridgeX ? prop : moved(prop, { r: [0, Math.PI / 2, 0] }));
  out.push(...turn([part(gableEnd(len - 0.04, span, o.wall, o.rise), { c: plaster, v: 0.04, top: 0.05, surf: 'plaster' })]));
  out.push(...turn(gableRoof({ len, span, eave: o.wall, rise: o.rise, ...o.roof }, d)));

  const zf = D2 / 2, zg = D / 2;
  // The frame. From afar its posts and rails are all there is left of it, but they are what makes a house of a box.
  const beams: Poly[] = [], worn = d ? {} : { bev: 0.03 };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beams.push(xf(block(0.27, floor - foot + 0.1, 0.27, { y0: foot, ...worn }), { p: [(sx * W) / 2, 0, (sz * D) / 2] }));
    if (jet > 0) beams.push(xf(block(0.27, o.wall - floor, 0.27, { y0: floor, ...worn }), { p: [(sx * W2) / 2, 0, (sz * D2) / 2] }));
    if (jet > 0 && !d) beams.push(xf(block(0.18, 0.8, 0.18), { p: [(sx * W) / 2, floor - 0.35, sz * (D / 2 + jet * 0.5)], r: [sz * 0.55, 0, 0] }));
  }
  const rail = (y: number, w: number, dd: number) => { for (const s of [-1, 1]) beams.push(xf(block(w + 0.1, 0.2, 0.2), { p: [0, y, (s * dd) / 2] }), xf(block(0.2, 0.2, dd + 0.1), { p: [(s * w) / 2, y, 0] })); };
  rail(o.wall - 0.06, W2, D2);
  if (floor < o.wall) rail(floor + 0.05, W2, D2);
  if (!d) {
    // Braces: always outward and down from the corner, so the frame looks like it is holding something up.
    for (const s of [-1, 1]) {
      beams.push(xf(block(0.15, 1.5, 0.16), { p: [s * (W2 / 2 - 0.55), o.wall - 0.8, zf], r: [0, 0, s * 0.62] }));
      if (floor < o.wall) beams.push(xf(block(0.16, 1.4, 0.15), { p: [(s * W2) / 2, o.wall - 0.8, D2 / 2 - 0.6], r: [-0.62, 0, 0] }));
    }
  }
  if (o.gableFront) beams.push(xf(block(0.18, o.rise * 0.86, 0.17, { y0: o.wall }), { p: [0, 0, zf] }), xf(block(span * 0.5, 0.17, 0.17), { p: [0, o.wall + o.rise * 0.42, zf] }));
  out.push(part(join(...beams), timber));
  const dh = o.doorH ?? 2.45, dw = o.doorW ?? 1.3, dx = o.doorX ?? 0;
  if (o.noDoor) { /* Another part of the house has one. */ } else if (d) out.push(part(xf(block(dw, dh, 0.14, { y0: 0 }), { p: [dx, 0.05, zg] }), { c: PAL.leatherDark, surf: 'timber' })); else out.push(...(open ? openDoor : door)(dw, dh, [dx, 0.05, zg + 0.04]));
  const sh = o.shutter === undefined ? PAL.teal : o.shutter;
  for (const [x, y] of o.windows) out.push(...windowAt(0.72, 0.82, [x, y, (y > floor ? zf : zg) + 0.03], 0, d, sh));
  for (const [z, y] of o.side ?? []) for (const s of [-1, 1]) out.push(...windowAt(0.7, 0.8, [s * ((y > floor ? W2 : W) / 2 + 0.03), y, z], (s * Math.PI) / 2, d, sh));
  const above = o.windows.filter(([, y]) => y > floor && y < o.wall), rear = o.rear ?? (above.length ? above : [[-o.w * 0.22, 1.9] as const]);
  for (const [x, y] of rear) out.push(...windowAt(0.66, 0.76, [-x, y, -(y > floor ? D2 / 2 : D / 2) - 0.03], Math.PI, d, sh));
  if (o.chimney) out.push(...chimney([o.chimney[0], o.wall * 0.8, o.chimney[1]], o.chimney[2] - o.wall * 0.8));
  return out;
}

/** Merlons along x at height y, centred, one per `gap` metres. */
export function merlons(len: number, y: number, z: number, d: Detail, k = 0.62): Poly {
  if (BUILDS) k *= craft.TOOTH;
  const n = Math.max(2, Math.round(len / (k * (d ? 2.6 : BUILDS ? 1.9 : 1.75)))), out: Poly[] = [];
  for (let i = 0; i < n; i++) out.push(xf(block(k, k * 1.05, k * 0.72, { y0: 0, tx: 0.94, tz: 0.94 }), { p: [-len / 2 + ((i + 0.5) * len) / n, y, z] }));
  return join(...out);
}

/** Merlons around a round tower top. */
export function crownTeeth(r: number, y: number, n: number, k: number): Poly {
  if (BUILDS) { n = Math.max(6, Math.round((r * Math.PI * 2) / 1.35)); k = 0.72 * craft.TOOTH; }
  return join(...Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return xf(block(k, k * 1.05, k * 0.6, { y0: 0 }), { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0] }); }));
}

/** Flag flying sideways from a mast top. */
export function pennant(p: V3, h: number, w: number, c: string, d: Detail): Prop {
  if (BUILDS) { h *= 0.7; w *= 0.55; }
  const mast = xf(loft([{ y: 0, r: 0.07 }, { y: h, r: 0.045 }], { n: 5 }), { p });
  const flag: Poly = xf(cloth({ w0: w * 0.55, w1: w * 0.1, len: w, cols: 2, rows: d ? 2 : 4, thick: 0.03 }), { r: [0, 0, Math.PI / 2], p: [p[0] + 0.05, p[1] + h - w * 0.3, p[2]] });
  return [part(mast, { c: PAL.woodDark, top: 0.1 }), part(flag, { c: (f: Facet) => (clothRow(f.g, 2) === 0 ? PAL.brass : c), v: 0.07, sway: (x) => Math.abs(x - p[0]) * 0.13, surf: 'cloth' })];
}

/** Coursed stone texture for big walls: a few proud blocks, not a brick wall. */
export function quoins(w: number, h: number, dd: number, y0: number): Poly {
  const out: Poly[] = [], n = Math.max(2, Math.round(h / 1.5));
  for (let i = 0; i < n; i++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(xf(block(i % 2 ? 0.62 : 0.42, (h / n) * 0.94, i % 2 ? 0.42 : 0.62, { y0: 0 }), { p: [sx * (w / 2 - 0.12), y0 + (i * h) / n, sz * (dd / 2 - 0.12)] }));
  return join(...out);
}
export const rope = (pts: readonly V3[], r = 0.04): Poly => tube(pts, pts.map(() => r), 4);
