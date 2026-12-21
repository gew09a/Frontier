import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, cloth, join, loft, rock, warp, xf, type V3 } from '../../materials/geo/index.ts';
import { toGrip, type Body, type CharacterDefinition } from '../body.ts';
import { maulAnims } from '../clips/maul.ts';
import { belt, castGlow, eyes, fist, horn, limb } from '../parts.ts';
import type { RigSpec } from '../rig.ts';
import { bone, ember, emberHot, rag, seam } from './ai-kit.ts';

/** A walking landslide: slag slabs stacked up the back higher than the head, tiny skull, quarry-block maul. */

const RIG: RigSpec = {
  hipY: 0.72, hipW: 0.24, thigh: 0.33, shin: 0.28, ankle: 0.13, toe: 0.2, heel: 0.12,
  spineY: 0.88, chestY: 1.12, neckY: 1.5, neckZ: 0.27, shoulderX: 0.56, shoulderY: 1.42, upperArm: 0.43, foreArm: 0.42,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 0.74, 0.27], drive: { k: 'skirt', face: 'F', amount: 0.7 } },
    { name: 'skirtB', parent: 'hips', pos: [0, 0.74, -0.27], drive: { k: 'skirt', face: 'B', amount: 0.7 } },
    { name: 'jaw', parent: 'head', pos: [0, 1.48, 0.33], drive: { k: 'jaw' } },
    { name: 'rock', parent: 'handL', pos: [0.56, 0.57, 0], drive: { k: 'prop' } },
  ],
};

/** Stone head on an iron-shod trunk. Everything about it says "this will take a while". */
function maul(b: Body): void {
  const r = mulberry32(21);
  b.part('handR', toGrip(loft([{ y: -0.58, r: 0.03 }, { y: -0.53, r: 0.05 }, { y: 0.1, r: 0.042, x: 0.012 }, { y: 0.85, r: 0.052 }], { n: 6 })), { c: PAL.woodDark, v: 0.1 });
  b.part('handR', toGrip(join(loft([{ y: -0.62, r: 0.03 }, { y: -0.59, r: 0.065 }, { y: -0.5, r: 0.06 }], { n: 6 }), loft([{ y: 0.52, r: 0.062 }, { y: 0.62, r: 0.07 }], { n: 6 }))), { c: PAL.ashDark, top: 0.2 });
  // Head lies across the shaft (along grip y), chipped and lopsided.
  const head = warp(xf(block(0.4, 0.66, 0.42, { bev: 0.07, n: 8, tx: 1.08, tz: 0.94 }), { p: [0, 0, 0] }), (x, y, z) => [x + (r() - 0.5) * 0.03, y + (r() - 0.5) * 0.03, z + (r() - 0.5) * 0.03]);
  b.part('handR', xf(head, { p: [0, -0.02, 0.98] }), { c: PAL.slag, v: 0.16, top: 0.22 });
  for (const y of [-0.2, 0.17]) b.part('handR', xf(block(0.45, 0.075, 0.47, { bev: 0.012 }), { p: [0, y, 0.98] }), { c: PAL.ashDark, top: 0.22 });
  b.part('handR', join(
    seam([[0.21, -0.12, 0.84], [0.225, -0.04, 0.93], [0.22, 0.02, 0.9], [0.225, 0.08, 1.02], [0.215, 0.13, 1.1]], 0.026),
    seam([[-0.21, -0.12, 1.1], [-0.225, -0.05, 1.0], [-0.22, 0.03, 1.06], [-0.225, 0.12, 0.92]], 0.026),
    seam([[-0.12, -0.1, 1.2], [0.0, -0.03, 1.21], [0.05, 0.04, 1.205], [0.12, 0.1, 1.19]], 0.024),
  ), ember);
}

export const brute: CharacterDefinition = {
  rig: RIG,
  anim: maulAnims(RIG, { sp: 0.3, ch: 0.2, hd: -0.42 }),
  height: 1.95,
  rim: '#ff8a4a',
  rimStrength: 0.7,
  muzzle: { bone: 'handL', at: [0, -0.3, 0.1] },
  build(b) {
    const skin = { c: '#8a6a5f', v: 0.08, top: 0.2 }, skinPale = { c: '#a98d80', v: 0.06, top: 0.15 }, hide = { c: PAL.leatherDark, v: 0.08 }, iron = { c: PAL.ashDark, v: 0.08, top: 0.25 };
    const slab = { c: '#453a4a', v: 0.16, top: 0.34 };

    b.part('hips', loft([{ y: -0.2, rx: 0.2, rz: 0.2, sq: 0.3 }, { y: -0.04, rx: 0.33, rz: 0.29, sq: 0.3 }, { y: 0.14, rx: 0.34, rz: 0.3, sq: 0.25 }], { n: 10 }), hide);
    // Gut over the belt, then a chest as wide as he is tall.
    b.part('spine', loft([{ y: -0.12, rx: 0.33, rz: 0.29, z: 0.05 }, { y: 0.02, rx: 0.39, rz: 0.36, z: 0.09 }, { y: 0.16, rx: 0.4, rz: 0.35, z: 0.06 }, { y: 0.27, rx: 0.42, rz: 0.33, z: 0.02 }], { n: 11 }), skinPale);
    belt(b, 'hips', 0.06, 0.355, 0.33, 0.13, hide, { c: PAL.boneShade }, 0.03);
    b.part('chest', loft([{ y: -0.08, rx: 0.42, rz: 0.33, z: 0.02, sq: 0.2 }, { y: 0.08, rx: 0.52, rz: 0.38, z: 0.04, sq: 0.3 }, { y: 0.26, rx: 0.55, rz: 0.36, z: 0.03, sq: 0.3 }, { y: 0.4, rx: 0.4, rz: 0.27, z: 0.02, sq: 0.2 }, { y: 0.46, rx: 0.2, rz: 0.18, z: 0.06 }], { n: 12 }), skin);
    for (const s of [-1, 1]) b.part('chest', xf(block(0.36, 0.22, 0.12, { bev: 0.045, n: 8 }), { p: [s * 0.2, 0.14, 0.36], r: [-0.12, s * 0.3, s * 0.08] }), skin);
    b.part('chest', join(seam([[0.0, 0.3, 0.38], [0.03, 0.2, 0.42], [-0.02, 0.1, 0.43], [0.03, 0.0, 0.4]], 0.02)), ember);

    // Back: overlapping slag plates, each hinged on the last, seams of lava between.
    const plates: { p: V3; r: V3; s: V3 }[] = [
      { p: [0, 0.5, -0.12], r: [0.55, 0, 0.05], s: [0.78, 0.5, 0.18] }, { p: [-0.33, 0.44, -0.12], r: [0.5, -0.45, 0.42], s: [0.5, 0.52, 0.17] }, { p: [0.33, 0.47, -0.14], r: [0.5, 0.45, -0.32], s: [0.52, 0.58, 0.17] },
      { p: [0.02, 0.22, -0.36], r: [0.22, 0.04, -0.04], s: [0.86, 0.47, 0.18] }, { p: [0.0, -0.06, -0.36], r: [-0.05, 0, 0.05], s: [0.66, 0.36, 0.14] },
    ];
    const rr = mulberry32(8);
    for (const q of plates) {
      const g = warp(block(q.s[0], q.s[1], q.s[2], { bev: 0.045, n: 8, tx: 0.72, tz: 0.7 }), (x, y, z) => [x + (rr() - 0.5) * 0.05, y + (rr() - 0.5) * 0.05, z + (rr() - 0.5) * 0.03]);
      b.part('chest', xf(g, { p: q.p, r: q.r }), slab);
    }
    // Lava core glows out between the slabs rather than being painted on them.
    b.part('chest', xf(loft([{ y: -0.2, rx: 0.3, rz: 0.12 }, { y: 0.2, rx: 0.4, rz: 0.15 }, { y: 0.48, rx: 0.33, rz: 0.14, z: 0.09 }, { y: 0.55, rx: 0.12, rz: 0.08, z: 0.14 }], { n: 9 }), { p: [0, 0.03, -0.27] }), { c: (f) => (f.g % 5 ? PAL.ember : '#ff9a3c'), glow: 0.95, v: 0.1, line: 0 });
    // Crust breaking up the open lava so it reads as cracks, not as an orange panel.
    const crust = mulberry32(51);
    b.part('chest', join(...Array.from({ length: 11 }, (_, i) => xf(rock(crust, 0.1 + crust() * 0.05, { detail: 0, squash: [1.15, 0.9, 0.5] }), { p: [-0.3 + (i % 4) * 0.2 + crust() * 0.08, 0.0 + Math.floor(i / 4) * 0.25 + crust() * 0.08, -0.4 + Math.floor(i / 4) * 0.075], r: [0.35 * Math.floor(i / 4), 0, crust() * 3] }))), slab);
    b.part('chest', join(
      xf(rock(mulberry32(3), 0.12, { detail: 0, squash: [0.8, 1.7, 0.7] }), { p: [-0.12, 0.68, -0.2], r: [-0.45, 0, 0.25] }), xf(rock(mulberry32(5), 0.13, { detail: 0, squash: [0.8, 1.9, 0.7] }), { p: [0.2, 0.68, -0.22], r: [-0.5, 0, -0.3] }),
      xf(rock(mulberry32(6), 0.1, { detail: 0, squash: [0.8, 1.8, 0.7] }), { p: [0.02, 0.42, -0.46], r: [-0.9, 0, 0] }), xf(rock(mulberry32(7), 0.085, { detail: 0, squash: [0.8, 1.8, 0.7] }), { p: [-0.26, 0.3, -0.46], r: [-1, 0, 0.3] }),
    ), slab);

    b.part('skirtF', cloth({ w0: 0.34, w1: 0.3, len: 0.42, cols: 5, rows: 3, thick: 0.03, curl: 0.04, belly: 0.03, hem: (u) => 0.07 * Math.sin(u * 7) }), { ...rag, fade: [-0.45, 0, 0.6] });
    b.part('skirtB', xf(cloth({ w0: 0.4, w1: 0.38, len: 0.44, cols: 5, rows: 3, thick: 0.03, curl: 0.05, hem: (u) => 0.08 * Math.sin(u * 8 + 1) }), { r: [0, Math.PI, 0] }), { ...rag, fade: [-0.45, 0, 0.6] });

    // Head: absurdly small, sunk between the traps, all brow and underbite.
    b.part('head', loft([{ y: -0.08, rx: 0.13, rz: 0.13, z: -0.03 }, { y: 0.03, rx: 0.135, rz: 0.15, z: 0.01 }, { y: 0.13, rx: 0.12, rz: 0.14, z: 0 }, { y: 0.21, rx: 0.07, rz: 0.09, z: -0.03 }], { n: 8 }), skinPale);
    b.part('head', xf(block(0.27, 0.06, 0.12, { bev: 0.02, tx: 0.85 }), { p: [0, 0.105, 0.115], r: [0.2, 0, 0] }), skin);
    b.part('head', xf(block(0.06, 0.06, 0.07, { bev: 0.015, tx: 0.7 }), { p: [0, 0.045, 0.16] }), skin);
    eyes(b, [0, 0.062, 0.155], 0.066, 0.05, 0.02, emberHot, 0.3);
    b.part('jaw', xf(block(0.27, 0.12, 0.22, { bev: 0.035, tx: 0.88, n: 8 }), { p: [0, -0.02, 0.05] }), skinPale);
    b.part('jaw', join(...[-1, 1].map((s) => horn([[s * 0.085, 0.01, 0.13], [s * 0.115, 0.08, 0.16], [s * 0.105, 0.165, 0.14]], 0.028, 5))), bone);

    b.sides((s, n) => {
      const L = s > 0;
      b.part(`pad${n}`, xf(rock(mulberry32(L ? 11 : 14), 0.24, { detail: 1, squash: [1, 0.85, 1.05], cuts: 7, rough: 0.12 }), { p: [s * 0.08, 0.06, -0.02] }), slab);
      if (L) b.part('padL', join(...[[0.2, 0.2, 0.08], [0.26, 0.12, -0.08], [0.12, 0.28, -0.05]].map((p, i) => horn([[p[0]! * 0.7, p[1]! * 0.7, p[2]!], [p[0]! * 1.2, p[1]! * 1.15, p[2]! * 1.2], [p[0]! * 1.55, p[1]! * 1.7, p[2]! * 1.6]], 0.055 - i * 0.008, 5))), bone);
      b.part(`pad${n}`, seam([[s * 0.29, 0.12, 0.1], [s * 0.3, 0.05, 0.06], [s * 0.31, -0.01, 0.12], [s * 0.27, -0.1, 0.08]], 0.018), ember);
      b.part(`arm${n}`, limb(0.43, 0.2, 0.135, { bulge: 0.12 }), skin);
      b.part(`fore${n}`, limb(0.42, 0.15, 0.145, { bulge: 0.28, at: 0.45, n: 8 }), skin);
      // Broken shackle cuffs.
      b.part(`fore${n}`, loft([{ y: -0.4, rx: 0.165, rz: 0.17, sq: 0.2 }, { y: -0.27, rx: 0.19, rz: 0.195, sq: 0.2 }], { n: 9 }), iron);
      b.part(`fore${n}`, join(...[0, 1, 2].map((i) => xf(block(0.045, 0.08, 0.045, { bev: 0.012 }), { p: [s * 0.16, -0.36 - i * 0.075, 0.09 + (i % 2) * 0.02], r: [0, i * 1.57, 0.2] }))), iron);
      fist(b, s, n, 0.3, skin);
      b.part(`leg${n}`, limb(0.33, 0.205, 0.15, { bulge: 0.05, n: 8 }), skin);
      b.part(`shin${n}`, limb(0.28, 0.155, 0.13, { bulge: 0.1, n: 8 }), skin);
      b.part(`shin${n}`, loft([{ y: -0.25, rx: 0.15, rz: 0.155 }, { y: -0.1, rx: 0.18, rz: 0.185 }, { y: -0.06, rx: 0.17, rz: 0.175 }], { n: 8 }), hide);
      // Bare slab feet with stone toenails.
      b.part(`foot${n}`, loft([{ y: -0.13, rx: 0.165, rz: 0.22, z: 0.06, sq: 0.6 }, { y: -0.05, rx: 0.16, rz: 0.2, z: 0.05, sq: 0.55, tz: -0.12 }, { y: 0.03, rx: 0.13, rz: 0.13, z: 0.0, sq: 0.3, tz: -0.2 }, { y: 0.08, rx: 0.11, rz: 0.11 }], { n: 8 }), skin);
      for (const x of [-0.095, 0, 0.095]) b.part(`foot${n}`, xf(block(0.08, 0.075, 0.09, { bev: 0.02, tz: 0.7 }), { p: [x, -0.09, 0.275] }), slab);
      castGlow(b, `glow${n}`, 0.18);
    });

    // Boulder ripped up for the ranged attack; scaled from zero by the `prop` channel.
    b.part('rock', xf(rock(mulberry32(31), 0.34, { detail: 1, cuts: 8 }), { p: [0, -0.32, 0.12] }), { c: PAL.slag, v: 0.16, top: 0.3 });
    b.part('rock', join(seam([[0.2, -0.15, 0.35], [0.1, -0.25, 0.44], [0.14, -0.36, 0.42], [0.0, -0.46, 0.42]], 0.028), seam([[-0.25, -0.2, 0.28], [-0.31, -0.32, 0.2], [-0.27, -0.42, 0.24]], 0.026)), ember);
    maul(b);
  },
};
