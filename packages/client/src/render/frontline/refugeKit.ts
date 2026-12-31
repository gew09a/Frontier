import { mulberry32, type Rng } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import { cask, skin, type Detail } from '../env/kit/carpentry.ts';
import { fire, lash, sheet } from '../env/kit/host/parts.ts';
import { part, type Prop } from '../env/kit/prop.ts';

/**
 * What a people puts up that has fled with what it could carry: canvas that has been rained on for weeks and patched with whatever there was, grey boards that were a
 * floor on the other side, fresh wood with the saw still in it. Muted, worn, nothing matches. Houses in all their stages are refugeHouse.ts. The front is +z.
 */
export const TAU = Math.PI * 2;
/** Boards brought along; wood cut here, yellow for a week and grey after a winter; poles with the bark on. */
export const GREY: Paint = { c: (f) => (f.g % 5 === 1 ? '#7d7263' : f.g % 7 === 3 ? '#574c40' : f.g % 3 ? '#6a5e4f' : '#62564a'), v: 0.09, top: 0.1, surf: 'timber' };
export const FRESH: Paint = { c: (f) => (f.g % 5 === 2 ? '#8d734f' : f.g % 7 === 3 ? '#a78a61' : '#99805a'), v: 0.08, top: 0.08, surf: 'timber' }, CUT: Paint = { c: '#bda377', v: 0.06, top: 0.05, surf: 'timber' };
export const POLE: Paint = { c: (f) => (f.g % 7 === 2 ? '#6b5842' : f.g % 5 === 3 ? '#473a2d' : '#58493a'), v: 0.07, top: 0.08, surf: 'bark' };
const IRON: Paint = { c: (f) => (f.g % 4 === 1 ? '#5f4334' : '#45423f'), v: 0.08, top: 0.18, surf: 'metal' }, CORD: Paint = { c: '#8f7a52', v: 0.12, surf: 'none' }, MUD: Paint = { c: (f) => (f.g % 3 ? '#4b3b2d' : '#574535'), v: 0.12, top: 0.06, surf: 'mud' };
const SOOT: Paint = { c: '#29241f', v: 0.12, surf: 'none' }, STONE: Paint = { c: (f) => (f.g % 3 ? '#6b665d' : '#5c574f'), v: 0.1, top: 0.12, surf: 'stone' }, STRAW: Paint = { c: (f) => (f.g % 3 ? '#8f7c4c' : '#7a693f'), v: 0.14, top: 0.08, surf: 'none' };
const PAPER: Paint = { c: (f) => (f.g % 4 === 1 ? '#a89a7c' : f.g % 4 === 2 ? '#c2b596' : '#b5a88a'), v: 0.08, surf: 'none' };
/** Undyed canvas, sailcloth gone grey, a tarpaulin, a blanket: the four a tent is made of here; each has rain at its foot. */
const CLOTHS = [['#8d8168', '#7c715b'], ['#77756c', '#67655e'], ['#6d6650', '#5c5744'], ['#80705a', '#6c5e4c']] as const;
export const canvas = (v: number): Paint => { const [a, b] = CLOTHS[v % 4]!; return { c: (f) => (f.g % 11 === 4 ? b : a), v: 0.05, top: 0.06, fade: [-0.1, 0.9, 0.6], surf: 'cloth' }; };
/** What is dyed at all has been washed often: slate, moss, plum, rust. */
export const WORN: readonly Paint[] = ['#566069', '#5d6048', '#5b4a53', '#74503c', '#8b8069'].map((c) => ({ c, v: 0.07, top: 0.08, surf: 'cloth' as const }));
const VARNISH: Paint = { c: (f) => (f.g % 5 === 1 ? '#5d3d28' : '#4e3322'), v: 0.06, top: 0.14, surf: 'timber' }, BRASS: Paint = { c: '#8d7440', v: 0.06, top: 0.2, surf: 'metal' };

/** Sorted by paint, so that a house is a handful of parts. */
export interface Heap { readonly by: Map<Paint, Poly[]>; add(p: Paint, ...q: Poly[]): void; sold(): Prop }
export function heap(): Heap {
  const by = new Map<Paint, Poly[]>();
  return { by, add(p, ...q) { const l = by.get(p); if (l) l.push(...q); else by.set(p, q); }, sold: () => [...by].filter(([, l]) => l.length).map(([p, l]) => part(join(...l), p)) };
}
/** A squared timber from here to there. */
export function beam(a: V3, b: V3, w: number, h = w): Poly {
  const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...u) || 0.01;
  return xf(block(w, l, h, { y0: 0, bev: 0 }), { p: a, r: [Math.acos(Math.max(-1, Math.min(1, u[1] / l))), Math.atan2(u[0], u[2]), 0] });
}
export const pole = (a: V3, b: V3, w: number, d: Detail): Poly => { const m: V3 = [(a[0] + b[0]) / 2 + w * 0.4, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - w * 0.3]; return tube(d ? [a, b] : [a, m, b], d ? [w, w * 0.8] : [w, w * 0.92, w * 0.78], d ? 4 : 6); };
const cord = (a: V3, b: V3, sag = 0): Poly => tube(sag ? [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b] : [a, b], [0.014], 3);
const peg = (x: number, z: number, lean: number): Poly => xf(block(0.045, 0.3, 0.045, { bev: 0 }), { p: [x, 0.06, z], r: [0, 0, lean] });
/** Tied up in a cloth, four corners knotted on top. */
export function bundle(r: Rng, d: Detail, at: V3, s: number): Poly {
  const k = 0.85 + r() * 0.3, n = d ? 6 : 10, body = loft([{ y: 0, r: 0.2 * s }, { y: 0.1 * s, r: 0.32 * s * k }, { y: 0.27 * s, r: 0.31 * s }, { y: 0.4 * s, r: 0.16 * s }, { y: 0.46 * s, r: 0.06 * s }, { y: 0.55 * s, r: 0.11 * s, x: 0.03 * s }], { n });
  return xf(body, { p: at, r: [(r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3] });
}
const boardsUp = (n: number, w: number, at: V3, yaw: number): Poly[] => Array.from({ length: n }, (_, i) => xf(block(0.24, 0.035, w - (i % 3) * 0.12, { bev: 0 }), { p: [at[0] + ((i * 7) % 3) * 0.02, at[1] + 0.03 + Math.floor(i / 3) * 0.045, at[2] + ((i % 3) - 1) * 0.0], r: [0, yaw, 0] })).map((q, i) => xf(q, { p: [Math.cos(yaw) * ((i % 3) - 1) * 0.27, 0, -Math.sin(yaw) * ((i % 3) - 1) * 0.27] }));

// ── Tents ───────────────────────────────────────────────────────────────────────
/** One side of a ridge tent, sagging between its ropes; `up`: height of the ridge at either end. */
function side(s: number, L: number, W: number, up: (t: number) => number, d: Detail, sag: number, lift = 0): V3[][] {
  const n = d ? 2 : 6, m = d ? 2 : 5;
  return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, H = up(u) - 0.09 * Math.sin(u * Math.PI); return Array.from({ length: m + 1 }, (_, j): V3 => { const t = j / m, b = sag * Math.sin(t * Math.PI) * (0.55 + 0.45 * Math.sin(u * Math.PI * 3) ** 2); return [s * (W * t - b), Math.max(0.015 + lift * t, H * (1 - t) - b * 0.6 + 0.02 + lift * t), -L / 2 + L * u]; }); });
}
/** Whoever lives here has been wet: a patch of other cloth, bedding put out to air, a pot, the children's boots. */
export function tent(v: number, d: Detail): Prop {
  const r = mulberry32(v * 31 + 41), h = heap(), L = 3.3 + r() * 0.4, W = 1.4 + r() * 0.16, H = 1.8 + r() * 0.3, c = canvas(v), other = canvas(v + 1 + Math.floor(r() * 2)), up = (u: number): number => H - (v % 2 ? 0.16 * u : 0.12 * (1 - u));
  for (const s of [-1, 1]) h.add(c, sheet(side(s, L, W, up, d, 0.1 + r() * 0.05), 0.025));
  h.add(c, xf(cloth({ w0: 0.06, w1: W * 1.86, len: up(0) * 0.98, cols: d ? 1 : 4, rows: d ? 1 : 3, thick: 0.02 }), { p: [0, up(0) - 0.02, -L / 2 + 0.05] })); if (!d) h.add(c, xf(cloth({ w0: 0.05, w1: 0.8, len: up(1) * 0.93, cols: 2, rows: 4, thick: 0.02, pleat: 0.05 }), { p: [v % 2 ? 0.46 : -0.46, up(1) - 0.12, L / 2 - 0.03], r: [0, 0, v % 2 ? 0.42 : -0.42] }));
  for (const [z, u] of [[-L / 2, 0], [L / 2, 1]] as const) h.add(POLE, pole([0, -0.1, z], [0.03, up(u) + 0.2, z], 0.05, d)); h.add(POLE, pole([0, up(0) + 0.02, -L / 2 - 0.14], [0, up(1) + 0.02, L / 2 + 0.24], 0.042, d));
  if (d) return h.sold();
  // Patches lie a finger over the cloth they mend.
  for (let i = 0; i < 3; i++) { const s = r() < 0.5 ? -1 : 1, t = 0.3 + r() * 0.35, z = (r() - 0.5) * L * 0.6, w = 0.4 + r() * 0.4; h.add(i === 2 ? WORN[v % 5]! : other, xf(block(w, 0.02, 0.35 + r() * 0.4, { bev: 0 }), { p: [s * (W * t - 0.035), H * (1 - t) - 0.05, z], r: [0, r() * 0.3 - 0.15, s * -Math.atan2(H, W)] })); }
  for (const s of [-1, 1]) for (const u of [0.04, 0.5, 0.96]) { const z = -L / 2 + L * u, x = s * (W + 0.55 + r() * 0.2), q = z + (u - 0.5) * 0.7; h.add(CORD, cord([s * W * 0.9, 0.24, z], [x, 0.03, q])); h.add(CUT, peg(x, q, s * -0.45)); }
  for (const [z, u, e] of [[-L / 2, 0, -1], [L / 2, 1, 1]] as const) { const q = z + e * 1.0; if (e < 0) { h.add(CORD, cord([0, up(u) + 0.1, z], [0.1, 0.03, q])); h.add(CUT, peg(0.1, q, 0.2)); } }
  const x = v % 2 ? -0.62 : 0.62; h.add(WORN[(v + 2) % 5]!, xf(block(0.7, 0.13, 1.8, { bev: 0.05 }), { p: [x * 0.8, 0.09, -0.3], r: [0, r() * 0.14, 0] }), xf(cloth({ w0: 0.8, w1: 0.74, len: 0.85, cols: 3, rows: 3, thick: 0.03, belly: -0.05 }), { p: [v % 2 ? W * 0.55 : -W * 0.55, H * 0.52, 0.2], r: [0, (v % 2 ? 1 : -1) * 1.57, 0] })); h.add(WORN[(v + 4) % 5]!, bundle(r, d, [x * 1.4, 0, L / 2 + 0.2], 0.95));
  h.add(IRON, xf(loft([{ y: 0, r: 0.1 }, { y: 0.06, r: 0.17 }, { y: 0.2, r: 0.18 }, { y: 0.26, r: 0.15 }], { n: 9 }), { p: [-x * 1.35, 0.02, L / 2 + 0.35] })); h.add(MUD, xf(block(1.1, 0.03, 0.7, { bev: 0 }), { p: [0, 0.005, L / 2 + 0.25], r: [0, 0.1, 0] }));
  return h.sold();
}
/** Going up: one end stands, the other is in the hands of those who pull the ropes (layouts/refuge.ts puts them at its ends). The ropes run out to where their hands are. */
export const HAUL = { x: 0.55, y: 1.0, z: 3.4 } as const;
export function halfTent(v: number, d: Detail): Prop {
  const r = mulberry32(v * 37 + 67), h = heap(), L = 3.8, W = 1.6, H = 2.05, c = canvas(v ? 0 : 1), up = (u: number): number => H * (1 - 0.6 * u ** 1.3);
  for (const s of [-1, 1]) h.add(c, sheet(side(s, L, W * (s < 0 ? 1 : 0.9), up, d, 0.17, s > 0 ? 0.03 : 0), 0.025)); h.add(POLE, pole([0, -0.1, -L / 2], [0.02, H + 0.22, -L / 2], 0.055, d), pole([0.05, 0.02, L / 2 + 0.05], [0.0, up(1) + 0.55, L / 2 - 0.5], 0.05, d));
  h.add(CORD, cord([0, up(1) + 0.4, L / 2 - 0.42], [-HAUL.x, HAUL.y, HAUL.z], 0.03), cord([0, up(1) + 0.4, L / 2 - 0.42], [HAUL.x, HAUL.y, HAUL.z + 0.35], 0.02), cord([0, H + 0.1, -L / 2], [0.1, 0.03, -L / 2 - 1.2])); if (d) return h.sold();
  h.add(CUT, peg(0.1, -L / 2 - 1.2, 0.2), ...[-1, 1].flatMap((s) => [peg(s * (W + 0.4), -L / 2 + 0.3, s * -0.4), peg(s * (W + 0.45), -0.3, s * -0.4)])); for (const s of [-1, 1]) h.add(CORD, cord([s * W * 0.9, 0.25, -L / 2 + 0.2], [s * (W + 0.4), 0.03, -L / 2 + 0.3]), cord([s * W * 0.9, 0.2, -0.2], [s * (W + 0.45), 0.03, -0.3]));
  // The rest of it still lies about: pegs, a mallet, a coil, the other sheet.
  h.add(c, xf(loft([{ y: -0.7, rx: 0.1, rz: 0.07 }, { y: -0.45, rx: 0.2, rz: 0.13 }, { y: 0.4, rx: 0.18, rz: 0.12 }, { y: 0.7, rx: 0.08, rz: 0.06 }], { n: 9 }), { p: [2.3, 0.12, 0.9], r: [Math.PI / 2, 0, 0.4] })); h.add(POLE, pole([-2.3, 0.05, -0.9], [-2.0, 0.06, 1.8], 0.05, d), pole([-2.5, 0.05, -0.7], [-2.3, 0.06, 1.5], 0.045, d));
  h.add(CORD, xf(tube(Array.from({ length: 13 }, (_, i): V3 => [Math.sin((i / 6) * TAU) * 0.2, i * 0.006, Math.cos((i / 6) * TAU) * 0.2]), [0.022], 3), { p: [1.9, 0.03, 2.0] })); h.add(CUT, ...[0, 1, 2, 3].map((i) => xf(block(0.045, 0.3, 0.045, { bev: 0 }), { p: [-1.7 + i * 0.1, 0.03, 2.1], r: [Math.PI / 2, 0, r() * 0.6] }))); return h.sold();
}

// ── Work and food ───────────────────────────────────────────────────────────────
/** A trunk on two trestles, half sawn, the long saw in the cut; who draws it stands at either side of it. */
export function sawpit(_v: number, d: Detail): Prop {
  const r = mulberry32(97), h = heap(); for (const x of [-1.15, 1.15]) { for (const s of [-1, 1]) h.add(POLE, pole([x - 0.05, -0.08, s * 0.5], [x, 1.05, -s * 0.16], 0.055, d)); h.add(CORD, lash([x, 0.86, 0], 0.09)); }
  h.add(POLE, tube([[-2.1, 0.98, 0.02], [0, 1.02, -0.02], [2.0, 1.0, 0.03]], [0.21, 0.19, 0.17], d ? 6 : 10)); h.add(CUT, xf(loft([{ y: 0, r: 0.2 }, { y: 0.015, r: 0.2 }], { n: 10 }), { p: [-2.11, 0.98, 0.02], r: [0, 0, Math.PI / 2] }), xf(loft([{ y: 0, r: 0.165 }, { y: 0.015, r: 0.165 }], { n: 10 }), { p: [2.02, 1.0, 0.03], r: [0, 0, Math.PI / 2] }));
  h.add(IRON, xf(block(0.02, 0.17, 1.7, { bev: 0 }), { p: [0.45, 1.13, 0], r: [0.04, 0, 0] })); h.add(FRESH, ...[-0.86, 0.86].map((z) => tube([[0.45, 1.02, z], [0.45, 1.4, z]], [0.025], 5)));
  h.add(STRAW, xf(loft([{ y: 0, r: 0.75 }, { y: 0.12, r: 0.45 }, { y: 0.2, r: 0.08 }], { n: d ? 7 : 11 }), { p: [0.45, -0.02, 0.1], s: [1, 1, 0.8] })); if (d) return h.sold();
  h.add(FRESH, ...boardsUp(12, 2.9, [0.3, 0, -1.75], 1.5)); h.add(POLE, ...[0, 1, 2].map((i) => tube([[-1.9, 0.17 + (i === 2 ? 0.3 : 0), 1.5 + (i === 2 ? 0.2 : i * 0.4)], [1.7, 0.15 + (i === 2 ? 0.3 : 0), 1.55 + (i === 2 ? 0.2 : i * 0.42)]], [0.19, 0.16], 8))); h.add(CUT, ...Array.from({ length: 12 }, () => xf(block(0.09 + r() * 0.1, 0.02, 0.06, { bev: 0 }), { p: [(r() - 0.5) * 3.6, 0.03, (r() - 0.5) * 2.4], r: [0, r() * 3, 0] })));
  return h.sold();
}
const kettle = (h: Heap, d: Detail, x: number, z: number, k: number): void => { h.add(IRON, xf(loft([{ y: 0, r: 0.22 }, { y: 0.12, r: 0.38 }, { y: 0.36, r: 0.44 }, { y: 0.56, r: 0.38 }, { y: 0.6, r: 0.42 }, { y: 0.55, r: 0.35 }], { n: d ? 7 : 13, capTop: false }), { p: [x, 0.42, z], s: k })); h.add({ c: '#6f5636', v: 0.1, surf: 'none' }, xf(loft([{ y: 0, r: 0.36 }, { y: 0.015, r: 0.02 }], { n: 10 }), { p: [x, 0.42 + 0.5 * k, z], s: k })); };
/** Where everybody eats: two kettles over a trench, a sail over the cooks, a long table that was somebody's door. The queue comes from +z. */
export function kitchen(_v: number, d: Detail): Prop {
  const r = mulberry32(127), h = heap(), at: [number, number, number][] = [[-3.1, -1.7, 1.75], [0, -1.75, 1.9], [3.1, -1.7, 1.7], [-3.1, 1.0, 2.35], [0, 1.05, 2.5], [3.1, 1.0, 2.3]];
  for (const [x, z, y] of at) { h.add(POLE, pole([x, -0.15, z], [x + (r() - 0.5) * 0.1, y, z], 0.055, d)); if (!d && Math.abs(x) > 1) { const e = Math.sign(x), f = Math.sign(z); h.add(CORD, cord([x, y - 0.05, z], [x + e * 0.75, 0.03, z + f * 0.9])); h.add(CUT, peg(x + e * 0.75, z + f * 0.9, e * -0.3)); } }
  const n = d ? 3 : 10, m = d ? 2 : 5; h.add(canvas(1), sheet(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j): V3 => { const x = -3.25 + (6.5 * i) / n, t = j / m; return [x, 1.78 + 0.62 * t - 0.17 * Math.sin((i / n) * TAU) ** 2 - 0.06 * Math.sin(t * Math.PI), -1.85 + 3.0 * t]; })), 0.025));
  h.add(SOOT, xf(block(2.9, 0.06, 0.9, { bev: 0 }), { p: [-0.4, 0.02, -0.55] })); h.add(STONE, ...Array.from({ length: d ? 8 : 18 }, (_, i) => { const a = (i / (d ? 8 : 18)) * TAU; return xf(rock(r, 0.16 + r() * 0.06, { detail: 0 }), { p: [-0.4 + Math.sin(a) * 1.55, 0.08, -0.55 + Math.cos(a) * 0.55] }); }));
  h.add(IRON, tube([[-2.0, 1.45, -0.55], [1.2, 1.45, -0.55]], [0.03], 5)); for (const x of [-2.0, 1.2]) h.add(POLE, pole([x, -0.1, -0.3], [x, 1.55, -0.6], 0.045, d), pole([x, -0.1, -0.85], [x, 1.55, -0.5], 0.045, d)); kettle(h, d, -1.1, -0.55, 1); kettle(h, d, 0.35, -0.55, 0.86);
  const out: Prop = [...fire([-1.1, 0.05, -0.55], 0.42, 3, d), ...fire([0.35, 0.05, -0.55], 0.34, 5, d)];
  h.add(GREY, xf(block(2.9, 0.07, 0.78, { bev: 0.01 }), { p: [0.9, 0.84, 1.5], r: [0, 0.03, 0.012] }), ...[-0.35, 2.1].flatMap((x) => [beam([x, -0.02, 1.2], [x, 0.82, 1.7], 0.07), beam([x, -0.02, 1.8], [x, 0.82, 1.3], 0.07)])); if (d) return [...h.sold(), ...out];
  h.add(FRESH, ...Array.from({ length: 9 }, (_, i) => xf(loft([{ y: 0, r: 0.05 }, { y: 0.07, r: 0.1 }, { y: 0.065, r: 0.08 }], { n: 8, capTop: false }), { p: [-0.2 + (i % 5) * 0.3 + r() * 0.06, 0.875 + (i > 6 ? 0.05 : 0), 1.36 + Math.floor(i / 5) * 0.24] }))); h.add(STRAW, ...[0, 1, 2, 3].map((i) => xf(loft([{ y: 0, r: 0.1 }, { y: 0.07, r: 0.14 }, { y: 0.13, r: 0.05 }], { n: 8 }), { p: [1.55 + (i % 2) * 0.27, 0.87, 1.42 + (i >> 1) * 0.2] })));
  for (const [x, z, k] of [[2.6, -1.0, 0.95], [2.0, -1.35, 0.8]] as const) { const c = cask(0.92 * k, 0.29 * k, 0.36 * k, d); h.add(GREY, xf(c.wood, { p: [x, 0, z] })); h.add(IRON, xf(c.hoops, { p: [x, 0, z] })); } h.add(WORN[4]!, ...[[-2.55, -1.2], [-2.2, -1.35], [-2.5, -0.7]].map(([x, z]) => bundle(r, d, [x!, 0, z!], 1.25)));
  h.add(POLE, ...Array.from({ length: 6 }, (_, i) => tube([[-2.7, 0.08 + (i > 3 ? 0.15 : 0), 0.05 + (i % 4) * 0.18], [-1.9, 0.08 + (i > 3 ? 0.15 : 0), 0.1 + (i % 4) * 0.18]], [0.08, 0.075], 6))); h.add(MUD, xf(block(5.6, 0.025, 2.0, { bev: 0 }), { p: [0.4, 0.0, 2.6], r: [0, 0.04, 0] })); return [...h.sold(), ...out];
}

// ── What they have saved ────────────────────────────────────────────────────────
const crate = (h: Heap, d: Detail, p: V3, s: number, yaw: number, paint: Paint = GREY): void => { const t = (q: Poly): Poly => xf(q, { p, r: [0, yaw, 0] }), H = s * 0.72; h.add(paint, t(block(s, H, s * 0.8, { bev: d ? 0 : 0.012, y0: 0 }))); if (!d) for (const x of [-0.42, 0.42]) h.add(paint, t(xf(block(0.08, H + 0.02, s * 0.84, { bev: 0, y0: 0 }), { p: [x * s, 0, 0] })));  };
function trunkChest(h: Heap, d: Detail, p: V3, yaw: number, k = 1): void {
  const t = (q: Poly): Poly => xf(q, { p, r: [0, yaw, 0], s: k }); h.add(VARNISH, t(block(1.05, 0.42, 0.56, { y0: 0, bev: 0.01 })), t(xf(loft([{ y: -0.52, rx: 0.17, rz: 0.28 }, { y: 0.52, rx: 0.17, rz: 0.28 }], { n: d ? 6 : 12 }), { p: [0, 0.43, 0], r: [0, 0, Math.PI / 2] }))); if (!d) h.add(IRON, ...[-0.36, 0.36].map((x) => t(xf(block(0.05, 0.62, 0.6, { y0: 0, bev: 0 }), { p: [x, 0, 0] }))));
}
function chair(h: Heap, p: V3, r: V3): void { const t = (q: Poly): Poly => xf(q, { p, r }); h.add(VARNISH, ...[-1, 1].flatMap((x) => [t(beam([x * 0.2, 0, 0.2], [x * 0.2, 0.45, 0.2], 0.04)), t(beam([x * 0.21, 0, -0.2], [x * 0.2, 0.98, -0.25], 0.04))]), t(xf(block(0.48, 0.04, 0.46, { bev: 0.01 }), { p: [0, 0.46, 0] })), ...[0.68, 0.9].map((y) => t(xf(block(0.4, 0.08, 0.025, { bev: 0 }), { p: [0, y, -0.24] })))); }
const roll = (p: V3, len: number, w: number, yaw: number, pitch = 0): Poly => xf(tube([[-len / 2, 0, 0], [len / 2, 0, 0]], [w, w * 0.96], 9), { p, r: [0, yaw, pitch] });
/** Put down where they could go no further: 0 a clock, 1 a cradle and a wheel, 2 a carpet and somebody's likeness, 3 a dresser and a cage without its bird. */
export function saved(v: number, d: Detail): Prop {
  const r = mulberry32(v * 43 + 211), h = heap(); h.add(MUD, xf(loft([{ y: -0.02, r: 1.5 }, { y: 0.02, r: 1.3 }], { n: 9 }), {}));
  if (v === 0) {
    const t = (q: Poly): Poly => xf(q, { p: [-0.55, 0, -0.35], r: [0.05, 0.25, 0.07] }); h.add(VARNISH, t(block(0.52, 0.5, 0.36, { y0: 0, bev: 0.015 })), t(xf(block(0.36, 1.0, 0.27, { y0: 0, bev: 0.01 }), { p: [0, 0.5, 0] })), t(xf(block(0.5, 0.52, 0.34, { y0: 0, bev: 0.015 }), { p: [0, 1.48, 0] })), t(xf(block(0.4, 0.12, 0.28, { y0: 0, tx: 0.4, bev: 0 }), { p: [0, 2.0, 0] })));
    h.add(PAPER, t(xf(loft([{ y: 0, r: 0.17 }, { y: 0.02, r: 0.17 }], { n: 14 }), { p: [0, 1.75, 0.17], r: [Math.PI / 2, 0, 0] }))); h.add(BRASS, t(xf(loft([{ y: 0, r: 0.07 }, { y: 0.02, r: 0.07 }], { n: 10 }), { p: [0.02, 0.86, 0.14], r: [Math.PI / 2, 0, 0] })), t(beam([0, 1.75, 0.2], [0.07, 1.84, 0.2], 0.015)), t(beam([0, 1.75, 0.2], [-0.02, 1.62, 0.2], 0.012)));
    trunkChest(h, d, [0.5, 0, -0.2], -0.2); h.add(WORN[0]!, bundle(r, d, [0.45, 0.6, -0.2], 0.95)); h.add(WORN[3]!, bundle(r, d, [-0.1, 0, 0.6], 1.1)); chair(h, [1.0, 0.42, 0.65], [1.75, 0.5, 0]);
  } else if (v === 1) {
    const t = (q: Poly): Poly => xf(q, { p: [-0.35, 0, 0.45], r: [0, 0.35, 0.05] }); h.add(VARNISH, ...[-1, 1].flatMap((s) => [t(xf(block(0.95, 0.34, 0.03, { bev: 0 }), { p: [0, 0.42, s * 0.24], r: [s * 0.2, 0, 0] })), t(xf(block(0.03, 0.5, 0.52, { bev: 0, tz: 1.15 }), { p: [s * 0.48, 0.46, 0] })), t(tube([[s * 0.42, 0.13, -0.36], [s * 0.42, 0.03, 0], [s * 0.42, 0.13, 0.36]], [0.03], 5))]), t(xf(block(0.92, 0.03, 0.42, { bev: 0 }), { p: [0, 0.26, 0] })));
    h.add(WORN[4]!, t(xf(block(0.84, 0.14, 0.38, { bev: 0.05 }), { p: [0, 0.38, 0] }))); h.add(canvas(0), roll([0.55, 0.3, -0.55], 1.7, 0.3, 0.3)); h.add(CORD, ...[-0.5, 0.45].map((x) => xf(lash([0, 0, 0], 0.31), { r: [0, 0, Math.PI / 2], p: [0.55 + x, 0.3, -0.55 - x * 0.3] })));
    const w = 0.42, c: V3 = [1.0, 0.72, 0.4]; h.add(VARNISH, tube(Array.from({ length: 17 }, (_, i): V3 => [c[0] + Math.sin((i / 16) * TAU) * w, c[1] + Math.cos((i / 16) * TAU) * w, c[2]]), [0.022], 5), ...Array.from({ length: 6 }, (_, i) => beam(c, [c[0] + Math.sin((i / 6) * TAU) * w, c[1] + Math.cos((i / 6) * TAU) * w, c[2]], 0.02)), beam([0.35, 0.3, 0.42], [1.45, 0.42, 0.42], 0.1, 0.06), ...[[0.5, 0.25], [0.5, 0.6], [1.35, 0.42]].map(([x, z]) => beam([x!, 0, z!], [x!, 0.36, 0.42], 0.035)), beam([0.95, 0.35, 0.33], [1.0, 0.74, 0.35], 0.035));
    h.add(WORN[2]!, bundle(r, d, [-0.95, 0, -0.3], 1.2)); crate(h, d, [-0.5, 0, -0.85], 0.6, 0.4);
  } else if (v === 2) {
    trunkChest(h, d, [0, 0, -0.1], 0.1, 1.1); h.add({ c: (f) => (f.g % 4 === 1 ? '#5a3a34' : f.g % 4 === 3 ? '#7a6a50' : '#6a453c'), v: 0.06, surf: 'cloth' }, roll([0, 0.78, 0], 2.3, 0.15, 0.25, 0.04)); h.add(CORD, ...[-0.7, 0.75].map((x) => xf(lash([0, 0, 0], 0.16), { r: [0, 0, Math.PI / 2], p: [x, 0.78, -x * 0.25] })));
    const t = (q: Poly): Poly => xf(q, { p: [0.95, 0, 0.55], r: [-0.3, -0.5, 0] }); h.add(BRASS, t(xf(block(0.72, 0.09, 0.05, { bev: 0.01 }), { p: [0, 0.05, 0] })), t(xf(block(0.72, 0.09, 0.05, { bev: 0.01 }), { p: [0, 0.95, 0] })), ...[-0.32, 0.32].map((x) => t(xf(block(0.09, 0.9, 0.05, { bev: 0.01, y0: 0.05 }), { p: [x, 0, 0] })))); h.add(SOOT, t(xf(block(0.6, 0.84, 0.02, { bev: 0, y0: 0.08 }), { p: [0, 0, 0] }))); h.add({ c: '#8a6a52', v: 0.03, surf: 'none' }, t(xf(loft([{ y: 0, rx: 0.1, rz: 0.13 }, { y: 0.012, rx: 0.1, rz: 0.13 }], { n: 10 }), { p: [0, 0.62, 0.012], r: [Math.PI / 2, 0, 0] })));
    h.add(WORN[1]!, bundle(r, d, [-0.9, 0, 0.5], 1.15)); h.add(WORN[4]!, bundle(r, d, [-0.35, 0, 0.75], 0.8)); crate(h, d, [-1.0, 0, -0.5], 0.62, 0.9);
  } else {
    const t = (q: Poly): Poly => xf(q, { p: [-0.35, 0, -0.35], r: [0, 0.15, -0.03] }); h.add(VARNISH, t(block(1.25, 0.95, 0.5, { y0: 0.08, bev: 0.015 })), t(xf(block(1.35, 0.05, 0.58, { bev: 0.01 }), { p: [0, 1.05, 0] }))); h.add(GREY, ...[0.3, 0.6, 0.88].map((y, i) => t(xf(block(1.1, 0.22, 0.03, { bev: 0.01 }), { p: [0, y, i === 1 ? 0.38 : 0.26] })))); h.add(BRASS, ...[0.3, 0.6, 0.88].flatMap((y, i) => [-0.3, 0.3].map((x) => t(xf(block(0.12, 0.03, 0.03, { bev: 0 }), { p: [x, y, i === 1 ? 0.41 : 0.29] })))));
    const c: V3 = [-0.6, 1.1, -0.3]; h.add(BRASS, ...Array.from({ length: d ? 5 : 12 }, (_, i) => { const a = (i / (d ? 5 : 12)) * TAU; return tube([[c[0] + Math.sin(a) * 0.19, c[1], c[2] + Math.cos(a) * 0.19], [c[0] + Math.sin(a) * 0.19, c[1] + 0.3, c[2] + Math.cos(a) * 0.19], [c[0], c[1] + 0.46, c[2]]], [0.007], 3); }), xf(loft([{ y: 0, r: 0.2 }, { y: 0.03, r: 0.2 }], { n: 12 }), { p: c })); h.add(WORN[0]!, xf(block(0.55, 0.16, 0.42, { bev: 0.06 }), { p: [0.05, 1.17, -0.35] }), bundle(r, d, [0.85, 0, 0.0], 1.25));
    h.add(WORN[3]!, bundle(r, d, [0.35, 0, 0.75], 0.9)); chair(h, [1.0, 0, 0.85], [0, 2.4, 0]);
  }
  return h.sold();
}
