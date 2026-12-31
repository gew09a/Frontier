import { mulberry32, type Rng } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import { cask, skin, type Detail } from '../env/kit/carpentry.ts';
import { lash } from '../env/kit/host/parts.ts';
import { part, type Prop } from '../env/kit/prop.ts';
import { axe, boughs, chips, clods, EARTH, heap, log, PIT, sold, spade, stake, trunk, wheel, yard } from './fieldKit.ts';

/**
 * Our own line: what an army puts across when it means to stay where it is. Wagons on their side, wicker full of earth, sacks, felled trees, a bank with its ditch, everything that was at
 * hand; grey boards that have been across the water, canvas that has been rained on for weeks, rust. Nothing matches and nothing is new. Ours is known by straight sawn boards, grey-blue
 * cloth and iron hoops, theirs by raw trunks and hides (fieldKit.ts, empireKit.ts). Outside is +z; one shoots over all of it but the logs. Sizes: shared/frontline/kinds.ts.
 */
const TAU = Math.PI * 2;
const BOARD: Paint = { c: (f) => (f.g % 5 === 1 ? '#8b7d69' : f.g % 7 === 3 ? '#5f5142' : f.g % 3 ? '#75664f' : '#6b5b49'), v: 0.09, top: 0.12, surf: 'timber' }, DARK: Paint = { ...BOARD, c: (f) => (f.g % 5 === 2 ? '#5d4d3c' : '#4c3f32') };
const IRON: Paint = { c: (f) => (f.g % 4 === 1 ? '#6d4a35' : '#55524e'), v: 0.08, top: 0.18, surf: 'metal' }, CORD: Paint = { c: '#9c8558', v: 0.12, surf: 'none' };
const CANVAS: Paint = { c: '#9c9176', v: 0.02, top: 0.1, fade: [-0.1, 0.9, 0.62], surf: 'cloth' }, GREY: Paint = { ...CANVAS, c: '#7b8384' }, OLD: Paint = { ...CANVAS, c: '#857a62' };
const SACK: Paint = { c: (f) => (f.g % 7 === 2 ? '#7c6d50' : f.g % 5 === 1 ? '#a3916c' : '#8f7e5d'), v: 0.08, top: 0.12, surf: 'cloth', round: true }, WICKER: Paint = { c: (f) => (f.g % 4 === 1 ? '#5b4831' : f.g % 4 === 2 ? '#8d7450' : '#755e40'), v: 0.1, top: 0.08, fade: [-0.1, 0.8, 0.7], surf: 'thatch' };
const TEAL: Paint = { c: (f) => (f.g % 11 === 5 ? '#2a5f63' : '#34777a'), v: 0.05, top: 0.06, surf: 'cloth' }, PALE: Paint = { c: '#d4ccb4', v: 0.04, surf: 'cloth' }, RED: Paint = { c: '#6d2620', v: 0.1, surf: 'cloth' }, COAL: Paint = { c: (f) => (f.g % 3 ? '#1e1a18' : '#38302a'), v: 0.1, surf: 'none' }, EMBER: Paint = { c: '#ff8a34', v: 0.2, top: 0, glow: 0.9 };

/** A sack of earth, lying: a little flatter where the next one lies on it. */
const sack = (r: Rng, d: Detail, p: V3, yaw: number, k = 1): Poly => { const l = (0.31 + r() * 0.05) * k, w = (0.18 + r() * 0.02) * k, h = (0.1 + r() * 0.02) * k; return xf(xf(loft([{ y: -l, rx: h * 0.6, rz: w * 0.62 }, ...(d ? [] : [{ y: -l * 0.72, rx: h, rz: w }]), { y: l * 0.7, rx: h, rz: w * 1.02 }, { y: l, rx: h * 0.55, rz: w * 0.6 }], { n: d ? 4 : 7 }), { r: [0, 0, Math.PI / 2] }), { p, r: [(r() - 0.5) * 0.12, yaw, (r() - 0.5) * 0.12] }); };
/** Sacks laid like bricks, from `x0` to `x1`, `rows` high. */
function sacks(r: Rng, d: Detail, x0: number, x1: number, z: number, y0: number, rows: number, deep = 1): Poly[] {
  const out: Poly[] = [], w = d ? 1.1 : 0.58; for (let k = 0; k < rows; k++) for (let q = 0; q < deep; q++) for (let x = x0 + (k % 2) * w * 0.5 + w / 2; x < x1 - w * 0.2; x += w) if (d || k < rows - 1 || r() < 0.82) out.push(sack(r, d, [x + (r() - 0.5) * 0.08, y0 + 0.1 + k * 0.185, z + q * 0.34 + (r() - 0.5) * 0.09 - k * 0.02], (r() - 0.5) * 0.22, d ? 1.7 : 1)); return out;
}
/** A round of wicker, open at the top, with earth heaped into it: woven bands, and the ends of its rods sticking up. */
function basket(r: Rng, d: Detail, p: V3, h: number, w: number, out: { weave: Poly[]; earth: Poly[]; rods: Poly[] }): void {
  const lean: V3 = [(r() - 0.5) * 0.1, r() * 3, (r() - 0.5) * 0.12], t = (q: Poly): Poly => xf(q, { p, r: lean }), n = d ? 7 : 12, rings = d ? [{ y: -0.1, r: w * 0.95 }, { y: h, r: w }] : Array.from({ length: 9 }, (_, i) => ({ y: -0.1 + ((h + 0.1) * i) / 8, r: w * (0.95 + 0.07 * Math.sin((i / 8) * Math.PI)) + (i % 2 ? 0.022 : -0.006) }));
  out.weave.push(t(loft(rings, { n, capTop: false, capBot: false, straight: true }))); out.earth.push(t(loft([{ y: h - 0.16, r: w * 0.96 }, { y: h + 0.03 + r() * 0.05, r: w * 0.62, x: (r() - 0.5) * 0.1 }, { y: h + 0.14 + r() * 0.06, r: w * 0.16 }], { n: d ? 6 : 9 })));
  if (!d) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + r() * 0.2; out.rods.push(t(tube([[Math.sin(a) * w * 1.0, h - 0.25, Math.cos(a) * w], [Math.sin(a) * w * 1.02, h + 0.1 + r() * 0.16, Math.cos(a) * w * 1.02]], [0.017, 0.012], 4))); }
}
/** Sawn boards side by side, upright or lying, as they came off a wagon. */
const boards = (r: Rng, n: number, x0: number, x1: number, y0: number, h: (i: number) => number, z: number, thick = 0.05): Poly[] => Array.from({ length: n }, (_, i) => { const w = (x1 - x0) / n, H = h(i); return xf(block(w * 0.94, H, thick, { bev: 0.008, y0: 0 }), { p: [x0 + (i + 0.5) * w, y0, z + (r() - 0.5) * 0.03], r: [0, 0, (r() - 0.5) * 0.035] }); });
/** A crate: boards between posts, a lid that does not close any more. */
function crateOf(r: Rng, d: Detail, p: V3, s: number, yaw: number, out: { wood: Poly[]; dark: Poly[] }): void {
  const t = (q: Poly): Poly => xf(q, { p, r: [0, yaw, 0] }), h = s * 0.82; out.wood.push(t(block(s * 0.95, h, s * 0.95, { bev: d ? 0 : 0.012, y0: 0 }))); if (d) return;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.dark.push(t(xf(block(0.07, h + 0.03, 0.07, { bev: 0, y0: 0 }), { p: [(x! * s) / 2.05, 0, (z! * s) / 2.05] })));
  for (const a of [0, 1, 2, 3]) for (const y of [0.14, 0.82]) out.dark.push(t(xf(xf(block(s, 0.07, 0.035, { bev: 0 }), { p: [0, h * y, s * 0.49] }), { r: [0, (a * Math.PI) / 2, 0] }))); if (r() < 0.6) out.dark.push(t(xf(block(s * 1.18, 0.06, 0.035, { bev: 0 }), { p: [0, h * 0.48, s * 0.5], r: [0, 0, 0.65] })));
}
const barrel = (r: Rng, d: Detail, p: V3, out: { wood: Poly[]; iron: Poly[] }, lie = false, k = 1): void => { const c = cask(0.92 * k, 0.29 * k, 0.36 * k, d), t = lie ? { p: [p[0], p[1] + 0.35 * k, p[2]] as V3, r: [Math.PI / 2, r() * 3, 0] as V3 } : { p, r: [(r() - 0.5) * 0.06, r() * 3, (r() - 0.5) * 0.06] as V3 }; out.wood.push(xf(c.wood, t)); out.iron.push(xf(c.hoops, t)); };
const nz = (p: Poly[]): boolean => p.some((q) => q.p.length > 0);
const all = (...l: readonly (readonly [Poly[], Paint])[]): Prop => l.flatMap(([p, c]) => (nz(p) ? [part(join(...p.filter((q) => q.p.length)), c)] : []));
/** A bank that goes on in the next length: the same height at both ends, lumpy in between. */
function mound(r: Rng, d: Detail, z0: number, z1: number, rise: (t: number) => number): Poly { const m = d ? 2 : 10, n = d ? 5 : 9, at = Array.from({ length: (m + 1) * (n + 1) }, (_, k): V3 => { const i = Math.floor(k / (n + 1)), j = k % (n + 1), edge = i === 0 || i === m || j === 0 || j === n ? 0 : 1; return [-2.62 + (5.24 * i) / m + (r() - 0.5) * 0.14 * edge, rise(j / n) + (r() - 0.5) * 0.17 * edge * (d ? 0.4 : 1), z1 + ((z0 - z1) * j) / n + (r() - 0.5) * 0.1 * edge]; }); return skin(m, n, (i, j) => at[i * (n + 1) + j]!, 24); }
/** Out in front: earth thrown out, and the wet ditch it came from. */
const ditch = (r: Rng, d: Detail, z: number): Prop => [part(xf(block(4.9, 0.28, 1.0, { bev: 0 }), { p: [0, -0.02, z] }), PIT), part(heap(r, d, -2.5, 2.5, z + 0.45, z + 0.95, (t) => -0.1 + 0.26 * Math.sin(t * Math.PI), 0.06), EARTH)];

/** Earth thrown up, held from behind by a hurdle, with stakes in its face, and on it whatever stops an arrow. */
export function bank(v: number, d: Detail): Prop {
  const r = mulberry32(v * 7 + 101), y = yard(), out: Prop = [part(mound(r, d, -0.62, 1.45, (t) => -0.12 + 1.34 * Math.sin(Math.min(1, t * 0.8) * Math.PI * 0.78) ** 0.8), EARTH), ...ditch(r, d, 1.72)], weave: Poly[] = [], bags: Poly[] = [], wood: Poly[] = [];
  if (v !== 1) { for (let i = 0; i < (d ? 1 : 7); i++) weave.push(xf(block(4.95, d ? 1.15 : 0.14, 0.05, { bev: 0, y0: 0 }), { p: [0, 0.02 + i * 0.16, -0.62 + (i % 2) * 0.03], r: [0, 0, (r() - 0.5) * 0.012] })); if (!d) for (let i = 0; i < 8; i++) wood.push(tube([[-2.3 + i * 0.66, -0.2, -0.66], [-2.32 + i * 0.66 + (r() - 0.5) * 0.08, 1.12 + r() * 0.25, -0.68]], [0.04, 0.03], 5)); }
  else wood.push(...[0.15, 0.45, 0.75].map((h) => xf(block(5, 0.27, 0.06, { bev: 0.01 }), { p: [0, h, -0.64 - (h > 0.4 ? 0.02 : 0)], r: [0, 0, (r() - 0.5) * 0.02] })), ...[-1.9, 0.1, 2].map((x) => xf(block(0.12, 1.35, 0.12, { bev: 0, y0: -0.2 }), { p: [x, 0, -0.74] })));
  for (let i = 0; i < (d ? 4 : 7); i++) { const x = -2.2 + (i * 4.4) / (d ? 3 : 6) + (r() - 0.5) * 0.3; stake(y, r, d, [x, 0.45, 0.8], [x + (r() - 0.5) * 0.4, 1.15 + r() * 0.35, 2.0 + r() * 0.35], 0.055 + r() * 0.02); }
  if (v === 0) bags.push(...sacks(r, d, -2.4, -0.3, -0.12, 1.12, 2), ...sacks(r, d, 0.6, 2.4, -0.1, 1.12, 1)); else if (v === 1) bags.push(...sacks(r, d, -1.6, 2.1, -0.12, 1.12, 2)); else { log(y, r, d, [-2.45, 1.28, -0.1], [0.4, 1.32, -0.14], 0.14, { stubs: 2 }); bags.push(...sacks(r, d, 0.6, 2.4, -0.12, 1.12, 2)); }
  if (!d) { out.push(part(join(...clods(r, 9, 2.4, 2.1, 2.9), ...clods(r, 5, 2.3, -1.3, -0.8)), EARTH)); if (v === 2) spade(y, [-1.9, 0.5, -0.95], [0.3, 0.2, 0.15]); }
  return [...sold(y), ...out, ...all([weave, WICKER], [bags, SACK], [wood, BOARD])];
}
/** Five or six of them side by side, a second row begun behind, and sacks where one is missing. */
export function baskets(v: number, d: Detail): Prop {
  const r = mulberry32(v * 11 + 211), o = { weave: [] as Poly[], earth: [] as Poly[], rods: [] as Poly[] }, y = yard(), bags: Poly[] = [], gone = v ? 2 : 4;
  for (let i = 0; i < 6; i++) { const x = -2.06 + i * 0.825; if (i === gone) { bags.push(...sacks(r, d, x - 0.44, x + 0.44, -0.05, -0.02, d ? 3 : 6)); continue; } basket(r, d, [x, 0, (r() - 0.5) * 0.14], 1.02 + r() * 0.22, 0.4 + r() * 0.03, o); }
  for (const x of v ? [1.0, 1.85] : [-1.65, -0.8]) basket(r, d, [x, 0, -0.78], 0.72 + r() * 0.12, 0.38, o); log(y, r, d, [v ? -2.4 : -0.2, 1.3, 0.05], [v ? -0.1 : 2.4, 1.33, -0.02], 0.11, { stubs: 1 });
  for (let i = 0; i < (d ? 2 : 5); i++) { const x = -2 + i * (d ? 3.4 : 0.95); stake(y, r, d, [x, 0.05, 0.4], [x + (r() - 0.5) * 0.5, 0.75 + r() * 0.3, 1.45 + r() * 0.3], 0.055); }
  const out: Prop = [part(heap(r, d, -2.45, 2.45, 0.1, 0.95, (t) => -0.1 + 0.36 * Math.sin(t * Math.PI), 0.06), EARTH), part(join(...clods(r, d ? 2 : 10, 2.3, -1.4, 1.5)), EARTH)]; return [...sold(y), ...out, ...all([o.weave, WICKER], [o.earth, EARTH], [o.rods, CORD], [bags, SACK])];
}
/** A supply wagon, thrown on its side: its floor to the enemy, two wheels in the air, and what was on it behind. */
export function toppled(v: number, d: Detail): Prop {
  const r = mulberry32(v * 13 + 307), y = yard(), wood: Poly[] = [], dark: Poly[] = [], iron: Poly[] = [], bags: Poly[] = [], s = v ? -1 : 1, tip = (p: Poly): Poly => xf(p, { r: [Math.PI / 2 - 0.12, 0, 0], p: [0.1 * s, 0.72, 0.28] });
  // Its floor stands upright now, its sides lie: the lower one in the mud.
  wood.push(...(d ? [tip(block(4.1, 0.09, 1.5, { bev: 0 }))] : [0, 1, 2, 3, 4, 5].map((i) => tip(xf(block(4.1 + (i % 2) * 0.08, 0.06, 0.24, { bev: 0.008 }), { p: [(i % 3) * 0.02, 0, -0.62 + i * 0.25] }))))); for (const z of [-0.76, 0.76]) wood.push(...(d ? [0.2] : [0.12, 0.34]).map((h) => tip(xf(block(4.05, d ? 0.4 : 0.2, 0.05, { bev: 0 }), { p: [0, -h, z] }))));
  dark.push(...[-1.35, 1.3].map((x) => tip(xf(block(0.14, 0.13, 1.9, { bev: 0 }), { p: [x, 0.12, 0] })))); if (!d) dark.push(...[-1.95, -0.7, 0.7, 1.95].flatMap((x) => [-0.8, 0.8].map((z) => tip(xf(block(0.08, 0.5, 0.06, { bev: 0 }), { p: [x, -0.2, z] })))), tip(xf(block(2.6, 0.1, 0.12, { bev: 0 }), { p: [0, 0.13, 0] })));
  for (const x of [-1.35, 1.3]) for (const z of [-1.02, 1.02]) if (!(v && x > 0 && z < 0)) wheel(y, d, (p) => tip(xf(p, { p: [x, 0.12, z] })), [0, 0, 0], z < 0 ? 0.62 : 0.56);
  log(y, r, d, [-2.4 * s, 0.1, -0.1], [-2.2 * s, 1.35, 0.95], 0.08, { stubs: 1 }); for (let i = 0; i < (d ? 2 : 4); i++) { const x = -1.8 + i * (d ? 3 : 1.15); stake(y, r, d, [x, 0.05, 0.5], [x + (r() - 0.5) * 0.4, 0.8 + r() * 0.3, 1.6 + r() * 0.3], 0.06); }
  // Behind it, so that nobody pulls it over: sacks, a cask, a crate.
  bags.push(...sacks(r, d, -1.9, 0.5, -0.72, -0.02, d ? 2 : 3)); barrel(r, d, [1.05 * s, 0, -0.78], { wood, iron }); crateOf(r, d, [1.85 * s, 0, -0.68], 0.72, 0.3, { wood, dark });
  const out: Prop = [part(heap(r, d, -2.4, 2.4, -0.15, 0.95, (t) => -0.12 + 0.4 * Math.sin(t * Math.PI), 0.07), EARTH), part(join(...clods(r, d ? 2 : 9, 2.4, 0.9, 1.7)), EARTH)]; if (!d) out.push(part(tube([[1.9 * s, 1.35, 0.1], [2.1 * s, 0.8, -0.3], [2.3 * s, 0.05, -0.75]], [0.022], 4), CORD)); return [...sold(y), ...out, ...all([wood, BOARD], [dark, DARK], [iron, IRON], [bags, SACK])];
}
/** Trees as they fell, their crowns towards whoever comes, the thick ends pegged down behind. */
export function abatis(v: number, d: Detail): Prop {
  const r = mulberry32(v * 17 + 401), y = yard(), leaves: (readonly [V3, V3, number])[] = [], twigs: (readonly [V3, V3, number])[] = [];
  for (const [i, x] of [-1.8, -0.2, 1.6].entries()) {
    const a: V3 = [x + (r() - 0.5) * 0.5, 0.22, -1.25 - r() * 0.3], b: V3 = [x + (r() - 0.5) * 1.3, 0.55 + r() * 0.3, 1.5 + r() * 0.5]; log(y, r, d, a, b, 0.17 + r() * 0.05, { stubs: 3, bend: 0.1 });
    for (let k = 0; k < (d ? 3 : 7); k++) { const t = 0.35 + (k / (d ? 3 : 7)) * 0.65, s = k % 2 ? 1 : -1, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], l = 0.75 + r() * 0.6, e: V3 = [p[0] + s * l * (0.45 + r() * 0.35), p[1] + l * (0.35 + r() * 0.5), p[2] + l * (0.55 + r() * 0.4)]; y.oak.push(tube([p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 + 0.05, (p[2] + e[2]) / 2], e], [0.065, 0.05, 0.022], d ? 3 : 5)); y.cut.push(tube([[e[0] - (e[0] - p[0]) * 0.16, e[1] - (e[1] - p[1]) * 0.16, e[2] - (e[2] - p[2]) * 0.16], [e[0] + (e[0] - p[0]) * 0.05, e[1] + (e[1] - p[1]) * 0.05, e[2] + (e[2] - p[2]) * 0.05]], [0.034, 0.006], 4));
      if (!d) { const u = 0.45 + r() * 0.3, m: V3 = [p[0] + (e[0] - p[0]) * u, p[1] + (e[1] - p[1]) * u, p[2] + (e[2] - p[2]) * u]; y.red.push(tube([m, [m[0] - s * 0.3, m[1] + 0.32, m[2] + 0.3 + r() * 0.2]], [0.03, 0.01], 4)); if ((k + i + v) % 3 === 0) leaves.push([m, [s * 0.4, 0.75, 0.4], 0.7 + r() * 0.3]); else twigs.push([m, [s * 0.5, 0.7, 0.5], 0.75 + r() * 0.3]); } }
    if (!d) stake(y, r, d, [a[0] + 0.25, -0.1, a[2] + 0.35], [a[0] + 0.2, 0.75, a[2] + 0.2], 0.05);
  }
  if (!d) y.cut.push(chips(r, 12, 1.9, 0.5, [0, 0, -1.4])); return [...sold(y), ...(leaves.length ? [boughs(r, 'broadleaf', leaves)] : []), ...(twigs.length ? [boughs(r, 'twigs', twigs)] : [])];
}
/** A few logs and what boards there were, a step behind it to stand on. */
export function pale(v: number, d: Detail): Prop {
  const r = mulberry32(v * 19 + 503), y = yard(), wood: Poly[] = [], dark: Poly[] = [], n = d ? 6 : 13;
  for (let i = 0; i < n; i++) { const x = -2.36 + (i * 4.72) / (n - 1), t = (i / (n - 1) + v * 0.31) % 1; if (!d && v !== 2 && t > 0.36 && t < 0.62) continue; trunk(y, r, d, [x, 0, (r() - 0.5) * 0.1], 1.95 + r() * 0.55, d ? 0.26 : 0.17 + r() * 0.03, { lean: [(r() - 0.5) * 0.12, (r() - 0.5) * 0.1], tip: i % 4 === 1 ? 'saw' : 'axe', stubs: i % 3 === 0 ? 1 : 0, deep: 0.5 }); }
  // Where the logs ran out: the side of a wagon, a door, whatever has a flat face.
  if (!d && v !== 2) { const x0 = v ? 0.95 : -0.72, w = 1.4; wood.push(...[0.1, 0.42, 0.74, 1.1, 1.42].map((h, i) => xf(block(w + r() * 0.35, 0.28, 0.055, { bev: 0.01 }), { p: [x0 + w / 2 - 0.05 + (r() - 0.5) * 0.16, h + 0.14, 0.05 + (i % 2) * 0.05], r: [0, 0, (r() - 0.5) * 0.09] })), ...[x0 + 0.1, x0 + w - 0.15].map((x) => xf(block(0.13, 2.1, 0.12, { bev: 0, y0: -0.3 }), { p: [x, 0, -0.08] }))); }
  log(y, r, d, [-2.45, 1.42, -0.22], [2.45, 1.5, -0.24], 0.075, { stubs: 1, bend: 0.05 }); if (!d) { log(y, r, d, [-2.4, 0.62, -0.23], [2.45, 0.55, -0.22], 0.07, { stubs: 0 }); for (const x of [-1.9, -0.9, 1.1, 2.1]) y.cord.push(xf(lash([0, 0, 0], 0.16), { p: [x, 1.46, -0.1], r: [0, 0, Math.PI / 2 + (r() - 0.5) * 0.5], s: [1, 1, 1.3] })); }
  for (const x of [-1.5, 1.45]) log(y, r, d, [x, -0.1, -1.35], [x + 0.1, 1.35, -0.2], 0.07, { stubs: 0 }); dark.push(xf(block(3.4, 0.07, 0.42, { bev: 0 }), { p: [v ? -0.4 : 0.4, 0.4, -0.72] }), ...[-1.1, 1.1].map((x) => xf(block(0.12, 0.4, 0.36, { bev: 0, y0: 0 }), { p: [x + (v ? -0.4 : 0.4), 0, -0.72] })));
  const out: Prop = [part(heap(r, d, -2.45, 2.45, 0.02, 0.85, (t) => -0.1 + 0.46 * Math.sin(Math.min(1, t + 0.12) * Math.PI), 0.07), EARTH), part(join(...clods(r, d ? 2 : 8, 2.3, 0.7, 1.4)), EARTH)]; for (let i = 0; i < (d ? 2 : 4); i++) { const x = -1.9 + i * (d ? 3.2 : 1.25); stake(y, r, d, [x, 0.05, 0.3], [x + (r() - 0.5) * 0.4, 0.8 + r() * 0.3, 1.35 + r() * 0.25], 0.055); } return [...sold(y), ...out, ...all([wood, BOARD], [dark, DARK])];
}
/** Sacks breast high, with a gap to shoot through and a board over it. */
export function sackWall(v: number, d: Detail): Prop {
  const r = mulberry32(v * 23 + 601), y = yard(), bags: Poly[] = [], wood: Poly[] = [], g = v ? 0.9 : -0.8; bags.push(...sacks(r, d, -2.4, 2.4, 0.12, -0.03, d ? 2 : 4, 1), ...sacks(r, d, -2.4, 2.4, -0.24, -0.03, d ? 1 : 3, 1)); bags.push(...sacks(r, d, -2.4, g - 0.35, 0.05, 0.7, 2), ...sacks(r, d, g + 0.35, 2.4, 0.05, 0.7, 2)); wood.push(xf(block(1.5, 0.07, 0.42, { bev: 0.01 }), { p: [g, 1.13, 0.05], r: [0, 0.05, 0.02] })); bags.push(...sacks(r, d, g - 0.6, g + 0.6, 0.05, 1.16, 1));
  for (let i = 0; i < (d ? 3 : 6); i++) { const x = -2.1 + i * (d ? 2 : 0.84); stake(y, r, d, [x, 0.02, 0.45], [x + (r() - 0.5) * 0.5, 0.75 + r() * 0.3, 1.5 + r() * 0.3], 0.055); } if (!d) { spade(y, [v ? -1.7 : 1.8, 0.2, -0.62], [0.25, 0.2, 0.1]); wood.push(xf(block(1.2, 0.05, 0.3, { bev: 0.01 }), { p: [-g, 0.04, -0.8], r: [0, 0.4, 0] })); }
  return [...sold(y), part(join(...clods(r, d ? 2 : 7, 2.3, 0.5, 1.4)), EARTH), ...all([bags, SACK], [wood, BOARD])];
}
/** What was meant for the stores: crates and barrels, a wheel, a table on edge, roped together. */
export function stores(v: number, d: Detail): Prop {
  const r = mulberry32(v * 29 + 701), y = yard(), wood: Poly[] = [], dark: Poly[] = [], iron: Poly[] = [], bags: Poly[] = [], s = v ? -1 : 1, o = { wood, dark }, b = { wood, iron };
  crateOf(r, d, [-1.75 * s, 0, 0], 0.95, 0.12, o); crateOf(r, d, [-0.72 * s, 0, 0.08], 0.86, -0.15, o); crateOf(r, d, [-1.2 * s, 0.78, 0.02], 0.72, 0.35, o); barrel(r, d, [0.1 * s, 0, 0.05], b); barrel(r, d, [0.82 * s, 0, 0.12], b); barrel(r, d, [0.5 * s, 0, -0.55], b, true); crateOf(r, d, [1.7 * s, 0, 0], 1.0, 0.1, o); barrel(r, d, [1.72 * s, 0.82, 0], b, true, 0.85);
  bags.push(...sacks(r, d, -0.35, 0.95, 0.05, 0.92, d ? 1 : 2), ...sacks(r, d, -2.2, -0.4, -0.62, -0.02, 2)); wheel(y, d, (p) => xf(p, { p: [-0.25 * s, 0.6, 0.62], r: [-0.22, 0.1, 0] }), [0, 0, 0], 0.6);
  for (let i = 0; i < (d ? 2 : 5); i++) { const x = -2 + i * (d ? 3.6 : 1); stake(y, r, d, [x, 0.02, 0.45], [x + (r() - 0.5) * 0.5, 0.75 + r() * 0.3, 1.45 + r() * 0.3], 0.055); } if (!d) y.cord.push(tube([[-2.2, 0.5, 0.52], [-0.7, 0.62, 0.56], [0.8, 0.55, 0.55], [2.2, 0.6, 0.5]], [0.022], 4)); return [...sold(y), ...all([wood, BOARD], [dark, DARK], [iron, IRON], [bags, SACK])];
}
/** A beam with stakes through it both ways: whichever way it is turned, points look at whoever comes. */
export function spikes(v: number, d: Detail): Prop {
  const r = mulberry32(v * 31 + 809), y = yard(), n = d ? 5 : 9; log(y, r, d, [-2.15, 0.62, 0], [2.15, 0.66, 0], 0.12, { stubs: 0, bend: 0.03 });
  for (let i = 0; i < n; i++) { const x = -1.95 + (i * 3.9) / (n - 1), k = 1.02 + r() * 0.2; stake(y, r, d, [x, 0.02, -0.55], [x + (r() - 0.5) * 0.2, 1.28 * k, 0.62], 0.045); stake(y, r, d, [x + 0.1, 0.02, 0.55], [x + 0.1 + (r() - 0.5) * 0.2, 1.24 * k, -0.6], 0.045); } if (!d) for (const x of [-1.6, 0.05, 1.55]) y.cord.push(xf(lash([0, 0, 0], 0.17), { p: [x, 0.64, 0], r: [0, 0, 1.4] })); return sold(y);
}
/** Four posts, a floor as high as a man's chest, boards and sacks before it, a ladder of three rungs. The floor is at `DECK_M` (shared outposts/ours/works.ts). */
export const deck = (v: number, d: Detail): Prop => platform(v, d, 1.9);
/** The same, as high as two men and a half: whoever is up there sees the next one. */
export const tower = (v: number, d: Detail): Prop => platform(v ? 1 : 4, d, 4.6);
function platform(v: number, d: Detail, H: number): Prop {
  const r = mulberry32(v * 37 + 907), y = yard(), wood: Poly[] = [], dark: Poly[] = [], bags: Poly[] = [], cloths: Poly[] = [], up = H - 1.9;
  for (const [x, z, h] of [[-1.8, -1.05, 2.9], [1.8, -1.05, 2.75], [-1.8, 1.1, 3.0], [1.8, 1.1, 3.05]] as const) trunk(y, r, d, [x, 0, z], h + up, up ? 0.15 : 0.12, { lean: [-Math.sign(x) * 0.08, 0], tip: 'saw', stubs: 1, deep: 0.8 });
  for (const z of [-1.0, 1.05]) log(y, r, d, [-2.05, H - 0.16, z], [2.05, H - 0.14, z], 0.09, { stubs: 0 }); const m = d ? 2 : 9; for (let i = 0; i < m; i++) wood.push(xf(block((4 / m) * 0.95, 0.06, 2.45 + r() * 0.12, { bev: 0.008 }), { p: [-2 + (4 * (i + 0.5)) / m, H - 0.03, 0.02 + (r() - 0.5) * 0.06] }));
  // Breast high to the front, half as high at the sides.
  wood.push(...boards(r, d ? 3 : 9, -1.95, 1.95, H - 0.12, (i) => 1.05 + (i % 3 === 1 ? 0.18 : 0) + r() * 0.08, 1.2)); dark.push(xf(block(4, 0.1, 0.07, { bev: 0 }), { p: [0, H + 0.72, 1.12] })); for (const x of [-1.92, 1.92]) wood.push(...(d ? [0.45] : [0.32, 0.72]).map((h) => xf(block(0.05, 0.2, 2.2, { bev: 0 }), { p: [x, H + h, 0.02], r: [(r() - 0.5) * 0.06, 0, 0] })));
  bags.push(...sacks(r, d, -1.7, 1.7, 0.95, H, d ? 1 : 2)); if (!d) { for (const [a, b] of [[[-1.75, 0.2, 1.1], [1.7, 1.7, 1.12]], [[-1.8, 0.25, -1.05], [-1.8, 1.6, 1.0]], [[1.8, 1.6, -1.0], [1.8, 0.25, 1.05]]] as const) log(y, r, d, [...a] as V3, [...b] as V3, 0.055, { stubs: 0 }); }
  for (const x of [-0.32, 0.32]) dark.push(tube([[x, -0.1, -2.05], [x, H + 0.45, -1.2]], [0.04, 0.035], 5)); for (let i = 0, n = Math.round((d ? 1.6 : 3.2) * H); i < n; i++) { const t = (i + 0.8) / (n + 1); dark.push(xf(block(0.74, 0.05, 0.05, { bev: 0 }), { p: [0, (H + 0.55) * t, -2.05 + 0.85 * t] })); }
  if (v === 0 || v === 4) { trunk(y, r, d, [-1.72, H - 0.4, -1.02], 3.4, 0.05, { tip: 'saw', stubs: 0, deep: 0.1 }); cloths.push(xf(cloth({ w0: 0.62, w1: 0.12, len: 1.5, cols: 2, rows: d ? 2 : 6, thick: 0.02, pleat: 0.03, belly: 0.12 }), { r: [0, 0, Math.PI / 2 - 0.25], p: [-1.68, H + 2.62, -1.02] })); }
  // Against the rain, over one half of it.
  if (up && !d) for (const [a, b] of [[[-1.8, H * 0.35, 1.1], [1.75, H * 0.85, 1.1]], [[1.8, H * 0.35, 1.1], [-1.75, H * 0.85, 1.1]], [[-1.8, 0.3, -1.05], [1.8, H * 0.5, -1.05]], [[-1.8, H * 0.3, -1.0], [-1.8, H * 0.8, 1.05]], [[1.8, H * 0.8, -1.0], [1.8, H * 0.3, 1.05]]] as const) log(y, r, d, [...a] as V3, [...b] as V3, 0.06, { stubs: 1 });
  if (v === 1 || v === 4) { for (const x of [-1.8, 1.8]) dark.push(tube([[x, H + 0.6, -1.05], [x, H + 2.15, -1.1]], [0.05, 0.045], 5), tube([[x, H + 0.6, 1.05], [x, H + 1.75, 1.1]], [0.05, 0.045], 5)); }
  return [...sold(y), ...all([wood, BOARD], [dark, DARK], [bags, SACK], [cloths, TEAL]), ...(v === 1 || v === 4 ? [part(sheet(r, d, 4.3, 2.7, (x, z) => [x, H + 1.95 - z * 0.16 - 0.16 * Math.sin((x / 4.3 + 0.5) * Math.PI), z]), CANVAS)] : [])];
}
/** Canvas over something, from edge to edge as `at` says, both sides of it. */
function sheet(r: Rng, d: Detail, w: number, l: number, at: (x: number, z: number) => V3): Poly { const m = d ? 2 : 8, n = d ? 2 : 6, pts = Array.from({ length: (m + 1) * (n + 1) }, (_, k): V3 => { const p = at(-w / 2 + (w * Math.floor(k / (n + 1))) / m, l / 2 - (l * (k % (n + 1))) / n); return [p[0], p[1] + (r() - 0.5) * 0.05, p[2]]; }), f = (i: number, j: number): V3 => pts[i * (n + 1) + j]!; return join(skin(m, n, f, 50), xf(skin(m, n, f, 50, true), { p: [0, -0.03, 0] })); }
/** Over a road: two shoulders of earth, sacks and boards, posts, and a trunk for a bar that goes up with a box of stones at its short end. */
export function gate(_v: number, d: Detail): Prop {
  const r = mulberry32(1009), y = yard(), wood: Poly[] = [], dark: Poly[] = [], bags: Poly[] = [], cloths: Poly[] = [], out: Prop = [];
  for (const s of [-1, 1]) {
    trunk(y, r, d, [s * 2.95, 0, 0.1], 3.5 + (s > 0 ? 0.25 : 0), 0.2, { lean: [s * 0.05, 0], tip: 'saw', stubs: 2 }); trunk(y, r, d, [s * 5.0, 0, 0.1], 2.3 + r() * 0.3, 0.17, { tip: 'axe', stubs: 1 });
    wood.push(...(d ? [0.9] : [0.1, 0.42, 0.74, 1.06, 1.4]).map((h, i) => xf(block(2.15, d ? 1.6 : 0.29, 0.07, { bev: 0.01 }), { p: [s * 3.98 + (r() - 0.5) * 0.1, h + 0.14, 0.3 + (i % 2) * 0.04], r: [0, 0, (r() - 0.5) * 0.05] }))); bags.push(...sacks(r, d, s > 0 ? 3.0 : -5.0, s > 0 ? 5.0 : -3.0, -0.25, -0.02, d ? 2 : 5)); out.push(part(xf(heap(r, d, -1.15, 1.15, 0.3, 1.15, (t) => -0.12 + 0.6 * Math.sin(t * Math.PI) ** 0.8), { p: [s * 4, 0, 0] }), EARTH));
    for (const x of [3.3, 4.1, 4.8]) stake(y, r, d, [s * x, 0.05, 0.5], [s * x + (r() - 0.5) * 0.3, 1 + r() * 0.3, 1.6 + r() * 0.2], 0.06); if (!d) out.push(part(join(...clods(r, 5, 0.9, 1.0, 1.7).map((p) => xf(p, { p: [s * 4, 0, 0] }))), EARTH));
  }
  // The bar, up: so carts get through all day.
  log(y, r, d, [3.5, 0.75, -0.18], [-0.4, 4.6, -0.18], 0.105, { stubs: 1, bend: 0.04 }); dark.push(xf(block(0.62, 0.55, 0.5, { bev: 0 }), { p: [3.55, 0.72, -0.2], r: [0, 0, -0.78] })); if (!d) { out.push(part(join(...[0, 1, 2, 3].map((i) => xf(rock(r, 0.16, { detail: 0 }), { p: [3.4 + (i % 2) * 0.24, 0.98 + (i > 1 ? 0.12 : 0), -0.28 + (i % 3) * 0.1] }))), { c: '#6f6a62', v: 0.1, surf: 'stone' })); y.cord.push(tube([[-0.35, 4.55, -0.18], [-0.75, 3.0, -0.2], [-0.62, 1.3, -0.24], [-0.7, 0.05, -0.3]], [0.022], 4)); cloths.push(...[0.35, 0.62, 0.86].map((t) => xf(cloth({ w0: 0.3, w1: 0.22, len: 0.5, cols: 1, rows: 3, thick: 0.015, belly: 0.05 }), { p: [3.5 - 3.9 * t, 0.7 + 3.85 * t, -0.06] }))); }
  for (const s of [-1, 1]) cloths.push(xf(cloth({ w0: 0.62, w1: 0.56, len: 1.45, cols: d ? 1 : 4, rows: d ? 2 : 6, thick: 0.02, pleat: 0.02, hem: (u) => 0.2 * (1 - Math.abs(u)) }), { p: [s * 2.95, 3.05, 0.33] })); return [...sold(y), ...out, ...all([wood, BOARD], [dark, DARK], [bags, SACK], [cloths, TEAL])];
}
/** Canvas over a ridge pole, open in front, patched, weighed down with stones where a peg came out. */
export function tent(v: number, d: Detail): Prop {
  const r = mulberry32(v * 41 + 1103), y = yard(), L = 3.6, W = 1.6, H = 1.95 + v * 0.06, dark: Poly[] = [], bed: Poly[] = [], wood: Poly[] = [], cloths: Poly[] = [], n = d ? 1 : 5, m = d ? 1 : 5;
  const side = (s: number): Poly => { const at = (i: number, j: number): V3 => { const t = j / m, sag = 0.1 * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin((i / n) * Math.PI)); return [s * (W * t - sag), H * (1 - t) - (t < 0.1 ? 0.05 * Math.sin((i / n) * Math.PI) : 0) - sag * 0.55 + (t > 0.95 ? 0.03 : 0), -L / 2 + (L * i) / n]; }; return join(skin(n, m, at, 50, s < 0), xf(skin(n, m, at, 50, s > 0), { p: [-s * 0.025, -0.02, 0] })); };
  cloths.push(side(-1), side(1), xf(cloth({ w0: 0.1, w1: W * 1.9, len: H * 0.98, cols: d ? 1 : 4, rows: d ? 1 : 3, thick: 0.02 }), { p: [0, H - 0.03, -L / 2 + 0.05] })); if (!d) cloths.push(xf(cloth({ w0: 0.08, w1: 0.62, len: H * 0.95, cols: 2, rows: 4, thick: 0.02, pleat: 0.04 }), { p: [v % 2 ? 0.62 : -0.62, H - 0.45, L / 2 - 0.02], r: [0, 0, v % 2 ? 0.3 : -0.3] }));
  for (const z of [-L / 2, L / 2]) dark.push(tube([[0, -0.1, z], [0.02, H + 0.16, z]], [0.05, 0.04], 5)); dark.push(tube([[0, H + 0.02, -L / 2 - 0.12], [0, H + 0.02, L / 2 + 0.2]], [0.045, 0.045], 5)); if (d) return [...all([dark, DARK]), part(join(...cloths), v === 2 ? GREY : v ? OLD : CANVAS)];
  for (const s of [-1, 1]) for (const z of [-L / 2 + 0.1, 0, L / 2 - 0.1]) { y.cord.push(tube([[s * W * 0.93, 0.18, z], [s * (W + 0.45), 0.02, z + (r() - 0.5) * 0.2]], [0.014], 4)); y.cut.push(xf(block(0.04, 0.26, 0.04, { bev: 0 }), { p: [s * (W + 0.45), 0.05, z], r: [0, 0, s * -0.4] })); }
  bed.push(xf(block(0.75, 0.12, 1.95, { bev: 0.05 }), { p: [-0.62, 0.08, -0.3], r: [0, 0.06, 0] }), xf(block(0.75, 0.12, 1.95, { bev: 0.05 }), { p: [0.6, 0.08, -0.25], r: [0, -0.1, 0] })); wood.push(xf(block(0.5, 0.36, 0.36, { bev: 0.01, y0: 0 }), { p: [v % 2 ? -0.9 : 0.95, 0, L / 2 + 0.25], r: [0, 0.4, 0] }));
  return [...sold(y), ...all([dark, DARK], [bed, GREY], [wood, BOARD]), part(join(...cloths), v === 2 ? GREY : v ? OLD : CANVAS)];
}
/** Ours: long, narrow, grey-green blue with a pale stripe, torn at the end; one sees it from the next strong point. */
export function flag(v: number, d: Detail): Prop {
  const r = mulberry32(v * 43 + 1201), y = yard(), h = 6.2; trunk(y, r, d, [0, 0, 0], h, 0.085, { lean: [0.08, 0], tip: 'saw', stubs: 0 }); log(y, r, d, [-0.62, h - 0.45, 0.1], [0.78, h - 0.4, 0.1], 0.04, { stubs: 0 }); if (!d) for (const s of [-1, 1]) log(y, r, d, [s * 0.55, -0.1, -0.35 * s], [0.02, 1.2, 0], 0.045, { stubs: 0 });
  const long = (w: number, l: number, z: number, tear: boolean): Poly => xf(cloth({ w0: w, w1: w * 0.94, len: l, cols: d ? 2 : 6, rows: d ? 3 : 8, thick: 0.02, pleat: 0.035, belly: 0.1, flare: 0.12, hem: (u) => (tear ? 0.3 * Math.abs(Math.sin(u * 7 + v)) : 0) }), { p: [0.08, h - 0.44, z] }); return [...sold(y), part(long(1.12, 3.0, 0.13, true), TEAL), part(join(long(0.2, 2.85, 0.165, false), long(0.2, 2.85, 0.085, false)), PALE), ...(d ? [] : [part(join(...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.26; return xf(rock(r, 0.17, { detail: 0 }), { p: [Math.sin(a) * 0.28, 0.06, Math.cos(a) * 0.28] }); })), { c: '#77726a', v: 0.1, surf: 'stone' })])];
}
/** Where the wounded lie: a sheet on six poles, four pallets, a bucket, and what has been cut off them. */
export function litters(_v: number, d: Detail): Prop {
  const r = mulberry32(1301), y = yard(), dark: Poly[] = [], beds: Poly[] = [], red: Poly[] = [], wood: Poly[] = [], iron: Poly[] = [];
  for (const [x, z, h] of [[-2.75, -1.45, 1.7], [0, -1.5, 1.75], [2.75, -1.45, 1.7], [-2.75, 1.45, 2.3], [0, 1.5, 2.4], [2.75, 1.45, 2.3]] as const) dark.push(tube([[x, -0.2, z], [x + (r() - 0.5) * 0.08, h, z]], [0.055, 0.045], 5));
  const cover = part(sheet(r, d, 5.9, 3.3, (x, z) => [x, 2.05 + z * 0.2 - 0.14 * Math.sin((x / 5.9 + 0.5) * Math.PI * 2) ** 2, z]), GREY), at = [-2.1, -0.75, 0.65, 2.05];
  at.forEach((x, i) => { wood.push(xf(block(0.8, 0.06, 1.95, { bev: 0.01 }), { p: [x, 0.3, -0.15] })); for (const z of [-0.95, 0.65]) dark.push(xf(block(0.78, 0.3, 0.08, { bev: 0, y0: 0 }), { p: [x, 0, z] })); beds.push(xf(block(0.72, 0.1, 1.85, { bev: 0.04 }), { p: [x, 0.38, -0.15] }), xf(block(0.42, 0.12, 0.28, { bev: 0.05 }), { p: [x, 0.47, -0.88] })); if (d || i === 1) return;
    // Somebody under a blanket, no more than that.
    beds.push(xf(loft([{ y: -0.72, rx: 0.17, rz: 0.1 }, { y: -0.2, rx: 0.2, rz: 0.13 }, { y: 0.45, rx: 0.25, rz: 0.16 }, { y: 0.62, rx: 0.12, rz: 0.1 }], { n: 8 }), { r: [-Math.PI / 2, 0, 0], p: [x, 0.47, -0.1] })); });
  if (!d) { red.push(xf(block(0.3, 0.02, 0.4, { bev: 0 }), { p: [-0.74, 0.445, 0.1], r: [0, 0.4, 0] }), xf(block(0.5, 0.05, 0.36, { bev: 0.02 }), { p: [1.4, 0.03, 1.05], r: [0, 0.7, 0] })); barrel(r, d, [-1.4, 0, 1.15], { wood, iron }, false, 0.6); y.cord.push(tube([[-2.75, 1.55, 1.45], [0, 1.45, 1.5]], [0.013], 4)); beds.push(...[-2.1, -1.5, -0.8].map((x) => xf(cloth({ w0: 0.24, w1: 0.2, len: 0.75, cols: 1, rows: 3, thick: 0.012 }), { p: [x, 1.5, 1.48] }))); }
  return [...sold(y), cover, ...all([dark, DARK], [wood, BOARD], [beds, PALE], [red, RED], [iron, IRON])];
}
/** An anvil on a stump, a hearth of field stones with a hide bellows, points and hoops waiting, under half a tent. */
export function forge(_v: number, d: Detail): Prop {
  const r = mulberry32(1409), y = yard(), dark: Poly[] = [], iron: Poly[] = [], stones: Poly[] = [], wood: Poly[] = [];
  for (const [x, z, h] of [[-1.65, -1.15, 1.9], [1.65, -1.15, 1.9], [-1.65, 1.15, 2.35], [1.65, 1.15, 2.35]] as const) dark.push(tube([[x, -0.2, z], [x, h, z]], [0.06, 0.05], 5)); const cover = part(sheet(r, d, 3.6, 2.6, (x, z) => [x, 2.12 + z * 0.19 - 0.1 * Math.sin((x / 3.6 + 0.5) * Math.PI), z]), CANVAS);
  for (let k = 0; k < (d ? 1 : 3); k++) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + k * 0.4; stones.push(xf(rock(r, d ? 0.3 : 0.2, { detail: 0 }), { p: [-0.85 + Math.sin(a) * 0.45, 0.12 + k * 0.2, -0.45 + Math.cos(a) * 0.42] })); }
  const fire: Prop = [part(xf(loft([{ y: 0, r: 0.4 }, { y: 0.12, r: 0.22 }], { n: 8 }), { p: [-0.85, 0.58, -0.45] }), COAL), part(xf(loft([{ y: 0, r: 0.2 }, { y: 0.08, r: 0.08 }], { n: 6 }), { p: [-0.85, 0.66, -0.45] }), EMBER)];
  trunk(y, r, d, [0.55, 0, 0.25], 0.52, 0.24, { tip: 'saw', stubs: 0, deep: 0.1 }); iron.push(xf(join(block(0.24, 0.12, 0.2, { bev: 0 }), xf(block(0.14, 0.12, 0.13, { bev: 0 }), { p: [0, 0.11, 0] }), xf(block(0.52, 0.13, 0.19, { bev: 0.01 }), { p: [0.03, 0.23, 0] }), xf(loft([{ y: 0, r: 0.075 }, { y: 0.24, r: 0.01 }], { n: 6 }), { p: [0.28, 0.23, 0], r: [0, 0, -Math.PI / 2] })), { p: [0.55, 0.58, 0.25] }));
  if (!d) { barrel(r, d, [1.3, 0, -0.75], { wood, iron }, false, 0.75); iron.push(...[0, 1, 2, 3, 4].map((i) => xf(block(0.035, 0.03, 1.15, { bev: 0 }), { p: [-0.1 + i * 0.07, 0.05 + (i % 2) * 0.03, -0.95], r: [0, 1.4 + i * 0.05, 0] }))); wood.push(...[0, 1, 2, 3].map((i) => tube([[1.05 + i * 0.13, 0, 0.98], [1.2 + i * 0.12, 1.85, 1.12]], [0.022, 0.02], 5))); iron.push(...[0, 1, 2, 3].map((i) => xf(loft([{ y: 0, rx: 0.04, rz: 0.012 }, { y: 0.26, r: 0.003 }], { n: 4 }), { p: [1.2 + i * 0.12, 1.85, 1.12] }))); axe(y, [0.42, 0.0, 0.9], [0.1, 2, 1.5]); }
  return [...sold(y), cover, ...fire, ...all([dark, DARK], [stones, { c: (f) => (f.g % 3 ? '#6c675f' : '#57524c'), v: 0.1, surf: 'stone' }], [iron, IRON], [wood, BOARD])];
}
/** A cauldron over a long fire, for forty at a time; ladles, bowls, a sack of meal. */
export function kitchen(_v: number, d: Detail): Prop {
  const r = mulberry32(1511), y = yard(), iron: Poly[] = [], wood: Poly[] = [], bags: Poly[] = []; for (const a of [0.3, 2.4, 4.5]) log(y, r, d, [Math.sin(a) * 0.95, -0.05, Math.cos(a) * 0.95], [Math.sin(a) * -0.06, 2.05, Math.cos(a) * -0.06], 0.05, { stubs: 0 });
  iron.push(xf(loft([{ y: 0, r: 0.2 }, { y: 0.1, r: 0.36 }, { y: 0.32, r: 0.43 }, { y: 0.5, r: 0.37 }, { y: 0.54, r: 0.41 }, { y: 0.5, r: 0.34 }], { n: d ? 7 : 13, capTop: false }), { p: [0, 0.5, 0] }), tube([[0, 1.9, 0], [0, 1.45, 0], [0.36, 1.02, 0]], [0.016], 4), tube([[0, 1.45, 0], [-0.36, 1.02, 0]], [0.016], 4)); const out: Prop = [part(xf(loft([{ y: 0, r: 0.35 }, { y: 0.02, r: 0.01 }], { n: 10 }), { p: [0, 0.94, 0] }), { c: '#7a5a34', v: 0.1 }), part(xf(loft([{ y: 0, r: 0.42 }, { y: 0.1, r: 0.2 }], { n: 8 }), { p: [0, 0, 0] }), COAL), part(xf(loft([{ y: 0, r: 0.24 }, { y: 0.1, r: 0.08 }], { n: 7 }), { p: [0, 0.08, 0] }), EMBER)];
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; log(y, r, d, [Math.sin(a) * 0.7, 0.07, Math.cos(a) * 0.7], [Math.sin(a) * 0.1, 0.12, Math.cos(a) * 0.1], 0.055, { stubs: 0 }); } if (!d) { wood.push(tube([[0.2, 0.9, 0.1], [0.5, 1.45, 0.25]], [0.02, 0.018], 5)); bags.push(sack(r, d, [-1.0, 0.12, 0.6], 0.7, 1.15)); } return [...sold(y), ...out, ...all([iron, IRON], [wood, BOARD], [bags, SACK])];
}
