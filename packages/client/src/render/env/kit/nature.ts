import { mulberry32 } from '@frontier/shared';
import { PAL } from './palette.ts';
import { join, loft, rock, tube, xf, type Paint, type Poly } from '../../materials/geo/index.ts';
import { part, type Prop } from './prop.ts';

const TAU = Math.PI * 2;

/** Boulder filling a circle collider: `r` at the ground, `h` tall. `burn` 0 grassy … 1 scorched. */
export function boulder(r: number, h: number, seed: number, burn = 0): Prop {
  const rnd = mulberry32(seed), stone = burn > 0.5 ? '#574c52' : '#6f685a', light = burn > 0.5 ? '#6b5f68' : '#89816f';
  // Moss on what looks at the sky, wet darkness where it meets the ground.
  const paint: Paint = { v: 0.05, top: 0.16, c: (f) => (burn < 0.5 && f.ny > 0.66 && f.y > h * 0.3 ? '#5c6240' : f.ny > 0.35 ? light : stone), fade: [0, h * 0.45, 0.58] };
  const main = xf(rock(rnd, 1, { detail: 2, cuts: 9, rough: 0.05, depth: 0.6 }), { s: [r * 1.2, h * 0.68, r * 1.2], p: [0, h * 0.44, 0] });
  const a = rnd() * TAU, b = a + 1.9 + rnd();
  const side = (ang: number, k: number): Poly => xf(rock(rnd, 1, { detail: 1, cuts: 7, rough: 0.08, depth: 0.6, size: r * k }), { s: [r * k, h * k * 0.52, r * k], r: [0, rnd() * 6, 0], p: [Math.sin(ang) * r * 0.72, h * k * 0.3, Math.cos(ang) * r * 0.72] });
  return [part(main, paint), part(side(a, 0.52), paint), part(side(b, 0.36), paint)];
}

export function pebble(seed: number): Prop {
  return [part(xf(rock(mulberry32(seed), 0.12, { detail: 0, cuts: 3, squash: [1.2, 0.6, 1] }), { p: [0, 0.03, 0] }), { c: '#8a8272', v: 0.1, top: 0.2 })];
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
