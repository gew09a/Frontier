import { PAL } from '../../materials/palette.ts';
import { block, join, loft, tube, xf, type Paint } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { HERO_RIG } from './warrior.ts';

/** What one runs after in Dawnreach, and what one carries: a letter in the wind, and a pot with the lid tied down. */
const still = (extras: readonly ExtraBone[]): Pick<CharacterDefinition, 'rig' | 'anim' | 'rim' | 'rimStrength' | 'muzzle' | 'glows'> => { const rig: RigSpec = { ...HERO_RIG, extras }; return { rig, anim: stillAnims(rig, 600), rim: '#ffe9c4', rimStrength: 0.3, muzzle: { bone: 'root', at: [0, 1, 0.2] }, glows: [] }; };
const paper: Paint = { c: '#efe6cf', v: 0.05, top: 0.1 }, fold: Paint = { c: '#d3c6a6', v: 0.06 }, wax: Paint = { c: '#8e2f2a', v: 0.08, top: 0.2 }, iron: Paint = { c: PAL.steelDark, v: 0.1, top: 0.2 }, string: Paint = { c: '#b9a272', v: 0.1 };

/** Come open at one corner, and never quite lying down. Larger than a letter is, or nobody would see it in the grass. */
export const looseLetter: CharacterDefinition = {
  ...still([{ name: 'leaf', parent: 'root', pos: [-0.02, 0.1, 0.2], drive: { k: 'cloth', stiff: 6, lift: 0.5, back: 0, min: -0.2, max: 1.1, flutter: 2.4, wag: 0.14 } }]), height: 0.5, radius: 0.35,
  build(b) {
    b.part('root', xf(block(0.62, 0.035, 0.42, {}), { p: [0, 0.09, 0], r: [0.1, 0.2, 0.05] }), paper);
    b.part('root', join(tube([[-0.29, 0.115, -0.16], [0, 0.125, 0.04], [0.3, 0.12, -0.2]], [0.008, 0.008, 0.008], 4)), fold);
    b.part('root', xf(loft([{ y: 0, r: 0.05 }, { y: 0.02, r: 0.045 }], { n: 7 }), { p: [0.02, 0.118, 0.03] }), wax);
    b.part('leaf', xf(block(0.6, 0.02, 0.24, {}), { p: [0, 0.02, 0.12], r: [-0.25, 0.2, 0] }), paper);
  },
};
/** For forty-one. The lid is tied down with string, and there is a cloth round one handle. */
export const soupPot: CharacterDefinition = {
  ...still([]), height: 0.7, radius: 0.45,
  build(b) {
    b.part('root', loft([{ y: 0.02, r: 0.2 }, { y: 0.1, r: 0.31 }, { y: 0.26, r: 0.35 }, { y: 0.4, r: 0.31 }, { y: 0.44, r: 0.33 }], { n: 12 }), iron);
    b.part('root', loft([{ y: 0.44, r: 0.34 }, { y: 0.48, r: 0.3 }, { y: 0.53, r: 0.12 }, { y: 0.55, r: 0.05 }, { y: 0.6, r: 0.06 }, { y: 0.62, r: 0.01 }], { n: 12 }), { c: PAL.woodDark, v: 0.14, top: 0.18 });
    b.part('root', join(...[-1, 1].map((s) => tube([[s * 0.32, 0.36, -0.08], [s * 0.45, 0.38, -0.05], [s * 0.45, 0.38, 0.05], [s * 0.32, 0.36, 0.08]], [0.022, 0.022, 0.022, 0.022], 5))), iron);
    b.part('root', join(tube([[-0.34, 0.37, 0], [-0.24, 0.5, 0.01], [0, 0.585, 0.02], [0.24, 0.5, 0.01], [0.34, 0.37, 0]], [0.012, 0.012, 0.012, 0.012, 0.012], 4), tube([[0, 0.38, -0.33], [0, 0.5, -0.22], [0, 0.585, 0], [0, 0.5, 0.22], [0, 0.38, 0.33]], [0.012, 0.012, 0.012, 0.012, 0.012], 4)), string);
    b.part('root', xf(block(0.1, 0.09, 0.16, {}), { p: [0.44, 0.37, 0], r: [0, 0, 0.1] }), { c: '#7a4a3c', v: 0.12, top: 0.14 });
  },
};
export const DAWN_THINGS: Readonly<Record<string, CharacterDefinition>> = { loose_letter: looseLetter, soup_pot: soupPot };
