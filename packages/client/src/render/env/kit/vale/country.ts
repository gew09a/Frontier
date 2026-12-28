import { BUILDS } from '../../../materials/way.ts';
import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly } from '../../../materials/geo/index.ts';
import { carver, chimney, door, extrude, gableRoof, hollow, iron, openDoor, plank, stone, timber, windowAt, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { bony, straw, wheel } from './street.ts';

/** Farm, wood and lake: things people built with what grew or swam next to them. */
const TAU = Math.PI * 2;
const log: Paint = { c: '#54422f', v: 0.08, top: 0.12, surf: 'bark' };
const hide = (c: string): Paint => ({ c, v: 0.05, top: 0.1, surf: 'cloth' });
const lying = (len: number, r: number, n: number): Poly => xf(loft([{ y: -len / 2, r }, { y: len / 2, r: r * 0.94 }], { n }), { r: [0, 0, Math.PI / 2] });

/** The Brannocks' barn: a broken-backed roof in two pitches, doors that no longer meet, a hoist over the loft. */
export function barn(_v: number, d: Detail, open = false): Prop {
  const red = '#5b3029', W = 9.6, D = 12.6, eave = 4.0, knee = 6.6, top = 8.8, out: Prop = [];
  const profile = [[-W / 2, -0.3], [W / 2, -0.3], [W / 2, eave], [W * 0.31, knee], [0, top], [-W * 0.31, knee], [-W / 2, eave]] as const;
  // extrude() runs along x; turned a quarter, the gable faces +z.
  const turn = (p: Poly): Poly => xf(p, { r: [0, Math.PI / 2, 0] });
  // Walls of planks and nothing between them, for a barn one can walk into.
  const gable = [[-W / 2, eave], [W / 2, eave], [W * 0.31, knee], [0, top], [-W * 0.31, knee]] as const;
  out.push(part(open ? join(hollow(W, D, -0.3, eave, 0.22, [0, 3.5, 3.35]), turn(extrude(gable, -D / 2, -D / 2 + 0.22)), turn(extrude(gable, D / 2 - 0.22, D / 2))) : turn(extrude(profile, -D / 2, D / 2)), { c: red, v: 0.05, top: 0.05, fade: [0, 2.4, 0.55], surf: 'timber' }), part(open ? hollow(W + 0.2, D + 0.2, -0.35, 0.4, 0.34, [0, 3.5, 1]) : block(W + 0.2, 0.75, D + 0.2, { y0: -0.35 }), stone(0.6)));
  // Roof planes: laid over in strips, and sagging between the frames.
  const strips = d ? 1 : 7, planes: Poly[] = [];
  for (const s of [-1, 1]) for (const [z0, y0, z1, y1] of [[W / 2 + 0.42, eave - 0.42, W * 0.31, knee], [W * 0.31 + 0.12, knee - 0.02, 0, top]] as const) for (let k = 0; k < strips; k++) {
    const a = -D / 2 - 0.5 + ((D + 1) * k) / strips, b = a + (D + 1) / strips + 0.01;
    planes.push(extrude([[s * z0, y0], [s * z0, y0 + 0.24], [s * z1, y1 + 0.22], [s * z1, y1]], a, b));
  }
  const sag = (p: Poly): Poly => (d ? p : warp(p, (x, y, z) => [x, y - 0.34 * (1 - Math.min(1, Math.abs(x) / 6.8) ** 2) * Math.max(0, (y - eave) / 5), z]));
  out.push(part(turn(sag(join(...planes))), { c: (f) => (f.ny < 0 ? PAL.leatherDark : '#4d463c'), v: 0.06, top: 0.14, surf: 'slate' }));
  // Doors, one of them off its upper hinge; the loft stands open over them.
  const boards = '#4a3a2c', cream = '#8a806a';
  const leaves: readonly (readonly [x: number, y: number, z: number, turn: number])[] = open ? [[-2.55, 0.25, D / 2 + 0.55, 0.6], [2.5, 0.2, D / 2 + 0.7, -0.95]] : [[-0.92, 0.25, D / 2 + 0.1, 0], [1.35, 0.2, D / 2 + 0.42, -0.42]];
  for (const [x, y, z, a] of leaves) out.push(part(xf(block(1.75, 3.1, 0.16, { y0: 0 }), { p: [x, y, z], r: [0, a, a ? -0.03 : 0] }), { c: boards, v: 0.06, surf: 'timber' }));
  if (!open) out.push(part(xf(block(3.4, 3.0, 0.1, { y0: 0 }), { p: [0.05, 0.25, D / 2 + 0.02] }), { c: '#15110f', v: 0.02, surf: 'none' }));
  out.push(part(xf(block(1.5, 1.5, 0.12), { p: [0, 5.9, D / 2 + 0.03] }), { c: '#1a1512', surf: 'none' }), part(join(xf(block(0.22, 0.24, 2.0), { p: [0, 7.5, D / 2 + 0.6] }), xf(block(0.16, 0.9, 0.16), { p: [0, 7.2, D / 2 + 0.4], r: [0.8, 0, 0] })), timber));
  const frame: Poly[] = [];
  for (const s of [-1, 1]) frame.push(xf(block(0.24, 3.4, 0.2, { y0: 0 }), { p: [s * 1.95, 0.2, D / 2 + 0.06] }), xf(block(0.2, 1.7, 0.16), { p: [s * 0.86, 5.9, D / 2 + 0.06] }), xf(block(0.24, eave, 0.24, { y0: 0 }), { p: [s * (W / 2 - 0.1), 0.2, D / 2 + 0.02] }));
  frame.push(xf(block(4.1, 0.24, 0.2), { p: [0, 3.55, D / 2 + 0.06] }), xf(block(2.0, 0.2, 0.18), { p: [0, 6.75, D / 2 + 0.06] }), xf(block(W, 0.2, 0.16), { p: [0, eave, D / 2 + 0.05] }));
  if (!d) for (const s of [-1, 1]) for (const z of [-4, 0, 4]) frame.push(xf(block(0.16, eave, 0.2, { y0: 0 }), { p: [s * (W / 2 + 0.02), 0.1, z] }));
  out.push(part(join(...frame), { c: cream, v: 0.1, top: 0.1, surf: 'timber' }));
  if (d) return out;
  out.push(part(join(...leaves.map(([x, , z, a]) => xf(join(xf(block(0.16, 3.3, 0.06), { r: [0, 0, 0.52] }), xf(block(1.6, 0.18, 0.06), { p: [0, 1.35, 0] }), xf(block(1.6, 0.18, 0.06), { p: [0, -1.35, 0] })), { p: [x + Math.sin(a) * 0.11, 1.8, z + Math.cos(a) * 0.11], r: [0, a, 0] }))), { c: cream, v: 0.1, surf: 'timber' }));
  // Hay hanging out of the loft, a ladder, a wheel that waits for its cart.
  const r = mulberry32(3);
  out.push(part(join(xf(rock(r, 0.7, { detail: 1, cuts: 0, rough: 0.2, squash: [1, 0.55, 0.5] }), { p: [0.1, 5.4, D / 2 + 0.05] }), xf(rock(r, 0.6, { detail: 1, cuts: 0, rough: 0.2, squash: [1.2, 0.5, 0.9] }), { p: [2.9, 0.15, D / 2 + (BUILDS ? 0.55 : 0.6)] })), straw), part(xf(wheel(0.62, 0.1), { p: [-3.3, 0.6, D / 2 + 0.35], r: [0, Math.PI / 2, 0.25] }), timber));
  out.push(part(join(...[-0.22, 0.22].map((x) => tube([[-3.0 + x, 0, D / 2 + 1.0], [-1.7 + x * 0.9, 5.3, D / 2 + 0.2]], [0.045, 0.04], 5)), ...Array.from({ length: 9 }, (_, i) => { const t = (i + 0.6) / 10; return xf(block(0.5, 0.05, 0.05), { p: [-3.0 + 1.3 * t, 5.3 * t, D / 2 + 1.0 - 0.8 * t] }); })), plank));
  return out;
}

export function haystack(v: number, d: Detail): Prop {
  const r = mulberry32(v + 14), n = d ? 8 : 14, out: Prop = [part(warp(loft([{ y: -0.1, r: 1.28 }, { y: 0.5, r: 1.36 }, { y: 1.1, r: 1.12 }, { y: 1.65, r: 0.62 }, { y: 2.0, r: 0.12 }], { n }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.07 * Math.sin(a * 3 + v) + 0.05 * Math.sin(a * 7 + y * 4); return [x * k + y * 0.05, y, z * k]; }), { ...straw, fade: [0, 0.8, 0.62] })];
  out.push(part(tube([[0.06, 0.2, 0], [0.1, 2.5, 0.02]], [0.05, 0.035], 5), timber));
  if (!d) out.push(part(join(tube([[1.3, 0, 0.7], [0.72, 1.7, 0.42]], [0.028, 0.026], 5), ...[-0.1, 0, 0.1].map((x) => tube([[0.72 + x, 1.7, 0.42 - x], [0.62 + x, 2.05, 0.36 - x]], [0.014, 0.006], 3))), plank), part(join(...Array.from({ length: 9 }, () => { const a = r() * TAU, q = 1.3 + r() * 0.4; return xf(rock(r, 0.2, { detail: 0, cuts: 0, squash: [1.6, 0.35, 1] }), { p: [Math.sin(a) * q, 0.03, Math.cos(a) * q], r: [0, a, 0] }); })), straw));
  return out;
}

/** Four metres of what is left of a fence. */
export function railFence(v: number, d: Detail): Prop {
  const r = mulberry32(v + 8), posts: Poly[] = [], rails: Poly[] = [];
  for (const x of [-1.86, 0, 1.86]) posts.push(xf(loft([{ y: -0.3, r: 0.095 }, { y: 0.9 + r() * 0.3, r: 0.08 }, { y: 1.12 + r() * 0.2, r: 0.03 }], { n: d ? 4 : 7 }), { p: [x, 0, 0], r: [(r() - 0.5) * 0.14, r() * 3, (r() - 0.5) * 0.16] }));
  const rail = (y: number, x0: number, x1: number, dy: number): void => { rails.push(tube([[x0, y, 0.09], [(x0 + x1) / 2, y + dy * 0.4 - 0.03, 0.1], [x1, y + dy, 0.09]], [0.055, 0.06, 0.05], d ? 4 : 6)); };
  rail(0.88, -2.02, 2.02, 0.03);
  // Second rail: whole, broken, or down in the grass at one end.
  if (v === 0) rail(0.48, -2.02, 2.02, -0.02); else if (v === 1) rail(0.46, -2.02, 0.5, -0.2); else rail(0.5, -2.02, 2.02, -0.44);
  return [part(join(...posts), log), part(join(...rails), { ...log, surf: 'timber' })];
}

export function scarecrow(_v: number, d: Detail): Prop {
  const n = d ? 6 : 10, coat = '#4b4339';
  const out: Prop = [
    part(join(tube([[0, -0.2, 0], [0.03, 1.2, 0], [0, 2.1, 0.02]], [0.06, 0.055, 0.045], 6), tube([[-0.95, 1.52, 0.02], [0, 1.62, 0], [0.92, 1.44, 0.03]], [0.035, 0.045, 0.03], 5)), timber),
    part(join(loft([{ y: 0.55, rx: 0.42, rz: 0.26 }, { y: 1.0, rx: 0.27, rz: 0.19 }, { y: 1.55, rx: 0.33, rz: 0.2 }, { y: 1.7, r: 0.12 }], { n }), ...[-1, 1].map((s) => tube([[s * 0.24, 1.58, 0], [s * 0.58, 1.55, 0.01], [s * 0.86, 1.36, 0.02]], [0.13, 0.12, 0.17], n))), hide(coat)),
    part(xf(rock(mulberry32(6), 0.2, { detail: 1, cuts: 0, rough: 0.05, squash: [0.95, 1.1, 0.95] }), { p: [0.02, 1.93, 0.03], r: [0.2, 0, 0.12] }), hide('#8b7b5a')),
    part(join(loft([{ y: 2.02, r: 0.42, tx: 0.12 }, { y: 2.06, r: 0.4, tx: 0.12 }], { n }), loft([{ y: 2.05, r: 0.21 }, { y: 2.3, r: 0.13, x: 0.03 }, { y: 2.46, r: 0.02, x: 0.12 }], { n })), hide('#3f362b')),
    part(xf(block(0.3, 0.05, 0.05), { p: [0.01, 1.88, 0.23], r: [0, 0, 0.1] }), { c: '#1c1714', surf: 'none' }),
  ];
  if (!d) {
    const r = mulberry32(2), wisps: Poly[] = [];
    for (const [x, y] of [[0.95, 1.36], [-0.95, 1.36], [0, 0.55], [0.15, 0.55], [-0.18, 0.55], [0.1, 1.72]] as const) for (let i = 0; i < 4; i++) wisps.push(tube([[x, y, 0.02], [x + (r() - 0.5) * 0.2 + Math.sign(x) * 0.1, y - 0.14 - r() * 0.14, 0.02 + (r() - 0.5) * 0.2]], [0.03, 0.004], 3));
    out.push(part(join(...wisps), straw), part(xf(cloth({ w0: 0.5, w1: 0.4, len: 0.62, cols: 3, rows: 3, hem: (u) => 0.16 * Math.sin(u * 7) }), { p: [0, 1.0, -0.2], r: [0.15, Math.PI, 0] }), { ...hide('#5b2a28'), sway: (_x, y) => Math.max(0, 1 - y) * 0.12 }));
  }
  return out;
}

/** Jory's lodge: whole logs, a turf-heavy roof, antlers over the door. */
export function lodge(_v: number, d: Detail, open = false): Prop {
  const way = open && !d, out: Prop = [part(way ? hollow(7.7, 5.7, -0.35, 0.35, 0.5, [-0.9, 1.5, 1]) : block(7.7, 0.7, 5.7, { y0: -0.35 }), stone(0.6))], rows = d ? 4 : 9, n = d ? 5 : 9, logs: Poly[] = [], h = 2.75;
  for (let i = 0; i < rows; i++) {
    const y = 0.45 + ((i + 0.5) * h) / rows, r = (h / rows) * 0.54;
    for (const s of [-1, 1]) logs.push(...(way && s > 0 && y < 2.55 ? [xf(lying(2.15, r, n), { p: [-2.72, y, 2.45] }), xf(lying(3.95, r, n), { p: [1.82, y, 2.45] })] : [xf(lying(7.6, r, n), { p: [0, y, s * 2.45] })]), xf(lying(5.9, r, n), { r: [0, Math.PI / 2, 0], p: [s * 3.45, y + (d ? 0 : h / rows / 2), 0] }));
  }
  out.push(part(join(...logs), log), part(way ? hollow(6.7, 4.7, 0.3, h + 0.5, 0.08, [-0.9, 1.5, 2.5]) : xf(block(6.6, h + 0.2, 4.6, { y0: 0.3 }), {}), { c: '#241c17', surf: 'none' }));
  out.push(...gableRoof({ len: 7.2, span: 5.2, eave: 3.15, rise: 2.35, kind: 'thatch', color: '#5a5a3c', over: 0.75, ends: 0.55 }, d));
  out.push(part(join(...[-1, 1].map((s) => xf(extrude([[-2.5, 3.1], [2.5, 3.1], [0, 5.35]], -0.12, 0.12), { p: [s * 3.4, 0, 0] }))), { c: '#4b3a2b', v: 0.05, surf: 'timber' }), ...chimney([2.4, 0, -1.5], 6.4, 1.05));
  out.push(...(d ? [part(xf(block(1.3, 2.3, 0.2, { y0: 0.2 }), { p: [-0.9, 0.1, 2.82] }), { c: PAL.leatherDark, surf: 'timber' as const })] : way ? openDoor(1.3, 2.4, [-0.9, 0.05, 2.7]) : door(1.25, 2.25, [-0.9, 0.38, 2.66])), ...windowAt(0.8, 0.7, [1.6, 1.85, d ? 2.86 : 2.7], 0, d, null), ...windowAt(0.8, 0.7, [-0.8, 1.85, d ? -2.86 : -2.7], Math.PI, d, null));
  if (d) return out;
  // Antlers over the door, a bearskin drying on the wall.
  out.push(part(join(...[-1, 1].flatMap((s) => [tube([[-0.9, 3.05, 2.75], [-0.9 + s * 0.42, 3.3, 2.95], [-0.9 + s * 0.62, 3.85, 2.9]], [0.045, 0.036, 0.008], 6), tube([[-0.9 + s * 0.3, 3.22, 2.9], [-0.9 + s * 0.34, 3.62, 3.05]], [0.03, 0.006], 5), tube([[-0.9 + s * 0.48, 3.44, 2.94], [-0.9 + s * 0.82, 3.66, 3.02]], [0.026, 0.006], 5)]), xf(rock(mulberry32(2), 0.15, { detail: 1, cuts: 0, squash: [0.8, 1.2, 0.8] }), { p: [-0.9, 3.0, 2.78] })), bony));
  out.push(part(xf(warp(cloth({ w0: 1.5, w1: 1.1, len: 1.7, cols: 6, rows: 5, thick: 0.05, hem: (u) => 0.28 * Math.cos(u * 5) }), (x, y, z) => [x * (1 + 0.16 * Math.sin(y * 4)), y, z]), { p: [3.72, 2.8, 0.2], r: [0, Math.PI / 2, 0] }), hide('#3f3026')));
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.2, 2.9, 0.2, { y0: 0 }), { p: [-0.9 + s * 1.25, 0.05, 3.25] })), xf(block(2.9, 0.18, 0.22), { p: [-0.9, 2.95, 3.25] })), timber));
  return out;
}

export function peltRack(v: number, d: Detail): Prop {
  const out: Prop = [part(join(...[-1, 1].flatMap((s) => [tube([[s * 1.05, -0.2, 0.22], [s * 1.0, 2.0, -0.05]], [0.06, 0.045], 6), tube([[s * 1.05, -0.2, -0.24], [s * 1.0, 2.0, 0.05]], [0.06, 0.045], 6)]), xf(lying(2.4, 0.05, 6), { p: [0, 1.88, 0] })), { ...timber, c: PAL.wood })];
  const pelt = (x: number, w: number, len: number, c: string, k: number): Prop[number] => carver.told ? carver.told({ what: 'part', name: 'hide', to: [w, len, 0.05], c }, [x, 1.86 - len / 2, 0.06])[0]! : part(xf(warp(cloth({ w0: w, w1: w * 0.7, len, cols: d ? 3 : 6, rows: d ? 3 : 6, thick: 0.045, hem: (u) => 0.22 * Math.cos(u * 6 + k) }), (px, y, z) => [px * (1 + 0.2 * Math.sin(y * 4.2 + k)), y, z + 0.05 * Math.sin(px * 6)]), { p: [x, 1.84, 0.06] }), { ...hide(c), sway: (_x, y) => Math.max(0, 1.8 - y) * 0.03 });
  out.push(pelt(-0.5, 0.86, 1.25, '#5a4634', v), pelt(0.52, 0.8, 1.05, v ? '#4a4742' : '#6b5a46', v + 2));
  return out;
}

export function logPile(_v: number, d: Detail): Prop {
  const r = mulberry32(19), n = d ? 6 : 10, out: Poly[] = [], ends: Poly[] = [];
  for (const [row, count] of [[0, 5], [1, 4], [2, 2]] as const) for (let i = 0; i < count; i++) {
    const rad = 0.17 + r() * 0.03, z = -0.66 + row * 0.17 + i * 0.335 + (r() - 0.5) * 0.03, y = rad + row * 0.3, x = (r() - 0.5) * 0.14, len = 2.5 + r() * 0.25;
    out.push(xf(lying(len, rad, n), { p: [x, y, z], r: [0, (r() - 0.5) * 0.04, 0] }));
    for (const s of [-1, 1]) ends.push(xf(loft([{ y: 0, r: rad * 0.9 }, { y: 0.02, r: rad * 0.86 }], { n, capBot: false }), { r: [0, 0, (-s * Math.PI) / 2], p: [x + (s * len) / 2 * (s > 0 ? 0.97 : 1), y, z] }));
  }
  const prop: Prop = [part(join(...out), log), part(join(...ends), { c: '#8a6f4c', v: 0.08, surf: 'timber' })];
  if (!d) prop.push(part(tube([[0.5, 0.9, 0.1], [0.72, 1.28, 0.55]], [0.03, 0.026], 5), plank), part(xf(block(0.09, 0.24, 0.3, { tz: 0.35 }), { p: [0.52, 0.93, 0.13], r: [-0.8, 0.3, 0] }), iron));
  return prop;
}

/** Reaches out from the shore at its origin's back; the deck is a hand above the water. +z is out over the lake. */
export function dock(_v: number, d: Detail): Prop {
  const r = mulberry32(27), out: Prop = [], posts: Poly[] = [], boards: Poly[] = [], L = 11;
  for (let z = -3.6; z <= L - 3.4; z += 2.4) for (const s of [-1, 1]) posts.push(xf(loft([{ y: -4.4, r: 0.13 }, { y: 0.55 + r() * 0.75, r: 0.115 }], { n: d ? 5 : 8 }), { p: [s * 1.02, 0, z], r: [(r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.1] }));
  const n = d ? 5 : 26;
  // A board or two have gone in; nobody has gone after them.
  for (let i = 0; i < n; i++) { if (!d && (i === 9 || i === 17)) continue; const w = L / n; boards.push(xf(block(2.05 + r() * 0.16, 0.07, w * (d ? 1 : 0.9)), { p: [(r() - 0.5) * 0.08, 0.36 + (r() - 0.5) * 0.03, -3.9 + (i + 0.5) * w], r: [0, (r() - 0.5) * 0.04, (r() - 0.5) * 0.02] })); }
  boards.push(...[-0.78, 0.78].map((x) => xf(block(0.14, 0.18, L), { p: [x, 0.24, L / 2 - 3.9] })));
  out.push(part(join(...posts), { ...log, fade: [-0.4, 0.3, 0.5] }), part(join(...boards), { c: '#5c5142', v: 0.12, top: 0.1, surf: 'timber' }));
  if (!d) out.push(part(join(xf(loft([{ y: 0, r: 0.19 }, { y: 0.1, r: 0.2 }, { y: 0.2, r: 0.16 }], { n: 12 }), { p: [0.6, 0.4, 4.6] }), tube([[1.02, 0.75, 6.0], [1.35, 0.2, 6.3], [1.7, 0.02, 6.7]], [0.022, 0.022, 0.022], 4)), { c: '#7d7052', surf: 'cloth' }));
  return out;
}

/** Clinker-built, tarred, three metres and a half. Floats when its place is over water. */
export function rowboat(v: number, d: Detail): Prop {
  const n = d ? 6 : 11, ribs = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = t * 2 - 1, w = Math.max(0.02, 0.68 * (1 - Math.abs(u) ** 2.6) + (t < 0.5 ? 0.12 * (1 - t * 2) : 0)); return { z: u * 1.85, w, keel: 0.02 + 0.34 * Math.abs(u) ** 3, rim: 0.52 + 0.22 * u * u }; });
  const p: number[] = [], f: number[] = [], g: number[] = [], m = 5;
  // Two skins, inside and out, each five strakes wide.
  for (const inner of [0, 1]) for (const q of ribs) for (let k = 0; k <= m; k++) { const a = (k / m) * Math.PI - Math.PI / 2, w = Math.max(0.005, q.w - inner * 0.05), y = q.keel + inner * 0.05 + (q.rim - q.keel - inner * 0.05) * (1 - Math.cos(a)) ** 0.75; p.push(Math.sin(a) * w, y, q.z * (1 - inner * 0.03)); }
  const row = m + 1, off = row * (n + 1);
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * row + k, b = a + 1, c = a + row, e = c + 1; f.push(a, b, e, a, e, c); g.push(k, k); f.push(off + a, off + e, off + b, off + a, off + c, off + e); g.push(m + k, m + k); }
  for (let i = 0; i < n; i++) for (const k of [0, m]) { const a = i * row + k, c = a + row; if (k) f.push(a, off + a, off + c, a, off + c, c); else f.push(a, off + c, off + a, a, c, off + c); g.push(20, 20); }
  const out: Prop = [part({ p, f, g }, { c: v ? '#46505a' : '#4a3a2c', v: 0.06, top: 0.1, surf: 'timber' }), part(join(...[-0.75, 0.35].map((z) => xf(block(1.16, 0.06, 0.26), { p: [0, 0.42, z] })), xf(block(0.34, 0.5, 0.07, { tx: 1.5, y0: 0.32 }), { p: [0, 0, -1.8] }), xf(block(0.1, 0.62, 0.12, { y0: 0.3 }), { p: [0, 0, 1.8] })), plank)];
  if (!d) out.push(part(join(...[-1, 1].map((s) => join(tube([[s * 0.16, 0.5, -1.2], [s * 0.34, 0.6, 1.3]], [0.028, 0.026], 5), xf(block(0.17, 0.03, 0.6, { bev: 0.01 }), { p: [s * 0.36, 0.61, 1.55], r: [-0.03, s * 0.07, 0] })))), plank));
  return out;
}

export function fishRack(_v: number, d: Detail): Prop {
  const poles = join(...[-1, 1].flatMap((s) => [tube([[s * 1.36, -0.2, 0.3], [s * 1.3, 1.95, -0.06]], [0.055, 0.04], 6), tube([[s * 1.36, -0.2, -0.3], [s * 1.3, 1.95, 0.06]], [0.055, 0.04], 6)]), ...[1.82, 1.2].map((y) => xf(lying(2.9, 0.035, 5), { p: [0, y, 0] })));
  const fish: Poly[] = [], r = mulberry32(4), n = d ? 5 : 11;
  for (const y of [1.8, 1.18]) for (let i = 0; i < n; i++) {
    const x = -1.12 + (i * 2.24) / (n - 1), k = 0.85 + r() * 0.4;
    fish.push(xf(join(loft([{ y: -0.4, rx: 0.02, rz: 0.012 }, { y: -0.26, rx: 0.075, rz: 0.03 }, { y: -0.1, rx: 0.062, rz: 0.03 }, { y: -0.02, rx: 0.02, rz: 0.015 }], { n: d ? 4 : 6 }), xf(block(0.13, 0.09, 0.015, { tx: 0.35 }), { p: [0, -0.43, 0] })), { p: [x, y, (r() - 0.5) * 0.06], r: [0, r() * 0.8, (r() - 0.5) * 0.2], s: k }));
  }
  return [part(poles, { ...timber, c: PAL.wood }), part(join(...fish), { c: '#80807a', v: 0.12, top: 0.1, surf: 'metal', sway: (_x, y) => (y < 1.7 ? 0.008 : 0.004) })];
}

