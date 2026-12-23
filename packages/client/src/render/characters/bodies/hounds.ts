import { PAL } from '../../materials/palette.ts';
import { block, loft, xf, type Paint } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { wolfAnims } from '../clips/fourlegs.ts';
import { bigHead, hideWeights, trunk } from './beast-kit.ts';
import { H, WOLF_FIT as FIT, WOLF_RIG as RIG, wolfBody } from './wolves.ts';

/**
 * A ranger's hound. Same bones as the wolves it is meant to frighten, but fed, brushed and red as a
 * fox, with a strap round its neck that says whose it is. Nobody should ever swing at it by mistake.
 */
export const hound: CharacterDefinition = {
  rig: RIG, anim: wolfAnims(FIT), height: 1.24, rim: '#ffe9c4', rimStrength: 0.7,
  muzzle: { bone: 'head', at: [0, -0.02, 0.32] }, glows: [],
  build(body) {
    wolfBody(body, { back: '#8a4f2c', flank: '#b8743f', belly: '#ecd9b4', legs: '#d9bc90', muzzle: '#f0e2c4', dark: '#4a2a1d', eye: '#7fd0e8', ruff: 0.86, skin: '#b8743f' });
    const b = bigHead(body, H), neck = hideWeights(b, [['spine', 0.34], ['chest', 0.46], ['chest', 0.56]]), strap: Paint = { c: '#7d2733', v: 0.04, top: 0.3 };
    // The strap, and the brass tag that hangs from it.
    b.part('root', trunk([{ z: 0.435, y: 1.0, w: 0.185, h: 0.235, lean: -0.35 }, { z: 0.5, y: 1.035, w: 0.182, h: 0.228, lean: -0.38 }], 10), strap, neck);
    b.part('root', xf(loft([{ y: -0.02, r: 0.05 }, { y: 0.02, r: 0.05 }], { n: 6 }), { p: [0, 0.79, 0.56], r: [1.2, 0, 0] }), { c: PAL.brass, v: 0.02, top: 0.4 }, neck);
    b.part('root', xf(block(0.05, 0.05, 0.03, { bev: 0.01 }), { p: [0, 0.83, 0.535] }), { c: PAL.brass, v: 0 }, neck);
  },
};

/** Those who went before. Pale as breath, and not quite there. */
export const houndPale: CharacterDefinition = {
  rig: RIG, anim: wolfAnims(FIT), height: 1.3, rim: '#c8fff0', rimStrength: 1.6,
  muzzle: { bone: 'head', at: [0, -0.02, 0.32] }, glows: [],
  build(b) { wolfBody(b, { back: '#7fb0ac', flank: '#a9d4cb', belly: '#e2f6ee', legs: '#bfe2d8', muzzle: '#e8faf2', dark: '#4f8684', eye: '#f0fff8', ruff: 1.3, skin: '#a9d4cb' }); },
};
