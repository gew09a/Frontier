import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import { HERO_RIG } from './warrior.ts';

/**
 * The bed of a camp of one's own (shared/src/frontline/wild/camp.ts): a lean-to of whatever hides there were, on two forked poles, open to the fire, and
 * under it a roll of fur, a pack for a pillow and boots put out to dry. The fire is a thing of its own.
 */
const HIDES = ['#8a6242', '#a37a52', '#6f4d36', '#94704c', '#7c5a3e'];
const hide: Paint = { c: (f) => HIDES[f.g % HIDES.length]!, v: 0.16, top: 0.14 }, fur: Paint = { c: (f) => (f.g % 3 ? '#5b4a3e' : '#6d5a4a'), v: 0.2, top: 0.2 }, wool: Paint = { c: (f) => (f.ny > 0.3 ? '#8c3a2e' : '#6e2c24'), v: 0.1, top: 0.12 }, pole: Paint = { c: '#7b5d42', v: 0.16, top: 0.12 }, cord: Paint = { c: '#cdb894', line: 0 }, stone: Paint = { c: (f) => (f.ny > 0.6 ? '#9a948a' : '#79736a'), v: 0.12, top: 0.18 }, leather: Paint = { c: '#5c4030', v: 0.12, top: 0.12 };
const HIGH = 1.62, WIDE = 1.12, FRONT = 0.72, DEEP = 2.35, LONG = 2.6;
/** Down from the ridge to the ground behind, sagging between the poles; the edge is as uneven as the beasts were. */
const roof = (x: number, y: number, z: number): V3 => { const t = Math.min(1, -y / LONG), sag = Math.sin(t * Math.PI) * (0.14 + 0.05 * Math.cos(x * 2.6)); return [x, HIGH * (1 - t) ** 0.92 - sag * (1 - Math.abs(x) * 0.25) + z * 0.6 + 0.03, FRONT - t * DEEP - 0.06 * Math.sin(x * 5) * t]; };
const at = (q: Poly, p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1): Poly => xf(q, { p, r, s });
export const ownCamp: CharacterDefinition = {
  rig: HERO_RIG, anim: stillAnims(HERO_RIG, 400), rim: '#ffe2b4', rimStrength: 0.7, muzzle: { bone: 'root', at: [0, 0.8, 0] }, glows: [], height: 1.8, radius: 1.5,
  build(b) {
    b.part('root', warp(cloth({ w0: WIDE, w1: WIDE + 0.2, len: LONG, cols: 6, rows: 7, thick: 0.03, hem: (u) => 0.1 * Math.abs(Math.sin(u * 7)) }), roof), hide);
    // Two forks, the ridge across them, and a stay to each side.
    for (const s of [-1, 1]) b.part('root', join(tube([[s * (WIDE - 0.02), 0, FRONT + 0.14], [s * (WIDE - 0.06), HIGH + 0.02, FRONT]], [0.045, 0.032], 6), tube([[s * (WIDE - 0.06), HIGH - 0.02, FRONT], [s * (WIDE + 0.04), HIGH + 0.2, FRONT + 0.05]], [0.028, 0.016], 5), tube([[s * (WIDE - 0.06), HIGH - 0.02, FRONT], [s * (WIDE - 0.18), HIGH + 0.17, FRONT - 0.04]], [0.026, 0.015], 5)), pole);
    b.part('root', tube([[-WIDE - 0.22, HIGH + 0.05, FRONT], [0, HIGH - 0.03, FRONT + 0.01], [WIDE + 0.24, HIGH + 0.06, FRONT]], [0.034, 0.036, 0.028], 6), pole);
    for (const s of [-1, 1]) b.part('root', tube([[s * (WIDE - 0.02), HIGH, FRONT], [s * (WIDE + 0.5), 0.05, FRONT + 0.72]], [0.011, 0.011], 4), cord);
    b.part('root', join(...[-0.8, -0.3, 0.25, 0.78].map((x, i) => at(rock(mulberry32(31 + i), 0.13, { detail: 0, squash: [1.3, 0.8, 1] }), [x, 0.05, FRONT - DEEP - 0.05]))), stone);
    // The bed: fur below, a blanket somebody's mother made, and a pack for the head.
    b.part('root', at(block(0.86, 0.11, 1.75, { bev: 0.04 }), [-0.12, 0.06, -0.32], [0, 0.07, 0]), fur);
    b.part('root', at(block(0.74, 0.07, 1.05, { bev: 0.03 }), [-0.1, 0.14, -0.02], [0, 0.11, 0]), wool);
    b.part('root', at(loft([{ y: -0.28, r: 0.15 }, { y: -0.1, r: 0.17 }, { y: 0.12, r: 0.16 }, { y: 0.28, r: 0.13 }], { n: 9 }), [-0.14, 0.22, -1.02], [0, 0, Math.PI / 2]), leather);
    // Boots, side by side, as one was taught.
    for (const s of [0, 1]) b.part('root', join(at(block(0.1, 0.07, 0.25, { bev: 0.02 }), [0.66 + s * 0.15, 0.04, 0.42], [0, 0.25, 0]), at(loft([{ y: 0, r: 0.055 }, { y: 0.24, r: 0.066 }], { n: 7 }), [0.64 + s * 0.15, 0.05, 0.34])), leather);
  },
};
