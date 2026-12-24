import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { gableRoof, iron, lit, moved, plank, PLASTER, brass, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { wall } from '../places/masonry.ts';
import { part, type Prop } from '../prop.ts';

/** What joins one house to the next, so that a row of them becomes a street: what goes over an alley, and the way into a yard. */
const leaf: Paint = { c: (f) => (f.g % 3 ? '#566436' : '#68743f'), v: 0.14, top: 0.24, surf: 'leaf' };
const lantern = (p: V3, d: Detail): Prop => [part(xf(loft([{ y: -0.17, r: 0.1 }, { y: 0.13, r: 0.14 }], { n: 6 }), { p }), { ...lit, glow: 1 }), ...(d ? [] : [part(xf(join(loft([{ y: 0.13, r: 0.18 }, { y: 0.32, r: 0.03 }], { n: 6 }), loft([{ y: -0.22, r: 0.11 }, { y: -0.17, r: 0.13 }], { n: 6 }), tube([[0, 0.3, 0], [0, 0.55, 0]], [0.015, 0.015], 3)), { p }), iron)])];
/** Green that has come over the wall and hangs there. */
const trailing = (seed: number, pts: readonly V3[], r: number, d: Detail): Poly => { const q = mulberry32(seed); return join(...pts.filter((_, i) => !d || i % 2 === 0).map((p) => xf(rock(q, r * (d ? 1.35 : 0.75 + q() * 0.6), { detail: d ? 0 : 1, cuts: 0, rough: 0.24, squash: [1.25, 0.8, 0.75] }), { p: [p[0] + (q() - 0.5) * 0.12, p[1] + (q() - 0.5) * 0.12, p[2]] }))); };

/** Over an alley 2.4 metres wide, from the corner of one house to the corner of the next. One walks through under it. */
export function alleyArch(v: number, d: Detail): Prop {
  const n = d ? 6 : 14, w = 1.02;
  if (v === 0) {
    // A round arch of field stone, a lantern in it, and ivy that nobody has cut.
    const under = (x: number): number => (Math.abs(x) >= w ? 0 : 1.72 + Math.sqrt(Math.max(0, w * w - x * x))), top = (x: number): number => 3.62 + 0.24 * (1 - Math.abs(x) / 1.5);
    const jambs = join(...[-1, 1].map((s) => xf(block(0.62, 1.9, 0.5, { y0: -0.4 }), { p: [s * 1.32, 0, 0] }))), over = wall(-1.6, 1.6, n, (x) => Math.max(1.45, under(x)), top, -0.23, 0.23);
    const ring = d ? [] : Array.from({ length: 9 }, (_, i) => { const a = ((i - 4) / 9) * Math.PI; return xf(block(0.31, 0.27, 0.58, { bev: 0.03 }), { r: [0, 0, -a], p: [Math.sin(a) * (w + 0.1), 1.72 + Math.cos(a) * (w + 0.1), 0] }); });
    return [part(join(jambs, over), stone(1.6)), ...(ring.length ? [part(join(...ring), { ...stone(5), c: '#857c6b' })] : []), part(trailing(11, [[-1.3, 3.75, 0.1], [-0.9, 3.85, 0.18], [-0.45, 3.8, 0.24], [0.1, 3.88, 0.1], [-1.35, 3.3, 0.28], [-1.4, 2.8, 0.28], [-1.05, 3.35, 0.26], [0.7, 3.8, 0.16], [1.2, 3.7, 0.12], [-1.42, 2.3, 0.26]], 0.3, d), leaf), ...lantern([0, 2.3, 0], d)];
  }
  if (v === 1) {
    // Two posts, a beam, a little roof of its own.
    const out: Prop = [part(join(...[-1, 1].flatMap((s) => [xf(block(0.22, 2.9, 0.24, { y0: -0.4 }), { p: [s * 1.12, 0, 0] }), xf(block(0.12, 0.86, 0.14), { p: [s * 0.82, 2.18, 0], r: [0, 0, s * 0.8] })]), xf(block(2.9, 0.24, 0.28, { bev: 0.03 }), { p: [0, 2.6, 0] })), timber)];
    out.push(...moved(gableRoof({ len: 2.7, span: 0.95, eave: 2.72, rise: 0.62, over: 0.18, ends: 0.12, kind: 'shingle', color: '#583f30' }, 1), {}), ...lantern([0, 2.2, 0], d));
    return out;
  }
  // The room over the alley: both houses say that it is theirs.
  const y = 2.75, out: Prop = [part(block(3.2, 1.75, 2.3, { y0: y }), { c: PLASTER, v: 0.05, top: 0.05, surf: 'plaster' })];
  out.push(part(join(xf(block(3.3, 0.26, 2.5), { p: [0, y, 0] }), xf(block(3.3, 0.17, 2.42), { p: [0, y + 1.72, 0] }), ...(d ? [] : [-1, 1].flatMap((z) => [-0.72, 0.72].flatMap((x) => [xf(block(0.16, 1.75, 0.12, { y0: y }), { p: [x, 0, z * 1.16] }), xf(block(0.12, 1.0, 0.1), { p: [x * 1.55, y + 0.86, z * 1.16], r: [0, 0, (x > 0 ? -1 : 1) * 0.72] })]))), ...[-1, 1].flatMap((s) => [-0.8, 0.8].map((z) => xf(block(0.13, 0.95, 0.15), { p: [s * 0.95, y - 0.42, z], r: [0, 0, s * 0.8] })))), timber));
  for (const z of [1, -1]) out.push(part(xf(block(0.72, 0.82, 0.08), { p: [0, y + 0.92, z * 1.17] }), lit), ...(d ? [] : [part(join(xf(block(0.06, 0.82, 0.13), { p: [0, y + 0.92, z * 1.18] }), xf(block(0.72, 0.05, 0.12), { p: [0, y + 0.95, z * 1.18] }), xf(block(1.0, 0.11, 0.24), { p: [0, y + 0.46, z * 1.2] })), timber)]));
  out.push(...gableRoof({ len: 2.9, span: 2.3, eave: y + 1.75, rise: 1.15, over: 0.3, ends: 0.1, kind: 'shingle', color: '#593933' }, d), ...lantern([0.3, 2.15, 0.95], d));
  return out;
}

/** Into the yard: two piers and a gate that has been standing open since the hinge went. 2.7 metres over all. */
export function yardGate(v: number, d: Detail): Prop {
  const out: Prop = [];
  if (v === 0) {
    out.push(part(join(...[-1, 1].map((s) => xf(block(0.5, 2.1, 0.52, { y0: -0.4, bev: 0.04 }), { p: [s * 1.18, 0, 0] }))), stone(1.2)), part(join(...[-1, 1].flatMap((s) => [xf(block(0.64, 0.16, 0.66, { bev: 0.04 }), { p: [s * 1.18, 1.76, 0] }), xf(rock(mulberry32(5), 0.24, { detail: d ? 0 : 2, cuts: 0, rough: 0.03 }), { p: [s * 1.18, 2.06, 0] })])), { ...stone(6), c: '#857c6b' }));
    out.push(part(trailing(17, [[1.3, 1.9, 0.2], [1.4, 1.5, 0.26], [1.35, 1.0, 0.28], [1.0, 1.95, 0.1], [1.42, 0.5, 0.26]], 0.24, d), leaf));
  } else out.push(part(join(...[-1, 1].map((s) => xf(block(0.24, 2.9, 0.26, { y0: -0.4 }), { p: [s * 1.12, 0, 0] })), xf(block(2.9, 0.2, 0.24, { bev: 0.03 }), { p: [0, 2.45, 0] }), ...[-1, 1].map((s) => xf(block(0.12, 0.7, 0.12), { p: [s * 0.88, 2.15, 0], r: [0, 0, s * 0.8] }))), timber), ...gableRoof({ len: 2.6, span: 1.1, eave: 2.52, rise: 0.6, over: 0.2, ends: 0.2, kind: 'thatch', color: '#78633f' }, 1));
  // The leaf, turned into the yard.
  const boards = join(...[0, 1, 2, 3, 4].filter((i) => !d || i % 2 === 0).map((i) => xf(block(d ? 0.42 : 0.24, 1.32 + (i % 2) * 0.07, 0.06, { y0: 0.12 }), { p: [0.2 + i * 0.27, 0, 0] })), xf(block(1.4, 0.12, 0.09), { p: [0.72, 0.42, 0.05] }), xf(block(1.4, 0.12, 0.09), { p: [0.72, 1.16, 0.05] }));
  out.push(part(xf(boards, { r: [0, 1.22, 0], p: [-0.92, 0, -0.1] }), plank));
  return out;
}

// ── In the middle ───────────────────────────────────────────────────────────────

/** A foot for something people are proud of: two steps to sit on, a block, a plate. 2.6 metres across. */
const carved = (c: string, dark: string): Paint => ({ v: 0.05, top: 0.22, c: (f) => (f.g % 4 === 0 ? dark : c), surf: 'stone' });
const plinth = (h: number, d: Detail, c = '#a39a88', shade = '#857c6c'): Prop => [part(join(block(2.6, 0.56, 2.2, { y0: -0.3, bev: 0.06 }), block(2.2, 0.3, 1.8, { y0: 0.24, bev: 0.05 }), block(1.9, h - 0.5, 1.3, { y0: 0.5, tx: 0.95, tz: 0.95, bev: 0.05 }), block(2.1, 0.18, 1.5, { y0: h - 0.14, bev: 0.05 })), stone(4, c, shade)), ...(d ? [] : [part(xf(block(0.95, 0.42, 0.05), { p: [0, h * 0.6, 0.65] }), brass)])];

/** The stone sheep of Wethercross. She has carried a bell for four hundred years, and every child in town has sat on her. */
export function stoneSheep(_v: number, d: Detail): Prop {
  const top = 1.45, r = mulberry32(41), wool: Poly[] = [], y = top + 1.12, fleece = carved('#d3ccba', '#c1b9a6'), body = xf(rock(r, 1, { detail: d ? 1 : 2, cuts: 0, rough: 0.05 }), { p: [-0.1, y, 0], s: [1.12, 0.68, 0.6] });
  // Locks in rows, like tiles on a barrel.
  if (!d) for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) { const x = -0.92 + i * 0.33, a = -1.95 + k * 0.65 + (i % 2) * 0.3, q = Math.sqrt(Math.max(0.12, 1 - (x / 1.16) ** 2)); wool.push(xf(rock(r, 0.2 + r() * 0.05, { detail: 0, cuts: 0, rough: 0.12 }), { p: [-0.1 + x, y + Math.cos(a) * 0.64 * q, Math.sin(a) * 0.56 * q] })); }
  const legs = join(...([[-0.78, -0.3], [-0.72, 0.32], [0.55, -0.32], [0.62, 0.28]] as const).map(([x, z], i) => tube([[x, y - 0.3, z], [x + 0.03 - (i % 2) * 0.08, top + 0.42, z], [x + 0.02, top + 0.02, z]], [0.21, 0.12, 0.14], d ? 4 : 6)));
  // Her head is turned to whoever comes out of the inn.
  const face = { p: [1.12, y + 0.62, 0.12] as V3, r: [0.1, 0.55, -0.35] as V3 }, neck = tube([[0.62, y + 0.1, 0], [0.95, y + 0.42, 0.06], [1.12, y + 0.66, 0.1]], [0.46, 0.36, 0.26], d ? 5 : 8);
  const head = xf(join(xf(loft([{ y: -0.3, r: 0.2 }, { y: 0, rx: 0.25, rz: 0.23 }, { y: 0.34, rx: 0.17, rz: 0.16 }, { y: 0.52, rx: 0.13, rz: 0.12 }, { y: 0.58, r: 0.05 }], { n: d ? 5 : 8 }), { r: [0, 0, -1.75] }), ...[-1, 1].map((s) => xf(rock(r, 0.14, { detail: 0, cuts: 0, squash: [0.7, 0.45, 1.6] }), { p: [-0.02, 0.06, s * 0.36], r: [s * 0.4, 0, 0] }))), face);
  const curl = (s: number): Poly => tube(Array.from({ length: d ? 6 : 11 }, (_, i): V3 => { const t = i / (d ? 5 : 10), a = 0.6 - t * 5.4, q = 0.33 - t * 0.19; return [Math.cos(a) * q - 0.1, Math.sin(a) * q + 0.06, s * (0.2 + t * 0.2)]; }), Array.from({ length: d ? 6 : 11 }, (_, i) => 0.115 * (1 - (i / (d ? 5 : 10)) * 0.72)), d ? 4 : 6);
  const out: Prop = [...plinth(top, d), part(join(body, neck, ...wool), fleece), part(join(legs, head), carved('#aea594', '#a19886')), part(xf(join(curl(-1), curl(1)), face), carved('#c4b99f', '#aa9f86'))];
  // The bell is real. So are the flowers, on most days.
  out.push(part(xf(loft([{ y: 0.24, r: 0.03 }, { y: 0.17, r: 0.13 }, { y: -0.08, r: 0.19 }, { y: -0.15, r: 0.23 }], { n: d ? 6 : 10 }), { p: [1.02, y - 0.16, 0.26] }), brass), part(tube([[0.72, y + 0.5, 0.38], [0.98, y + 0.16, 0.4], [1.2, y + 0.24, 0.16], [1.16, y + 0.5, -0.22], [0.86, y + 0.78, -0.3], [0.68, y + 0.8, 0.12], [0.72, y + 0.5, 0.38]], [0.035], 4), { c: PAL.leather, v: 0.05 }));
  if (!d) out.push(part(join(...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return xf(rock(r, 0.07 + r() * 0.03, { detail: 0, cuts: 0 }), { p: [0.9 + Math.cos(a) * 0.34 - Math.sin(a) * 0.1, y + 0.42 + Math.cos(a) * -0.34, Math.sin(a) * 0.46] }); })), { c: (f) => ['#b8574c', '#d9c78f', '#c9b9c4', '#6d7a42'][f.g % 4]!, v: 0.08, surf: 'leaf' }));
  return out;
}
