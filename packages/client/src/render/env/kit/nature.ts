import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { part, type Prop } from './prop.ts';

const TAU = Math.PI * 2;

/** Boulder filling a circle collider: `r` at the ground, `h` tall. `burn` 0 grassy … 1 scorched. */
export function boulder(r: number, h: number, seed: number, burn = 0): Prop {
  const rnd = mulberry32(seed), stone = burn > 0.5 ? '#6d5f66' : PAL.stoneShade, light = burn > 0.5 ? '#857480' : PAL.stone;
  const paint: Paint = { v: 0.09, top: 0.16, c: (f) => (burn < 0.5 && f.ny > 0.72 && f.y > h * 0.35 ? PAL.grass : f.ny > 0.35 ? light : stone), fade: [0, h * 0.4, 0.72] };
  const main = xf(rock(rnd, 1, { detail: 1, cuts: 11, rough: 0.08, depth: 0.58 }), { s: [r * 1.2, h * 0.68, r * 1.2], p: [0, h * 0.44, 0] });
  const a = rnd() * TAU, b = a + 1.9 + rnd();
  const side = (ang: number, k: number): Poly => xf(rock(rnd, 1, { detail: 1, cuts: 8, rough: 0.1, depth: 0.6 }), { s: [r * k, h * k * 0.52, r * k], r: [0, rnd() * 6, 0], p: [Math.sin(ang) * r * 0.72, h * k * 0.3, Math.cos(ang) * r * 0.72] });
  return [part(main, paint), part(side(a, 0.52), paint), part(side(b, 0.36), paint)];
}

export function pebble(seed: number): Prop {
  return [part(xf(rock(mulberry32(seed), 0.12, { detail: 0, cuts: 3, squash: [1.2, 0.6, 1] }), { p: [0, 0.03, 0] }), { c: PAL.stone, v: 0.1, top: 0.2 })];
}

/** Broadleaf: thick kinked trunk with root flare under three or four faceted leaf masses. */
export function tree(h: number, seed: number, leaf: readonly [string, string, string] = [PAL.leafDark, PAL.leaf, PAL.grassLight], trunkR = 0.34): Prop {
  const rnd = mulberry32(seed), lean = (rnd() - 0.5) * 0.5, k = h / 5;
  const top: V3 = [lean, h * 0.56, (rnd() - 0.5) * 0.3];
  const bark: Paint = { c: PAL.wood, v: 0.1, top: 0.1, fade: [0, h * 0.4, 0.7] };
  const trunk = loft([
    { y: -0.15, r: trunkR * 1.75 }, { y: 0.12 * k, r: trunkR * 1.3 }, { y: 0.55 * k, r: trunkR * 0.95, x: lean * 0.05 }, { y: h * 0.34, r: trunkR * 0.74, x: lean * 0.8, z: 0.06 }, { y: h * 0.56, r: trunkR * 0.55, x: top[0], z: top[2] },
  ], { n: 7 });
  const roots = [0, 1, 2, 3].map((i) => { const a = i * 1.6 + rnd(); return tube([[Math.sin(a) * trunkR * 0.8, 0.34 * k, Math.cos(a) * trunkR * 0.8], [Math.sin(a) * trunkR * 1.6, 0.1, Math.cos(a) * trunkR * 1.6], [Math.sin(a) * trunkR * 2.4, -0.08, Math.cos(a) * trunkR * 2.4]], [trunkR * 0.42, trunkR * 0.32, 0.02], 5); });
  const limbs = [0, 1].map((i) => { const a = i * 2.8 + rnd() * 1.5; return tube([[top[0] * 0.7, h * 0.4, 0], [top[0] + Math.sin(a) * 0.5 * k, h * 0.54, Math.cos(a) * 0.5 * k], [top[0] + Math.sin(a) * 0.95 * k, h * 0.64, Math.cos(a) * 0.95 * k]], [trunkR * 0.42, trunkR * 0.3, 0.05], 5); });
  const out: Prop = [part(join(trunk, ...roots, ...limbs), bark)];
  const sway = (_x: number, y: number) => Math.max(0, y - h * 0.5) * 0.028;
  const mass = (x: number, y: number, z: number, r: number, flat: number) => part(
    xf(rock(rnd, r, { detail: 1, cuts: 4, rough: 0.13, squash: [1, flat, 1] }), { p: [x, y, z] }),
    { c: (f) => (f.ny > 0.45 ? leaf[2] : f.ny > -0.15 ? leaf[1] : leaf[0]), v: 0.08, top: 0.12, sway },
  );
  out.push(mass(top[0], h * 0.79, top[2], 1.35 * k, 0.8));
  const spin = rnd() * TAU;
  for (let i = 0; i < 3; i++) { const a = spin + i * 2.1 + rnd() * 0.5; out.push(mass(top[0] + Math.sin(a) * 1.05 * k, h * (0.63 + rnd() * 0.1), top[2] + Math.cos(a) * 1.05 * k, (0.85 + rnd() * 0.25) * k, 0.74)); }
  return out;
}

/** Layered conifer for ridgelines; cheap enough to use by the hundred. */
export function pine(h: number, seed: number, dark: string = '#4b6446', light: string = '#6f8a52'): Prop {
  const rnd = mulberry32(seed), n = 3, out: Prop = [part(loft([{ y: -0.2, r: h * 0.045 }, { y: h * 0.3, r: h * 0.03 }], { n: 5, capTop: false }), { c: PAL.woodDark })];
  for (let i = 0; i < n; i++) {
    const y = h * (0.18 + i * 0.25), r = h * (0.24 - i * 0.055);
    out.push(part(loft([{ y, r, x: (rnd() - 0.5) * 0.05 * h }, { y: y + h * 0.36, r: r * 0.05 }], { n: 6, phase: rnd() * 2 }), { c: (f) => (f.ny > 0 && f.nx < 0.2 ? light : dark), v: 0.09, sway: (_x, yy) => yy * 0.006 }));
  }
  return out;
}

/** Burnt snag: twisting trunk, clawing branches, embers still in the cracks. */
export function deadTree(h: number, seed: number, r = 0.32, embers = true): Prop {
  const rnd = mulberry32(seed), pts: V3[] = [[0, -0.15, 0]], rad = [r * 1.7];
  let x = 0, z = 0;
  for (let i = 1; i <= 5; i++) { x += (rnd() - 0.5) * 0.42; z += (rnd() - 0.5) * 0.36; pts.push([x, (h * 0.8 * i) / 5, z]); rad.push(r * (1.12 - i * 0.17)); }
  rad[5] = 0.03;
  const wood: Paint = { c: PAL.coal, v: 0.14, top: 0.3 }, limbs: Poly[] = [tube(pts, rad, 7)];
  for (let i = 0; i < 6; i++) {
    const j = 2 + (i % 3), b = pts[j]!, a = i * 2.2 + rnd(), L = h * (0.16 + rnd() * 0.14);
    const m: V3 = [b[0] + Math.sin(a) * L * 0.6, b[1] + L * 0.3, b[2] + Math.cos(a) * L * 0.6], e: V3 = [b[0] + Math.sin(a + 0.4) * L, b[1] + L * 0.95, b[2] + Math.cos(a + 0.4) * L];
    limbs.push(tube([b, m, e], [rad[j]! * 0.55, rad[j]! * 0.36, 0.008], 5));
    if (i % 2) limbs.push(tube([m, [m[0] + Math.sin(a - 1) * L * 0.35, m[1] + L * 0.3, m[2] + Math.cos(a - 1) * L * 0.35]], [rad[j]! * 0.26, 0.006], 4));
  }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + rnd(); limbs.push(tube([[Math.sin(a) * r * 0.7, 0.3, Math.cos(a) * r * 0.7], [Math.sin(a) * r * 1.7, 0.05, Math.cos(a) * r * 1.7], [Math.sin(a) * r * 2.6, -0.1, Math.cos(a) * r * 2.6]], [r * 0.5, r * 0.34, 0.02], 5)); }
  const out: Prop = [part(join(...limbs), wood)];
  if (embers) out.push(part(join(...[0, 1, 2].map((i) => { const a = 1 + i * 2.1, y = 0.4 + i * 0.5; return tube([[Math.sin(a) * r * 1.02, y, Math.cos(a) * r * 1.02], [Math.sin(a + 0.25) * r * 1.06, y + 0.22, Math.cos(a + 0.25) * r * 1.06], [Math.sin(a) * r * 0.98, y + 0.42, Math.cos(a) * r * 0.98]], [0.012, 0.032, 0.01], 4, 0.6); })), { c: PAL.ember, glow: 0.9, v: 0 }));
  return out;
}

export function bush(r: number, seed: number, c: readonly [string, string] = [PAL.leafDark, PAL.leaf]): Prop {
  const rnd = mulberry32(seed);
  return [0, 1, 2].map((i) => part(xf(rock(rnd, r * (0.72 - i * 0.14), { detail: 1, cuts: 3, rough: 0.16, squash: [1, 0.78, 1] }), { p: [Math.sin(i * 2.3) * r * 0.5, r * (0.4 - i * 0.06), Math.cos(i * 2.3) * r * 0.5] }), { c: (f) => (f.ny > 0.3 ? c[1] : c[0]), v: 0.09, sway: (_x, y) => y * 0.03 }));
}

/** Four bent blades, three facets each. Colours are near-white: the instance colour does the tinting. */
export function grassTuft(seed: number, h = 0.34, blades = 4): Prop {
  const rnd = mulberry32(seed), out: Poly[] = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * TAU + rnd(), l = h * (0.65 + rnd() * 0.5), o = 0.05 + rnd() * 0.05, bend = l * (0.3 + rnd() * 0.35);
    const x = Math.sin(a), z = Math.cos(a), w = 0.036;
    out.push({ p: [x * o - z * w, -0.03, z * o + x * w, x * o + z * w, -0.03, z * o - x * w, x * (o + 0.03), -0.03, z * (o + 0.03), x * (o + bend), l, z * (o + bend)], f: [0, 3, 2, 2, 3, 1, 1, 3, 0], g: [0, 0, 0] });
  }
  return [part(join(...out), { c: '#ffffff', v: 0, top: 0, flatUp: true, fade: [0, h * 0.8, 0.62], sway: (_x, y) => Math.max(0, y) ** 1.4 * 0.75 })];
}

export function flower(seed: number, petal: string): Prop {
  const rnd = mulberry32(seed), h = 0.34 + rnd() * 0.12, sway = (_x: number, y: number) => Math.max(0, y) ** 1.4 * 0.7;
  const head: Poly = loft([{ y: h - 0.02, r: 0.012 }, { y: h + 0.02, r: 0.075 }, { y: h + 0.045, r: 0.035 }], { n: 5, phase: rnd() });
  return [
    part(tube([[0, -0.03, 0], [0.02, h * 0.5, 0.01], [0, h, 0]], [0.012, 0.009, 0.008], 3), { c: PAL.leaf, sway, flatUp: true }),
    part(head, { c: petal, v: 0.04, sway }), part(loft([{ y: h + 0.03, r: 0.03 }, { y: h + 0.065, r: 0.012 }], { n: 5 }), { c: PAL.brass, sway }),
  ];
}
