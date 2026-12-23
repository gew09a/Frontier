import { join, loft, tube, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { ghoulAnims } from '../../clips/shamble.ts';
import { horn, limb } from '../../parts.ts';
import type { RigSpec } from '../../rig.ts';
import { bareFoot, clawHand, deadHead, flesh, PALLID, rag, ragPaint } from './kit.ts';

/** Somebody who was hungry when he died, and has not been told. Arms to the ground, a back like a saw. */
const RIG: RigSpec = {
  hipY: 0.86, hipW: 0.12, thigh: 0.38, shin: 0.37, ankle: 0.1, toe: 0.17, heel: 0.06,
  spineY: 0.96, chestY: 1.14, neckY: 1.44, neckZ: 0.1, shoulderX: 0.25, shoulderY: 1.38, upperArm: 0.36, foreArm: 0.38,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.46, 0.1], drive: { k: 'jaw' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 0.9, 0.12], drive: { k: 'skirt', face: 'F', amount: 0.8 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.9, -0.11], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
    { name: 'lock', parent: 'head', pos: [0, 1.72, -0.12], drive: { k: 'cloth', stiff: 26, lift: 0.1, back: 0.25, min: 0, max: 1.3, flutter: 1.6 } },
  ],
};
export const ghoul: CharacterDefinition = {
  rig: RIG, anim: ghoulAnims(RIG), height: 1.72, radius: 0.55, headScale: 1.16, rim: '#d5e6c4', rimStrength: 0.8, muzzle: { bone: 'head', at: [0, 0, 0.25] }, glows: [], castTint: '#b9e07a',
  build(b) {
    const skin = flesh(PALLID), nail: Paint = { c: '#2d272b', v: 0.05 }, dead: Paint = { v: 0.1, c: (f) => (f.y < -0.18 ? PALLID.dead : PALLID.skin) }, bone: Paint = { c: PALLID.pale, v: 0.06, top: 0.28, line: 0.5 };
    b.part('hips', loft([{ y: -0.12, rx: 0.12, rz: 0.1 }, { y: 0.0, rx: 0.155, rz: 0.115 }, { y: 0.1, rx: 0.13, rz: 0.1 }], { n: 8 }), skin);
    b.part('hips', join(...[-1, 1].map((s) => tube([[s * 0.13, -0.04, 0.05], [s * 0.15, 0.05, 0.05], [s * 0.11, 0.1, 0.02]], [0.02, 0.028, 0.016], 5))), bone);
    // Belly drawn in to the spine, ribs like the hoops of a barrel.
    b.part('spine', loft([{ y: -0.06, rx: 0.115, rz: 0.085, z: -0.01 }, { y: 0.08, rx: 0.11, rz: 0.075, z: -0.02 }, { y: 0.2, rx: 0.17, rz: 0.13 }], { n: 9 }), skin);
    b.part('chest', loft([{ y: -0.05, rx: 0.16, rz: 0.13 }, { y: 0.08, rx: 0.205, rz: 0.165, z: 0.01 }, { y: 0.2, rx: 0.215, rz: 0.16 }, { y: 0.29, rx: 0.13, rz: 0.12, z: 0.02 }], { n: 10 }), skin);
    b.part('chest', join(...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => { const y = -0.02 + i * 0.058, w = 0.165 + 0.045 * Math.sin((i + 1) * 0.7); return tube([[s * w * 1.02, y + 0.03, -0.03], [s * w * 0.9, y + 0.01, 0.1], [s * w * 0.45, y - 0.015, 0.158], [s * 0.03, y - 0.03, 0.168]], [0.008, 0.017, 0.016, 0.006], 4); }))), bone);
    b.part('chest', tube([[0, 0.24, 0.05], [0, 0.32, 0.09], [0, 0.4, 0.12]], [0.075, 0.062, 0.066], 7), skin);
    // The saw: every vertebra has come through.
    const spike: Paint = { c: '#b7a988', v: 0.1, top: 0.2 };
    b.part('chest', join(...[0.28, 0.2, 0.11, 0.02].map((y, i) => horn([[0, y, -0.12 - 0.03 * Math.sin(i)], [0, y + 0.05, -0.23], [0, y + 0.02, -0.3 - 0.02 * (i % 2)]], 0.04, 5))), spike);
    b.part('spine', join(...[0.13, 0.04].map((y) => horn([[0, y, -0.09], [0, y + 0.03, -0.16], [0, y + 0.01, -0.21]], 0.032, 4))), spike);
    deadHead(b, 1.04, PALLID, '#e8f07a', { teeth: true, ears: true, long: 1.1 });
    b.part('jaw', xf(loft([{ y: -0.07, rx: 0.045, rz: 0.03, z: 0.1 }, { y: -0.04, rx: 0.06, rz: 0.04, z: 0.11 }], { n: 6 }), {}), { c: '#6b2c33', v: 0.1, line: 0 });
    b.part('lock', join(...[-0.06, -0.02, 0.03, 0.07].map((x, i) => tube([[x, 0.03, 0.02], [x * 1.3, -0.08, -0.03], [x * 1.4, -0.24 - i % 2 * 0.08, -0.03]], [0.014, 0.016, 0.002], 4))), { c: '#5d5a50', v: 0.12, line: 0.7 });
    const cloth_ = ragPaint('#5f5244', '#4a3f38', 4, 3);
    b.part('skirtF', rag(0.24, 0.34, 0, { cols: 4, tear: 0.09 }), cloth_); b.part('skirtB', xf(rag(0.26, 0.4, 2, { cols: 4, tear: 0.1 }), { r: [0, Math.PI, 0] }), cloth_);
    b.part('hips', loft([{ y: 0.03, rx: 0.15, rz: 0.12, tx: 0.15 }, { y: 0.075, rx: 0.15, rz: 0.12, tx: 0.15 }], { n: 9 }), { c: '#4e3a2c', v: 0.1 });
    // A shroud pin and the rope they lowered it on.
    b.part('chest', tube([[-0.12, 0.27, 0.1], [0.02, 0.2, 0.17], [0.16, 0.1, 0.13], [0.2, -0.02, 0.0]].map((p) => p as unknown as V3), [0.014, 0.016, 0.016, 0.012], 5), { c: '#9b8562', v: 0.12, line: 0.7 });
    b.sides((s, n) => {
      b.part(`arm${n}`, limb(0.36, 0.072, 0.046, { bulge: 0.12 }), skin); b.part(`fore${n}`, limb(0.38, 0.056, 0.034, { bulge: 0.2, at: 0.22 }), dead);
      b.part(`fore${n}`, horn([[0, 0.02, -0.03], [0, 0.05, -0.09], [0, 0.1, -0.14]], 0.028, 4), spike);
      clawHand(b, s, n, 0.11, 1.5, { c: PALLID.dead, v: 0.1 }, nail);
      b.part(`leg${n}`, limb(0.38, 0.085, 0.052, { bulge: 0.1 }), skin); b.part(`shin${n}`, limb(0.37, 0.056, 0.036, { bulge: 0.22, at: 0.25 }), dead);
      bareFoot(b, n, 0.1, 0.24, 0.05, { c: PALLID.dead, v: 0.1 }, nail);
    });
  },
};
