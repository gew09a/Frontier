import { block, join, loft, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, bronze, dice, flame, oak, oakDark, rust, type Piece } from './common.ts';

/** What a keeper has who bottles the weather: racks to the ceiling, the lens, and eight years of plates. */
const GLASS = ['#7fa9ad', '#93a88a', '#a9a48a', '#7c8fb0', '#b0bcc2'] as const;
const glass = (i: number): Paint => ({ c: GLASS[i % GLASS.length]!, v: 0.06, top: 0.3, surf: 'metal' });
const cork: Paint = { c: '#a5805a', v: 0.08, top: 0.12, surf: 'timber' };
const label: Paint = { c: '#e6dcc0', v: 0.04, top: 0.08, surf: 'none' };
const china: Paint = { c: '#dcdcd2', v: 0.03, top: 0.18, surf: 'none' };
const cloth: Paint = { c: '#9c9384', v: 0.08, top: 0.1, surf: 'cloth' };

const bottle = (r: number, h: number): Poly => loft([{ y: 0, r }, { y: h * 0.55, r }, { y: h * 0.72, r: r * 0.42 }, { y: h * 0.9, r: r * 0.36 }], { n: 7 });
/** Racks: every bottle upright, corked and labelled. The good ones (1) are larger, and fewer. */
function rack(v: number): Prop {
  const q = dice(v + 401), good = v === 1, rows = good ? [0.12, 1.12, 2.12] : [0.12, 0.86, 1.6, 2.34], n = good ? 6 : 9, by: Poly[][] = GLASS.map(() => []), corks: Poly[] = [], slips: Poly[] = [];
  rows.forEach((y) => { for (let i = 0; i < n; i++) {
    if (q() < 0.13) continue;
    const r = (good ? 0.2 : 0.13) * (0.85 + q() * 0.25), h = (good ? 0.82 : 0.56) * (0.8 + q() * 0.25), x = -1.62 + (i / (n - 1)) * 3.24 + (q() - 0.5) * 0.05, z = (q() - 0.5) * 0.12;
    by[Math.floor(q() * GLASS.length)]!.push(xf(bottle(r, h), { p: [x, y + 0.05, z] })); corks.push(xf(loft([{ y: 0, r: r * 0.3 }, { y: 0.07, r: r * 0.34 }], { n: 5 }), { p: [x, y + 0.03 + h * 0.9, z] })); slips.push(xf(block(r * 1.1, h * 0.2, 0.01), { p: [x, y + h * 0.33, z + r + 0.004] }));
  } });
  return [part(join(...[-1.84, 1.84].map((x) => xf(block(0.1, 3.1, 0.66, { y0: 0 }), { p: [x, 0, 0] })), ...[...rows, 3.02].map((y) => xf(block(3.7, 0.07, 0.62), { p: [0, y, 0] })), xf(block(3.6, 3, 0.03, { y0: 0 }), { p: [0, 0, -0.3] })), oakDark),
    ...by.flatMap((list, i) => (list.length ? [part(join(...list), glass(i))] : [])), part(join(...corks), cork), part(join(...slips), label)];
}
/** A big one, in a basket, tied down with rope. */
const jar = (v: number): Prop => [part(loft([{ y: 0.1, r: 0.42 }, { y: 0.4, r: 0.58 }, { y: 0.95, r: 0.52 }, { y: 1.3, r: 0.22 }, { y: 1.55, r: 0.18 }, { y: 1.6, r: 0.22 }], { n: 11 }), glass(v + 1)), part(loft([{ y: 0, r: 0.5 }, { y: 0.35, r: 0.62 }, { y: 0.55, r: 0.62 }], { n: 11, capTop: false }), oak), part(loft([{ y: 1.58, r: 0.15 }, { y: 1.74, r: 0.18 }], { n: 8 }), cork), part(xf(block(0.42, 0.3, 0.015), { p: [0, 0.86, 0.565], r: [-0.08, 0, 0] }), label)];
/** As big as a cottage, and something was turning in it. */
function lens(): Prop {
  const rings = Array.from({ length: 11 }, (_, i): Poly => { const y = 1.35 + i * 0.36, k = Math.sin(((i + 0.5) / 11) * Math.PI), r = 0.62 + k * 0.78; return loft([{ y, r: r * 0.93 }, { y: y + 0.13, r }, { y: y + 0.31, r: r * 0.9 }], { n: 14 }); });
  return [part(join(loft([{ y: 0, r: 1.35 }, { y: 0.22, r: 1.35 }, { y: 0.34, r: 0.8 }, { y: 1.05, r: 0.7 }, { y: 1.3, r: 1.1 }], { n: 14 }), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * TAU; return tube([[Math.sin(a) * 1.1, 1.28, Math.cos(a) * 1.1], [Math.sin(a) * 1.5, 3.3, Math.cos(a) * 1.5], [Math.sin(a) * 0.7, 5.35, Math.cos(a) * 0.7]], [0.045, 0.045, 0.045], 5); }), xf(loft([{ y: 0, r: 0.8 }, { y: 0.3, r: 0.3 }], { n: 12 }), { p: [0, 5.3, 0] })), bronze),
    part(join(...rings.filter((_, i) => i % 2 === 0)), { c: '#cfe6e4', v: 0.05, top: 0.35, surf: 'metal' }), part(join(...rings.filter((_, i) => i % 2 === 1)), { c: '#f0e3b4', v: 0.05, top: 0.35, surf: 'metal' }), flame([0, 5.62, 0], 1.6)];
}
/** Covered plates, left on the stair, washed. One is still warm. */
function dinners(v: number): Prop {
  const q = dice(v + 61), dish = (x: number, z: number, n: number): Poly[] => Array.from({ length: n }, (_, i): Poly => xf(loft([{ y: 0, r: 0.1 }, { y: 0.035, r: 0.19 }], { n: 11 }), { p: [x + (q() - 0.5) * 0.02, i * 0.045, z] }));
  return [part(join(...dish(0, 0, 1), ...dish(0.5, 0.1, 4 + v * 2)), china), part(xf(loft([{ y: 0, r: 0.17 }, { y: 0.1, r: 0.14 }, { y: 0.14, r: 0.03 }, { y: 0.17, r: 0.035 }], { n: 11 }), { p: [0, 0.035, 0] }), bronze), part(xf(block(0.05, 0.012, 0.24), { p: [0.24, 0.01, 0.02], r: [0, 0.2, 0] }), rust)];
}
/** A window, and through each of them there is other weather. Its back is at z = 0. */
function view(v: number): Prop {
  const sky = ['#8fb4c6', '#5d6478', '#cfd6d2'][v]!, q = dice(v + 17), slips = v === 2 ? Array.from({ length: 9 }, () => xf(block(0.07, 0.07, 0.01), { p: [(q() - 0.5) * 0.9, 0.25 + q() * 1.3, 0.075] })) : v === 1 ? [xf(block(0.05, 0.55, 0.012), { p: [0.1, 1.2, 0.075], r: [0, 0, 0.5] }), xf(block(0.05, 0.5, 0.012), { p: [0.06, 0.75, 0.075], r: [0, 0, -0.35] })] : Array.from({ length: 6 }, (_, i) => xf(block(0.02, 0.34, 0.01), { p: [-0.4 + i * 0.16, 0.5 + q() * 0.7, 0.075], r: [0, 0, 0.2] }));
  return [part(xf(block(1.1, 1.7, 0.04, { y0: 0 }), { p: [0, 0, 0.04] }), { c: sky, v: 0.02, top: 0, surf: 'none' }), part(join(...slips), { c: v === 1 ? '#fff3c4' : '#eef4f6', v: 0.02, top: 0, surf: 'none' }),
    part(join(...[-0.6, 0.6].map((x) => xf(block(0.12, 1.94, 0.16, { y0: -0.1 }), { p: [x, 0, 0.08] })), ...[-0.06, 1.76].map((y) => xf(block(1.36, 0.12, 0.2), { p: [0, y, 0.1] })), xf(block(0.05, 1.7, 0.08, { y0: 0 }), { p: [0, 0, 0.08] }), xf(block(1.1, 0.05, 0.08), { p: [0, 0.9, 0.08] })), oak)];
}
function shards(v: number): Prop {
  const q = dice(v + 91), at = (n: number): Poly => join(...Array.from({ length: n }, (): Poly => { const a = q() * TAU, d = Math.sqrt(q()) * 1.1, s = 0.08 + q() * 0.2; return xf(loft([{ y: 0, r: s }, { y: 0.015, r: s * 0.8 }], { n: 3 }), { p: [Math.sin(a) * d, 0.01, Math.cos(a) * d], r: [(q() - 0.5) * 0.6, q() * 6, 0] }); }));
  return [part(at(11), glass(v)), part(at(8), glass(v + 3)), part(xf(loft([{ y: 0, r: 0.1 }, { y: 0.12, r: 0.11 }], { n: 7 }), { p: [0.5, 0.1, -0.3], r: [1.5, 0, 0.4] }), cork)];
}
/** A washing line, and what is good for drying on it. */
const wash = (v: number): Prop => { const q = dice(v + 23), dip = (x: number): number => -0.35 * (1 - (x / 3) ** 2); return [part(tube([-3, -1.5, 0, 1.5, 3].map((x): V3 => [x, dip(x), 0]), [0.02, 0.02, 0.02, 0.02, 0.02], 4), oak), part(join(...[-1.9, -0.7, 0.6, 1.8].map((x) => { const w = 0.6 + q() * 0.3, h = 0.7 + q() * 0.5, s = q() * 3; return warp(xf(block(w, h, 0.025, { n: 4 }), { p: [x, dip(x) - h / 2, 0] }), (a, y, z) => [a, y, z + (dip(x) - y) * 0.32 * Math.sin(a * 5 + s)]); })), cloth)]; };
/** All the hats she ever took. */
const hats = (v: number): Prop => { const q = dice(v + 7), one = (x: number, z: number, y: number, f: Paint['c']) => part(xf(loft([{ y: 0, r: 0.24 }, { y: 0.025, r: 0.24 }, { y: 0.03, r: 0.14 }, { y: 0.17, r: 0.12 }], { n: 11 }), { p: [x, y, z], r: [(q() - 0.5) * 0.5, 0, (q() - 0.5) * 0.4] }), { c: f, v: 0.05, top: 0.12, surf: 'cloth' }); return [one(0, 0, 0.03, '#5d4a3c'), one(0.38, 0.14, 0.04, '#7a3f3a'), one(0.12, 0.4, 0.05, '#3e5563'), ...(v ? [one(0.05, 0.06, 0.18, '#8a7a4c')] : [])]; };

export const GALE_PIECES: Readonly<Record<string, Piece>> = {
  gale_rack: { variants: 2, bake: true, build: rack }, gale_jar: { variants: 3, build: jar }, gale_lens: { bake: true, build: lens }, gale_dinners: { variants: 3, hide: 40, build: dinners },
  gale_window: { variants: 3, build: view }, gale_shards: { variants: 3, hide: 40, build: shards }, gale_line: { variants: 2, hide: 46, build: wash }, gale_hats: { variants: 2, hide: 40, build: hats },
};
