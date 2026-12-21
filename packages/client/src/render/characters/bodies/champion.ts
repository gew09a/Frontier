import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { blade, block, cloth, clothRow, dome, fin, join, loft, rock, tube, warp, xf, type Poly, type V3 } from '../../materials/geo/index.ts';
import { chain, toGrip, type Body, type CharacterDefinition } from '../body.ts';
import { greatswordAnims } from '../clips/greatsword.ts';
import { belt, boot, castGlow, eyes, fist, horn, limb } from '../parts.ts';
import type { RigSpec } from '../rig.ts';
import { crown, ember, emberEdge, emberEdgeGlow, emberHot, obsidian, obsidianLight, rag, seam, warPauldron } from './ai-kit.ts';

/**
 * Two lords from one harness. Vargoth: crown of horns, tattered cape, straight greatsword.
 * The Commander: antlered bucket helm, war banner on the back, cleaver blade.
 */

const RIG: RigSpec = {
  hipY: 0.94, hipW: 0.155, thigh: 0.4, shin: 0.38, ankle: 0.14, toe: 0.18, heel: 0.08,
  spineY: 1.08, chestY: 1.26, neckY: 1.6, shoulderX: 0.37, shoulderY: 1.52, upperArm: 0.33, foreArm: 0.32,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 0.99, 0.17], drive: { k: 'skirt', face: 'F', amount: 0.8 } },
    { name: 'skirtB', parent: 'hips', pos: [0, 0.99, -0.17], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
    { name: 'cape0', parent: 'chest', pos: [0, 1.54, -0.24], drive: { k: 'cloth', stiff: 42, lift: 0.075, back: 0.12, min: 0.06, max: 1.0 } },
    { name: 'cape1', parent: 'cape0', pos: [0, 1.12, -0.24], drive: { k: 'cloth', stiff: 30, lift: 0.04, back: 0.05, min: -0.15, max: 0.7 } },
    { name: 'cape2', parent: 'cape1', pos: [0, 0.68, -0.24], drive: { k: 'cloth', stiff: 22, lift: 0.04, back: 0.03, min: -0.25, max: 0.8, flutter: 1.6 } },
    { name: 'flag', parent: 'chest', pos: [0, 2.62, -0.3], drive: { k: 'cloth', stiff: 26, lift: 0.05, back: 0.05, min: -0.4, max: 0.8, flutter: 1.8 } },
  ],
};

function greatsword(b: Body, cleaver: boolean): void {
  const st = cleaver
    ? [{ y: 0.16, l: 0.07, r: 0.06, t: 0.03 }, { y: 0.34, l: 0.14, r: 0.07, t: 0.03 }, { y: 0.4, l: 0.1, r: 0.07, t: 0.03 }, { y: 0.95, l: 0.2, r: 0.07, t: 0.028 }, { y: 1.28, l: 0.23, r: 0.06, t: 0.024 }, { y: 1.36, l: 0.12, r: 0.075, t: 0.02 }, { y: 1.62, l: -0.05, r: 0.09, t: 0.004 }]
    : [{ y: 0.16, l: 0.08, r: 0.08, t: 0.032 }, { y: 0.3, l: 0.13, r: 0.12, t: 0.034 }, { y: 0.36, l: 0.095, r: 0.09, t: 0.032 }, { y: 0.85, l: 0.115, r: 0.105, t: 0.03 }, { y: 0.93, l: 0.145, r: 0.1, t: 0.03 }, { y: 1.0, l: 0.105, r: 0.1, t: 0.028 }, { y: 1.4, l: 0.125, r: 0.11, t: 0.024 }, { y: 1.72, l: 0.004, r: 0.004, t: 0.004 }];
  b.part('handR', toGrip(blade(st)), { c: emberEdge(PAL.obsidian), glow: emberEdgeGlow, v: 0.12, top: 0.1 });
  b.part('handR', toGrip(seam([[0, 0.4, 0.034], [0.012, 0.6, 0.034], [-0.012, 0.78, 0.034], [0.01, 0.95, 0.032], [0, 1.15, 0.03]], 0.014)), ember);
  b.part('handR', toGrip(seam([[0, 0.4, -0.034], [0.012, 0.6, -0.034], [-0.012, 0.78, -0.034], [0.01, 0.95, -0.032], [0, 1.15, -0.03]], 0.014)), ember);
  // Guard of downswept claws around a coal; long two-hand grip.
  b.part('handR', toGrip(join(
    ...[-1, 1].map((s) => tube([[0, 0.11, 0], [s * 0.15, 0.12, 0], [s * 0.26, 0.2, 0], [s * 0.29, 0.31, 0]], [0.045, 0.042, 0.03, 0.002], 5)),
    loft([{ y: -0.42, r: 0.015 }, { y: -0.36, r: 0.06 }, { y: -0.31, r: 0.05 }, { y: -0.3, r: 0.03 }], { n: 6 }),
  )), obsidianLight);
  b.part('handR', toGrip(xf(rock(mulberry32(2), 0.06, { detail: 0, cuts: 0 }), { p: [0, 0.13, 0], s: [1, 1, 0.85] })), emberHot);
  b.part('handR', toGrip(loft([{ y: -0.32, r: 0.03 }, { y: 0.09, r: 0.034 }], { n: 6 })), { c: PAL.crimsonBlack });
}

function harness(b: Body, commander: boolean): void {
  const accent = commander ? { c: PAL.boneShade, v: 0.07, top: 0.2 } : obsidianLight;
  b.part('hips', loft([{ y: -0.17, rx: 0.13, rz: 0.13 }, { y: -0.04, rx: 0.215, rz: 0.17, sq: 0.2 }, { y: 0.14, rx: 0.185, rz: 0.15 }], { n: 9 }), { c: PAL.coal, v: 0.1 });
  b.part('spine', loft([{ y: -0.04, rx: 0.175, rz: 0.14 }, { y: 0.06, rx: 0.18, rz: 0.145 }, { y: 0.2, rx: 0.235, rz: 0.175 }], { n: 9 }), { c: PAL.coal, v: 0.1 });
  // Lamellar midriff: three overlapping bands.
  for (const [y, r] of [[0.0, 0.0], [0.07, 0.012], [0.14, 0.034]] as const) b.part('spine', loft([{ y: y - 0.03, rx: 0.195 + r, rz: 0.16 + r }, { y: y + 0.035, rx: 0.18 + r, rz: 0.148 + r }], { n: 9 }), obsidianLight);
  belt(b, 'hips', 0.1, 0.205, 0.17, 0.085, { c: PAL.coal }, accent);

  // Cuirass: sharp keel, narrow waist, cracked open over the furnace in his chest.
  const keel = (x: number, y: number, z: number): V3 => [x, y, z > 0.05 ? z + 0.09 * Math.max(0, 1 - Math.abs(x) * 4.2) : z];
  b.part('chest', warp(loft([{ y: -0.06, rx: 0.225, rz: 0.17, sq: 0.25 }, { y: 0.06, rx: 0.32, rz: 0.22, z: 0.01, sq: 0.35 }, { y: 0.2, rx: 0.37, rz: 0.23, z: 0.01, sq: 0.35 }, { y: 0.3, rx: 0.3, rz: 0.19, sq: 0.25 }, { y: 0.36, rx: 0.16, rz: 0.14 }], { n: 12 }), keel), obsidian);
  b.part('chest', join(
    seam([[0.02, 0.27, 0.27], [-0.03, 0.2, 0.31], [0.03, 0.14, 0.325], [-0.02, 0.06, 0.31], [0.0, -0.02, 0.27]], 0.02),
    seam([[-0.03, 0.2, 0.31], [-0.12, 0.23, 0.27], [-0.16, 0.18, 0.25], [-0.24, 0.22, 0.2]], 0.014), seam([[0.03, 0.14, 0.32], [0.11, 0.1, 0.28], [0.17, 0.14, 0.24], [0.23, 0.08, 0.2]], 0.014),
  ), ember);
  for (const s of [-1, 1]) b.part('chest', xf(block(0.21, 0.045, 0.045, { bev: 0.012 }), { p: [s * 0.15, 0.27, 0.215], r: [-0.4, s * 0.45, -s * 0.12] }), accent);
  // High flared gorget guarding the back of the neck.
  b.part('chest', loft([{ y: 0.26, rx: 0.2, rz: 0.17 }, { y: 0.4, rx: 0.235, rz: 0.21, tz: -0.4 }, { y: 0.47, rx: 0.27, rz: 0.25, tz: -0.6 }], { n: 9, arc: [0.5, Math.PI * 2 - 0.5], thick: 0.026 }), obsidianLight);

  // Tassets and loin cloth.
  b.part('skirtF', cloth({ w0: 0.2, w1: 0.2, len: 0.56, cols: 4, rows: 4, thick: 0.024, curl: 0.03, belly: 0.02, hem: (u) => 0.1 * Math.sin(u * 7 + 0.5) }), { ...rag, c: commander ? PAL.crimson : PAL.crimsonDeep, fade: [-0.62, 0, 0.55] });
  b.part('skirtB', xf(cloth({ w0: 0.26, w1: 0.28, len: 0.5, cols: 4, rows: 3, thick: 0.024, curl: 0.04, hem: (u) => 0.1 * Math.sin(u * 8) }), { r: [0, Math.PI, 0] }), { ...rag, fade: [-0.6, 0, 0.55] });

  // Cape: long, torn into tongues, darkest at the shoulders and scorched at the hem.
  const c = [b.bone('cape0'), b.bone('cape1'), b.bone('cape2')];
  b.part('cape0', xf(cloth({ w0: 0.56, w1: 0.98, len: 1.26, cols: 8, rows: 8, thick: 0.028, curl: 0.16, flare: 0.08, pleat: 0.026, hem: (u) => 0.15 * Math.sin(u * 10) - 0.12 * Math.abs(Math.sin(u * 4.3 + 0.6)) }), { r: [0, Math.PI, 0] }),
    { c: (f) => { const r = clothRow(f.g, 8); return r >= 7 ? PAL.coal : r === 6 ? PAL.crimsonBlack : commander ? PAL.crimson : PAL.crimsonDeep; }, v: 0.12, fade: [-1.3, 0, 0.75] }, chain(c, [0.42, 0.44, 0.4]));

  b.sides((s, n) => {
    const p = warPauldron(s < 0 ? 1.32 : 1.18);
    b.part(`pad${n}`, b.mir(s, p.shell), obsidian);
    b.part(`pad${n}`, b.mir(s, p.rim), accent);
    b.part(`pad${n}`, b.mir(s, p.spikes), { c: (f) => (f.y > 0.3 ? PAL.ember : PAL.obsidianLight), glow: (f) => (f.y > 0.3 ? 0.5 : 0), v: 0.1 });
    b.part(`arm${n}`, limb(0.33, 0.1, 0.082), { c: PAL.coal, v: 0.1 });
    b.part(`fore${n}`, limb(0.32, 0.085, 0.075), { c: PAL.coal });
    b.part(`fore${n}`, loft([{ y: -0.28, rx: 0.085, rz: 0.09 }, { y: -0.12, rx: 0.1, rz: 0.105 }, { y: 0.0, rx: 0.135, rz: 0.14 }, { y: 0.03, rx: 0.12, rz: 0.125 }], { n: 7 }), obsidian);
    b.part(`fore${n}`, b.mir(s, fin([[0.1, -0.02, 0], [0.1, -0.12, 0], [0.088, -0.24, 0]].map((q) => q as unknown as V3), [[0.2, 0.09, 0], [0.16, -0.08, 0], [0.12, -0.2, 0]].map((q) => q as unknown as V3), 0.001, 0.001)), obsidianLight);
    b.part(`fore${n}`, b.mir(s, seam([[0.104, 0.0, 0.05], [0.1, -0.07, 0.04], [0.088, -0.14, 0.06], [0.084, -0.22, 0.04]], 0.013)), ember);
    fist(b, s, n, 0.18, { c: PAL.coal }, obsidian);
    b.part(`leg${n}`, limb(0.4, 0.125, 0.095, { bulge: 0.04 }), { c: PAL.coal });
    b.part(`leg${n}`, b.mir(s, join(xf(block(0.19, 0.3, 0.05, { bev: 0.02, tx: 0.8 }), { p: [0.1, -0.1, 0.06], r: [-0.12, 0.8, 0.12] }), xf(block(0.15, 0.2, 0.045, { bev: 0.02, tx: 0.8 }), { p: [0.11, -0.27, 0.05], r: [-0.12, 0.8, 0.1] }))), obsidian);
    b.part(`shin${n}`, limb(0.38, 0.1, 0.08), { c: PAL.coal });
    b.part(`shin${n}`, loft([{ y: -0.35, rx: 0.098, rz: 0.1, z: 0.01 }, { y: -0.14, rx: 0.12, rz: 0.125, z: 0.015 }, { y: -0.01, rx: 0.105, rz: 0.115, z: 0.02 }], { n: 7 }), obsidian);
    b.part(`shin${n}`, xf(loft([{ y: -0.12, rx: 0.05, rz: 0.03 }, { y: 0.0, rx: 0.085, rz: 0.05 }, { y: 0.17, rx: 0.012, rz: 0.012, z: 0.03 }], { n: 5 }), { p: [0, 0.02, 0.115] }), accent);
    boot(b, n, { ankle: 0.14, w: 0.105, len: 0.27, upper: { c: PAL.coal }, sole: { c: PAL.obsidianDark }, toe: obsidian, cuff: obsidianLight, toeUp: 0.05 });
    castGlow(b, `glow${n}`, 0.17, [0, -0.2, 0.06]);
  });
}

function skullHelm(b: Body): void {
  b.part('head', loft([{ y: -0.04, rx: 0.11, rz: 0.12, z: 0.01 }, { y: 0.05, rx: 0.15, rz: 0.17, z: 0.02 }, { y: 0.18, rx: 0.155, rz: 0.175, z: 0.01 }, { y: 0.29, rx: 0.13, rz: 0.15 }, { y: 0.36, rx: 0.06, rz: 0.07, z: -0.01 }], { n: 9 }), obsidian);
  // Visor: beaked faceplate split by a burning slit.
  b.part('head', warp(xf(loft([{ y: -0.09, rx: 0.05, rz: 0.04 }, { y: 0.02, rx: 0.12, rz: 0.06 }, { y: 0.12, rx: 0.135, rz: 0.05 }], { n: 7 }), { p: [0, 0.0, 0.14] }), (x, y, z) => [x, y, z + 0.05 * Math.max(0, 1 - Math.abs(x) * 9)]), obsidianLight);
  b.part('head', xf(block(0.25, 0.05, 0.06), { p: [0, 0.155, 0.15] }), { c: '#170c12', v: 0, line: 0 });
  eyes(b, [0, 0.155, 0.186], 0.058, 0.075, 0.024, emberHot, 0.28);
  b.part('head', loft([{ y: 0.19, rx: 0.17, rz: 0.19, z: 0.01 }, { y: 0.25, rx: 0.165, rz: 0.185, z: 0.005 }], { n: 9 }), { c: PAL.boneShade, v: 0.06, top: 0.2 });
}

const vargothHelm = (b: Body): void => {
  skullHelm(b);
  // Crown of horns: two great ones sweep out and up, five lesser ones ring the brow.
  const great = (): Poly => horn([[0.12, 0.23, 0.02], [0.27, 0.27, 0.03], [0.37, 0.42, 0.02], [0.36, 0.62, -0.02], [0.29, 0.78, -0.04]], 0.065, 6);
  b.sides((s) => b.part('head', b.mir(s, great()), { c: (f) => (f.y > 0.6 ? PAL.ember : f.y > 0.38 ? PAL.obsidianLight : PAL.obsidian), glow: (f) => (f.y > 0.62 ? 0.65 : 0), v: 0.12, top: 0.25 }));
  b.part('head', xf(crown(5, 0.13, 0.15, (i) => [0.2, 0.28, 0.36, 0.28, 0.2][i]!, 0.038, 0.05, 2.6, -1.3), { p: [0, 0.25, 0.0] }), { c: PAL.boneShade, v: 0.08, top: 0.2 });
  b.part('head', xf(crown(3, 0.12, 0.15, () => 0.22, 0.036, 0.06, 1.6, Math.PI - 0.8), { p: [0, 0.25, 0.0] }), { c: PAL.boneShade, v: 0.08, top: 0.2 });
};

const commanderHelm = (b: Body): void => {
  // Flat-topped bucket with a cruciform slit and branching antlers: square where Vargoth is spiked.
  b.part('head', loft([{ y: -0.06, rx: 0.135, rz: 0.15, z: 0.02, sq: 0.4 }, { y: 0.1, rx: 0.165, rz: 0.185, z: 0.015, sq: 0.45 }, { y: 0.3, rx: 0.175, rz: 0.185, z: 0, sq: 0.45 }, { y: 0.35, rx: 0.15, rz: 0.16, sq: 0.4 }], { n: 8 }), obsidian);
  b.part('head', join(loft([{ y: 0.24, rx: 0.186, rz: 0.2, sq: 0.45 }, { y: 0.3, rx: 0.19, rz: 0.203, sq: 0.45 }], { n: 8 }), xf(block(0.05, 0.36, 0.035, { bev: 0.01 }), { p: [0, 0.1, 0.2] })), { c: PAL.boneShade, v: 0.06, top: 0.2 });
  b.part('head', xf(block(0.24, 0.034, 0.03), { p: [0, 0.17, 0.198] }), { c: '#170c12', v: 0, line: 0 });
  eyes(b, [0, 0.17, 0.217], 0.062, 0.07, 0.02, emberHot, 0.0);
  const antler = join(
    horn([[0.15, 0.27, 0], [0.33, 0.3, 0.02], [0.47, 0.44, 0.04], [0.5, 0.66, 0.02]], 0.05, 5),
    horn([[0.3, 0.3, 0.02], [0.34, 0.42, 0.06], [0.33, 0.56, 0.08]], 0.036, 4), horn([[0.42, 0.38, 0.04], [0.55, 0.42, 0.06], [0.63, 0.53, 0.07]], 0.032, 4),
  );
  b.sides((s) => b.part('head', b.mir(s, antler), { c: PAL.bone, v: 0.07, top: 0.2 }));
};

function warBanner(b: Body): void {
  // Pole in a back socket, crossbar, long swallow-tailed standard with a barred-eye device.
  b.part('chest', join(tube([[0, -0.15, -0.28], [0, 0.6, -0.3], [0, 1.44, -0.3]], [0.032, 0.03, 0.026], 6), tube([[-0.36, 1.37, -0.3], [0.36, 1.37, -0.3]], [0.024, 0.024], 5)), { c: PAL.obsidianDark, v: 0.1, top: 0.25 });
  b.part('chest', join(horn([[0, 1.42, -0.3], [0, 1.55, -0.3], [0, 1.74, -0.3]], 0.05, 4), ...[-1, 1].map((s) => horn([[s * 0.35, 1.37, -0.3], [s * 0.42, 1.39, -0.3], [s * 0.45, 1.5, -0.3]], 0.035, 4))), { c: PAL.ember, glow: 0.6 });
  const flag = xf(cloth({ w0: 0.64, w1: 0.58, len: 0.94, cols: 6, rows: 7, thick: 0.02, pleat: 0.014, hem: (u) => -0.26 * (1 - Math.abs(u)) + 0.05 * Math.sin(u * 9) }), { r: [0, Math.PI, 0] });
  const fl = b.bone('flag'), ch = b.bone('chest');
  b.part('flag', flag, { c: (f) => (clothRow(f.g, 6) === 0 || clothRow(f.g, 6) >= 6 ? PAL.crimsonBlack : PAL.crimson), v: 0.1 }, (_x, y) => { const t = Math.min(1, -y / 0.35); return [[fl, t], [ch, 1 - t]]; });
  for (const z of [-0.034, 0.022]) b.part('flag', join(
    xf(dome([[0, -0.16], [0.17, 0], [0, 0.16], [-0.17, 0]], [{ s: 1, z: 0 }, { s: 0.62, z: 0.006 }], 0.004), { p: [0, -0.36, z] }), ...[-0.12, 0, 0.12].map((x) => xf(block(0.03, 0.3, 0.012), { p: [x, -0.36, z] })),
  ), { c: PAL.bone, line: 0, v: 0.05 }, [[fl, 1]]);
}

const base = { rig: RIG, anim: greatswordAnims(RIG), rim: '#ff6f4a', rimStrength: 0.85, muzzle: { bone: 'handR', at: [0, 0, 1.5] as V3 }, castMuzzle: { bone: 'glowL', at: [0, -0.2, 0.06] as V3 }, glows: ['glowL'] };

export const champion: CharacterDefinition = { ...base, height: 2.34, build(b) { harness(b, false); vargothHelm(b); greatsword(b, false); } };
export const commander: CharacterDefinition = { ...base, height: 2.3, rim: '#ff8a5a', build(b) { harness(b, true); commanderHelm(b); greatsword(b, true); warBanner(b); } };
