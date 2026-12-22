import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, cloth, clothRow, join, loft, rock, tube, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { Body, CharacterDefinition } from '../body.ts';
import { stillAnims } from '../clips/folk.ts';
import type { RigSpec } from '../rig.ts';
import { ember, emberHot, obsidian, seam } from './ai-kit.ts';
import { crate } from './carry.ts';
import { HERO_RIG } from './warrior.ts';

/**
 * Things players use. They go through the character view so picking, highlight outline and
 * nameplates work on them for free; `height` and `radius` are what the player clicks on.
 */
const STILL: RigSpec = { ...HERO_RIG, extras: [] };
const wood: Paint = { c: PAL.wood, v: 0.1, top: 0.14 }, dark: Paint = { c: PAL.woodDark, v: 0.08 }, iron: Paint = { c: PAL.steelDark, top: 0.22 }, brass: Paint = { c: PAL.brass, top: 0.24 };
const base = { rig: STILL, anim: stillAnims(STILL), rim: '#ffe6bd', muzzle: { bone: 'root', at: [0, 0.6, 0] as V3 }, glows: [] as string[] };

export const supplyCrate: CharacterDefinition = {
  ...base, height: 0.95, radius: 0.55,
  build(b) {
    const c = crate(0.86, 0.72, 0.74);
    b.part('root', c.wood, wood); b.part('root', c.frame, dark); b.part('root', c.rope, { c: PAL.creamShade, line: 0.6 });
    b.part('root', xf(cloth({ w0: 0.46, w1: 0.42, len: 0.46, cols: 3, rows: 3, thick: 0.02, hem: (u) => 0.1 * (1 - Math.abs(u)) }), { p: [0.12, 0.76, 0.41], r: [0, 0.08, 0] }), { c: (f) => (f.y < -0.34 ? PAL.brass : PAL.teal), v: 0.06 });
    b.part('root', xf(block(0.46, 0.022, 0.6), { p: [0.12, 0.755, 0.1] }), { c: PAL.teal, v: 0.06 });
    // Grain spilling from one corner: food, not treasure.
    b.part('root', xf(rock(mulberry32(4), 0.17, { detail: 0, squash: [1.1, 0.8, 1] }), { p: [-0.26, 0.8, 0.12] }), { c: '#c9a874', v: 0.07 });
    b.part('root', xf(rock(mulberry32(6), 0.12, { detail: 0, squash: [1.4, 0.45, 1] }), { p: [-0.5, 0.05, 0.46] }), { c: '#d6b052', v: 0.12 });
  },
};

export const storehouseChest: CharacterDefinition = {
  ...base, height: 1.15, radius: 0.75,
  build(b) {
    const w = 1.3, d = 0.82;
    b.part('root', block(w + 0.2, 0.12, d + 0.2, { y0: 0, bev: 0.03 }), { c: PAL.stoneShade, v: 0.08 });
    b.part('root', xf(block(w, 0.56, d, { y0: 0.1, tx: 1.05, tz: 1.05 }), {}), { c: '#8a4f34', v: 0.07 });
    // Barrel lid, thrown half open to show the light of the stores.
    const lid = xf(loft([{ y: -w / 2 - 0.03, rx: 0.3, rz: 0.44 }, { y: w / 2 + 0.03, rx: 0.3, rz: 0.44 }], { n: 8 }), { r: [0, 0, Math.PI / 2] });
    const open = { p: [0, 0.72, -0.12] as V3, r: [-0.62, 0, 0] as V3 };
    b.part('root', xf(lid, open), { c: (f) => (Math.abs(f.nx) > 0.8 ? '#6e3d2a' : '#9a5a3a'), v: 0.07, top: 0.16 });
    for (const x of [-0.46, 0, 0.46]) b.part('root', xf(xf(loft([{ y: -0.06, rx: 0.325, rz: 0.465 }, { y: 0.06, rx: 0.325, rz: 0.465 }], { n: 8 }), { r: [0, 0, Math.PI / 2], p: [x, 0, 0] }), open), brass);
    for (const x of [-0.46, 0.46]) b.part('root', xf(block(0.12, 0.6, d + 0.09, { y0: 0.09 }), { p: [x, 0, 0] }), brass);
    b.part('root', xf(block(w * 0.94, 0.1, d * 0.86), { p: [0, 0.66, 0] }), { c: '#ffd98a', glow: 0.75, line: 0 });
    b.part('root', xf(block(0.24, 0.26, 0.08, { bev: 0.03 }), { p: [0, 0.52, 0.45] }), brass);
    b.part('root', join(...[[-0.3, 0.76, 0.12], [0.1, 0.78, 0.18], [0.38, 0.75, 0.08]].map((p, i) => xf(rock(mulberry32(i + 2), 0.13, { detail: 0 }), { p: p as unknown as V3 }))), { c: (f) => (f.x < -0.1 ? PAL.crimson : f.x < 0.25 ? '#c9a874' : PAL.teal), v: 0.08 });
  },
};

/** Enemy catapult: charred beams, a tusk for an arm, live coals in the sling. */
export const siegeEngine: CharacterDefinition = {
  ...base, rim: '#ff8a4a', height: 2.9, radius: 1.5,
  build(b) {
    const char: Paint = { c: '#54403f', v: 0.13, top: 0.18 }, bone: Paint = { c: PAL.bone, v: 0.07, top: 0.18 };
    for (const s of [-1, 1]) {
      b.part('root', xf(block(0.26, 0.34, 3.1, { bev: 0.05 }), { p: [s * 0.72, 0.66, 0] }), char);
      for (const z of [-1.05, 1.05]) {
        b.part('root', xf(loft([{ y: -0.12, r: 0.52 }, { y: -0.08, r: 0.58 }, { y: 0.08, r: 0.58 }, { y: 0.12, r: 0.52 }], { n: 9 }), { r: [0, 0, Math.PI / 2], p: [s * 1.02, 0.56, z] }), { c: (f) => (Math.abs(f.nx) > 0.7 ? '#6a4b3e' : PAL.steelDark), v: 0.1 });
        b.part('root', xf(loft([{ y: -0.1, r: 0.15 }, { y: 0.24, r: 0.07 }], { n: 6 }), { r: [0, 0, -s * Math.PI / 2], p: [s * 1.04, 0.56, z] }), iron);
      }
      b.part('root', tube([[s * 0.72, 0.7, -0.75], [s * 0.66, 2.0, -0.05], [s * 0.74, 0.7, 0.8]], [0.16, 0.14, 0.16], 5), char);
      b.part('root', tube([[s * 0.8, 0.8, 1.45], [s * 1.0, 1.1, 1.95], [s * 0.85, 1.75, 2.2]], [0.16, 0.12, 0.005], 5), bone);
    }
    b.part('root', join(...[-1.3, -0.2, 1.3].map((z) => xf(block(1.6, 0.2, 0.26, { bev: 0.04 }), { p: [0, 0.72, z] })), xf(loft([{ y: -0.85, r: 0.13 }, { y: 0.85, r: 0.13 }], { n: 7 }), { r: [0, 0, Math.PI / 2], p: [0, 1.95, -0.05] })), char);
    // Arm cocked back, basket low behind.
    b.part('root', tube([[0, 2.75, 0.85], [0, 1.98, -0.02], [0, 1.45, -1.0], [0, 1.2, -1.75]], [0.05, 0.17, 0.15, 0.12], 6), bone);
    b.part('root', xf(loft([{ y: -0.18, r: 0.16 }, { y: 0.06, r: 0.42 }, { y: 0.2, r: 0.46 }], { n: 7 }), { p: [0, 1.24, -1.85] }), iron);
    b.part('root', xf(rock(mulberry32(8), 0.4, { detail: 1, cuts: 4 }), { p: [0, 1.5, -1.85] }), { c: (f) => (f.g % 4 === 0 ? PAL.emberHot : f.g % 4 === 1 ? PAL.ember : PAL.coal), glow: (f) => (f.g % 4 < 2 ? 1 : 0), v: 0.1 });
    b.part('root', xf(rock(mulberry32(9), 0.42, { detail: 0, squash: [1.2, 1, 1] }), { p: [0, 2.6, 0.8] }), obsidian);
    b.part('root', seam([[-0.25, 2.6, 1.17], [0.0, 2.74, 1.22], [0.24, 2.56, 1.18]], 0.03), ember);
    b.part('root', xf(cloth({ w0: 0.95, w1: 0.8, len: 0.75, cols: 4, rows: 3, thick: 0.03, hem: (u) => 0.2 * Math.sin(u * 8) }), { p: [0, 0.82, 1.5], r: [-0.08, 0, 0] }), { c: PAL.crimsonDeep, v: 0.12 });
    b.part('root', join(...[-0.5, 0.5].map((x) => xf(rock(mulberry32(3), 0.24, { detail: 0 }), { p: [x * 1.9, 0.2, -1.9 + Math.abs(x)] }))), obsidian);
  },
};

const STANDARD: RigSpec = { ...HERO_RIG, extras: [{ name: 'flag', parent: 'root', pos: [0, 3.35, 0.1], drive: { k: 'cloth', stiff: 26, lift: 0, back: -0.04, min: -0.5, max: 0.5, flutter: 2.4 } }] };
export const warStandard: CharacterDefinition = {
  ...base, rig: STANDARD, anim: stillAnims(STANDARD), rim: '#ff7a4a', height: 4.1, radius: 0.6,
  build(b: Body) {
    const char: Paint = { c: '#4b3a3c', v: 0.12, top: 0.18 }, bone: Paint = { c: PAL.bone, v: 0.07, top: 0.18 };
    b.part('root', join(loft([{ y: -0.2, r: 0.1 }, { y: 3.6, r: 0.06 }], { n: 6 }), tube([[-0.72, 3.32, 0.06], [0, 3.5, 0.06], [0.72, 3.32, 0.06]], [0.04, 0.06, 0.04], 5)), char);
    b.part('root', join(...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257; return xf(rock(mulberry32(i + 5), 0.24, { detail: 0 }), { p: [Math.sin(a) * 0.3, 0.1, Math.cos(a) * 0.3] }); })), obsidian);
    b.part('root', join(tube([[0, 3.5, 0], [0.08, 3.85, 0], [0, 4.25, 0]], [0.12, 0.09, 0.004], 5), ...[-1, 1].map((s) => tube([[s * 0.08, 3.55, 0], [s * 0.5, 3.7, 0], [s * 0.62, 4.1, 0]], [0.1, 0.07, 0.004], 5))), bone);
    b.part('root', xf(rock(mulberry32(2), 0.13, { detail: 0, cuts: 0 }), { p: [0, 3.55, 0.12] }), emberHot);
    b.part('flag', cloth({ w0: 1.3, w1: 1.12, len: 2.0, cols: 6, rows: 6, thick: 0.03, pleat: 0.025, hem: (u) => 0.3 * Math.sin(u * 7 + 1) }), { c: (f) => (clothRow(f.g, 6) >= 5 ? PAL.crimsonBlack : PAL.crimsonDeep), v: 0.12, fade: [-2.2, -0.4, 0.78] });
    for (const z of [0.035, -0.05]) b.part('flag', join(xf(block(0.13, 1.05, 0.02), { p: [0, -0.88, z] }), ...[-1, 1].map((s) => xf(block(0.11, 0.62, 0.02), { p: [s * 0.2, -0.72, z], r: [0, 0, s * 0.7] }))), { c: PAL.boneShade, line: 0 });
  },
};
