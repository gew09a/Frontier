import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../../materials/palette.ts';
import { blade, block, cloth, clothRow, fin, isBladeEdge, join, loft, rock, tube, warp, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import { toGrip, type Body, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { greatswordAnims } from '../../clips/greatsword.ts';
import { staffAnims } from '../../clips/staff.ts';
import { castGlow, horn, limb } from '../../parts.ts';
import type { RigSpec } from '../../rig.ts';
import { CLAW, DARK_HORN, HORN, type Coat } from './build.ts';
import { dragonHead, type HeadLook } from './head.ts';

/**
 * Wyrmkin: what a wyrm raises from people who have served it long enough. They walk upright, on
 * their toes, bent forward against the weight of the tail, and they remember how to hold things.
 */
const kinRig = (k: number, wings: boolean): RigSpec => ({
  hipY: 1.06 * k, hipW: 0.17 * k, thigh: 0.42 * k, shin: 0.4 * k, ankle: 0.27 * k, toe: 0.2 * k, heel: 0.02 * k,
  spineY: 1.18 * k, chestY: 1.38 * k, neckY: 1.78 * k, neckZ: 0.16 * k, shoulderX: 0.4 * k, shoulderY: 1.66 * k, upperArm: 0.36 * k, foreArm: 0.35 * k,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.755 * k, 0.21 * k], drive: { k: 'jaw' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 1.1 * k, 0.17 * k], drive: { k: 'skirt', face: 'F', amount: 0.75 } }, { name: 'skirtB', parent: 'hips', pos: [0, 1.1 * k, -0.17 * k], drive: { k: 'skirt', face: 'B', amount: 0.6 } },
    // The tail is drawn hanging and carried back: three links, each a little higher than the last wanted.
    { name: 'tl0', parent: 'hips', pos: [0, 1.06 * k, -0.12 * k], drive: { k: 'cloth', stiff: 60, lift: 0.05, back: 0.82, min: 0.5, max: 1.35, flutter: 0.3, wag: 0.07 } },
    { name: 'tl1', parent: 'tl0', pos: [0, 0.66 * k, -0.12 * k], drive: { k: 'cloth', stiff: 40, lift: 0.0, back: 0.28, min: -0.2, max: 0.7, flutter: 0.4, wag: 0.12 } },
    { name: 'tl2', parent: 'tl1', pos: [0, 0.26 * k, -0.12 * k], drive: { k: 'cloth', stiff: 28, lift: 0.0, back: 0.34, min: -0.2, max: 0.9, flutter: 0.6, wag: 0.16 } },
    ...(wings ? ([-1, 1] as const).map((s) => ({ name: s < 0 ? 'wingR' : 'wingL', parent: 'chest', pos: [s * 0.16 * k, 1.72 * k, -0.16 * k] as const, drive: { k: 'cloth', stiff: 34, lift: 0.05, back: 0.34, min: 0.1, max: 1.1, side: s * 0.16, flutter: 0.8 } as const })) : []),
    { name: 'gem', parent: 'handR', pos: [-0.4 * k, 0.95 * k, 1.05], drive: { k: 'float', bob: 0.015, rate: 2, spin: 1.1 } }, { name: 'glowS', parent: 'handR', pos: [-0.4 * k, 0.95 * k, 1.05], drive: { k: 'glow' } },
  ],
});

function kinBody(b: Body, k: number, c: Coat, head: Partial<HeadLook> & Pick<HeadLook, 'horns' | 'horn'>, broad: number): void {
  const limbs: Paint = { c: (f) => (f.nz < -0.35 || f.ny > 0.6 ? c.back : c.flank), v: 0.09, top: 0.18 }, hide: Paint = { c: (f) => (f.nz > 0.55 ? c.belly : f.nz < -0.35 || f.ny > 0.6 ? c.back : c.flank), v: 0.09, top: 0.18 }, low: Paint = { c: c.shade, v: 0.09 }, W = broad;
  // Hips and tail root in one, a waist, and a chest leaning over it.
  b.part('hips', xf(loft([{ y: -0.2, rx: 0.17 * W, rz: 0.17 }, { y: -0.02, rx: 0.25 * W, rz: 0.22, z: -0.03 }, { y: 0.14, rx: 0.22 * W, rz: 0.19 }], { n: 9 }), { s: k }), hide);
  b.part('spine', xf(loft([{ y: -0.06, rx: 0.215 * W, rz: 0.185 }, { y: 0.1, rx: 0.22 * W, rz: 0.19, z: 0.01 }, { y: 0.24, rx: 0.27 * W, rz: 0.22, z: 0.02 }], { n: 9 }), { s: k }), hide);
  b.part('chest', xf(loft([{ y: -0.06, rx: 0.27 * W, rz: 0.22, z: 0.02 }, { y: 0.1, rx: 0.36 * W, rz: 0.28, z: 0.04, sq: 0.2 }, { y: 0.26, rx: 0.36 * W, rz: 0.27, z: 0.03, sq: 0.2 }, { y: 0.38, rx: 0.24 * W, rz: 0.21, z: 0.05 }], { n: 10 }), { s: k }), hide);
  // Belly plates.
  for (const [bone, y, rx, rz, z] of [['spine', -0.02, 0.15, 0.2, 0.02], ['spine', 0.12, 0.17, 0.215, 0.02], ['chest', 0.03, 0.2, 0.25, 0.03], ['chest', 0.17, 0.21, 0.29, 0.03]] as const) b.part(bone, xf(loft([{ y: y - 0.07, rx: rx * W * 0.96, rz: rz * 1.04, z, open: 2.2 }, { y: y + 0.07, rx: rx * W * 1.1, rz: rz * 1.12, z, open: 2.2 }].map((r) => ({ ...r, open: undefined })), { n: 5, arc: [-0.95, 0.95], thick: 0.02 }), { s: k }), { c: c.scute, v: 0.08, top: 0.1, line: 0.7 });
  // Neck: thick, forward, plated below.
  b.part('chest', xf(loft([{ y: 0.24, rx: 0.2 * W, rz: 0.2, z: 0.05, tz: -0.35 }, { y: 0.38, rx: 0.155, rz: 0.165, z: 0.13, tz: -0.5 }, { y: 0.5, rx: 0.125, rz: 0.13, z: 0.2, tz: -0.5 }], { n: 9 }), { s: k }), hide);
  dragonHead(b, { k: 0.52 * k, back: c.back, flank: c.flank, belly: c.belly, dark: '#211c22', eye: c.eye, tooth: { c: PAL.cream, v: 0.03, line: 0.5 }, wide: 1.28, hook: 0.05, ...head });
  // Blades from the nape to the tail.
  b.part('chest', xf(join(...[[0.34, -0.1, 0.17], [0.2, -0.24, 0.2], [0.02, -0.21, 0.17]].map(([y, z, h]) => fin([[0, y! + 0.08, z! + 0.04], [0, y!, z!], [0, y! - 0.08, z! + 0.02]], [[0, y! + 0.1, z! - h! * 0.4], [0, y! + 0.02, z! - h!], [0, y! - 0.07, z! - h! * 0.6]], 0.026, 0.005))), { s: k }), { c: c.ridge, v: 0.1, top: 0.2 });
  const link = (y0: number, r0: number, r1: number) => loft([{ y: -y0 - 0.02, rx: r1 * 0.92, rz: r1 }, { y: -y0 * 0.5, rx: (r0 + r1) / 2 * 1.02, rz: (r0 + r1) / 2 * 1.04 }, { y: 0.05, rx: r0, rz: r0 * 1.05 }], { n: 8 });
  b.part('tl0', xf(link(0.4, 0.17, 0.125), { s: k }), limbs); b.part('tl1', xf(link(0.4, 0.13, 0.085), { s: k }), limbs);
  b.part('tl2', xf(loft([{ y: -0.62, r: 0.004 }, { y: -0.4, r: 0.04 }, { y: 0.04, r: 0.088 }], { n: 8 }), { s: k }), limbs);
  for (const [bone, ys] of [['tl0', [-0.1, -0.3]], ['tl1', [-0.08, -0.28]], ['tl2', [-0.08, -0.26]]] as const) b.part(bone, xf(join(...ys.map((y, i) => { const h = bone === 'tl0' ? 0.13 : bone === 'tl1' ? 0.11 : 0.085, r = (bone === 'tl0' ? 0.14 : bone === 'tl1' ? 0.1 : 0.06) - i * 0.015; return fin([[0, y + 0.08, -r], [0, y, -r], [0, y - 0.08, -r]], [[0, y + 0.02, -r - h * 0.4], [0, y - 0.07, -r - h], [0, y - 0.15, -r - h * 0.3]], 0.022, 0.004); })), { s: k }), { c: c.ridge, v: 0.1, top: 0.2 });
  b.sides((s, n) => {
    b.part(`arm${n}`, xf(limb(0.36, 0.115, 0.085, { bulge: 0.16, n: 7 }), { s: k }), limbs); b.part(`fore${n}`, xf(limb(0.35, 0.09, 0.062, { bulge: 0.2, at: 0.25, n: 7 }), { s: k }), low);
    b.part(`fore${n}`, xf(horn([[0, 0.0, -0.05], [0, 0.05, -0.15], [0, 0.14, -0.22]], 0.045, 5), { s: k }), CLAW);
    // Four fingers round whatever it holds, claws first.
    b.part(`hand${n}`, xf(block(0.12, 0.13, 0.13, { bev: 0.03, n: 8 }), { s: k }), low);
    b.part(`hand${n}`, xf(join(...[-0.045, 0, 0.045].map((z) => tube([[-s * 0.02, -0.05, z], [s * 0.05, -0.1, z], [s * 0.02, -0.14, z * 1.1]], [0.028, 0.026, 0.02], 5))), { s: k }), low);
    b.part(`hand${n}`, xf(join(...[-0.045, 0, 0.045].map((z) => horn([[s * 0.025, -0.135, z * 1.1], [-s * 0.03, -0.165, z * 1.15], [-s * 0.09, -0.15, z * 1.15]], 0.021, 4))), { s: k }), CLAW);
    b.part(`leg${n}`, xf(loft([{ y: -0.44, rx: 0.075, rz: 0.09 }, { y: -0.34, rx: 0.1, rz: 0.12, z: 0.015 }, { y: -0.12, rx: 0.15, rz: 0.185 }, { y: 0.04, rx: 0.155, rz: 0.19 }, { y: 0.14, rx: 0.09, rz: 0.11 }], { n: 8 }), { s: k }), limbs);
    b.part(`shin${n}`, xf(loft([{ y: -0.42, rx: 0.05, rz: 0.06 }, { y: -0.3, rx: 0.058, rz: 0.07 }, { y: -0.08, rx: 0.085, rz: 0.11, z: -0.02 }, { y: 0.04, rx: 0.08, rz: 0.09 }], { n: 7 }), { s: k }), low);
    // Raised heel: shank to the ball of the foot, then three toes.
    b.part(`foot${n}`, xf(tube([[0, 0.03, -0.02], [0, -0.1, 0.03], [0, -0.205, 0.09]], [0.062, 0.056, 0.07], 7), { s: k }), low);
    b.part(`foot${n}`, xf(join(...[-0.5, 0, 0.5].map((a) => tube([[Math.sin(a) * 0.02, -0.205, 0.08], [Math.sin(a) * 0.12, -0.22, 0.08 + Math.cos(a) * 0.12], [Math.sin(a) * 0.19, -0.245, 0.08 + Math.cos(a) * 0.19]], [0.05, 0.045, 0.032], 5)), tube([[0, -0.2, 0.05], [0, -0.225, -0.05]], [0.04, 0.025], 5)), { s: k }), low);
    b.part(`foot${n}`, xf(join(...[-0.5, 0, 0.5].map((a) => horn([[Math.sin(a) * 0.18, -0.24, 0.08 + Math.cos(a) * 0.18], [Math.sin(a) * 0.245, -0.215, 0.08 + Math.cos(a) * 0.245], [Math.sin(a) * 0.3, -0.264, 0.08 + Math.cos(a) * 0.3]], 0.032, 5)), horn([[0, 0.02, -0.06], [0, 0.07, -0.13], [0, 0.14, -0.17]], 0.03, 4)), { s: k }), CLAW);
  });
}

const RUSSET: Coat = { back: '#5b3a34', flank: '#94584a', shade: '#7b4a40', belly: '#d9b688', scute: '#b98d62', ridge: '#3f2d30', skin: '#7a3a32', edge: '#c8763c', under: '#a4552f', eye: '#ffc23d' };
const iron: Paint = { c: (f) => (f.g % 5 === 0 ? '#565059' : '#6b666c'), v: 0.12, top: 0.3 }, brass: Paint = { c: PAL.brass, v: 0.1, top: 0.28 }, strap: Paint = { c: PAL.leatherDark, v: 0.1 };

const WAR = kinRig(1, false), base = greatswordAnims(WAR), forward = { spRx: 0.2, chRx: 0.12, hdRx: -0.3, hipY: -0.12 };
/** Blade as broad as a door at the tip: it is swung by something with a tail to swing it with. */
export const wyrmkin: CharacterDefinition = {
  rig: WAR, height: 2.3, radius: 0.75, rim: '#ffd0a4', rimStrength: 0.8, muzzle: { bone: 'handR', at: [0, 0, 1.3] }, glows: [],
  anim: { ...withPosture(WAR, base, forward, { spRx: 0.26, chRx: 0.12, hdRx: -0.36, hipY: -0.18 }, { stride: 1.02, bob: 0.08, sway: 1.8, lean: 0.24 }), idle: { breath: 1.5, rate: 1.5, sway: 1 }, flinch: 0.55 },
  build(b) {
    kinBody(b, 1, RUSSET, { horns: [{ path: [[0.14, 0.15, 0], [0.25, 0.3, -0.18], [0.32, 0.34, -0.46], [0.3, 0.26, -0.72]], r: 0.085 }, { path: [[0.19, 0.04, -0.06], [0.3, 0.05, -0.24], [0.34, 0.1, -0.42]], r: 0.05 }], horn: HORN }, 1.12);
    // Harness: a collar of old scale, one shoulder of iron, a tabard with a claw on it.
    b.part('chest', loft([{ y: 0.17, rx: 0.4, rz: 0.31, z: 0.03, sq: 0.2 }, { y: 0.27, rx: 0.35, rz: 0.27, z: 0.04 }, { y: 0.35, rx: 0.24, rz: 0.22, z: 0.07 }], { n: 12 }), iron);
    b.part('chest', loft([{ y: 0.145, rx: 0.41, rz: 0.32, z: 0.03, sq: 0.2 }, { y: 0.185, rx: 0.41, rz: 0.32, z: 0.03, sq: 0.2 }], { n: 12 }), brass);
    b.part('hips', loft([{ y: 0.05, rx: 0.275, rz: 0.24 }, { y: 0.16, rx: 0.27, rz: 0.235 }], { n: 10 }), strap); b.part('hips', xf(rock(mulberry32(3), 0.075, { detail: 0, cuts: 3, squash: [1.1, 1, 0.5] }), { p: [0, 0.105, 0.245] }), brass);
    const tab: Paint = { c: (f) => (clothRow(f.g, 4) >= 4 ? PAL.brassDark : PAL.crimsonDark), v: 0.12, fade: [-0.6, 0, 0.75] };
    b.part('skirtF', cloth({ w0: 0.3, w1: 0.24, len: 0.62, cols: 4, rows: 5, thick: 0.022, curl: 0.04, hem: (u) => 0.12 * (1 - Math.abs(u)) }), tab);
    b.part('skirtF', join(...[-0.06, 0, 0.06].map((x) => horn([[x, -0.2, 0.02], [x * 1.3, -0.32, 0.03], [x * 0.7, -0.44, 0.02]], 0.022, 4))), { c: PAL.brass, v: 0.05, line: 0.4 });
    b.part('hips', join(...[-1, 1].map((s) => xf(cloth({ w0: 0.24, w1: 0.28, len: 0.34, cols: 3, rows: 3, thick: 0.024, curl: 0.04 }), { p: [s * 0.25, 0.08, 0.0], r: [0, s * Math.PI / 2, s * 0.12] }))), iron);
    b.sides((s, n) => {
      const at = { p: [0.07, 0.02, 0] as V3, r: [0, 0, -0.3] as V3 };
      if (s < 0) {
        b.part(`pad${n}`, b.mir(s, xf(join(loft([{ y: -0.2, rx: 0.17, rz: 0.2, sq: 0.4 }, { y: -0.04, rx: 0.19, rz: 0.22, sq: 0.4 }, { y: 0.08, rx: 0.12, rz: 0.15 }, { y: 0.12, rx: 0.04, rz: 0.06 }], { n: 9 })), at)), iron);
        b.part(`pad${n}`, b.mir(s, xf(join(...[[0.1, 0.05, 0.1], [0.12, 0.06, 0], [0.1, 0.05, -0.1]].map(([x, y, z]) => horn([[x!, y!, z!], [x! + 0.12, y! + 0.09, z! * 1.2], [x! + 0.17, y! + 0.26, z! * 1.35]], 0.05, 5))), at)), HORN);
      } else b.part(`pad${n}`, b.mir(s, join(...[0, 1, 2].map((i) => horn([[0.05 + i * 0.03, 0.08 - i * 0.05, 0.08 - i * 0.08], [0.16 + i * 0.03, 0.16 - i * 0.03, 0.06 - i * 0.1], [0.22 + i * 0.03, 0.27 - i * 0.05, 0.02 - i * 0.12]], 0.05, 5)))), HORN);
      b.part(`fore${n}`, loft([{ y: -0.3, rx: 0.08, rz: 0.085 }, { y: -0.1, rx: 0.105, rz: 0.11 }], { n: 8 }), s < 0 ? iron : strap);
    });
    const edge: Paint = { c: (f) => (isBladeEdge(f.g) ? '#b9b2ac' : '#5f5a60'), v: 0.1, top: 0.12 };
    b.part('handR', toGrip(blade([{ y: 0.22, l: 0.05, r: 0.06, t: 0.02 }, { y: 0.45, l: 0.06, r: 0.08, t: 0.022 }, { y: 0.8, l: 0.09, r: 0.09, t: 0.022 }, { y: 1.1, l: 0.17, r: 0.08, t: 0.02 }, { y: 1.24, l: 0.21, r: 0.05, t: 0.016 }, { y: 1.3, l: 0.08, r: 0.05, t: 0.014 }, { y: 1.52, l: -0.04, r: 0.09, t: 0.004 }])), edge);
    b.part('handR', toGrip(join(loft([{ y: -0.34, r: 0.044 }, { y: -0.28, r: 0.05 }, { y: -0.26, r: 0.026 }, { y: 0.2, r: 0.028 }], { n: 7 }), xf(block(0.26, 0.05, 0.07, { bev: 0.015 }), { p: [0, 0.2, 0] }))), brass);
    b.part('handR', toGrip(join(...[-0.12, 0.13].map((x) => horn([[x, 0.2, 0], [x * 1.7, 0.27, 0], [x * 1.9, 0.4, 0]], 0.03, 4)))), HORN);
  },
};

const SEER = kinRig(0.94, true), chant = staffAnims(SEER);
/** The one who does the talking, on behalf of the one who does not. */
export const wyrmkinSeer: CharacterDefinition = {
  rig: SEER, height: 2.25, radius: 0.7, rim: '#ffb08a', rimStrength: 0.95, muzzle: { bone: 'gem', at: [0, 0, 0] }, glows: ['glowS', 'glowL'],
  anim: { ...withPosture(SEER, chant, { ...forward, spRx: 0.14, hipY: -0.1 }, { spRx: 0.18, hdRx: -0.26, hipY: -0.14 }, { stride: 1.0, bob: 0.07, sway: 1.4 }), idle: { breath: 1.2, rate: 1.4, sway: 1.1 }, flinch: 0.9 },
  build(b) {
    const k = 0.94, coat: Coat = { back: '#4b2c40', flank: '#7f4a63', shade: '#683d55', belly: '#d6b59a', scute: '#b08a78', ridge: '#c2632f', skin: '#7b2f3a', edge: '#d27a3c', under: '#a04a34', eye: '#ffe070' };
    kinBody(b, k, coat, { horns: [{ path: [[0.12, 0.17, -0.02], [0.17, 0.42, -0.14], [0.14, 0.66, -0.34], [0.04, 0.86, -0.4]], r: 0.07 }, { path: [[0.18, 0.1, -0.06], [0.33, 0.2, -0.22], [0.4, 0.34, -0.42]], r: 0.05 }], horn: DARK_HORN, crest: 0.12 }, 0.96);
    const robe: Paint = { c: (f) => (f.y < -0.62 ? PAL.brassDark : '#5a2430'), v: 0.12, top: 0.22, fade: [-0.85, 0, 0.75] };
    b.part('skirtF', xf(cloth({ w0: 0.4, w1: 0.44, len: 0.78, cols: 5, rows: 6, thick: 0.02, curl: 0.1, pleat: 0.012, hem: (u) => 0.06 * Math.sin(u * 7) }), { p: [0, 0.03, 0.02] }), robe);
    b.part('hips', join(...[-1, 1].map((s) => xf(cloth({ w0: 0.36, w1: 0.46, len: 0.7, cols: 4, rows: 5, thick: 0.02, curl: 0.06, pleat: 0.014, hem: (u) => 0.07 * Math.sin(u * 6 + s) }), { p: [s * 0.24, 0.07, -0.02], r: [0, s * 1.25, s * 0.16] }))), robe);
    b.part('hips', loft([{ y: 0.03, rx: 0.25, rz: 0.225 }, { y: 0.13, rx: 0.245, rz: 0.22 }], { n: 10 }), brass);
    // Mantle of overlapping scales, and what the wyrm let it keep of wings.
    b.part('chest', warp(loft([{ y: 0.0, rx: 0.4, rz: 0.31, z: 0.02 }, { y: 0.16, rx: 0.36, rz: 0.28, z: 0.03 }, { y: 0.32, rx: 0.23, rz: 0.21, z: 0.07 }], { n: 14 }), (x, y, z) => [x, y - (y < 0.05 ? 0.06 * (Math.round((Math.atan2(x, z) / Math.PI) * 7) % 2 ? 1 : 0) : 0), z]), { c: (f) => (f.g % 14 % 2 ? '#7b2f3a' : '#5a2430'), v: 0.1, top: 0.22 });
    b.part('chest', join(...Array.from({ length: 7 }, (_, i) => { const a = -1.2 + i * 0.4; return horn([[Math.sin(a) * 0.23, 0.2 - Math.cos(a) * 0.04, 0.05 + Math.cos(a) * 0.24], [Math.sin(a) * 0.26, 0.13 - Math.cos(a) * 0.05, 0.05 + Math.cos(a) * 0.28], [Math.sin(a) * 0.25, 0.05 - Math.cos(a) * 0.06, 0.05 + Math.cos(a) * 0.27]], 0.022, 4); })), { c: PAL.cream, v: 0.06, line: 0.6 });
    b.sides((s, n) => {
      const spars: V3[][] = [[[0, 0, 0], [0.26, 0.14, -0.05], [0.56, -0.08, -0.1], [0.68, -0.62, -0.12]], [[0.4, 0.06, -0.08], [0.42, -0.4, -0.12], [0.44, -0.9, -0.14]], [[0.2, 0.08, -0.05], [0.18, -0.4, -0.1], [0.16, -0.95, -0.12]]];
      b.part(`wing${n}`, b.mir(s, join(...spars.map((p, i) => tube(p, p.map((_, j) => (i ? 0.02 : 0.034) * (1 - (j / p.length) * 0.75)), 5)))), { c: coat.back, v: 0.08 });
      b.part(`wing${n}`, b.mir(s, warp(fin([[0, 0.02, 0.02], [0, 0.13, 0.26], [0, 0.05, 0.42], [0, -0.08, 0.56], [0, -0.6, 0.68]], [[0, -0.86, 0.02], [0, -0.92, 0.18], [0, -0.8, 0.3], [0, -0.88, 0.44], [0, -0.64, 0.66]], 0.008, 0.005), (x, y, z) => [z, y, x - 0.06 - z * 0.08])), { c: (f) => (f.y < -0.4 ? coat.edge : coat.skin), v: 0.08, line: 0.6, glow: 0.12 });
      b.part(`fore${n}`, xf(loft([{ y: -0.3, rx: 0.075, rz: 0.08 }, { y: -0.12, rx: 0.09, rz: 0.095 }], { n: 8 }), { s: k }), brass);
      castGlow(b, `glow${n}`, 0.08, [0, -0.1, 0.04]);
    });
    // Staff: a rib of something large, with an ember in the crook.
    b.part('handR', toGrip(tube([[0.02, -0.8, 0], [0.0, -0.3, 0], [0.0, 0.3, 0], [0.03, 0.75, 0], [0.0, 1.0, 0], [-0.13, 1.2, 0], [-0.13, 1.34, 0], [0.0, 1.38, 0]], [0.018, 0.028, 0.03, 0.032, 0.032, 0.03, 0.022, 0.004], 6)), HORN);
    b.part('handR', toGrip(join(...[0.5, 0.62, -0.1].map((y) => loft([{ y: y - 0.02, r: 0.04 }, { y: y + 0.02, r: 0.04 }], { n: 7 })))), brass);
    b.part('gem', rock(mulberry32(8), 0.075, { detail: 0, cuts: 2, squash: [0.8, 0.8, 1.2] }), { c: PAL.ember, glow: 0.9, v: 0, line: 0.6 });
    castGlow(b, 'glowS', 0.12);
  },
};
