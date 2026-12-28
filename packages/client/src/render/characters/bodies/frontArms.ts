import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { join, loft, rock, tube, xf, type Paint, type Poly } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import { HERO_RIG } from './warrior.ts';

/** What lies on the second world's battlefields for whoever dares to lift it (shared/src/frontline/gear/arms.ts). As in the hands: outfits/weapons/named.ts. */
const stone: Paint = { c: (f) => (f.ny > 0.75 ? '#a39c8f' : f.g % 4 === 0 ? '#6f6a63' : '#87817a'), v: 0.12, top: 0.2 }, wood: Paint = { c: '#8a6038', v: 0.18, top: 0.14 }, iron: Paint = { c: PAL.steelDark, v: 0.08, top: 0.24 }, cord: Paint = { c: '#6d5433', v: 0.1 };
const band = (r: number, h: number): Poly => loft([{ y: -h / 2, r }, { y: h / 2, r }], { n: 9 });

/** The boulder has made itself a bed; the tree stands up out of it, slantwise, where one can get hold of it. */
const brutesMaul: CharacterDefinition = {
  rig: HERO_RIG, anim: stillAnims(HERO_RIG, 400), rim: '#fff0cc', rimStrength: 1.1, muzzle: { bone: 'root', at: [0, 0.6, 0] }, glows: [], height: 1.1, radius: 0.7,
  build(b) {
    const lie = { p: [-0.45, 0.3, 0] as const, r: [0, 0, -1.2] as const }, on = (q: Poly): Poly => xf(q, { p: [...lie.p], r: [...lie.r] });
    b.part('root', on(tube([[0, -0.3, 0], [0.02, 0.6, -0.01], [-0.015, 1.4, 0.01], [0.01, 2.05, 0]], [0.066, 0.056, 0.05, 0.045], 7)), wood);
    b.part('root', on(xf(rock(mulberry32(71), 0.38, { detail: 1, cuts: 0, rough: 0.09, squash: [1.25, 0.86, 0.9] }), {})), stone);
    b.part('root', on(join(...[-0.55, 0.55].map((a) => xf(band(0.42, 0.05), { s: [1.06, 1, 0.92], r: [0, 0, Math.PI / 2 + a] })))), iron);
    b.part('root', on(join(...[1.1, 1.2, 1.62, 1.74, 1.86].map((y) => xf(band(0.06, 0.05), { p: [0, y, 0] })))), cord);
    b.part('root', join(...([[-0.95, 0.35, 0.09], [-0.2, -0.45, 0.07], [-0.8, -0.38, 0.11], [0.1, 0.4, 0.06]] as const).map(([x, z, r], i) => xf(rock(mulberry32(80 + i), r, { detail: 0, cuts: 0, rough: 0.12 }), { p: [x, r * 0.4, z] }))), { c: '#7a6248', v: 0.1 });
  },
};
export const FRONT_ARMS = { brutes_maul: brutesMaul };
