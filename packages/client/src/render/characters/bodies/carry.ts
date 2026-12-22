import { PAL } from '../../materials/palette.ts';
import { block, join, loft, tube, xf, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { Body } from '../body.ts';

/** The supply crate, on the ground or on somebody's back. Separate from objects.ts because hero bodies need it too. */

/** One stout crate: planks, corner irons, rope. Shared by the pickup and the pack on a carrier's back. */
export function crate(w: number, h: number, d: number): { wood: Poly; frame: Poly; rope: Poly } {
  const frame: Poly[] = [];
  for (const y of [0.06, h - 0.06]) for (const s of [-1, 1]) frame.push(xf(block(w + 0.05, 0.11, 0.07, { bev: 0.015 }), { p: [0, y, (s * d) / 2] }), xf(block(0.07, 0.11, d + 0.05, { bev: 0.015 }), { p: [(s * w) / 2, y, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) frame.push(xf(block(0.1, h, 0.1, { y0: 0, bev: 0.015 }), { p: [(sx * w) / 2, 0, (sz * d) / 2] }));
  for (const s of [-1, 1]) frame.push(xf(block(0.08, Math.hypot(w, h) * 0.82, 0.045), { p: [0, h / 2, (s * d) / 2 + s * 0.015], r: [0, 0, 0.82] }));
  const r = 0.026, X = w / 2 + 0.05, Z = d / 2 + 0.06;
  return {
    wood: block(w * 0.97, h * 0.98, d * 0.97, { y0: 0.01 }), frame: join(...frame),
    rope: join(tube([[-w * 0.2, h + 0.03, -Z], [-w * 0.2, h + 0.045, 0], [-w * 0.2, h + 0.03, Z], [-w * 0.2, 0.02, Z]], [r, r, r, r], 4), tube([[-X, h + 0.03, d * 0.1], [0, h + 0.055, d * 0.1], [X, h + 0.03, d * 0.1], [X, 0.02, d * 0.1]], [r, r, r, r], 4)),
  };
}

/** Supply crate strapped to the chest bone's back. `y`, `z` place it clear of capes and quivers. */
export function carryPack(b: Body): void {
  const c = crate(0.62, 0.56, 0.44), at = { p: [0, -0.3, -0.24] as V3, r: [0.05, 0, 0.03] as V3 };
  b.part('carry', xf(c.wood, at), { c: PAL.wood, v: 0.1, top: 0.14 }); b.part('carry', xf(c.frame, at), { c: PAL.woodDark, v: 0.08 }); b.part('carry', xf(c.rope, at), { c: PAL.creamShade, line: 0.5 });
  b.part('carry', xf(xf(loft([{ y: -0.29, r: 0.09 }, { y: 0.29, r: 0.09 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [0, 0.64, 0] }), at), { c: PAL.teal, v: 0.06 });
  // Shoulder straps come over the front, so it reads as worn from every side.
  for (const s of [-1, 1]) b.part('carry', tube([[s * 0.22, 0.16, -0.06], [s * 0.2, 0.25, 0.2], [s * 0.19, 0.1, 0.5], [s * 0.21, -0.2, 0.5]], [0.034, 0.036, 0.036, 0.03], 4, 0.6), { c: PAL.leatherDark, line: 0.6 });
}
