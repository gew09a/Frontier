import { PAL } from '../../materials/palette.ts';
import { block, cloth, clothRow, join, loft, tube, warp, xf, type V3, type WeightFn } from '../../materials/geo/index.ts';
import { chain, type Body, type CharacterDefinition } from '../body.ts';
import { bowAnims } from '../clips/bow.ts';
import { carryPack } from './carry.ts';
import { belt, boot, castGlow, fist, limb } from '../parts.ts';
import type { RigSpec } from '../rig.ts';

/** Lean, long-legged, lopsided: peaked hood, cloak thrown over one shoulder, a bow as tall as the archer. */

const HAND_Y = 1.45 - 0.29 - 0.28;
const RIG: RigSpec = {
  hipY: 0.92, hipW: 0.115, thigh: 0.4, shin: 0.38, ankle: 0.12, toe: 0.15, heel: 0.07,
  spineY: 1.05, chestY: 1.21, neckY: 1.5, shoulderX: 0.25, shoulderY: 1.45, upperArm: 0.29, foreArm: 0.28,
  extras: [
    { name: 'carry', parent: 'chest', pos: [0, 1.44, -0.34], drive: { k: 'glow' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 0.98, 0.13], drive: { k: 'skirt', face: 'F', amount: 0.8 } },
    { name: 'skirtB', parent: 'hips', pos: [0, 0.98, -0.13], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
    { name: 'cape0', parent: 'chest', pos: [0, 1.5, -0.16], drive: { k: 'cloth', stiff: 60, lift: 0.062, back: 0.09, min: 0.02, max: 1.0 } },
    { name: 'cape1', parent: 'cape0', pos: [0, 1.18, -0.16], drive: { k: 'cloth', stiff: 44, lift: 0.03, back: 0.03, min: -0.15, max: 0.6 } },
    { name: 'cape2', parent: 'cape1', pos: [0, 0.84, -0.16], drive: { k: 'cloth', stiff: 30, lift: 0.03, back: 0.02, min: -0.25, max: 0.7, flutter: 1.5 } },
    // Order matters: the string drive also places the bone right after it (the arrow).
    { name: 'string', parent: 'handL', pos: [0.25, HAND_Y + 0.2, 0], drive: { k: 'string', axis: 'y', pull: 1 } },
    { name: 'arrow', parent: 'handL', pos: [0.25, HAND_Y + 0.2, 0], drive: { k: 'none' } },
  ],
};

export function longbow(b: Body): void {
  const limbPath = (s: number): V3[] => [[0, -0.02, s * 0.08], [0, -0.035, s * 0.3], [0, 0.02, s * 0.58], [0, 0.15, s * 0.82], [0, 0.17, s * 0.93], [0, 0.11, s * 1.0]];
  for (const s of [-1, 1]) {
    b.part('handL', tube(limbPath(s), [0.036, 0.042, 0.036, 0.026, 0.02, 0.008], 5, 0.7), { c: (f) => (Math.abs(f.z) > 0.86 ? PAL.brass : Math.abs(f.z) < 0.24 ? PAL.leatherDark : PAL.wood), v: 0.08 });
    b.part('handL', xf(block(0.06, 0.055, 0.05, { bev: 0.012 }), { p: [0, 0.005, s * 0.52] }), { c: PAL.crimson });
  }
  b.part('handL', tube([[0, -0.01, -0.12], [0, -0.012, 0], [0, -0.01, 0.12]], [0.036, 0.044, 0.036], 6), { c: PAL.leather });
  // String halves: tip end rides the bow, middle end rides the string bone.
  const hand = b.bone('handL'), str = b.bone('string'), w: WeightFn = (_x, _y, z) => (Math.abs(z) < 0.1 ? [[str, 1]] : [[hand, 1]]);
  for (const s of [-1, 1]) b.part('handL', tube([[0, 0.2, 0], [0, 0.165, s * 0.93]], [0.006, 0.006], 3), { c: PAL.cream, v: 0, line: 0.35 }, w);
  // Nocked arrow, hidden until the draw channel rises. Nock at the origin, flying along +z.
  b.part('arrow', xf(loft([{ y: 0, r: 0.011 }, { y: 0.86, r: 0.011 }], { n: 4 }), { r: [Math.PI / 2, 0, 0] }), { c: PAL.wood, line: 0.6 });
  b.part('arrow', xf(loft([{ y: 0.84, r: 0.034 }, { y: 0.98, r: 0.002 }], { n: 4 }), { r: [Math.PI / 2, 0, 0] }), { c: PAL.steel, line: 0.7 });
  fletch(b, 'arrow', { r: [Math.PI / 2, 0, 0] }, 0.02);
}

function fletch(b: Body, bone: string, at: { p?: V3; r?: V3 }, y0: number): void {
  for (const a of [0, 2.1, 4.2]) b.part(bone, xf(xf(xf(block(0.008, 0.13, 0.045, { tz: 0.5, y0 }), { p: [0, 0, 0.026] }), { r: [0, a, 0] }), at), { c: a === 0 ? PAL.cream : PAL.crimson, line: 0.5, v: 0.1 });
}

export const ranger: CharacterDefinition = {
  rig: RIG,
  anim: bowAnims(RIG),
  height: 2.02,
  rim: '#e6ffd0',
  muzzle: { bone: 'handL', at: [0, -0.1, 0] },
  build(b) {
    const hide = { c: PAL.leather, v: 0.07 }, dark = { c: PAL.leatherDark, v: 0.06 }, green = { c: PAL.moss, v: 0.07 }, brass = { c: PAL.brass, top: 0.2 };

    b.part('hips', loft([{ y: -0.15, rx: 0.1, rz: 0.1 }, { y: -0.04, rx: 0.165, rz: 0.135, sq: 0.2 }, { y: 0.14, rx: 0.15, rz: 0.12 }], { n: 9 }), dark);
    // Split tunic skirt, longer at the back.
    const pt = (f: { g: number }) => (clothRow(f.g, 4) >= 2 ? PAL.brassDark : PAL.moss);
    b.part('skirtF', cloth({ w0: 0.2, w1: 0.25, len: 0.24, cols: 4, rows: 3, curl: 0.05, flare: 0.04, hem: (u) => 0.05 * u + 0.05 }), { c: pt, v: 0.06 });
    b.part('skirtB', xf(cloth({ w0: 0.24, w1: 0.32, len: 0.34, cols: 4, rows: 3, curl: 0.06, flare: 0.04, hem: (u) => 0.07 * Math.abs(u) }), { r: [0, Math.PI, 0] }), { c: pt, v: 0.06 });
    b.part('spine', loft([{ y: -0.04, rx: 0.145, rz: 0.115 }, { y: 0.08, rx: 0.15, rz: 0.12 }, { y: 0.18, rx: 0.175, rz: 0.135 }], { n: 9 }), hide);
    b.part('chest', loft([{ y: -0.02, rx: 0.175, rz: 0.14 }, { y: 0.12, rx: 0.21, rz: 0.165, z: 0.01 }, { y: 0.23, rx: 0.19, rz: 0.14 }, { y: 0.3, rx: 0.09, rz: 0.09 }], { n: 9 }), hide);
    belt(b, 'hips', 0.09, 0.165, 0.138, 0.07, dark, brass);
    // Bandolier: one strap, one diagonal, does most of the asymmetry work on the front.
    b.part('chest', xf(warp(block(0.075, 0.5, 0.03, { bev: 0.008 }), (x, y, z) => [x, y, z + 0.18 - y * y * 0.8]), { p: [0.0, 0.08, 0.0], r: [0, 0, 0.72] }), { c: PAL.leatherDark });
    b.part('chest', xf(block(0.07, 0.07, 0.04, { bev: 0.015 }), { p: [0.05, 0.12, 0.205], r: [0, 0, 0.72] }), brass);
    // Belt pouch and dagger.
    b.part('hips', xf(block(0.1, 0.11, 0.07, { bev: 0.02, tx: 0.85 }), { p: [-0.17, 0.03, 0.05], r: [0, -0.9, 0.05] }), hide);
    b.part('hips', xf(loft([{ y: -0.3, r: 0.008 }, { y: -0.22, rx: 0.022, rz: 0.03 }, { y: 0.0, rx: 0.026, rz: 0.034 }], { n: 5 }), { p: [0.19, 0.05, -0.02], r: [0.35, 0, 0.1] }), dark);
    b.part('hips', xf(block(0.035, 0.12, 0.035, { bev: 0.01 }), { p: [0.18, 0.1, -0.04], r: [0.35, 0, 0.1] }), brass);

    // Cloak: long, ragged on the right, thrown over the left shoulder.
    const caps = [b.bone('cape0'), b.bone('cape1'), b.bone('cape2')];
    b.part('cape0', xf(cloth({ w0: 0.34, w1: 0.7, len: 1.0, cols: 6, rows: 7, thick: 0.022, curl: 0.13, flare: 0.04, pleat: 0.018, hem: (u) => -0.18 * u + 0.05 * Math.sin(u * 11) }), { r: [0, Math.PI, 0] }), { c: (f) => (clothRow(f.g, 6) >= 6 ? PAL.mossDark : PAL.moss), v: 0.08, fade: [-1.0, 0, 0.78] }, chain(caps, [0.32, 0.34, 0.34]));
    b.part('chest', warp(loft([{ y: 0.02, rx: 0.32, rz: 0.24, z: -0.02 }, { y: 0.16, rx: 0.29, rz: 0.215, z: -0.01 }, { y: 0.27, rx: 0.19, rz: 0.16 }, { y: 0.34, rx: 0.1, rz: 0.1 }], { n: 11 }), (x, y, z) => [x, y - x * 0.42 * (y < 0.2 ? 1 : 0.4), z]), green);
    b.part('chest', xf(block(0.075, 0.075, 0.04, { bev: 0.018 }), { p: [-0.12, 0.23, 0.165], r: [-0.4, -0.3, 0.8] }), brass);

    // Quiver across the back, mouth over the right shoulder.
    const qv = { p: [-0.06, 0.1, -0.26] as V3, r: [0.1, 0, 0.52] as V3 };
    b.part('chest', xf(loft([{ y: -0.34, rx: 0.06, rz: 0.055 }, { y: -0.3, rx: 0.075, rz: 0.065 }, { y: 0.2, rx: 0.095, rz: 0.08 }], { n: 7 }), qv), hide);
    b.part('chest', xf(join(loft([{ y: 0.15, rx: 0.1, rz: 0.086 }, { y: 0.215, rx: 0.106, rz: 0.09 }], { n: 7 }), loft([{ y: -0.2, rx: 0.086, rz: 0.075 }, { y: -0.15, rx: 0.089, rz: 0.078 }], { n: 7 })), qv), brass);
    for (const [x, z, h] of [[-0.035, 0.01, 0.4], [0.03, 0.02, 0.36], [0.005, -0.03, 0.43], [0.045, -0.02, 0.33]] as const) {
      b.part('chest', xf(loft([{ y: 0.1, r: 0.009, x, z }, { y: h, r: 0.009, x: x * 1.4, z: z * 1.4 }], { n: 4 }), qv), { c: PAL.wood, line: 0.5 });
      for (const a of [0.4, 2.5, 4.6]) b.part('chest', xf(xf(xf(block(0.01, 0.12, 0.045, { tz: 0.55, y0: h - 0.11 }), { p: [0, 0, 0.022] }), { r: [0, a, 0], p: [x * 1.4, 0, z * 1.4] }), qv), { c: a < 1 ? PAL.cream : PAL.crimson, line: 0.6, v: 0.1 });
    }

    // Head in shadow: warm face half covered by a teal scarf, peaked hood drooping behind.
    b.part('head', loft([{ y: 0.0, rx: 0.075, rz: 0.08 }, { y: 0.06, rx: 0.105, rz: 0.12, z: 0.015 }, { y: 0.17, rx: 0.13, rz: 0.14, z: 0.01 }, { y: 0.29, rx: 0.12, rz: 0.13 }], { n: 8 }), { c: PAL.skinDark, v: 0.03 });
    b.part('head', loft([{ y: -0.03, rx: 0.13, rz: 0.13, z: 0.01 }, { y: 0.03, rx: 0.14, rz: 0.155, z: 0.02 }, { y: 0.135, rx: 0.135, rz: 0.158, z: 0.02, tz: -0.15 }], { n: 8 }), { c: PAL.teal, v: 0.05 });
    for (const s of [-1, 1]) b.part('head', xf(block(0.045, 0.022, 0.014), { p: [s * 0.052, 0.19, 0.147], r: [0, s * 0.3, s * 0.12] }), { c: PAL.cream, v: 0, line: 0, glow: 0.25 });
    const hood = [
      { y: -0.03, rx: 0.165, rz: 0.165, z: -0.02, open: 0.5 }, { y: 0.09, rx: 0.19, rz: 0.205, z: 0.005, open: 0.62 }, { y: 0.21, rx: 0.19, rz: 0.225, z: 0.01, open: 0.6 },
      { y: 0.31, rx: 0.165, rz: 0.24, z: 0.0, open: 0.26, tz: 0.1 }, { y: 0.385, rx: 0.105, rz: 0.2, z: -0.05, open: 0.03, tz: 0.12 }, { y: 0.43, rx: 0.04, rz: 0.1, z: -0.17, open: 0.03, tz: 0.18 }, { y: 0.42, rx: 0.008, rz: 0.02, z: -0.33, open: 0.03 },
    ];
    b.part('head', loft(hood, { n: 12, arc: [0.6, 5.68], thick: 0.03 }), { c: (f) => (f.nx * f.x + f.nz * (f.z + 0.02) < 0 && f.y < 0.3 ? PAL.mossDark : PAL.moss), v: 0.07 });

    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.29, 0.075, 0.062), { c: PAL.creamShade, v: 0.05 });
      b.part(`fore${n}`, limb(0.28, 0.062, 0.052), { c: PAL.creamShade });
      b.part(`fore${n}`, loft([{ y: -0.25, r: 0.064 }, { y: -0.04, rx: 0.085, rz: 0.09 }, { y: -0.02, rx: 0.078, rz: 0.08 }], { n: 7 }), hide);
      b.part(`fore${n}`, join(loft([{ y: -0.225, r: 0.07 }, { y: -0.195, r: 0.073 }], { n: 7 }), loft([{ y: -0.09, rx: 0.083, rz: 0.088 }, { y: -0.06, rx: 0.087, rz: 0.092 }], { n: 7 })), brass);
      fist(b, s, n, 0.13, { c: PAL.skinDark, v: 0.03 }, dark);
      b.part(`leg${n}`, limb(0.4, 0.105, 0.075), { c: PAL.woodDark, v: 0.06 });
      b.part(`shin${n}`, limb(0.38, 0.076, 0.062), hide);
      b.part(`shin${n}`, loft([{ y: -0.3, r: 0.078 }, { y: -0.03, rx: 0.098, rz: 0.102 }, { y: 0.02, rx: 0.108, rz: 0.115, tz: 0.25 }], { n: 7 }), hide);
      b.part(`shin${n}`, loft([{ y: -0.02, rx: 0.106, rz: 0.112, tz: 0.15 }, { y: 0.03, rx: 0.113, rz: 0.12, tz: 0.25 }], { n: 7 }), { c: PAL.moss });
      boot(b, n, { ankle: 0.12, w: 0.08, len: 0.23, upper: hide, sole: dark, cuff: dark, toeUp: 0.04 });
      castGlow(b, `glow${n}`, 0.07);
    });
    // One proper pauldron, on the bow arm only.
    b.part('padL', xf(loft([{ y: -0.15, rx: 0.12, rz: 0.15 }, { y: -0.04, rx: 0.135, rz: 0.165 }, { y: 0.07, rx: 0.1, rz: 0.12 }, { y: 0.11, rx: 0.04, rz: 0.05 }], { n: 7 }), { p: [0.05, 0.02, 0], r: [0, 0, -0.45] }), hide);
    b.part('padL', xf(loft([{ y: -0.175, rx: 0.122, rz: 0.153 }, { y: -0.135, rx: 0.138, rz: 0.17 }], { n: 7 }), { p: [0.05, 0.02, 0], r: [0, 0, -0.45] }), brass);
    longbow(b);
    carryPack(b);
  },
};
