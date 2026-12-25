import { mulberry32 } from '@frontier/shared';
import { block, join, loft, mirrorX, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, lit, plank, stone, timber, windowAt, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/**
 * What a house on a corner turns to the second street, set against its side wall. The wall is at z = 0 and the street before it; y = 0 is
 * the floor of the house, so on a slope everything goes on downwards for a while.
 */
const DARK: Paint = { c: '#17130f', v: 0.02, surf: 'none' }, STEP: Paint = { ...stone(9, '#8b8475', '#776f61'), fade: [-9, -8, 1], surf: 'stone' };
const GOODS = ['#8f7a4e', '#7a4a38', '#8a8272', '#6d7450'] as const;
function door(x: number, y: number, z: number, d: Detail, w = 1.02): Prop {
  const out: Prop = [part(xf(block(w, 2.1, 0.13, { y0: 0 }), { p: [x, y, z] }), { c: PAL.leatherDark, v: 0.08, surf: 'timber' })]; if (d) return out;
  out.push(part(join(xf(block(w + 0.32, 0.2, 0.26, { bev: 0.02 }), { p: [x, y + 2.18, z] }), ...[-1, 1].map((s) => xf(block(0.16, 2.15, 0.24, { y0: 0 }), { p: [x + s * (w / 2 + 0.09), y, z] }))), timber));
  out.push(part(xf(tube([[0, 0.05, 0], [0.05, 0, 0], [0, -0.05, 0]], [0.014, 0.014, 0.014], 4), { p: [x + w * 0.34, y + 1.05, z + 0.09] }), iron));
  return out;
}
function lantern(x: number, y: number, z: number): Prop {
  return [part(xf(loft([{ y: -0.14, r: 0.08 }, { y: 0.12, r: 0.11 }], { n: 6 }), { p: [x, y, z] }), { ...lit, glow: 0.9 }), part(join(xf(loft([{ y: 0.12, r: 0.15 }, { y: 0.26, r: 0.02 }], { n: 6 }), { p: [x, y, z] }), tube([[x, y + 0.24, z], [x, y + 0.32, z - 0.16], [x, y + 0.3, 0]], [0.016, 0.016, 0.016], 3)), iron)];
}

/** Six of them: a counter let down into the street, a door with steps and a small roof, the wide door of a store; each to the right and to the left. */
export function cornerFront(v: number, d: Detail): Prop {
  const r = mulberry32(v * 17 + 5), k = v % 2 ? 1 : -1, out: Prop = [], look = Math.floor(v / 2) % 3;
  if (look === 0) {
    out.push(part(xf(block(2.3, 1.5, 0.12), { p: [0, 1.72, 0] }), DARK)); if (d) return [...out, part(xf(block(2.3, 0.06, 0.95), { p: [0, 2.44, 0.42], r: [0.42, 0, 0] }), plank)];
    out.push(part(join(xf(block(2.6, 0.2, 0.26, { bev: 0.02 }), { p: [0, 2.54, 0.04] }), ...[-1, 1].map((s) => xf(block(0.18, 1.64, 0.24), { p: [s * 1.22, 1.72, 0.04] }))), timber));
    out.push(part(join(xf(block(2.3, 0.08, 0.62), { p: [0, 0.98, 0.34], r: [0.06, 0, 0] }), xf(block(2.4, 0.06, 0.98), { p: [0, 2.44, 0.46], r: [0.42, 0, 0] }), xf(block(1.95, 0.05, 0.3), { p: [0, 1.78, 0.04] }), ...[-1, 1].map((s) => tube([[s * 0.98, 0.3, 0.05], [s * 0.98, 0.95, 0.56]], [0.035, 0.035], 4))), plank));
    out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(rock(r, 0.09 + r() * 0.06, { detail: 1, cuts: 0, rough: 0.1 }), { p: [-0.94 + i * 0.235, 1.11, 0.3 + (i % 2) * 0.14] })), ...Array.from({ length: 5 }, (_, i) => xf(loft([{ y: 0, r: 0.07 }, { y: 0.12, r: 0.1 }, { y: 0.22, r: 0.05 }], { n: 7 }), { p: [-0.72 + i * 0.36, 1.81, 0.1] }))), { c: GOODS[v % 4]!, v: 0.2, surf: 'none' }), part(xf(block(0.5, 0.4, 0.04), { p: [k * 0.62, 1.5, 0.08] }), { ...lit, glow: 0.5 }));
    // Hung up beside it, whatever smells or shines.
    out.push(part(join(...[0, 1, 2].map((i) => xf(loft([{ y: -0.16, r: 0.02 }, { y: -0.08, r: 0.06 }, { y: 0.1, r: 0.05 }, { y: 0.16, r: 0.015 }], { n: 6 }), { p: [k * (0.55 + i * 0.22), 2.12, 0.34] }))), { c: GOODS[(v + 1) % 4]!, v: 0.18, surf: 'none' }));
    return out;
  }
  if (look === 1) {
    out.push(part(join(...[0, 1].map((i) => xf(block(1.5 - i * 0.02, 0.24 * (2 - i) + 0.8, 0.32, { y0: -0.8, bev: d ? 0 : 0.025 }), { p: [k * 0.72, -0.03, 0.2 + i * 0.3] }))), STEP), ...door(k * 0.72, 0.44, 0.02, d), ...windowAt(0.8, 0.85, [-k * 0.82, 1.7, 0.03], 0, d, [PAL.crimson, PAL.moss][(v >> 1) % 2]!));
    const roof: V3 = [k * 0.72, 2.98, 0.42]; out.push(part(xf(block(1.75, 0.07, 1.05), { p: roof, r: [0.5, 0, 0] }), { c: '#4f3a2e', v: 0.06, surf: 'slate' })); if (d) return out;
    out.push(part(join(...[-1, 1].flatMap((s) => [xf(block(0.1, 0.1, 0.8), { p: [k * 0.72 + s * 0.74, 2.62, 0.4] }), tube([[k * 0.72 + s * 0.74, 1.95, 0.04], [k * 0.72 + s * 0.74, 2.58, 0.72]], [0.045, 0.045], 4)])), timber), ...lantern(-k * 0.1, 2.35, 0.3));
    return out;
  }
  // Wide enough for a cart's load, with a stone at either side against the wheels.
  out.push(...[-1, 1].flatMap((s) => door(s * 0.56, 0.02, 0.02, d, 1.06)), part(join(xf(block(2.7, 0.9, 0.5, { y0: -0.86, bev: d ? 0 : 0.03 }), { p: [0, 0, 0.12] }), ...(d ? [] : [-1, 1].map((s) => xf(loft([{ y: -0.4, r: 0.24 }, { y: 0.42, r: 0.17 }, { y: 0.52, r: 0.08 }], { n: 8 }), { p: [s * 1.46, 0, 0.26] })))), STEP));
  if (d) return out;
  out.push(part(join(...[-1, 1].flatMap((s) => [0.55, 1.6].map((y) => xf(block(0.72, 0.09, 0.05), { p: [s * 0.62, y, 0.1] })))), iron), part(xf(block(2.7, 0.26, 0.34, { bev: 0.03 }), { p: [0, 2.36, 0.05] }), timber), ...lantern(k * 1.5, 2.3, 0.28));
  return out;
}

/** Stairs up the side wall to whoever lives above, stone below and wood where it is dry. Along x, 4.2 by 1.1; the wall is at z = -0.62. */
export function outerStair(v: number, d: Detail): Prop {
  const k = v % 2 ? 1 : -1, out: Prop = [], top = 2.62, n = d ? 5 : 11, run = 3.1, stoneTo = v % 4 < 2 ? 0.42 : 0.24, low: Poly[] = [], high: Poly[] = [];
  for (let i = 0; i < n; i++) { const y = (top * (i + 1)) / (n + 1), x = -2.05 + (run * (i + 0.5)) / n, deep = run / n + 0.05; if ((i + 0.5) / n < stoneTo) low.push(xf(block(deep, y + 0.9, 1.08, { y0: -0.9, bev: d ? 0 : 0.02 }), { p: [x, 0, 0] })); else high.push(xf(block(deep, 0.08, 1.04), { p: [x, y, 0] })); }
  const a: V3 = [-2.05 + run * stoneTo, top * stoneTo, 0], b: V3 = [1.08, top, 0], len = Math.hypot(b[0] - a[0], b[1] - a[1]), lean = Math.atan2(b[1] - a[1], b[0] - a[0]);
  high.push(xf(block(1.05, 0.1, 1.1), { p: [1.56, top, 0] }));
  const beams: Poly[] = [...[-1, 1].map((s) => xf(block(len + 0.2, 0.2, 0.09), { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.02, s * 0.5], r: [0, 0, lean] })), ...[1.14, 1.98].map((x) => xf(block(0.14, top + 0.9, 0.14, { y0: -0.9 }), { p: [x, 0, 0.46] })), ...(d ? [] : [xf(block(0.12, 1.35, 0.12), { p: [1.56, top - 0.55, -0.1], r: [0.75, 0, 0] })])];
  // Somebody has fallen once, and since then there is a rail.
  if (!d) { const at = (t: number): V3 => [-2.05 + run * t, top * t + 0.98, 0.48]; beams.push(tube([at(0.12), at(1), [2.02, top + 0.98, 0.48]], [0.04, 0.04, 0.04], 5), ...[0.14, 0.42, 0.7, 0.98].map((t) => tube([[at(t)[0], at(t)[1] - 1, 0.48], at(t)], [0.032, 0.032], 4)), tube([[2.02, top, 0.48], [2.02, top + 0.98, 0.48]], [0.04, 0.04], 4), tube([[2.02, top + 0.98, 0.48], [2.02, top + 0.98, -0.5]], [0.04, 0.04], 4)); }
  if (low.length) out.push(part(join(...low), STEP)); out.push(part(join(...high), plank), part(join(...beams), timber), ...door(1.52, top + 0.05, -0.6, d, 0.94));
  // Under it stands what must not get wet.
  if (!d) out.push(part(join(...Array.from({ length: 9 }, (_, i) => xf(loft([{ y: -0.4, r: 0.09 }, { y: 0.4, r: 0.085 }], { n: 6 }), { p: [0.5 + (i % 3) * 0.2 + (i > 5 ? 0.1 : 0), 0.1 + Math.floor(i / 3) * 0.17, -0.12], r: [Math.PI / 2, 0, 0] }))), timber));
  return k > 0 ? out : out.map((q) => part(mirrorX(q.poly), q.paint));
}
