import { PAL } from '../../materials/palette.ts';
import { block, dome, join, loft, tube, warp, xf, type V3, type WeightFn } from '../../materials/geo/index.ts';
import { chain, type Body, type CharacterDefinition } from '../body.ts';
import { staffAnims } from '../clips/staff.ts';
import { carryPack } from './carry.ts';
import { belt, boot, castGlow, fist, limb } from '../parts.ts';
import type { RigSpec } from '../rig.ts';

/** Layered teal robe, floppy wide-brimmed hat, bell sleeves, crystal staff. All soft curves against one hard gem. */

const RIG: RigSpec = {
  hipY: 0.84, hipW: 0.12, thigh: 0.36, shin: 0.34, ankle: 0.12, toe: 0.15, heel: 0.07,
  spineY: 0.98, chestY: 1.14, neckY: 1.44, shoulderX: 0.25, shoulderY: 1.37, upperArm: 0.28, foreArm: 0.27,
  extras: [
    { name: 'carry', parent: 'chest', pos: [0, 1.36, -0.24], drive: { k: 'glow' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 0.96, 0.1], drive: { k: 'skirt', face: 'F', amount: 0.62 } },
    { name: 'skirtB', parent: 'hips', pos: [0, 0.96, -0.1], drive: { k: 'skirt', face: 'B', amount: 0.7 } },
    { name: 'skirtR', parent: 'hips', pos: [-0.1, 0.96, 0], drive: { k: 'skirt', face: 'R', amount: 0.5 } },
    { name: 'skirtL', parent: 'hips', pos: [0.1, 0.96, 0], drive: { k: 'skirt', face: 'L', amount: 0.5 } },
    { name: 'hat1', parent: 'head', pos: [0, 1.92, -0.03], drive: { k: 'cloth', stiff: 70, lift: 0.03, back: 0.0, min: -0.3, max: 0.5, flutter: 0.6 } },
    { name: 'hat2', parent: 'hat1', pos: [0.03, 2.1, -0.12], drive: { k: 'cloth', stiff: 40, lift: 0.04, back: 0.0, min: -0.4, max: 0.7, flutter: 1 } },
    { name: 'sash0', parent: 'hips', pos: [0.17, 0.95, 0.1], drive: { k: 'cloth', stiff: 45, lift: 0.09, back: -0.12, min: -0.4, max: 1.1 } },
    { name: 'gem', parent: 'handR', pos: [-0.25, 0.82, 0.98], drive: { k: 'float', bob: 0.012, rate: 2.2, spin: 1.4 } },
    { name: 'glowS', parent: 'handR', pos: [-0.25, 0.82, 0.98], drive: { k: 'glow' } },
  ],
};

/** Robe skirt weights: hips at the waist, then the panel bone facing that way. */
export function skirtWeights(b: Body, top: number, full: number): WeightFn {
  const h = b.bone('hips'), F = b.bone('skirtF'), K = b.bone('skirtB'), R = b.bone('skirtR'), L = b.bone('skirtL');
  return (x, y, z) => {
    const d = Math.hypot(x, z) || 1, t = Math.min(1, Math.max(0, (top - y) / full)), c = (z / d) ** 2;
    const fb = c * t, lr = (1 - c) * t;
    return [[h, 1 - t], [z > 0 ? F : K, fb], [x < 0 ? R : L, lr]];
  };
}

export function staff(b: Body): void {
  b.part('handR', xf(loft([{ y: -0.98, r: 0.018 }, { y: -0.93, r: 0.034 }, { y: -0.3, r: 0.03, x: 0.006 }, { y: 0.2, r: 0.032, x: -0.008 }, { y: 0.74, r: 0.028 }], { n: 6 }), { r: [Math.PI / 2, 0, 0] }), { c: PAL.wood, v: 0.08 });
  b.part('handR', xf(join(loft([{ y: 0.68, r: 0.034 }, { y: 0.72, r: 0.055 }, { y: 0.78, r: 0.045 }], { n: 6 }), loft([{ y: -0.99, r: 0.03 }, { y: -0.9, r: 0.042 }], { n: 6 }), loft([{ y: 0.12, r: 0.038 }, { y: 0.16, r: 0.038 }], { n: 6 })), { r: [Math.PI / 2, 0, 0] }), { c: PAL.brass, top: 0.2 });
  // Open crescent cradle: three uneven prongs so the head has a direction.
  const prong = (a: number, h: number, out: number) => xf(tube([[0, 0.75, 0.03], [0, 0.84, out], [0, 0.98, out * 1.08], [0, h, out * 0.35]], [0.026, 0.03, 0.024, 0.004], 5), { r: [0, a, 0] });
  b.part('handR', xf(join(prong(Math.PI, 1.24, 0.14), prong(0.7, 1.14, 0.12), prong(-0.7, 1.14, 0.12)), { r: [Math.PI / 2, 0, 0] }), { c: PAL.brass, top: 0.2 });
  b.part('gem', loft([{ y: -0.1, r: 0.003 }, { y: -0.01, r: 0.065 }, { y: 0.03, r: 0.062 }, { y: 0.13, r: 0.003 }], { n: 5 }), { c: '#6fe0d2', glow: 0.75, v: 0.12, line: 0.7 });
}

export const mage: CharacterDefinition = {
  rig: RIG,
  anim: staffAnims(RIG),
  height: 2.2,
  rim: '#d8ecff',
  muzzle: { bone: 'handR', at: [0, 0, 1.02] },
  glows: ['glowS', 'glowL'],
  build(b) {
    const teal = { c: PAL.teal, v: 0.05 }, cream = { c: PAL.cream, v: 0.035 }, brass = { c: PAL.brass, top: 0.2 };

    // Robe: teal coat open over a cream under-robe, heavy brass hem. Colour is chosen per facet by angle.
    const N = 16, rings = [
      { y: 0.16, rx: 0.175, rz: 0.145 }, { y: 0.02, rx: 0.2, rz: 0.175 }, { y: -0.22, rx: 0.265, rz: 0.25, z: -0.005 },
      { y: -0.5, rx: 0.34, rz: 0.345, z: -0.02 }, { y: -0.645, rx: 0.385, rz: 0.4, z: -0.03 }, { y: -0.7, rx: 0.4, rz: 0.42, z: -0.035 },
    ].reverse();
    const coat = (f: { x: number; z: number; y: number; ny: number }): string => {
      const a = Math.abs(Math.atan2(f.x, f.z));
      if (f.ny < -0.7) return PAL.tealDark;
      if (a < 0.36) return PAL.cream;
      if (a < 0.62 || f.y < -0.645) return PAL.brass;
      // Darker gores down the sides and a cream train behind keep the player's view of the back alive.
      if (a > 2.95) return PAL.cream;
      if (a > 2.6) return PAL.tealDark;
      return a > 1.2 && a < 1.75 ? PAL.tealDark : PAL.teal;
    };
    const pleat = (x: number, y: number, z: number): V3 => { const k = 1 + 0.045 * Math.sin(Math.atan2(x, z) * 8) * Math.min(1, Math.max(0, -y * 1.6)); return [x * k, y, z * k]; };
    b.part('hips', warp(loft(rings, { n: N }), pleat), { c: coat, v: 0.05, fade: [-0.7, -0.1, 0.72] }, skirtWeights(b, 0.02, 0.24));

    b.part('spine', loft([{ y: -0.02, rx: 0.18, rz: 0.15 }, { y: 0.17, rx: 0.2, rz: 0.165 }], { n: 10 }), teal);
    b.part('chest', loft([{ y: -0.03, rx: 0.2, rz: 0.165 }, { y: 0.12, rx: 0.235, rz: 0.19, z: 0.01 }, { y: 0.24, rx: 0.21, rz: 0.16 }, { y: 0.31, rx: 0.1, rz: 0.1 }], { n: 10 }), { c: (f) => (f.nz > 0.8 && Math.abs(f.x) < 0.1 ? PAL.cream : PAL.teal), v: 0.05 });
    // Crimson sash, knotted at the left hip with trailing ends.
    belt(b, 'hips', 0.1, 0.205, 0.18, 0.11, { c: PAL.crimson, v: 0.07 });
    b.part('hips', xf(block(0.1, 0.1, 0.08, { bev: 0.025 }), { p: [0.18, 0.1, 0.11], r: [0, 0.8, 0.4] }), { c: PAL.crimson });
    const sash = chain([b.bone('sash0')], [0.5]);
    for (const [w, l, r] of [[0.1, 0.46, 0.1], [0.085, 0.36, -0.16]] as const) b.part('sash0', xf(loft([{ y: -l, rx: w * 0.62, rz: 0.012, tx: 0.5 }, { y: -l * 0.5, rx: w * 0.55, rz: 0.014 }, { y: 0.02, rx: w * 0.38, rz: 0.018 }], { n: 4 }), { r: [0, 0.75, r] }), { c: PAL.crimson, v: 0.08 }, sash);
    // Spellbook on the right hip: fat, clasped, cream page block.
    const bk = { p: [-0.235, -0.02, 0.05] as V3, r: [0.05, -0.12, -0.14] as V3 };
    b.part('hips', xf(join(xf(block(0.022, 0.26, 0.2, { bev: 0.006 }), { p: [0.045, 0, 0] }), xf(block(0.022, 0.26, 0.2, { bev: 0.006 }), { p: [-0.045, 0, 0] }), xf(block(0.1, 0.26, 0.02, { bev: 0.006 }), { p: [0, 0, -0.095] })), bk), { c: PAL.crimsonDark });
    b.part('hips', xf(block(0.075, 0.235, 0.175), bk), cream);
    b.part('hips', xf(join(block(0.125, 0.03, 0.212), xf(block(0.012, 0.09, 0.09, { bev: 0.004 }), { p: [-0.06, 0.0, 0] })), bk), brass);

    // Mantle: a short stiff capelet with a brass edge, and a high collar behind the hat.
    const mantle = [{ y: 0.02, rx: 0.36, rz: 0.27, z: -0.01, tx: 0 }, { y: 0.06, rx: 0.355, rz: 0.265, z: -0.01 }, { y: 0.2, rx: 0.29, rz: 0.21, z: 0 }, { y: 0.32, rx: 0.13, rz: 0.12, z: 0 }];
    b.part('chest', warp(loft(mantle, { n: 12 }), (x, y, z) => [x, y - (z < 0 ? z * z * 1.3 : -z * z * 0.6), z]), { c: (f) => (f.g < 12 ? PAL.brass : PAL.tealDark), v: 0.05 });
    // Crescent and star on the mantle's back.
    const moon = tube([0, 1, 2, 3, 4, 5, 6].map((i): V3 => { const a = 0.9 + i * 0.75; return [Math.cos(a) * 0.066, Math.sin(a) * 0.066, 0]; }), [0.004, 0.017, 0.024, 0.027, 0.024, 0.017, 0.004], 4, 0.6);
    b.part('chest', xf(join(moon, xf(dome([[0, -0.034], [0.026, 0], [0, 0.034], [-0.026, 0]], [{ s: 1, z: -0.008 }, { s: 0.6, z: 0.012 }], 0.0), { p: [0.022, 0.012, 0] })), { p: [0, 0.128, -0.205], r: [-0.62, Math.PI, 0] }), { c: PAL.cream, v: 0.02, line: 0 });
    b.part('chest', loft([{ y: 0.26, rx: 0.15, rz: 0.14, z: 0.0 }, { y: 0.36, rx: 0.19, rz: 0.19, z: 0, tz: -0.35 }, { y: 0.44, rx: 0.235, rz: 0.24, z: 0.0, tz: -0.55 }], { n: 9, arc: [0.75, Math.PI * 2 - 0.75], thick: 0.022 }), { c: (f) => (f.nz * f.z < -0.0 ? PAL.cream : PAL.teal), v: 0.04 });
    b.part('chest', xf(dome([[0, -0.05], [0.045, 0], [0, 0.05], [-0.045, 0]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.03 }], 0.01), { p: [0, 0.2, 0.225], r: [-0.4, 0, 0] }), { c: '#6fe0d2', glow: 0.5 });

    // Head: warm face, strong nose, auburn hair. Lit a little from within: the brim shades it all day.
    const face = { c: '#eab58c', v: 0.03, glow: 0.22 };
    b.part('head', loft([{ y: 0.0, rx: 0.07, rz: 0.08 }, { y: 0.05, rx: 0.1, rz: 0.12, z: 0.025 }, { y: 0.14, rx: 0.15, rz: 0.155, z: 0.015 }, { y: 0.27, rx: 0.15, rz: 0.155 }, { y: 0.34, rx: 0.1, rz: 0.1 }], { n: 8 }), face);
    b.part('head', xf(block(0.05, 0.085, 0.06, { tx: 0.5, tz: 0.4, bev: 0 }), { p: [0, 0.165, 0.165] }), { ...face, line: 0.5 });
    for (const s of [-1, 1]) {
      b.part('head', xf(block(0.04, 0.032, 0.014), { p: [s * 0.065, 0.2, 0.157], r: [0, s * 0.35, 0] }), { c: '#1d3f49', v: 0, line: 0 });
      b.part('head', xf(block(0.07, 0.022, 0.024), { p: [s * 0.067, 0.236, 0.155], r: [0, s * 0.35, s * 0.18] }), { c: PAL.hair, line: 0 });
      b.part('head', xf(loft([{ y: -0.12, r: 0.012, z: 0.02 }, { y: 0.0, rx: 0.045, rz: 0.06 }, { y: 0.2, rx: 0.05, rz: 0.09 }], { n: 5 }), { p: [s * 0.14, 0.08, 0.0] }), { c: PAL.hair, v: 0.09 });
    }
    b.part('head', loft([{ y: -0.02, rx: 0.12, rz: 0.06, z: -0.1 }, { y: 0.1, rx: 0.155, rz: 0.1, z: -0.08 }, { y: 0.28, rx: 0.155, rz: 0.12, z: -0.05 }], { n: 7 }), { c: PAL.hair, v: 0.09 });

    // Hat: brim dips at the brow and kicks up at the back; the point flops over on two bones.
    const brim = (y: number, dy: number, k: number) => ({ y: y + dy, rx: 0.4 * k, rz: 0.4 * k, z: -0.01, tz: -0.05 });
    const wav = (x: number, y: number, z: number): V3 => { const d = Math.hypot(x, z); return [x, y + (d > 0.25 ? Math.sin(Math.atan2(x, z) * 2 + 0.7) * 0.035 + Math.sin(Math.atan2(x, z) * 3) * 0.02 : 0) - (z < -0.2 ? (z + 0.2) * 0.16 : 0), z]; };
    b.part('head', warp(loft([{ ...brim(0.285, -0.015, 0.45) }, brim(0.285, -0.02, 0.98), brim(0.285, 0.0, 1.0), brim(0.285, 0.03, 0.45)], { n: 14 }), wav), { c: (f) => (Math.hypot(f.x, f.z) > 0.385 ? PAL.brass : f.ny < 0 ? PAL.tealDark : PAL.teal), v: 0.05 });
    const hb = [b.bone('head'), b.bone('hat1'), b.bone('hat2')] as const;
    b.part('head', loft([
      { y: 0.29, rx: 0.185, rz: 0.195, z: 0 }, { y: 0.42, rx: 0.155, rz: 0.165, z: -0.01 }, { y: 0.55, rx: 0.115, rz: 0.12, z: -0.045, x: 0.01 }, { y: 0.66, rx: 0.08, rz: 0.08, z: -0.12, x: 0.03 }, { y: 0.72, rx: 0.045, rz: 0.045, z: -0.23, x: 0.06, tz: 0.6 }, { y: 0.69, rx: 0.006, rz: 0.006, z: -0.33, x: 0.09 },
    ], { n: 9 }), { ...teal, v: 0.07 }, (_x, y, z) => (y < 0.5 ? [[hb[0], 1]] : z > -0.17 ? [[hb[1], 1]] : [[hb[2], 1]]));
    b.part('head', loft([{ y: 0.305, rx: 0.192, rz: 0.202 }, { y: 0.375, rx: 0.176, rz: 0.186, z: -0.004 }], { n: 9 }), { c: PAL.crimson });
    b.part('head', xf(dome([[0, -0.055], [0.05, 0], [0, 0.055], [-0.05, 0]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.025 }], 0.03), { p: [0.03, 0.35, 0.185], r: [-0.2, 0.1, 0] }), brass);

    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.28, 0.095, 0.08), teal);
      // Bell sleeve: narrow at the elbow, swallowing the wrist. Cream lining shows from the front.
      b.part(`fore${n}`, loft([{ y: -0.285, rx: 0.135, rz: 0.17, z: -0.045, tz: 0.18 }, { y: -0.255, rx: 0.135, rz: 0.168, z: -0.042, tz: 0.18 }, { y: -0.12, rx: 0.1, rz: 0.11, z: -0.015 }, { y: 0.02, rx: 0.078, rz: 0.078 }], { n: 9 }), { c: (f) => (f.ny < -0.8 ? PAL.cream : f.y < -0.255 ? PAL.brass : PAL.teal), v: 0.05 });
      b.part(`fore${n}`, xf(limb(0.17, 0.046, 0.046), { p: [0, -0.1, 0] }), cream);
      fist(b, s, n, 0.145, { c: PAL.skin, v: 0.03 }, { c: PAL.leather });
      b.part(`leg${n}`, limb(0.36, 0.1, 0.085), { c: PAL.creamShade });
      b.part(`shin${n}`, limb(0.34, 0.085, 0.07), { c: PAL.leather });
      boot(b, n, { ankle: 0.12, w: 0.085, len: 0.23, upper: { c: PAL.leather }, sole: { c: PAL.leatherDark }, cuff: brass, toeUp: 0.06 });
    });
    castGlow(b, 'glowL', 0.085, [0, -0.13, 0.05]);
    castGlow(b, 'glowS', 0.12);
    staff(b);
    carryPack(b);
  },
};
