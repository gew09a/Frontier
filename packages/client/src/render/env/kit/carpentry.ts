import { mulberry32 } from '@frontier/shared';
import { inLook, PAINTED } from '../../materials/look.ts';
import { PAL } from './palette.ts';
import { block, cloth, clothRow, join, loft, tube, warp, xf, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, type Prop } from './prop.ts';

/**
 * Building blocks shared by every structure. All of them take a detail flag: far versions keep the
 * silhouette, the big colour masses and the lit windows, and drop everything else.
 */
export type Detail = 0 | 1;
/** How much thicker timbers are in the painted look: a house is read by its frame. */
const FAT = inLook(1.45, 1);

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
  return out;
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

/** Gable roof in lapped courses. It sags, its eaves wander, and here and there it has been mended with whatever was at hand. */
export function gableRoof(r: RoofSpec, d: Detail): Prop {
  const thatch = r.kind === 'thatch', over = r.over ?? 0.45, ends = r.ends ?? 0.4, th = thatch ? inLook(0.6, 0.42) : inLook(0.32, 0.2);
  const D = r.span / 2 + over, slope = r.rise / (r.span / 2), low = r.eave - over * slope, x1 = r.len / 2 + ends, full = r.rise + over * slope;
  const at = (t: number): [number, number] => [D * (1 - t), low + full * t];
  const n = d ? 1 : inLook(3, 2), m = d ? 1 : Math.max(3, Math.round((x1 * 2) / 1.9)), seed = mulberry32(Math.round(r.len * 31 + r.span * 17 + r.rise * 7)), polys: Poly[] = [], mends: Poly[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const [z0, y0] = at(i / n), [z1, y1] = at((i + 1) / n), xa = -x1 + (2 * x1 * k) / m, xb = -x1 + (2 * x1 * (k + 1)) / m;
    // The lowest course ends where it ends: a hand more here, a rotten corner there.
    const slip = !d && i === 0 ? (seed() - 0.35) * 0.3 : 0, lift = th + (d ? 0 : inLook(0.17, 0.09) + (PAINTED ? (seed() - 0.5) * 0.06 : 0)), z = z0 + 0.06 - slip * 0.55, y = y0 + slip * 0.55 * slope;
    polys.push(extrude([[s * z, y], [s * z, y + lift], [s * z1, y1 + th - 0.01], [s * z1, y1]], xa - 0.01, xb + 0.01));
    if (d || seed() > inLook(0.07, 0.17)) continue;
    const zm = (z0 + z1) / 2, ym = (y0 + y1) / 2 + lift, w = (xb - xa) * (0.5 + seed() * 0.35), hh = (z0 - z1) * 0.62;
    mends.push(xf(block(w, 0.07, hh * Math.hypot(1, slope), { bev: 0.02 }), { r: [s * Math.atan(slope), 0, (seed() - 0.5) * 0.12], p: [(xa + xb) / 2 + (seed() - 0.5) * 0.2, ym + 0.05, s * zm] }));
  }
  const sag = (p: Poly): Poly => (d ? p : warp(p, (x, y, z) => { const q = Math.min(1, Math.abs(x) / x1); return [x, y - r.len * SAG * (1 - q * q) * Math.max(0, (y - low) / full) - 0.07 * q ** 6, z]; }));
  const paint: Paint = {
    v: thatch ? 0.09 : 0.07, top: 0.14, surf: thatch ? 'thatch' : 'slate',
    c: (f) => (Math.abs(f.nx) > 0.8 ? (thatch ? THATCH_DARK : PAL.woodDark) : f.ny < 0 ? PAL.leatherDark : thatch ? THATCH : r.color),
  };
  const out: Prop = [part(sag(join(...polys)), paint)], top = low + full + th;
  if (mends.length) out.push(part(sag(join(...mends)), { c: (f) => (f.g % 2 ? '#4a3d30' : '#5a4c3c'), v: 0.1, top: 0.1, surf: 'timber' }));
  const ridge = (p: Poly): Poly => (d ? p : warp(p, (x, y, z) => [x, y - r.len * SAG * (1 - Math.min(1, Math.abs(x) / x1) ** 2), z]));
  const spans = d ? 1 : 6, rail = (h: number, make: (len: number) => Poly): Poly => ridge(join(...Array.from({ length: spans }, (_, k) => xf(make((x1 * 2) / spans), { p: [-x1 + ((k + 0.5) * 2 * x1) / spans, h, 0] }))));
  if (thatch) out.push(part(rail(top - 0.12, (len) => xf(loft([{ y: -len / 2, rx: 0.19, rz: 0.26 }, { y: len / 2, rx: 0.19, rz: 0.26 }], { n: 7 }), { r: [0, 0, Math.PI / 2] })), { c: THATCH_DARK, v: 0.08, surf: 'thatch' }));
  else out.push(part(rail(top - 0.05, (len) => block(len, inLook(0.26, 0.16), inLook(0.46, 0.3))), { c: '#3f3a36', v: 0.05, top: 0.15, surf: 'slate' }));
  // Boards up both gables, paler than the roof and darker than the wall, so that a roof ends somewhere. Country carpenters let them cross over the ridge.
  const boards: Poly[] = [], cross = r.kind === 'slate' ? 0 : 0.34 / D, tails: Poly[] = [];
  for (const e of [-1, 1]) for (const s of [-1, 1]) {
    const [z0, y0] = at(-0.02), [z1, y1] = at(1 + cross), a = e * (x1 + (s > 0 ? 0 : 0.045)), b = a + e * 0.1 * FAT;
    boards.push(extrude([[s * z0, y0 - 0.12], [s * z0, y0 + th + inLook(0.24, 0.13)], [s * z1, y1 + th + inLook(0.24, 0.13)], [s * z1, y1 - 0.02]], Math.min(a, b), Math.max(a, b)));
  }
  out.push(part(sag(join(...boards)), { c: thatch ? '#7d6748' : '#8a7354', v: 0.08, top: 0.16, surf: d ? undefined : 'timber' }));
  // The ends of the rafters look out under the eaves.
  if (!d) {
    const count = Math.max(3, Math.round((x1 * 2) / 0.95)), [z0, y0] = at(0);
    for (const s of [-1, 1]) for (let k = 0; k < count; k++) tails.push(xf(block(0.12 * FAT, 0.13 * FAT, 0.62), { r: [s * Math.atan(slope), 0, 0], p: [-x1 + ((k + 0.5) * 2 * x1) / count, y0 - 0.02 + 0.2 * slope, s * (z0 - 0.2)] }));
    out.push(part(sag(join(...tails)), { c: '#5a4632', v: 0.08 }));
  }
  return out;
}

/** Triangular walls under both ends of a gable. Hollow between them: the ridge above may sag. */
export const gableEnd = (len: number, span: number, eave: number, rise: number): Poly => {
  const profile = [[-span / 2, eave - 0.05], [span / 2, eave - 0.05], [0, eave + rise * 0.98]] as const;
  return join(extrude(profile, -len / 2, -len / 2 + 0.3), extrude(profile, len / 2 - 0.3, len / 2));
};

export function door(w: number, h: number, p: V3, yaw = 0, arch = false): Prop {
  const t = { p, r: [0, yaw, 0] as V3 };
  return [
    part(xf(join(xf(block(0.2 * FAT, h + 0.18, 0.2 * FAT, { y0: 0 }), { p: [-w / 2 - 0.08, 0, 0] }), xf(block(0.2 * FAT, h + 0.18, 0.2 * FAT, { y0: 0 }), { p: [w / 2 + 0.08, 0, 0] }), xf(block(w + 0.52 * FAT, 0.24 * FAT, 0.26 * FAT, { bev: 0.04 }), { p: [0, h + 0.14 + (arch ? 0.1 : 0), 0.02] })), t), timber),
    part(xf(block(w, h, 0.12, { y0: 0 }), t), { c: PAL.leather, v: 0.06 }),
    part(xf(join(block(w * 0.96, 0.1, 0.16, { y0: h * 0.22 }), block(w * 0.96, 0.1, 0.16, { y0: h * 0.72 }), xf(block(0.1, 0.1, 0.14, { bev: 0.03 }), { p: [w * 0.34, h * 0.48, 0.08] })), t), iron),
    part(xf(block(w + 0.7, 0.16, 0.6, { bev: 0.04, y0: -0.12 }), { p: [p[0] + Math.sin(yaw) * 0.28, p[1], p[2] + Math.cos(yaw) * 0.28], r: [0, yaw, 0] }), stone(0.3)),
  ];
}

/**
 * Window with frame, sill and shutters. People keep them closed: about half show light, the others
 * only a line of it between the boards. Which is which depends on where in the wall it sits.
 */
export function windowAt(w: number, h: number, p: V3, yaw: number, d: Detail, shutter: string | null = PAL.teal): Prop {
  const t = { p, r: [0, yaw, 0] as V3 }, shut = shutter !== null && Math.sin(p[0] * 12.9898 + p[1] * 37.719 + p[2] * 78.233 + yaw) > 0.1;
  if (shut) {
    const boards = join(...[-1, 1].map((s) => xf(block(w * 0.47, h * 1.04, 0.09), { p: [s * w * 0.255, 0, 0.05], r: [0, 0, s * 0.012] })));
    if (d) return [part(xf(boards, t), { c: shutter!, v: 0.05 })];
    return [part(xf(block(w * 0.9, h * 0.94, 0.1), t), { ...lit, glow: 0.55 }), part(xf(boards, t), { c: shutter!, v: 0.08, surf: 'timber' }), part(xf(join(xf(block(w + 0.3 * FAT, 0.13 * FAT, 0.26 * FAT), { p: [0, -h / 2 - 0.05, 0.04] }), xf(block(w + 0.24 * FAT, 0.11 * FAT, 0.2 * FAT), { p: [0, h / 2 + 0.05, 0.02] }), xf(block(w * 0.98, 0.08, 0.14), { p: [0, h * 0.08, 0.06], r: [0, 0, 0.05] })), t), timber)];
  }
  if (d) return [part(xf(block(w * 1.1, h * 1.05, 0.12), t), lit)];
  const out: Prop = [
    part(xf(block(w, h, 0.1), t), lit),
    part(xf(join(...(PAINTED ? [-1, 1].map((q) => xf(block(0.14, h + 0.1, 0.2), { p: [q * (w / 2 + 0.02), 0, 0.02] })) : []), block(0.07 * FAT, h, 0.15), block(w, 0.06 * FAT, 0.14), xf(block(w + 0.3 * FAT, 0.13 * FAT, 0.26 * FAT), { p: [0, -h / 2 - 0.05, 0.04] }), xf(block(w + 0.24 * FAT, 0.11 * FAT, 0.2 * FAT), { p: [0, h / 2 + 0.05, 0.02] })), t), timber),
  ];
  // One shutter hangs straight, the other has lost a hinge.
  if (shutter) out.push(part(xf(join(xf(block(w * 0.42, h * 1.04, 0.07), { p: [-w * 0.76, 0, 0.05], r: [0, -0.16, 0] }), xf(block(w * 0.42, h * 1.04, 0.07), { p: [w * 0.78, -0.05, 0.05], r: [0, 0.2, -0.1] })), t), { c: shutter, v: 0.08, surf: 'timber' }));
  return out;
}

/** Four walls round nothing, with a gap in the front to walk through. */
export function hollow(w: number, dd: number, y0: number, y1: number, th: number, gap: readonly [x: number, w: number, h: number]): Poly {
  const [x, g, top] = gap, z = dd / 2 - th / 2, l = x - g / 2, r = x + g / 2, wall = (cx: number, cz: number, ww: number, d2: number, a: number, b: number): Poly => xf(block(ww, b - a, d2, { y0: 0 }), { p: [cx, a, cz] });
  return join(wall(0, -z, w, th, y0, y1), wall(-w / 2 + th / 2, 0, th, dd - th * 2, y0, y1), wall(w / 2 - th / 2, 0, th, dd - th * 2, y0, y1), wall((-w / 2 + l) / 2, z, l + w / 2, th, y0, y1), wall((r + w / 2) / 2, z, w / 2 - r, th, y0, y1), ...(top < y1 && y0 < top ? [wall(x, z, g, th, top, y1)] : []));
}
/** A door that stands open: the frame, the step, and the leaf against the wall. */
export function openDoor(w: number, h: number, p: V3): Prop {
  const [frame, leaf, bands, step] = door(w, h, [0, 0, 0]), swing = { r: [0, -2.25, 0] as V3, p: [p[0] - w / 2 - 0.02, p[1], p[2] + 0.06] as V3 };
  return [part(xf(frame!.poly, { p }), frame!.paint), ...[leaf!, bands!].map((q) => part(xf(xf(q.poly, { p: [w / 2, 0, 0] }), swing), q.paint)), part(xf(step!.poly, { p }), step!.paint)];
}

export function chimney(p: V3, h: number, w = 0.62): Prop {
  return [part(xf(join(block(w * inLook(1.12, 1), h, w * inLook(1.12, 1), { y0: 0, tx: 0.86, tz: 0.86 }), block(w * inLook(1.34, 1.12), inLook(0.28, 0.18), w * inLook(1.34, 1.12), { bev: 0.04, y0: h - 0.05 })), { p }), stone(h))];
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
  chimney?: readonly [number, number, number];
  /** One can go in: walls instead of a block, and the door stands open. What is inside is drawn by kit/vale/rooms.ts. */
  open?: boolean;
}

/** Timber-framed building, door on +z, body inside w x d. */
export function house(o: HouseSpec, d: Detail): Prop {
  const out: Prop = [], foot = o.footing ?? 0.55, plaster = o.plaster ?? PLASTER, jet = o.jetty ?? 0, floor = o.floor ?? o.wall;
  const W = o.w - 0.3, D = o.d - 0.3;
  const gap = [o.doorX ?? 0, (o.doorW ?? 1.3) + 0.1, (o.doorH ?? 2.45) + 0.05] as const, open = o.open === true && !d && !o.noDoor;
  out.push(part(open ? hollow(o.w, o.d, -0.35, foot, 0.34, [gap[0], gap[1] + 0.1, gap[2]]) : block(o.w, foot + 0.35, o.d, d ? { y0: -0.35 } : { bev: 0.07, y0: -0.35 }), stone(foot + 0.4)));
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
  if (!d) {
    const beams: Poly[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      beams.push(xf(block(0.24 * FAT, floor - foot + 0.1, 0.24 * FAT, { y0: foot }), { p: [(sx * W) / 2, 0, (sz * D) / 2] }));
      if (jet > 0) beams.push(xf(block(0.24 * FAT, o.wall - floor, 0.24 * FAT, { y0: floor }), { p: [(sx * W2) / 2, 0, (sz * D2) / 2] }), xf(block(0.18 * FAT, 0.8, 0.18 * FAT), { p: [(sx * W) / 2, floor - 0.35, sz * (D / 2 + jet * 0.5)], r: [sz * 0.55, 0, 0] }));
    }
    const rail = (y: number, w: number, dd: number) => { for (const s of [-1, 1]) beams.push(xf(block(w + 0.1, 0.18 * FAT, 0.16 * FAT), { p: [0, y, (s * dd) / 2] }), xf(block(0.16 * FAT, 0.18 * FAT, dd + 0.1), { p: [(s * w) / 2, y, 0] })); };
    rail(o.wall - 0.06, W2, D2);
    if (floor < o.wall) rail(floor + 0.05, W2, D2);
    // Braces: always outward and down from the corner, so the frame looks like it is holding something up.
    for (const s of [-1, 1]) {
      beams.push(xf(block(0.14 * FAT, 1.5, 0.12 * FAT), { p: [s * (W2 / 2 - 0.55), o.wall - 0.8, zf], r: [0, 0, s * 0.62] }));
      if (floor < o.wall) beams.push(xf(block(0.12 * FAT, 1.4, 0.14 * FAT), { p: [(s * W2) / 2, o.wall - 0.8, D2 / 2 - 0.6], r: [-0.62, 0, 0] }));
    }
    if (o.gableFront) beams.push(xf(block(0.16 * FAT, o.rise * 0.86, 0.14 * FAT, { y0: o.wall }), { p: [0, 0, zf] }), xf(block(span * 0.5, 0.15 * FAT, 0.14 * FAT), { p: [0, o.wall + o.rise * 0.42, zf] }));
    out.push(part(join(...beams), timber));
  }
  const dh = o.doorH ?? 2.45, dw = o.doorW ?? 1.3, dx = o.doorX ?? 0;
  if (o.noDoor) { /* Another part of the house has one. */ } else if (d) out.push(part(xf(block(dw, dh, 0.14, { y0: 0 }), { p: [dx, 0.05, zg] }), { c: PAL.leatherDark, surf: 'timber' })); else out.push(...(open ? openDoor : door)(dw, dh, [dx, 0.05, zg + 0.04]));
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
  return [part(mast, { c: PAL.woodDark, top: 0.1 }), part(flag, { c: (f: Facet) => (clothRow(f.g, 2) === 0 ? PAL.brass : c), v: 0.07, sway: (x) => Math.abs(x - p[0]) * 0.13, surf: 'cloth' })];
}

/** Coursed stone texture for big walls: a few proud blocks, not a brick wall. */
export function quoins(w: number, h: number, dd: number, y0: number): Poly {
  const out: Poly[] = [], n = Math.max(2, Math.round(h / 1.5));
  for (let i = 0; i < n; i++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(xf(block(i % 2 ? 0.62 : 0.42, (h / n) * 0.94, i % 2 ? 0.42 : 0.62, { y0: 0 }), { p: [sx * (w / 2 - 0.12), y0 + (i * h) / n, sz * (dd / 2 - 0.12)] }));
  return join(...out);
}
export const rope = (pts: readonly V3[], r = 0.04): Poly => tube(pts, pts.map(() => r), 4);
