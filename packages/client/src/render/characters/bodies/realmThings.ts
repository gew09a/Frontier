import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, cloth, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import { hoofAnims } from '../clips/monsters/hoofed.ts';
import { planSpec, type BeastPlan } from '../plans.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { beastLeg, bigHead, ear, hideWeights, onHead, trunk } from './beast-kit.ts';
import { HERO_RIG } from './warrior.ts';

/** What every region needs and Briarvale did not: boards where work is posted, a post to count on, and the sheep that are to be counted. */

const still = (extras: readonly ExtraBone[]): Pick<CharacterDefinition, 'rig' | 'anim' | 'rim' | 'rimStrength' | 'muzzle' | 'glows'> => { const rig: RigSpec = { ...HERO_RIG, extras }; return { rig, anim: stillAnims(rig, 600), rim: '#fff0cc', rimStrength: 0.9, muzzle: { bone: 'root', at: [0, 1, 0.2] }, glows: [] }; };
const wood: Paint = { c: PAL.wood, v: 0.12, top: 0.16 }, dark: Paint = { c: PAL.woodDark, v: 0.1, top: 0.12 }, iron: Paint = { c: PAL.steelDark, v: 0.08, top: 0.24 };
const rag = (name: string, pos: V3, parent = 'root'): ExtraBone => ({ name, parent, pos, drive: { k: 'cloth', stiff: 22, lift: 0, back: 0.05, min: -0.15, max: 0.7, flutter: 2.4 } });

/** [x, y, width, height, lean, colour]: whoever was in a hurry nailed it up askew. */
const SHEETS: readonly (readonly [number, number, number, number, number, string])[] = [[-0.56, 1.52, 0.34, 0.44, 0.06, '#f2e4c0'], [-0.12, 1.58, 0.3, 0.32, -0.08, '#e3cf9f'], [0.3, 1.5, 0.38, 0.5, 0.03, '#f6ebcf'], [0.68, 1.62, 0.22, 0.26, -0.14, '#d9c08a'], [-0.18, 1.18, 0.36, 0.26, 0.1, '#eddbb0'], [0.66, 1.2, 0.26, 0.34, 0.07, '#e8d6a8']];
export const questBoard: CharacterDefinition = {
  ...still(SHEETS.slice(0, 3).map(([x, y, , h], i) => rag(`note${i}`, [x, y + h / 2, 0.075]))), height: 2.35, radius: 0.7,
  build(b) {
    const post = (x: number, lean: number): void => { b.part('root', xf(loft([{ y: -0.2, r: 0.085 }, { y: 1.1, r: 0.075 }, { y: 2.16, r: 0.066 }], { n: 7 }), { p: [x, 0, 0], r: [0, 0, lean] }), dark); };
    post(-0.98, 0.02); post(0.98, -0.03);
    // Four planks that were once a door.
    for (let i = 0; i < 4; i++) b.part('root', xf(block(0.98, 0.115, 0.03), { p: [0, 1.0 + i * 0.245, 0.02 + (i % 2) * 0.008], r: [0, 0, (i - 1.5) * 0.006] }), { ...wood, c: i % 2 ? '#9c7247' : '#a87c50' });
    b.part('root', join(...[-0.98, 0.98].map((x) => xf(block(0.05, 0.42, 0.018), { p: [x * 0.86, 1.36, 0.058] }))), iron);
    // A roof of shingles, so the ink lasts a week.
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.part('root', xf(block(0.2, 0.026, 0.2), { p: [-1.02 + i * 0.41, 2.2 + (i % 2) * 0.012, s * 0.15], r: [s * 0.55, 0, 0] }), { c: i % 3 ? '#4f7f78' : '#5d938a', v: 0.1, top: 0.2 });
    b.part('root', xf(block(1.26, 0.035, 0.04), { p: [0, 2.31, 0] }), dark);
    SHEETS.forEach(([x, y, w, h, lean, c], i) => {
      const paper: Paint = { c, v: 0.05, top: 0.05, line: 0.6 }, ink: Paint = { c: '#5a4632', v: 0, line: 0 }, on = i < 3 ? `note${i}` : 'root', at = (dx: number, dy: number, dz: number): V3 => (i < 3 ? [dx, dy - h / 2, dz] : [x + dx, y + dy, 0.072 + dz]);
      if (i < 3) b.part(on, cloth({ w0: w, w1: w * 0.98, len: h, cols: 3, rows: 4, thick: 0.01, hem: (u) => 0.012 * Math.sin(u * 5 + i) }), paper);
      else b.part(on, xf(block(w / 2, h / 2, 0.006), { p: at(0, 0, 0), r: [0, 0, lean] }), paper);
      b.part(on, join(...[0.28, 0.1, -0.06, -0.2].slice(0, h > 0.3 ? 4 : 2).map((k, n) => xf(block(w * (n === 0 ? 0.24 : 0.36), 0.009, 0.004), { p: at(n === 0 ? 0 : w * -0.04, h * k, 0.014), r: [0, 0, i < 3 ? 0 : lean] }))), ink);
      b.part('root', xf(rock(mulberry32(i + 2), 0.022, { detail: 0, cuts: 0 }), { p: [x, y + h * 0.42, 0.1] }), { c: i % 2 ? '#b83a34' : '#c9c2b4', v: 0.05, line: 0.5 });
    });
    b.part('root', join(...([[-1.1, 0.16, 0.14], [-0.82, -0.14, 0.12], [1.12, 0.12, 0.13], [0.86, 0.2, 0.09]] as const).map(([x, z, r], i) => xf(rock(mulberry32(20 + i), r, { detail: 0, squash: [1.1, 0.7, 1] }), { p: [x, r * 0.3, z] }))), { c: '#857a6d', v: 0.12 });
  },
};

export const tallyPost: CharacterDefinition = {
  ...still([rag('rag', [0.05, 1.5, 0.09]), { name: 'fresh', parent: 'root', pos: [0, 0, 0], drive: { k: 'left', after: 0.1, secs: 0.2 } }]), height: 1.85, radius: 0.45,
  build(b) {
    b.part('root', xf(loft([{ y: -0.2, r: 0.12 }, { y: 0.7, r: 0.1, sq: 0.3 }, { y: 1.62, r: 0.095, sq: 0.35 }, { y: 1.76, r: 0.03 }], { n: 8 }), { r: [0.03, 0, -0.05] }), wood);
    // Four strokes and one across, up one side and down the other: forty years of spring counts.
    const cut: Paint = { c: '#5c3d25', v: 0.05, line: 0 };
    for (let g = 0; g < 5; g++) { const y = 0.52 + g * 0.2; b.part('root', join(...[-0.045, -0.015, 0.015, 0.045].map((x) => xf(block(0.007, 0.055, 0.012), { p: [x + y * 0.05, y, 0.1] })), xf(block(0.075, 0.007, 0.012), { p: [y * 0.05, y, 0.104], r: [0, 0, 0.5] })), cut); }
    b.part('fresh', join(...[-0.045, -0.015, 0.015].map((x) => xf(block(0.009, 0.06, 0.014), { p: [x + 0.08, 1.53, 0.1] }))), { c: '#f0d9a8', v: 0.05, line: 0 });
    b.part('root', tube([[-0.11, 1.52, 0.0], [0, 1.5, 0.12], [0.13, 1.52, 0.02], [0.02, 1.53, -0.1], [-0.11, 1.52, 0.0]], [0.022, 0.024, 0.022, 0.022, 0.022], 5), { c: '#b83a34', v: 0.08 });
    b.part('rag', cloth({ w0: 0.14, w1: 0.1, len: 0.38, cols: 3, rows: 4, thick: 0.016, hem: (u) => 0.05 * Math.sin(u * 8) }), { c: '#c23a32', v: 0.1 });
    b.part('root', join(...([[-0.2, 0.12, 0.13], [0.18, 0.14, 0.11], [0.06, -0.2, 0.12]] as const).map(([x, z, r], i) => xf(rock(mulberry32(30 + i), r, { detail: 0, squash: [1.1, 0.7, 1] }), { p: [x, r * 0.3, z] }))), { c: '#857a6d', v: 0.12 });
  },
};

const H = 1.04, HEAD = [0.86, 0.56] as const;
const PLAN: BeastPlan = {
  k: 'beast', hips: [0.66, -0.3], spine: [0.68, 0], neck: [0.74, 0.3], head: HEAD,
  hind: { x: 0.12, z: -0.32, a: 0.22, b: 0.21, c: 0.17, ball: 0.05, lean: 0.3 },
  fore: { x: 0.115, z: 0.25, a: 0.2, b: 0.22, c: 0.12, ball: 0.05, lean: 0.08 },
};
/** A ewe of the downs. She has not strayed; everybody else has. */
export const sheep: CharacterDefinition = {
  rig: planSpec(PLAN, [
    { name: 'jaw', parent: 'head', pos: onHead(HEAD, H, 0, -0.05, 0.05), drive: { k: 'jaw' } },
    { name: 'earR', parent: 'head', pos: onHead(HEAD, H, -0.08, 0.01, -0.01), drive: { k: 'ear', side: -1, back: 0.4 } }, { name: 'earL', parent: 'head', pos: onHead(HEAD, H, 0.08, 0.01, -0.01), drive: { k: 'ear', side: 1, back: 0.4 } },
    { name: 'tail0', parent: 'hips', pos: [0, 0.74, -0.52], drive: { k: 'cloth', stiff: 60, lift: 0, back: 0.2, min: 0.1, max: 0.9, wag: 0.4 } },
  ]),
  anim: hoofAnims({ k: 1.05, crouch: 0.04, thick: 0.25, tall: 0.62 }, { bow: [0.5, 0.62], butts: false, graze: 1.3 }), height: 1.1, radius: 0.5, rim: '#fff6e0', rimStrength: 1.0,
  muzzle: { bone: 'head', at: [0, 0.05, 0.2] }, glows: [],
  build(body) {
    const b = bigHead(body, H), face = '#4a403e', r = mulberry32(5), hide = hideWeights(b, [['hips', -0.27], ['spine', 0.02], ['spine', 0.18], ['chest', 0.37]]);
    const wool: Paint = { c: (f) => (f.ny > 0.45 ? '#fbf3df' : f.ny < -0.35 ? '#b3a588' : '#ece0c4'), v: 0.07, top: 0.1 };
    b.part('root', trunk([{ z: -0.5, y: 0.68, w: 0.15, h: 0.16 }, { z: -0.38, y: 0.66, w: 0.26, h: 0.26 }, { z: -0.08, y: 0.64, w: 0.29, h: 0.28 }, { z: 0.2, y: 0.67, w: 0.26, h: 0.27 }, { z: 0.36, y: 0.73, w: 0.18, h: 0.21 }, { z: 0.46, y: 0.8, w: 0.11, h: 0.13 }], 11), wool, hide);
    const curls = [];
    for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) {
      const z = -0.44 + j * 0.155, a = -2.1 + (i / 6) * 4.2 + (j % 2) * 0.3, k = j === 0 ? 0.18 : j === 5 ? 0.19 : 0.27;
      curls.push(xf(rock(r, 0.08 + r() * 0.026, { detail: 0, cuts: 0, rough: 0.1 }), { p: [Math.sin(a) * k, 0.66 + (j === 5 ? 0.05 : 0) + Math.cos(a) * k, z], r: [r() * 3, r() * 3, 0] }));
    }
    b.part('root', join(...curls), wool, hide);
    b.part('root', trunk([{ z: 0.32, y: 0.76, w: 0.16, h: 0.18 }, { z: 0.46, y: 0.83, w: 0.11, h: 0.12 }, { z: 0.56, y: 0.86, w: 0.08, h: 0.09 }], 8), { c: face, v: 0.07 }, hideWeights(b, [['spine', 0.28], ['chest', 0.38], ['chest', 0.46], ['head', 0.57]]));
    // Blue raddle on the rump: somebody's mark, half washed off.
    b.part('root', join(...([[0.09, 0.93, -0.3], [0.02, 0.95, -0.22], [0.14, 0.9, -0.2]] as const).map((p) => xf(rock(r, 0.06, { detail: 0, cuts: 0, squash: [1.2, 0.5, 1] }), { p }))), { c: '#4f7fae', v: 0.1 }, hide);
    b.part('head', trunk([{ z: -0.08, y: 0.02, w: 0.06, h: 0.07 }, { z: 0, y: 0.03, w: 0.082, h: 0.09 }, { z: 0.1, y: 0, w: 0.07, h: 0.076 }, { z: 0.2, y: -0.045, w: 0.05, h: 0.052, sq: 0.35 }, { z: 0.25, y: -0.065, w: 0.042, h: 0.038, sq: 0.35 }], 8), { c: (f) => (f.z > 0.18 ? '#6a5c56' : face), v: 0.07, top: 0.2 });
    b.part('head', join(...([[0, 0.12, -0.02, 0.06], [0.05, 0.1, -0.05, 0.05], [-0.05, 0.1, -0.05, 0.05]] as const).map(([x, y, z, q]) => xf(rock(r, q, { detail: 0, cuts: 0 }), { p: [x, y, z] }))), wool);
    for (const s of [-1, 1]) {
      b.part('head', xf(rock(mulberry32(3), 0.02, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.074, 0.032, 0.08] }), { c: '#e6b95a', glow: 0.5, v: 0, line: 0 });
      b.part('head', xf(block(0.008, 0.006, 0.02), { p: [s * 0.092, 0.033, 0.082], r: [0, s * 0.2, 0] }), { c: '#15101a', line: 0, v: 0 });
      b.part(`ear${s < 0 ? 'R' : 'L'}`, xf(ear(0.07, 0.14, true).outer, { r: [-0.2, s * 0.4, -s * 1.8] }), { c: face, v: 0.06 });
    }
    b.part('jaw', trunk([{ z: 0, y: -0.04, w: 0.045, h: 0.026, sq: 0.3 }, { z: 0.17, y: -0.066, w: 0.03, h: 0.017, sq: 0.35 }], 7), { c: '#5b4e4a', v: 0.05 });
    b.part('tail0', loft([{ y: -0.13, r: 0.026 }, { y: -0.07, r: 0.055 }, { y: 0.02, r: 0.044 }], { n: 6 }), wool);
    b.sides((_s, n) => {
      const paw: Paint = { c: '#26201f', v: 0.05, top: 0.3 }, low: Paint = { c: face, v: 0.08 };
      beastLeg(b, n, false, PLAN.hind, { top: [0.1, 0.14], knee: [0.05, 0.062], hock: [0.03, 0.038], low: [0.028, 0.03], upper: { c: (f) => (f.y < -0.1 ? face : '#ece0c4'), v: 0.08 }, lower: low, paw, foot: [0.1, 0.054, 0.1], hoof: true, rise: 0.04 });
      beastLeg(b, n, true, PLAN.fore, { top: [0.09, 0.12], knee: [0.046, 0.052], hock: [0.032, 0.034], low: [0.03, 0.03], upper: { c: (f) => (f.y < -0.1 ? face : '#ece0c4'), v: 0.08 }, lower: low, paw, foot: [0.1, 0.054, 0.1], hoof: true, rise: 0.05 });
    });
  },
};
/** A dray with a milestone on it, roped down by somebody who has done this before. It says IV. */
export const stoneCart: CharacterDefinition = {
  ...still([]), height: 2.1, radius: 1.5,
  build(b) {
    const plank: Paint = { c: PAL.wood, v: 0.14, top: 0.2 }, stone: Paint = { c: (f) => (f.ny > 0.5 ? '#c9c8bb' : '#a3a297'), v: 0.1, top: 0.12 }, cut: Paint = { c: '#4b4a45', v: 0, line: 0 }, rope: Paint = { c: '#c8ab72', v: 0.1 };
    for (let i = 0; i < 5; i++) b.part('root', xf(block(0.15, 0.045, 1.35), { p: [-0.62 + i * 0.31, 0.78 + (i % 2) * 0.01, 0] }), { ...plank, c: i % 2 ? '#94693f' : '#a57a4c' });
    b.part('root', join(...[-1, 1].map((s) => xf(block(0.05, 0.16, 1.4), { p: [s * 0.8, 0.9, 0] })), xf(block(0.8, 0.14, 0.05), { p: [0, 0.9, -1.38] })), dark);
    b.part('root', join(...[-1, 1].map((s) => xf(block(0.045, 0.045, 0.95), { p: [s * 0.42, 0.72, 2.1], r: [0.05, 0, 0] })), xf(block(0.5, 0.045, 0.045), { p: [0, 0.68, 2.95] })), dark);
    // Two wheels: rim, spokes, nave.
    for (const s of [-1, 1]) {
      const n = 12, rim = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return xf(block(0.05, 0.062, 0.17), { p: [s * 0.94, 0.62 + Math.cos(a) * 0.58, 0.1 + Math.sin(a) * 0.58], r: [a, 0, 0] }); });
      b.part('root', join(...rim), iron);
      b.part('root', join(...[0, 1, 2, 3].map((i) => xf(block(0.03, 0.54, 0.035), { p: [s * 0.94, 0.62, 0.1], r: [(i / 4) * Math.PI, 0, 0] })), xf(block(0.1, 0.1, 0.1), { p: [s * 0.95, 0.62, 0.1], r: [0.78, 0, 0] })), wood);
    }
    // The stone lies on its back with its face up: whoever pushes can read it.
    b.part('root', xf(loft([{ y: -1.05, r: 0.44 }, { y: 0.55, r: 0.42 }, { y: 0.86, r: 0.3 }, { y: 0.98, r: 0.1 }], { n: 10 }), { p: [0, 1.12, -0.08], r: [Math.PI / 2 - 0.06, 0, 0], s: [1, 1, 0.62] }), stone);
    b.part('root', join(xf(block(0.03, 0.012, 0.2), { p: [-0.16, 1.41, 0.16] }), xf(block(0.026, 0.012, 0.2), { p: [0.02, 1.41, 0.16], r: [0, 0.28, 0] }), xf(block(0.026, 0.012, 0.2), { p: [0.13, 1.41, 0.16], r: [0, -0.28, 0] })), cut);
    b.part('root', join(...([[-0.5], [0.52]] as const).map(([z]) => tube([[-0.8, 0.86, z], [-0.46, 1.3, z], [0, 1.44, z], [0.46, 1.3, z], [0.8, 0.86, z]], [0.028, 0.028, 0.028, 0.028, 0.028], 5))), rope);
    b.part('root', join(...([[-0.45, -1.1, 0.13], [0.5, -1.0, 0.11], [0.42, 1.05, 0.1]] as const).map(([x, z, r], i) => xf(rock(mulberry32(31 + i), r, { detail: 0 }), { p: [x, 0.86, z] }))), stone);
  },
};

export const REALM_THINGS: Readonly<Record<string, CharacterDefinition>> = { quest_board: questBoard, tally_post: tallyPost, sheep, stone_cart: stoneCart };
