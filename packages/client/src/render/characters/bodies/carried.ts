import { PAL } from '../../materials/palette.ts';
import { block, join, loft, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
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
/** What came down in the storm and wants to lie where it fell: an arm of an oak, torn off at the thick end, with its twigs for feet. One has a nail in it. */
const bough: CharacterDefinition = {
  ...still(), height: 0.8, radius: 0.6,
  build(b) {
    const bark: Paint = { c: '#5b4a3a', v: 0.16, top: 0.14 }, torn: Paint = { c: '#b89a6c', v: 0.12, top: 0.1 }, moss: Paint = { c: '#55683a', v: 0.18, top: 0.2 };
    b.part('root', tube([[0.05, 0.3, 1.35], [-0.06, 0.36, 0.75], [0.03, 0.31, 0.1], [-0.05, 0.36, -0.6], [0.1, 0.45, -1.25], [0.02, 0.62, -1.75]], [0.17, 0.16, 0.14, 0.11, 0.075, 0.03], 8), bark);
    // It holds itself up on these.
    const legs: readonly (readonly V3[])[] = [[[0, 0.32, 0.9], [0.42, 0.42, 1.0], [0.72, 0.02, 1.16]], [[0, 0.32, 0.7], [-0.4, 0.46, 0.62], [-0.75, 0.02, 0.5]], [[0, 0.32, -0.1], [0.44, 0.4, -0.2], [0.8, 0.02, -0.34]], [[0, 0.34, -0.5], [-0.38, 0.45, -0.66], [-0.66, 0.02, -0.9]]];
    for (const l of legs) b.part('root', tube(l, [0.06, 0.045, 0.02], 6), bark);
    b.part('root', join(tube([[0.05, 0.42, -0.9], [0.3, 0.75, -1.15], [0.36, 1.02, -1.5]], [0.05, 0.032, 0.012], 5), tube([[0, 0.45, 0.3], [-0.16, 0.74, 0.1], [-0.12, 1, -0.16]], [0.045, 0.028, 0.01], 5), tube([[-0.05, 0.4, -0.7], [-0.34, 0.66, -1.2], [-0.4, 0.78, -1.62]], [0.045, 0.026, 0.01], 5)), bark);
    b.part('root', join(...[-0.09, -0.02, 0.05, 0.1].map((x, i) => xf(block(0.05, 0.09 + (i % 2) * 0.05, 0.3 + (i % 3) * 0.09), { p: [0.05 + x, 0.29 + (i % 2) * 0.06, 1.42], r: [0.1 * (i - 1.5), 0.12 * (i - 1.5), 0.2 * i] }))), torn);
    b.part('root', join(xf(block(0.2, 0.04, 0.5), { p: [-0.05, 0.5, 0.62], r: [0, 0.1, 0.06] }), xf(block(0.15, 0.035, 0.34), { p: [0.02, 0.44, -0.05], r: [0, -0.2, 0] })), moss);
    b.part('root', xf(block(0.018, 0.2, 0.018), { p: [0.13, 0.5, 0.9], r: [0.3, 0, -0.7] }), iron);
  },
};
/** Two wheels, two shafts, and five cheeses. He walks behind it. */
const cart: CharacterDefinition = {
  ...still(), height: 1.1, radius: 0.7,
  build(b) {
    for (let i = 0; i < 5; i++) b.part('root', xf(slab(0.078, 0.022, 0.62), { p: [-0.33 + i * 0.165, 0.6, 0.15] }), i % 2 ? wood : { ...wood, c: '#97703f' });
    b.part('root', join(...[-1, 1].flatMap((s) => [xf(slab(0.022, 0.1, 0.62), { p: [s * 0.42, 0.72, 0.15] }), xf(slab(0.03, 0.03, 0.62), { p: [s * 0.36, 0.62, -1.0] })]), xf(slab(0.4, 0.1, 0.022), { p: [0, 0.72, 0.77] }), xf(slab(0.4, 0.02, 0.02), { p: [0, 0.62, -1.56] })), dark);
    // Wheels of planks with a tyre, as one makes them who has to mend them himself.
    for (const s of [-1, 1]) { b.part('root', xf(loft([{ y: 0, r: 0.36 }, { y: 0.06, r: 0.36 }], { n: 14 }), { p: [s * 0.5 - 0.03, 0.37, 0.12], r: [0, 0, -Math.PI / 2] }), wood); b.part('root', xf(loft([{ y: 0, r: 0.385 }, { y: 0.035, r: 0.385 }], { n: 14 }), { p: [s * 0.5 - 0.018, 0.37, 0.12], r: [0, 0, -Math.PI / 2] }), iron); }
    const rind: Paint = { c: '#c79a4a', v: 0.12, top: 0.16 };
    for (const [x, y, z, r] of [[-0.2, 0.63, 0.45, 0.2], [0.2, 0.63, 0.4, 0.21], [-0.18, 0.63, 0, 0.19], [0.2, 0.63, -0.06, 0.2], [0, 0.78, 0.22, 0.2]] as const) b.part('root', xf(loft([{ y: 0, r: r * 0.94 }, { y: 0.03, r }, { y: 0.12, r }, { y: 0.15, r: r * 0.94 }], { n: 12 }), { p: [x, y, z] }), rind);
  },
};
/** Wrapped by somebody who has done a great many of them: tucked in at the sides, a pillow under the head. */
const bundle: CharacterDefinition = {
  ...still(), height: 0.5, radius: 0.5,
  build(b) {
    const linen: Paint = { c: '#d6d0c0', v: 0.07, top: 0.14 }, fold: Paint = { c: '#b3ac9b', v: 0.08, top: 0.08 };
    b.part('root', xf(loft([{ y: 0, r: 0.1 }, { y: 0.16, rx: 0.17, rz: 0.13 }, { y: 0.7, rx: 0.21, rz: 0.16 }, { y: 1.2, rx: 0.27, rz: 0.18 }, { y: 1.42, rx: 0.2, rz: 0.15 }, { y: 1.62, rx: 0.13, rz: 0.13 }, { y: 1.74, r: 0.06 }], { n: 12 }), { p: [0, 0.2, -0.88], r: [Math.PI / 2, 0, 0] }), linen);
    // Strips of it round the outside, crosswise, and pulled tight.
    b.part('root', join(...([[0.2, 0.172, 0.133], [0.5, 0.198, 0.151], [0.82, 0.228, 0.168], [1.12, 0.262, 0.18], [1.36, 0.222, 0.16]] as const).map(([y, rx, rz], i) => xf(loft([{ y: 0, rx: rx * 1.02, rz: rz * 1.02 }, { y: 0.045, rx: rx * 1.045, rz: rz * 1.045 }, { y: 0.09, rx: rx * 1.02, rz: rz * 1.02 }], { n: 12 }), { p: [0, 0.2, y - 0.93], r: [Math.PI / 2 + (i % 2 ? 0.16 : -0.16), 0, 0] }))), fold);
    b.part('root', xf(slab(0.24, 0.05, 0.13), { p: [0, 0.1, 0.72] }), linen);
  },
};
/** Out of the Old March Wall, or on its way back into it: squared by somebody with a very large chisel, and one corner gone. */
const stone: CharacterDefinition = {
  ...still(), height: 0.55, radius: 0.45,
  build(b) {
    const face: Paint = { c: '#8d8a80', v: 0.16, top: 0.2 }, chip: Paint = { c: '#a9a59a', v: 0.12, top: 0.16 };
    b.part('root', xf(loft([{ y: 0, rx: 0.5, rz: 0.3 }, { y: 0.04, rx: 0.54, rz: 0.34 }, { y: 0.44, rx: 0.53, rz: 0.33 }, { y: 0.5, rx: 0.48, rz: 0.29 }], { n: 4 }), { p: [0, 0, 0], r: [0, Math.PI / 4, 0] }), face);
    b.part('root', join(xf(block(0.2, 0.12, 0.16), { p: [0.3, 0.44, 0.12], r: [0.3, 0.5, -0.5] }), xf(block(0.34, 0.035, 0.05), { p: [-0.1, 0.3, 0.255], r: [0, 0, 0.12] })), chip);
  },
};
/** Eleven staves, two hoops and a rope, and as much of Number Nine as goes in. */
const bucket: CharacterDefinition = {
  ...still(), height: 0.5, radius: 0.25,
  build(b) {
    b.part('root', loft([{ y: 0, r: 0.14 }, { y: 0.32, r: 0.19 }, { y: 0.32, r: 0.165 }, { y: 0.27, r: 0.16 }], { n: 11 }), { c: (f) => (f.g % 5 < 2 ? '#8a6a45' : '#7a5c3b'), v: 0.12, top: 0.16 });
    b.part('root', join(loft([{ y: 0.06, r: 0.157 }, { y: 0.095, r: 0.162 }], { n: 11 }), loft([{ y: 0.23, r: 0.183 }, { y: 0.265, r: 0.188 }], { n: 11 })), iron);
    b.part('root', loft([{ y: 0.27, r: 0.162 }, { y: 0.275, r: 0.01 }], { n: 11 }), { c: '#5f8fa3', v: 0.05, top: 0.3 });
    b.part('root', tube([[-0.18, 0.3, 0], [-0.13, 0.47, 0], [0, 0.53, 0], [0.13, 0.47, 0], [0.18, 0.3, 0]], [0.014, 0.014, 0.014, 0.014, 0.014], 5), { c: '#b8a07a', v: 0.1 });
  },
};
export const CARRIED: Readonly<Record<string, CharacterDefinition>> = { carried_chair: chair, carried_door: door, rolled_barrel: barrel, creeping_bough: bough, hand_cart: cart, carried_bundle: bundle, loose_stone: stone, carried_bucket: bucket };
