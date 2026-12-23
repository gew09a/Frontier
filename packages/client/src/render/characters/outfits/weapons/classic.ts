import { toGrip } from '../../body.ts';
import { OUTLINES } from '../../parts.ts';
import { blade, isBladeEdge, type WeightFn } from '../../../materials/geo/index.ts';
import { block, dome, join, loft, tube, warp, xf, type V3 } from '../kit.ts';
import { cloth_, gem_, hide_, trim_ } from '../palettes.ts';
import type { Piece, Tailor } from '../types.ts';

/** What the three classes always carried. */

export const classicSword: Piece = {
  home: 'warrior', reach: { muzzle: { bone: 'handR', at: [0, 0, 1.05] } },
  build(b) {
    const { pale, trim, hideDark } = b.pal;
    b.own(() => {
      b.part('handR', toGrip(blade([
        { y: 0.1, l: 0.07, r: 0.07, t: 0.022 }, { y: 0.24, l: 0.082, r: 0.082, t: 0.024 }, { y: 0.62, l: 0.072, r: 0.072, t: 0.022 },
        { y: 0.95, l: 0.092, r: 0.092, t: 0.02 }, { y: 1.12, l: 0.06, r: 0.06, t: 0.014 }, { y: 1.25, l: 0.004, r: 0.004, t: 0.003 },
      ])), { c: (f) => (isBladeEdge(f.g) ? pale : '#8b97a1'), v: 0.03, top: 0.05 });
      // Swept guard, wrapped grip, disc pommel.
      b.part('handR', toGrip(join(
        xf(block(0.17, 0.06, 0.075, { bev: 0.015, tx: 0.85 }), { p: [0.085, 0.085, 0], r: [0, 0, 0.32] }), xf(block(0.17, 0.06, 0.075, { bev: 0.015, tx: 0.85 }), { p: [-0.085, 0.085, 0], r: [0, 0, -0.32] }),
        xf(block(0.085, 0.1, 0.09, { bev: 0.02 }), { p: [0, 0.085, 0] }), loft([{ y: -0.25, r: 0.03 }, { y: -0.215, r: 0.055 }, { y: -0.17, r: 0.05 }, { y: -0.155, r: 0.025 }], { n: 6 }),
      )), trim_(trim));
      b.part('handR', toGrip(loft([{ y: -0.17, r: 0.027 }, { y: 0.06, r: 0.03 }], { n: 6 })), hide_(hideDark));
    });
  },
};

export const classicShield: Piece = {
  home: 'warrior',
  build(b) {
    const { trim, main, pale } = b.pal, outline = OUTLINES.kite(0.66, 1.02), bend = (x: number, y: number, z: number): V3 => [x, y, z - x * x * 0.55], sh = { p: [0.02, 0, 0.1] as V3 };
    b.own(() => {
      // Kite shield: brass rim, sunk field, pale chevrons, domed boss.
      b.part('handL', xf(warp(dome(outline, [{ s: 0.98, z: -0.02 }, { s: 1, z: 0.02 }, { s: 0.88, z: 0.045 }, { s: 0.85, z: 0.02 }, { s: 0.35, z: 0.06 }], 0.02), bend), sh), { v: 0.04, top: 0.08, c: (f) => (f.g < outline.length * 3 ? trim : f.g < outline.length * 4 + 1 ? main : '#5c3b26') });
      for (const y of [0.04, -0.13]) for (const s of [-1, 1]) b.part('handL', xf(warp(xf(block(0.27, 0.07, 0.02, { bev: 0.004 }), { p: [s * 0.115, y - 0.02, 0.088], r: [0, 0, s * 0.45] }), bend), sh), { c: pale, v: 0.02, line: 0 });
      b.part('handL', xf(dome(OUTLINES.round(0.085, 8), [{ s: 1, z: 0 }, { s: 0.85, z: 0.045 }, { s: 0.3, z: 0.075 }], 0.01), { p: [0.02, 0.2, 0.158] }), trim_(trim));
    });
  },
};

export const classicStaff: Piece = {
  home: 'mage', reach: { muzzle: { bone: 'handR', at: [0, 0, 1.02] }, glows: ['glowS', 'glowL'] },
  build(b) {
    const { trim } = b.pal, lie = { r: [Math.PI / 2, 0, 0] as V3 };
    b.own(() => {
      b.part('handR', xf(loft([{ y: -0.98, r: 0.018 }, { y: -0.93, r: 0.034 }, { y: -0.3, r: 0.03, x: 0.006 }, { y: 0.2, r: 0.032, x: -0.008 }, { y: 0.74, r: 0.028 }], { n: 6 }), lie), { c: '#8f6038', v: 0.08 });
      b.part('handR', xf(join(loft([{ y: 0.68, r: 0.034 }, { y: 0.72, r: 0.055 }, { y: 0.78, r: 0.045 }], { n: 6 }), loft([{ y: -0.99, r: 0.03 }, { y: -0.9, r: 0.042 }], { n: 6 }), loft([{ y: 0.12, r: 0.038 }, { y: 0.16, r: 0.038 }], { n: 6 })), lie), trim_(trim));
      // Open crescent cradle: three uneven prongs so the head has a direction.
      const prong = (a: number, h: number, out: number) => xf(tube([[0, 0.75, 0.03], [0, 0.84, out], [0, 0.98, out * 1.08], [0, h, out * 0.35]], [0.026, 0.03, 0.024, 0.004], 5), { r: [0, a, 0] });
      b.part('handR', xf(join(prong(Math.PI, 1.24, 0.14), prong(0.7, 1.14, 0.12), prong(-0.7, 1.14, 0.12)), lie), trim_(trim));
      b.part('gem', loft([{ y: -0.1, r: 0.003 }, { y: -0.01, r: 0.065 }, { y: 0.03, r: 0.062 }, { y: 0.13, r: 0.003 }], { n: 5 }), { ...gem_(b.pal), glow: 0.75 });
    });
  },
};

/** String halves for any bow: the tip end rides the bow, the middle end rides the string bone. `tip`: where the string is tied, [y, z]. */
export function bowstring(b: Tailor, tip: readonly [number, number], c: string, glow = 0): void {
  const hand = b.bone('handL'), str = b.bone('string'), w: WeightFn = (_x, _y, z) => (Math.abs(z) < 0.1 ? [[str, 1]] : [[hand, 1]]);
  for (const s of [-1, 1]) b.part('handL', tube([[0, 0.2, 0], [0, tip[0], s * tip[1]]], [0.006, 0.006], 3), { c, v: 0, line: glow ? 0 : 0.35, glow }, w);
}
/** Nocked arrow, hidden until the draw channel rises. Nock at the origin, flying along +z. */
export function nocked(b: Tailor, shaft: string, head: string, fletch: string, fletch2: string, glow = 0): void {
  const lie = { r: [Math.PI / 2, 0, 0] as V3 };
  b.part('arrow', xf(loft([{ y: 0, r: 0.011 }, { y: 0.86, r: 0.011 }], { n: 4 }), lie), { c: shaft, line: 0.6, glow });
  b.part('arrow', xf(loft([{ y: 0.84, r: 0.034 }, { y: 0.98, r: 0.002 }], { n: 4 }), lie), { c: head, line: 0.7, glow });
  for (const a of [0, 2.1, 4.2]) b.part('arrow', xf(xf(xf(block(0.008, 0.13, 0.045, { tz: 0.5, y0: 0.02 }), { p: [0, 0, 0.026] }), { r: [0, a, 0] }), lie), { c: a === 0 ? fletch : fletch2, line: 0.5, v: 0.1, glow });
}

export const classicBow: Piece = {
  home: 'ranger', reach: { muzzle: { bone: 'handL', at: [0, -0.1, 0] } },
  build(b) {
    const { hide, hideDark, trim, metal, pale } = b.pal;
    const limbPath = (s: number): V3[] => [[0, -0.02, s * 0.08], [0, -0.035, s * 0.3], [0, 0.02, s * 0.58], [0, 0.15, s * 0.82], [0, 0.17, s * 0.93], [0, 0.11, s * 1.0]];
    b.own(() => {
      for (const s of [-1, 1]) {
        b.part('handL', tube(limbPath(s), [0.036, 0.042, 0.036, 0.026, 0.02, 0.008], 5, 0.7), { c: (f) => (Math.abs(f.z) > 0.86 ? trim : Math.abs(f.z) < 0.24 ? hideDark : '#8f6038'), v: 0.08 });
        b.part('handL', xf(block(0.06, 0.055, 0.05, { bev: 0.012 }), { p: [0, 0.005, s * 0.52] }), cloth_('#a8313a'));
      }
      b.part('handL', tube([[0, -0.01, -0.12], [0, -0.012, 0], [0, -0.01, 0.12]], [0.036, 0.044, 0.036], 6), hide_(hide));
      bowstring(b, [0.165, 0.93], pale);
      nocked(b, '#8f6038', metal, pale, '#a8313a');
    });
  },
};

/** Across the back, mouth over the right shoulder. `z` is how far out it sits. */
export const onBack = (b: Tailor): { p: V3; r: V3 } => ({ p: [-0.05, 0.1, -(b.frame.chest[1] + (b.with.cloak ? 0.115 : 0.085))], r: [0.1, 0, 0.52] });

export const classicQuiver: Piece = {
  home: 'ranger', asks: ['cloak'],
  build(b) {
    const { hide, trim, pale } = b.pal, qv = onBack(b);
    b.own(() => {
      b.part('chest', xf(loft([{ y: -0.34, rx: 0.06, rz: 0.055 }, { y: -0.3, rx: 0.075, rz: 0.065 }, { y: 0.2, rx: 0.095, rz: 0.08 }], { n: 7 }), qv), hide_(hide));
      b.part('chest', xf(join(loft([{ y: 0.15, rx: 0.1, rz: 0.086 }, { y: 0.215, rx: 0.106, rz: 0.09 }], { n: 7 }), loft([{ y: -0.2, rx: 0.086, rz: 0.075 }, { y: -0.15, rx: 0.089, rz: 0.078 }], { n: 7 })), qv), trim_(trim));
      arrows(b, qv, '#8f6038', pale, '#a8313a');
    });
  },
};
/** Four shafts sticking out of a quiver, their feathers up. */
export function arrows(b: Tailor, at: { p: V3; r: V3 }, shaft: string, a: string, c: string, glow = 0): void {
  for (const [x, z, h] of [[-0.035, 0.01, 0.4], [0.03, 0.02, 0.36], [0.005, -0.03, 0.43], [0.045, -0.02, 0.33]] as const) {
    b.part('chest', xf(loft([{ y: 0.1, r: 0.009, x, z }, { y: h, r: 0.009, x: x * 1.4, z: z * 1.4 }], { n: 4 }), at), { c: shaft, line: 0.5, glow });
    for (const t of [0.4, 2.5, 4.6]) b.part('chest', xf(xf(xf(block(0.01, 0.12, 0.045, { tz: 0.55, y0: h - 0.11 }), { p: [0, 0, 0.022] }), { r: [0, t, 0], p: [x * 1.4, 0, z * 1.4] }), at), { c: t < 1 ? a : c, line: 0.6, v: 0.1, glow });
  }
}
