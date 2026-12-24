import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, cloth, join, loft, rock, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { toGrip, type Body, type CharacterDefinition } from '../body.ts';
import { titanAnims } from '../clips/beast.ts';
import { withPosture } from '../clips/folk.ts';
import { boglingAnims, callerAnims, gaping } from '../clips/frog.ts';
import { castGlow, fist, horn, limb } from '../parts.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';
import { oldArrow, trunk, tufts } from './beast-kit.ts';

/**
 * Lake folk. A mouth that goes all the way round, carried about by legs it does not deserve. They
 * dress in what drowned people no longer need.
 */
const SKIN = '#77805a', SKIN_DARK = '#4b5443', BELLY = '#b5aa82', WEED: Paint = { c: (f: Facet) => (f.g % 3 ? '#5b6540' : '#747f45'), v: 0.12 };

const FROG: RigSpec = {
  hipY: 0.7, hipW: 0.17, thigh: 0.31, shin: 0.3, ankle: 0.09, toe: 0.2, heel: 0.05,
  spineY: 0.78, chestY: 0.94, neckY: 1.12, neckZ: 0.12, shoulderX: 0.29, shoulderY: 1.06, upperArm: 0.3, foreArm: 0.32,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 0.74, 0.17], drive: { k: 'skirt', face: 'F', amount: 0.7 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.74, -0.16], drive: { k: 'cloth', stiff: 30, lift: 0.1, back: 0.2, min: 0, max: 1.1, flutter: 1.4 } },
    { name: 'jaw', parent: 'head', pos: [0, 1.12, 0.06], drive: { k: 'jaw' } },
    { name: 'charm', parent: 'handR', pos: [-0.29, 0.44, 0.78], drive: { k: 'hang', stiff: 26, swing: 0.6 } },
  ],
};

interface Frog { skin?: string; belly?: string; eye: string }
/** Everything that is frog. Heads are authored a size up: with these people the head is most of the point. */
function frog(b: Body, o: Frog): void {
  const top = o.skin ?? SKIN, belly = o.belly ?? BELLY, skin: Paint = { c: (f) => (f.nz > 0.35 && f.ny < 0.35 && Math.abs(f.x) < 0.2 ? belly : f.ny > 0.45 ? SKIN_DARK : top), v: 0.12, top: 0.2 }, dark: Paint = { c: SKIN_DARK, v: 0.1 }, limbs: Paint = { c: top, v: 0.12, top: 0.2 };
  b.part('hips', loft([{ y: -0.15, rx: 0.14, rz: 0.13 }, { y: 0, rx: 0.21, rz: 0.18 }, { y: 0.12, rx: 0.2, rz: 0.18 }], { n: 9 }), limbs);
  // Pot belly under a narrow, hollow chest: well fed only recently.
  b.part('spine', loft([{ y: -0.08, rx: 0.2, rz: 0.19, z: 0.03 }, { y: 0.05, rx: 0.225, rz: 0.22, z: 0.06 }, { y: 0.18, rx: 0.2, rz: 0.18, z: 0.03 }], { n: 10 }), skin);
  b.part('chest', loft([{ y: -0.04, rx: 0.2, rz: 0.175, z: 0.02 }, { y: 0.1, rx: 0.22, rz: 0.17, z: 0.01 }, { y: 0.2, rx: 0.16, rz: 0.14, z: 0.04 }], { n: 9 }), skin);
  b.part('chest', join(...[0, 1, 2, 3].map((i) => xf(rock(mulberry32(i + 2), 0.032 + (i % 2) * 0.012, { detail: 0, cuts: 0 }), { p: [[-0.1, 0.09, -0.15, 0.13][i]!, [0.14, 0.16, 0.02, 0.03][i]!, -0.15] }))), dark);

  // Skull: flat, wide, split by a grin that would look better further away.
  const head = 1.1;
  b.part('head', xf(trunk([{ z: -0.17, y: 0.05, w: 0.14, h: 0.08 }, { z: -0.04, y: 0.075, w: 0.235, h: 0.1 }, { z: 0.1, y: 0.07, w: 0.25, h: 0.09 }, { z: 0.21, y: 0.05, w: 0.18, h: 0.06 }, { z: 0.27, y: 0.04, w: 0.08, h: 0.035 }], 10), { s: head }), limbs);
  b.part('jaw', xf(trunk([{ z: -0.18, y: -0.015, w: 0.13, h: 0.07 }, { z: -0.04, y: -0.035, w: 0.225, h: 0.075 }, { z: 0.1, y: -0.03, w: 0.24, h: 0.06 }, { z: 0.2, y: -0.015, w: 0.16, h: 0.04 }, { z: 0.26, y: -0.005, w: 0.07, h: 0.024 }], 10), { s: head, p: [0, 0, 0.055] }), { c: (f) => (f.ny > 0.6 ? '#7d3b44' : belly), v: 0.1 });
  b.part('head', xf(block(0.36, 0.02, 0.3), { p: [0, 0.0, 0.1] }), { c: '#5e2a35', v: 0.04, line: 0 });
  // Needles, not one of them straight.
  const r = mulberry32(17), teeth = (bone: 'head' | 'jaw', up: number, n: number): void => b.part(bone, join(...Array.from({ length: n }, (_, i) => { const a = -1.25 + (i / (n - 1)) * 2.5, x = Math.sin(a) * 0.225, z = 0.075 + Math.cos(a) * 0.17, h = (0.05 + r() * 0.045) * up; return horn([[x, 0, z + 0.03], [x * 1.03, h * 0.5, z + 0.04], [x * 0.98 + (r() - 0.5) * 0.02, h, z + 0.03]], 0.012, 4); })), { c: PAL.boneShade, v: 0.08, line: 0.5 });
  teeth('head', -1, 9); b.part('jaw', xf(join(...[-0.17, -0.09, 0.05, 0.14].map((x, i) => horn([[x, 0.02, 0.2 - Math.abs(x) * 0.4], [x, 0.07, 0.22 - Math.abs(x) * 0.4], [x * 1.05, 0.1 + (i % 2) * 0.03, 0.21 - Math.abs(x) * 0.4]], 0.014, 4))), { p: [0, 0, 0.055] }), { c: PAL.boneShade, v: 0.08, line: 0.5 });
  for (const s of [-1, 1]) {
    // Eyes on stalks of lid, looking in slightly different directions.
    b.part('head', xf(rock(mulberry32(5), 0.088, { detail: 1, cuts: 0, rough: 0.03, squash: [1, 1, 0.95] }), { p: [s * 0.155, 0.185, 0.05] }), limbs);
    b.part('head', xf(rock(mulberry32(6), 0.068, { detail: 1, cuts: 0, rough: 0.0 }), { p: [s * 0.172, 0.2, 0.085] }), { c: o.eye, glow: 0.7, v: 0, line: 0 });
    b.part('head', xf(block(0.078, 0.02, 0.02), { p: [s * 0.182, 0.202 + s * 0.006, 0.148], r: [0, s * 0.4, s * 0.1] }), { c: '#191418', v: 0, line: 0 });
    b.part('head', xf(block(0.13, 0.03, 0.12, { bev: 0.01, tx: 0.75 }), { p: [s * 0.158, 0.262, 0.06], r: [0.3, s * 0.2, s * 0.28] }), dark);
  }
  b.part('head', join(...[-1, 1].map((s) => xf(block(0.018, 0.012, 0.012), { p: [s * 0.04, 0.105, 0.265] }))), { c: '#191418', line: 0, v: 0 });

  b.sides((s, n) => {
    b.part(`arm${n}`, limb(0.3, 0.07, 0.05), limbs); b.part(`fore${n}`, limb(0.32, 0.055, 0.062, { at: 0.75, bulge: 0.14 }), limbs);
    fist(b, s, n, 0.115, { c: '#7b7858', v: 0.08 });
    b.part(`leg${n}`, limb(0.31, 0.13, 0.075, { bulge: 0.16, zs: 1.25 }), limbs); b.part(`shin${n}`, limb(0.3, 0.078, 0.048, { bulge: 0.2, at: 0.25 }), limbs);
    // Webbed feet: three long toes with skin between.
    b.part(`foot${n}`, loft([{ y: -0.09, rx: 0.05, rz: 0.08, z: 0.0 }, { y: 0.0, r: 0.052 }, { y: 0.04, r: 0.045 }], { n: 6 }), limbs);
    b.part(`foot${n}`, { p: [0, -0.055, 0, -0.15, -0.075, 0.24, 0, -0.075, 0.29, 0.15, -0.075, 0.24, 0, -0.09, 0, -0.15, -0.09, 0.24, 0, -0.09, 0.29, 0.15, -0.09, 0.24], f: [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 0, 5, 1, 0, 4, 5, 0, 3, 7, 0, 7, 4], g: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5] }, { c: '#7d7a55', v: 0.1 });
    b.part(`foot${n}`, join(...[-0.15, 0, 0.15].map((x) => tube([[x * 0.2, -0.05, 0.03], [x * 0.7, -0.06, 0.16], [x, -0.075, 0.26 + (x === 0 ? 0.05 : 0)]], [0.03, 0.026, 0.014], 5))), limbs);
  });
}

/** Waterweed and netting: what passes for clothes. */
function rags(b: Body): void {
  b.part('skirtF', cloth({ w0: 0.26, w1: 0.2, len: 0.24, cols: 5, rows: 3, thick: 0.018, curl: 0.05, hem: (u) => 0.09 * Math.sin(u * 11) }), { ...WEED, fade: [-0.3, 0, 0.65] });
  b.part('skirtB', xf(cloth({ w0: 0.3, w1: 0.26, len: 0.32, cols: 5, rows: 3, thick: 0.018, curl: 0.06, hem: (u) => 0.12 * Math.sin(u * 9 + 1) }), { r: [0, Math.PI, 0] }), { ...WEED, fade: [-0.36, 0, 0.65] });
  b.part('hips', join(...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i * 0.9; return tube([[Math.sin(a) * 0.215, 0.07, Math.cos(a) * 0.19], [Math.sin(a + 0.45) * 0.222, 0.05, Math.cos(a + 0.45) * 0.198], [Math.sin(a + 0.9) * 0.215, 0.07, Math.cos(a + 0.9) * 0.19]], [0.014, 0.017, 0.014], 4); })), { c: '#8b7d59', v: 0.1, line: 0.6 });
}
const FROG_LOOK = { rim: '#d6e6cf', rimStrength: 0.75, headScale: 1.12 };

export const bogling: CharacterDefinition = {
  ...FROG_LOOK, rig: FROG, anim: boglingAnims(FROG), height: 1.5, muzzle: { bone: 'handR', at: [0, 0, 0.5] }, glows: [],
  build(b) {
    frog(b, { eye: '#e3a23c' }); rags(b);
    // Fishing net over one shoulder with a cork float and somebody's shoe buckle still in it.
    const net: Poly[] = [];
    for (let i = 0; i < 5; i++) { const t = i / 4; net.push(tube([[-0.2 + t * 0.12, 0.2, 0.1 - t * 0.02], [0.0 + t * 0.14, 0.08 - t * 0.05, 0.2 + t * 0.03], [0.16 + t * 0.06, -0.1 - t * 0.03, 0.18 - t * 0.04]], [0.007, 0.009, 0.007], 3)); }
    for (let i = 0; i < 4; i++) { const t = i / 3; net.push(tube([[-0.18 + t * 0.32, 0.19 - t * 0.26, 0.13 + Math.sin(t * 3) * 0.07], [-0.06 + t * 0.28, 0.14 - t * 0.28, 0.15 + Math.sin(t * 3) * 0.08]], [0.007, 0.007], 3)); }
    b.part('chest', join(...net), { c: '#a3926a', v: 0.1, line: 0.5 });
    b.part('chest', xf(loft([{ y: -0.04, r: 0.035 }, { y: 0, r: 0.045 }, { y: 0.04, r: 0.035 }], { n: 6 }), { p: [0.17, -0.06, 0.2] }), { c: '#9b4038', v: 0.08 });
    // Club: the jaw of a pike as long as an arm, lashed to an oar.
    b.part('handR', toGrip(tube([[0, -0.28, 0], [0, 0.1, 0], [0.01, 0.42, 0]], [0.024, 0.027, 0.024], 5)), { c: '#6d5a45', v: 0.12 });
    b.part('handR', toGrip(tube([[0.02, 0.2, 0], [0.05, 0.42, 0], [0.02, 0.64, 0], [-0.07, 0.78, 0]], [0.03, 0.04, 0.034, 0.012], 5, 0.6)), { c: PAL.bone, v: 0.08, top: 0.2 });
    b.part('handR', toGrip(join(...[0.3, 0.4, 0.5, 0.6, 0.69].map((y, i) => horn([[0.03 - i * 0.012, y, 0], [-0.04 - i * 0.012, y + 0.02, 0], [-0.1 - i * 0.012, y + 0.07, 0]], 0.022, 4)))), { c: PAL.cream, v: 0.05 });
    b.part('handR', toGrip(join(...[0.21, 0.26, 0.31].map((y) => loft([{ y: y - 0.014, r: 0.045 }, { y: y + 0.014, r: 0.045 }], { n: 6 })))), WEED);
  },
};

/** Spiral shell, mouth down. */
const shell = (k: number): Poly => join(...[[0, 0, 1], [0.32, 0.42, 0.68], [0.5, 0.78, 0.42], [0.56, 1.02, 0.22]].map(([x, y, r]) => xf(rock(mulberry32(3), 1, { detail: 1, cuts: 0, rough: 0.04, squash: [r! * 0.62, r! * 0.52, r! * 0.6] }), { p: [x! * k, y! * k, 0], s: k })));

export const boglingCaller: CharacterDefinition = {
  ...FROG_LOOK, rig: FROG, anim: callerAnims(FROG), height: 1.62, rim: '#bfe6f0', rimStrength: 0.95,
  muzzle: { bone: 'handR', at: [0, 0, 0.8] }, castMuzzle: { bone: 'handR', at: [0, 0.02, 0.98] }, glows: ['glowL'], castTint: '#79bcc0',
  build(b) {
    frog(b, { skin: '#5f7a7d', belly: '#a9ae9a', eye: '#8fe0dc' }); rags(b);
    // The shell of something that was bigger than she is, worn as a hump.
    b.part('chest', xf(shell(0.36), { p: [-0.02, 0.1, -0.24], r: [-0.5, 0.5, 0.1] }), { c: (f) => (f.g % 4 === 0 ? '#8f7d6e' : f.ny > 0.3 ? '#c4b394' : '#a0907a'), v: 0.12, top: 0.22 });
    b.part('chest', join(tube([[-0.16, 0.2, 0.08], [0, 0.04, 0.2], [0.16, 0.2, 0.08]], [0.02, 0.022, 0.02], 5), tube([[-0.17, 0.0, 0.1], [0, -0.1, 0.18], [0.17, 0.0, 0.1]], [0.018, 0.02, 0.018], 5)), WEED);
    // Hair of weed, crown of razor shells.
    b.part('head', tufts([[[0.06, 0.18, -0.12], [0.12, -0.1, -0.3], 0.045], [[-0.06, 0.18, -0.12], [-0.14, -0.12, -0.28], 0.045], [[0, 0.18, -0.14], [0.0, -0.16, -0.34], 0.05], [[0.17, 0.14, -0.06], [0.27, -0.06, -0.12], 0.035], [[-0.17, 0.14, -0.06], [-0.27, -0.08, -0.12], 0.035]]), WEED);
    b.part('head', join(...[-2, -1, 0, 1, 2].map((i) => xf(loft([{ y: 0, rx: 0.03, rz: 0.012 }, { y: 0.1, rx: 0.034, rz: 0.012 }, { y: 0.2 - Math.abs(i) * 0.03, r: 0.004 }], { n: 5 }), { p: [i * 0.062, 0.17, -0.02], r: [-0.25, 0, -i * 0.24] }))), { c: '#7f97a0', v: 0.12, top: 0.26 });
    // Driftwood: forked, bleached, strung with shells, and a drowned light caught in the fork.
    const wood: Paint = { c: '#9d8f7c', v: 0.12, top: 0.18 };
    b.part('handR', toGrip(join(tube([[0.01, -0.6, 0], [-0.02, -0.2, 0.01], [0.02, 0.2, -0.01], [-0.01, 0.55, 0], [0.02, 0.72, 0]], [0.018, 0.026, 0.024, 0.03, 0.034], 6), tube([[0.02, 0.7, 0], [0.12, 0.84, 0.01], [0.12, 1.02, 0], [0.04, 1.14, -0.02]], [0.03, 0.024, 0.018, 0.004], 5), tube([[0.02, 0.7, 0], [-0.1, 0.82, -0.01], [-0.13, 0.98, 0.02], [-0.07, 1.08, 0.03]], [0.028, 0.022, 0.014, 0.004], 5))), wood);
    b.part('handR', toGrip(xf(rock(mulberry32(8), 0.066, { detail: 1, cuts: 0, rough: 0.05 }), { p: [0, 0.94, 0] })), { c: '#9fe9e4', glow: 0.85, v: 0, line: 0.4 });
    b.part('charm', join(...[[0.0, 0], [0.035, 0.03], [-0.03, -0.03]].map(([x, z], i) => tube([[x!, 0, z!], [x! * 1.2, -0.12 - i * 0.04, z!]], [0.005, 0.005], 3))), { c: '#a3926a', line: 0.4 });
    b.part('charm', join(...[[0.0, -0.14, 0], [0.042, -0.19, 0.03], [-0.036, -0.23, -0.03]].map((p, i) => xf(shell(0.055 + i * 0.008), { p: p as unknown as V3, r: [Math.PI, i, 0] }))), { c: '#d6c4a2', v: 0.12, top: 0.2 });
    b.sides((_s, n) => castGlow(b, `glow${n}`, 0.09));
  },
};

const WALLOW: RigSpec = {
  hipY: 0.62, hipW: 0.3, thigh: 0.28, shin: 0.24, ankle: 0.12, toe: 0.24, heel: 0.08,
  spineY: 0.72, chestY: 0.96, neckY: 1.26, neckZ: 0.3, shoulderX: 0.54, shoulderY: 1.12, upperArm: 0.42, foreArm: 0.44,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.24, 0.3], drive: { k: 'jaw' } },
    // Swells while he draws breath for the wave: see castGlow for how the view scales it.
    { name: 'sac', parent: 'chest', pos: [0, 1.06, 0.4], drive: { k: 'glow' } },
    ...[[-0.2, 1.5, -0.1], [0.12, 1.56, -0.2], [0.28, 1.42, -0.02]].map((p, i): ExtraBone => ({ name: `reed${i}`, parent: 'chest', pos: p as unknown as V3, drive: { k: 'cloth', stiff: 18, lift: 0.05, back: 0, min: -0.5, max: 0.6, flutter: 1.6 } })),
    { name: 'chain', parent: 'chest', pos: [-0.46, 1.1, 0.14], drive: { k: 'cloth', stiff: 24, lift: 0.05, back: 0.02, min: -0.3, max: 0.7, wag: 0.1 } },
  ],
};
export const mudwallow: CharacterDefinition = {
  rig: WALLOW, anim: gaping(titanAnims(WALLOW, { sp: 0.42, ch: 0.12, hd: -0.44, quad: { x: 0.6, y: 0.16, z: 0.62 } }), 0.4), height: 1.7, rim: '#cfe0c4', rimStrength: 0.8,
  muzzle: { bone: 'head', at: [0, 0, 0.42] }, castMuzzle: { bone: 'head', at: [0, 0, 0.5] }, glows: ['sac'], castTint: '#79bcc0',
  build(b) {
    const hide: Paint = { c: (f) => (f.ny > 0.45 ? '#525a48' : f.nz > 0.4 && f.ny < 0.3 && Math.abs(f.x) < 0.36 ? '#a39773' : '#717a58'), v: 0.13, top: 0.22 }, dark: Paint = { c: '#474f41', v: 0.12 }, r = mulberry32(31);
    // One enormous slack bag, and on top of it, as an afterthought, shoulders.
    b.part('hips', loft([{ y: -0.22, rx: 0.26, rz: 0.26 }, { y: -0.02, rx: 0.46, rz: 0.42, z: 0.04 }, { y: 0.18, rx: 0.5, rz: 0.46, z: 0.06 }], { n: 11 }), hide);
    b.part('spine', loft([{ y: -0.16, rx: 0.5, rz: 0.47, z: 0.07 }, { y: 0.08, rx: 0.56, rz: 0.54, z: 0.1 }, { y: 0.3, rx: 0.52, rz: 0.47, z: 0.05 }], { n: 12 }), hide);
    b.part('chest', loft([{ y: -0.1, rx: 0.52, rz: 0.47, z: 0.05 }, { y: 0.12, rx: 0.52, rz: 0.42, z: 0.03 }, { y: 0.32, rx: 0.4, rz: 0.33, z: 0.04 }, { y: 0.44, rx: 0.2, rz: 0.2, z: 0.05 }], { n: 12 }), hide);
    // What he drank with the water: something square is pushing at the skin from inside.
    b.part('spine', xf(block(0.24, 0.2, 0.12, { bev: 0.04, n: 8 }), { p: [0.24, 0.02, 0.54], r: [0.1, 0.4, 0.3] }), { c: '#94896a', v: 0.08 });
    b.part('chest', join(...Array.from({ length: 13 }, (_, i) => { const a = 1.7 + (i / 12) * 2.9, y = 0.05 + r() * 0.36, k = 1 - (y - 0.1) * 0.85; return xf(rock(r, 0.045 + r() * 0.05, { detail: 0, cuts: 0 }), { p: [Math.sin(a) * 0.5 * k, y, Math.cos(a) * 0.41 * k] }); })), dark);
    // Garden: lily pads stuck to the back, reeds that kept growing.
    b.part('chest', join(...[[-0.26, 0.38, -0.12, 0.17], [0.16, 0.42, -0.16, 0.2], [0.34, 0.26, -0.2, 0.13], [-0.05, 0.3, -0.36, 0.16]].map(([x, y, z, k]) => xf(loft([{ y: 0, r: k! }, { y: 0.022, r: k! * 0.94 }], { n: 9 }), { p: [x!, y! + 0.03, z!], r: [-0.5 + z! * 0.6, 0, -x! * 1.3] }))), { c: (f) => (f.g % 2 ? '#5f7040' : '#6d7f48'), v: 0.1, top: 0.2 });
    b.part('chest', xf(rock(mulberry32(3), 0.06, { detail: 0, cuts: 0, squash: [1.2, 0.8, 1.2] }), { p: [0.18, 0.5, -0.14] }), { c: '#b98a92', v: 0.1 });
    for (let i = 0; i < 3; i++) {
      b.part(`reed${i}`, join(...[0, 1, 2].map((j) => tube([[j * 0.03 - 0.03, -0.12, j * 0.02], [j * 0.05 - 0.05, 0.16, 0], [j * 0.09 - 0.08, 0.36 + j * 0.05, -0.03]], [0.016, 0.014, 0.004], 4))), { c: '#6f7443', v: 0.12, line: 0.7 });
      b.part(`reed${i}`, loft([{ y: 0.24, r: 0.012 }, { y: 0.28, r: 0.034 }, { y: 0.42, r: 0.034 }, { y: 0.47, r: 0.006 }], { n: 6 }), { c: '#5d3f2e', v: 0.1 });
    }
    // Head: the widest thing on him that opens.
    b.part('head', trunk([{ z: -0.24, y: 0.06, w: 0.24, h: 0.15 }, { z: -0.04, y: 0.1, w: 0.42, h: 0.17 }, { z: 0.16, y: 0.09, w: 0.44, h: 0.15 }, { z: 0.32, y: 0.06, w: 0.32, h: 0.1 }, { z: 0.4, y: 0.04, w: 0.14, h: 0.06 }], 11), hide);
    b.part('head', xf(block(0.64, 0.04, 0.46), { p: [0, -0.04, 0.12] }), { c: '#4f2430', line: 0, v: 0.05 });
    b.part('jaw', trunk([{ z: -0.2, y: -0.03, w: 0.24, h: 0.12 }, { z: 0.0, y: -0.06, w: 0.42, h: 0.13 }, { z: 0.16, y: -0.05, w: 0.43, h: 0.1 }, { z: 0.3, y: -0.02, w: 0.3, h: 0.07 }, { z: 0.38, y: 0.0, w: 0.13, h: 0.04 }], 11), { c: (f) => (f.ny > 0.6 ? '#74343e' : '#94896a'), v: 0.1 });
    b.part('head', join(...Array.from({ length: 11 }, (_, i) => { const a = -1.3 + (i / 10) * 2.6, x = Math.sin(a) * 0.39, z = 0.12 + Math.cos(a) * 0.25, h = 0.08 + r() * 0.08; return horn([[x, 0.0, z], [x * 1.02, -h * 0.5, z + 0.02], [x, -h, z]], 0.024, 4); })), { c: PAL.boneShade, v: 0.1 });
    b.part('jaw', join(...[-1, 1].map((s) => horn([[s * 0.26, 0.02, 0.22], [s * 0.3, 0.08, 0.26], [s * 0.28, 0.16, 0.25]], 0.05, 5))), { c: PAL.bone, v: 0.08, top: 0.2 });
    for (const s of [-1, 1]) {
      b.part('head', xf(rock(mulberry32(5), 0.15, { detail: 1, cuts: 0, rough: 0.05 }), { p: [s * 0.27, 0.25, 0.02] }), hide);
      b.part('head', xf(rock(mulberry32(6), 0.095, { detail: 1, cuts: 0, rough: 0 }), { p: [s * 0.3, 0.27, 0.1] }), { c: '#d9b04a', glow: 0.7, v: 0, line: 0 });
      b.part('head', xf(block(0.11, 0.024, 0.02), { p: [s * 0.313, 0.272, 0.19], r: [0, s * 0.35, 0] }), { c: '#191418', v: 0, line: 0 });
      // Lids at half mast. He has eaten; he can eat again.
      b.part('head', xf(block(0.24, 0.06, 0.2, { bev: 0.02, tx: 0.7 }), { p: [s * 0.28, 0.345, 0.09], r: [0.45, s * 0.2, s * 0.12] }), dark);
    }
    b.part('sac', xf(rock(mulberry32(9), 0.36, { detail: 1, cuts: 0, rough: 0.03, squash: [1.15, 0.85, 0.9] }), { p: [0, 0.02, 0.1] }), { c: (f) => (f.g % 6 === 0 ? '#a97f6c' : '#c2a986'), v: 0.06, top: 0.16 });
    // The ferry's anchor. The ferry is still somewhere about him too.
    b.part('chain', join(...[0, 1, 2, 3].map((i) => xf(tube([[-0.035, 0, 0], [0, 0.055, 0], [0.035, 0, 0], [0, -0.055, 0], [-0.035, 0, 0]], [0.014, 0.014, 0.014, 0.014, 0.014], 4), { p: [0, -0.04 - i * 0.09, 0], r: [0, i * 1.57, 0] })), tube([[0, -0.4, 0], [0, -0.78, 0]], [0.034, 0.03], 6), tube([[-0.22, -0.6, 0], [-0.13, -0.76, 0], [0, -0.82, 0], [0.13, -0.76, 0], [0.22, -0.6, 0]], [0.006, 0.036, 0.04, 0.036, 0.006], 5), tube([[-0.11, -0.45, 0], [0.11, -0.45, 0]], [0.022, 0.022], 5)), { c: '#6d5148', v: 0.16, top: 0.24 });
    b.sides((s, n) => {
      b.part(`pad${n}`, xf(rock(mulberry32(s + 9), 0.24, { detail: 1, cuts: 0, rough: 0.1, squash: [1, 0.95, 1.05] }), { p: [s * 0.03, -0.02, 0] }), hide);
      b.part(`arm${n}`, limb(0.42, 0.19, 0.13, { n: 8 }), hide); b.part(`fore${n}`, limb(0.44, 0.14, 0.17, { at: 0.7, bulge: 0.12, n: 8 }), hide);
      fist(b, s, n, 0.3, { c: '#6f6c50', v: 0.1 });
      for (const x of [-0.11, 0, 0.11]) b.part(`hand${n}`, horn([[x, -0.1, 0.12], [x * 1.2, -0.13, 0.22], [x * 1.3, -0.16, 0.3]], 0.045, 5), { c: '#7d7a55', v: 0.1 });
      b.part(`leg${n}`, limb(0.28, 0.24, 0.15, { n: 8, bulge: 0.1, zs: 1.2 }), hide); b.part(`shin${n}`, limb(0.24, 0.15, 0.12, { n: 7 }), hide);
      b.part(`foot${n}`, loft([{ y: -0.12, rx: 0.2, rz: 0.24, z: 0.1, sq: 0.3 }, { y: -0.04, rx: 0.17, rz: 0.18, z: 0.05 }, { y: 0.05, r: 0.13 }], { n: 8 }), hide);
      b.part(`foot${n}`, join(...[-0.13, 0, 0.13].map((x) => tube([[x * 0.6, -0.06, 0.16], [x * 1.2, -0.07, 0.32], [x * 1.5, -0.1, 0.42]], [0.06, 0.05, 0.02], 5))), { c: '#7d7a55', v: 0.1 });
    });
    for (const [q, d] of [[[-0.3, 0.3, -0.25], [-0.45, 0.7, -0.5]], [[0.44, 0.1, 0.1], [0.85, 0.4, 0.2]]] as const) { const o = oldArrow(q, d, 0.26); b.part('chest', o.shaft, { c: PAL.woodDark }); b.part('chest', o.feathers, { c: '#857868', v: 0.1 }); }
  },
};

/** A lad's boots, greased. They come up to where his knees would like to be. */
function boots(b: Body, both: boolean): void {
  const hide: Paint = { c: (f) => (f.ny > 0.6 ? '#7c5b3f' : '#5f4430'), v: 0.08, top: 0.12 };
  b.sides((s, n) => {
    if (!both && s > 0) return;
    b.part(`shin${n}`, join(loft([{ y: -0.31, rx: 0.075, rz: 0.085 }, { y: -0.16, rx: 0.08, rz: 0.085 }, { y: -0.03, rx: 0.1, rz: 0.105 }], { n: 7 }), loft([{ y: -0.05, rx: 0.108, rz: 0.113 }, { y: -0.01, rx: 0.108, rz: 0.113 }], { n: 7 })), hide);
    b.part(`foot${n}`, join(xf(loft([{ y: -0.13, rx: 0.07, rz: 0.08 }, { y: 0.02, rx: 0.085, rz: 0.075 }, { y: 0.17, rx: 0.06, rz: 0.05 }], { n: 7 }), { p: [0, -0.03, 0.07], r: [Math.PI / 2, 0, 0] }), xf(block(0.16, 0.035, 0.34, { bev: 0.012 }), { p: [0, -0.085, 0.08] })), hide);
  });
}
/** Hemp and cork: a net that has seen a good deal of use, drawn over whatever is in it. */
function netOver(b: Body, bone: 'spine' | 'handR', r: number, up: number, n: number, rows: number): void {
  const at = (i: number, k: number): V3 => { const a = (i / n) * Math.PI * 2 + (k % 2) * (Math.PI / n), t = k / rows, w = r * Math.sin(Math.PI * (0.28 + 0.66 * t)); return [Math.sin(a) * w, up * (1 - t) - 0.08, Math.cos(a) * w + 0.05]; };
  const cords: Poly[] = [];
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { cords.push(tube([at(i, k), at(i, k + 1)], [0.011, 0.011], 3)); cords.push(tube([at(i, k), at((i + (k % 2 ? 1 : n - 1)) % n, k + 1)], [0.011, 0.011], 3)); }
  b.part(bone, join(...cords), { c: '#a3926a', v: 0.1, line: 0.4 });
  b.part(bone, join(...[0, 2, 5].map((i) => xf(loft([{ y: -0.05, r: 0.04 }, { y: 0, r: 0.055 }, { y: 0.05, r: 0.04 }], { n: 6 }), { p: at(i % n, rows - 1), r: [0.4, i, 0.9] }))), { c: '#9b4038', v: 0.08 });
}
const SMALL: Frog = { skin: '#869066', belly: '#c4b98f', eye: '#e9b45a' };

/** Small, and not enjoying itself. What it has in its arms it had before the net had it. */
export const boglingNetted: CharacterDefinition = {
  ...bogling, height: 1.2,
  anim: { ...withPosture(FROG, boglingAnims(FROG), { hipY: -0.24, spRx: 0.42, chRx: 0.16, hdRx: 0.05, rx: -0.9, ry: 0.5, rh: 0.9, lx: -0.9, ly: -0.5, lh: 0.9 }), idle: { breath: 1.7, rate: 3.2, sway: 0.2 } },
  build(b) {
    frog(b, SMALL);
    b.part('chest', xf(join(loft([{ y: -0.2, rx: 0.07, rz: 0.075 }, { y: 0.14, rx: 0.1, rz: 0.1 }], { n: 7 }), xf(loft([{ y: -0.05, rx: 0.07, rz: 0.075 }, { y: 0.2, rx: 0.06, rz: 0.05 }], { n: 7 }), { p: [0, -0.2, 0.04], r: [Math.PI / 2, 0, 0] })), { p: [0.03, -0.06, 0.3], r: [0.25, 0.5, 0.3] }), { c: (f) => (f.ny > 0.6 ? '#7c5b3f' : '#5f4430'), v: 0.08, top: 0.12 });
    netOver(b, 'spine', 0.52, 0.72, 9, 5);
  },
};
/** The same one, later, on the dock. He mends nets. They are not better for it. */
export const boglingBoots: CharacterDefinition = {
  ...bogling, height: 1.45, anim: { ...boglingAnims(FROG), idle: { breath: 0.8, rate: 1.4, sway: 1.2 } },
  build(b) {
    frog(b, SMALL); boots(b, true);
    // Somebody's scarf, and a piece of net with a hole in it.
    b.part('chest', tube([[-0.17, 0.2, 0.03], [0, 0.17, 0.17], [0.17, 0.2, 0.03], [0, 0.24, -0.13], [-0.17, 0.2, 0.03]], [0.04, 0.045, 0.04, 0.04, 0.04], 5), { c: '#8a4a3c', v: 0.1 });
    netOver(b, 'handR', 0.2, 0.1, 6, 3);
  },
};
