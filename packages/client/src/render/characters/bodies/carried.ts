import { PAL } from '../../materials/palette.ts';
import { block, join, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import { kegPolys } from './burrowkin.ts';
import { HERO_RIG } from './warrior.ts';

/** What people on the roads have with them: a chair, a front door, a barrel. It goes along with whoever has it (server world/realm/pieces/passing.ts). */
const still = (): Pick<CharacterDefinition, 'rig' | 'anim' | 'rim' | 'rimStrength' | 'muzzle' | 'glows'> => ({ rig: HERO_RIG, anim: stillAnims(HERO_RIG, 600), rim: '#fff0cc', rimStrength: 0.9, muzzle: { bone: 'root', at: [0, 1, 0.2] }, glows: [] });
const wood: Paint = { c: '#a87c50', v: 0.12, top: 0.16 }, dark: Paint = { c: PAL.woodDark, v: 0.1, top: 0.12 }, iron: Paint = { c: PAL.steelDark, v: 0.08, top: 0.24 };

/** By half its width, height and depth. */
const slab = (w: number, h: number, d: number) => block(w * 2, h * 2, d * 2);

/** It has come a long way down the river: one leg is from another chair. */
const chair: CharacterDefinition = {
  ...still(), height: 1, radius: 0.3,
  build(b) {
    const leg = (x: number, z: number, h: number, p: Paint): void => { b.part('root', xf(slab(0.028, h / 2, 0.028), { p: [x, h / 2, z], r: [z * 0.18, 0, -x * 0.18] }), p); };
    leg(-0.2, 0.19, 0.46, wood); leg(0.2, 0.19, 0.46, dark); leg(-0.2, -0.19, 1, wood); leg(0.2, -0.19, 1, wood);
    b.part('root', xf(slab(0.25, 0.026, 0.24), { p: [0, 0.47, 0] }), { ...wood, c: '#bb8d5c' });
    b.part('root', join(...[0.66, 0.8, 0.94].map((y, i) => xf(slab(0.21, i === 2 ? 0.05 : 0.032, 0.014), { p: [0, y, -0.2 - i * 0.012], r: [-0.06, 0, i === 1 ? 0.03 : 0] }))), wood);
    b.part('root', join(...([[0, 0.2, 0.2, 0.2, 0.014], [0, 0.17, -0.2, 0.2, 0.014]] as const).map(([x, y, z, w, h]) => xf(slab(w, h, 0.014), { p: [x, y, z] }))), dark);
  },
};
/** Green once. The number is still on it. */
const door: CharacterDefinition = {
  ...still(), height: 1.9, radius: 0.45,
  build(b) {
    const leaf: Paint = { c: '#5d7f6a', v: 0.14, top: 0.1 }, at = (x: number, y: number, z = 0): V3 => [x, y, z];
    for (let i = 0; i < 4; i++) b.part('root', xf(slab(0.108, 0.93, 0.026), { p: at(-0.33 + i * 0.22, 0.95) }), i % 2 ? leaf : { ...leaf, c: '#557561' });
    b.part('root', join(...[0.32, 1.52].flatMap((y) => [-1, 1].map((s) => xf(slab(0.42, 0.07, 0.014), { p: at(0, y, s * 0.036) })))), dark);
    b.part('root', join(...[0.32, 1.52].map((y) => xf(slab(0.13, 0.03, 0.01), { p: at(-0.34, y, 0.056) })), xf(slab(0.03, 0.06, 0.03), { p: at(0.34, 0.92, 0.05) })), iron);
    b.part('root', xf(slab(0.05, 0.075, 0.008), { p: at(0, 1.26, 0.034) }), { c: '#e6d8b4', v: 0.04 });
  },
};
const barrel: CharacterDefinition = {
  ...still(), height: 0.7, radius: 0.45,
  build(b) {
    const k = kegPolys(0.36, 0.9), on = { p: [-0.45, 0.4, 0] as V3, r: [0, 0, -Math.PI / 2] as V3 };
    b.part('root', xf(k.wood, on), { c: (f) => (f.g % 9 < 4 ? '#8a6a45' : '#7a5c3b'), v: 0.12, top: 0.18 }); b.part('root', xf(k.iron, on), iron);
  },
};
export const CARRIED: Readonly<Record<string, CharacterDefinition>> = { carried_chair: chair, carried_door: door, rolled_barrel: barrel };
