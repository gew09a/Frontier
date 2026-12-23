import { mulberry32 } from '@frontier/shared';
import { blade, block, cloth, clothRow, dome, isBladeEdge, join, loft, rock, tube, warp, xf, type Facet, type Paint, type V3 } from '../../../materials/geo/index.ts';
import { chain, toGrip, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { cleaveCast } from '../../clips/sabre.ts';
import { swordShieldAnims } from '../../clips/swordshield.ts';
import { horn, limb, OUTLINES } from '../../parts.ts';
import type { RigSpec } from '../../rig.ts';

/**
 * Revenant. A knight who gave his word and has not been let off it. The armour is whole and black
 * with age; it is what is inside that has burned out, and it still smokes from the crown of the helm.
 */
const RIG: RigSpec = {
  hipY: 0.96, hipW: 0.16, thigh: 0.41, shin: 0.39, ankle: 0.14, toe: 0.19, heel: 0.08,
  spineY: 1.09, chestY: 1.28, neckY: 1.66, neckZ: 0.02, shoulderX: 0.39, shoulderY: 1.57, upperArm: 0.34, foreArm: 0.33,
  extras: [
    { name: 'skirtF', parent: 'hips', pos: [0, 1.02, 0.18], drive: { k: 'skirt', face: 'F', amount: 0.8 } }, { name: 'skirtB', parent: 'hips', pos: [0, 1.02, -0.18], drive: { k: 'skirt', face: 'B', amount: 0.8 } },
    { name: 'cape0', parent: 'chest', pos: [0, 1.58, -0.24], drive: { k: 'cloth', stiff: 40, lift: 0.075, back: 0.1, min: 0.05, max: 1.05 } }, { name: 'cape1', parent: 'cape0', pos: [0, 1.16, -0.24], drive: { k: 'cloth', stiff: 28, lift: 0.045, back: 0.05, min: -0.15, max: 0.8 } }, { name: 'cape2', parent: 'cape1', pos: [0, 0.72, -0.24], drive: { k: 'cloth', stiff: 19, lift: 0.045, back: 0.04, min: -0.25, max: 0.8, flutter: 1.8 } },
    { name: 'plume0', parent: 'head', pos: [0, 2.06, -0.03], drive: { k: 'fire', dies: true } },
  ],
};
const SOUL = '#9fd0ff', DEEP = '#4a86d8', oath = swordShieldAnims(RIG);
export const revenant: CharacterDefinition = {
  rig: RIG, height: 2.3, radius: 0.7, rim: '#bcd8ff', rimStrength: 1.05, muzzle: { bone: 'handR', at: [0, 0, 1.1] }, glows: [], castTint: DEEP,
  anim: { ...withPosture(RIG, oath, { spRx: 0.08, chRx: 0.08, hdRx: 0.02 }, { spRx: 0.12, chRx: 0.06, hdRx: -0.1 }, { stride: 1.04, lift: 0.8, bob: 0.06, sway: 1.4 }), casts: { swing: cleaveCast(RIG, 1300), slam: cleaveCast(RIG, 1300), channel: cleaveCast(RIG, 1800), throw: cleaveCast(RIG, 1500), shout: cleaveCast(RIG, 1500) }, idle: { breath: 0.5, rate: 1.0, sway: 0.7 }, flinch: 0.5 },
  build(b) {
    const plate: Paint = { c: (f: Facet) => (f.g % 7 === 2 ? '#5a4a44' : f.g % 7 === 5 ? '#4a5563' : '#46495a'), v: 0.13, top: 0.38 }, trim: Paint = { c: '#8c8264', v: 0.14, top: 0.28 }, mail: Paint = { c: '#33343e', v: 0.12, top: 0.2 }, soul: Paint = { c: SOUL, glow: 1, v: 0, top: 0, line: 0 };
    b.part('hips', loft([{ y: -0.17, rx: 0.15, rz: 0.14 }, { y: -0.03, rx: 0.235, rz: 0.19, sq: 0.2 }, { y: 0.14, rx: 0.215, rz: 0.17 }], { n: 10 }), mail);
    b.part('spine', join(...[[-0.03, 0], [0.06, 0.012], [0.15, 0.03]].map(([y, r]) => loft([{ y: y! - 0.05, rx: 0.225 + r!, rz: 0.18 + r! }, { y: y! + 0.045, rx: 0.205 + r!, rz: 0.165 + r! }], { n: 10 }))), plate);
    // Breastplate with a keel, and three slots in it that were made by a lance and not by a smith.
    b.part('chest', warp(loft([{ y: -0.08, rx: 0.25, rz: 0.195, sq: 0.25 }, { y: 0.05, rx: 0.33, rz: 0.24, z: 0.015, sq: 0.35 }, { y: 0.2, rx: 0.37, rz: 0.25, z: 0.015, sq: 0.35 }, { y: 0.32, rx: 0.31, rz: 0.2, sq: 0.25 }, { y: 0.38, rx: 0.17, rz: 0.15 }], { n: 12 }), (x, y, z) => [x, y, z > 0.05 ? z + 0.075 * Math.max(0, 1 - Math.abs(x) * 5) : z]), plate);
    b.part('chest', join(...[[-0.13, 0.2, 0.5], [-0.09, 0.11, 0.55], [0.12, 0.17, -0.4]].map(([x, y, r]) => xf(block(0.13, 0.02, 0.03, { bev: 0.006 }), { p: [x!, y!, 0.278 - Math.abs(x!) * 0.16], r: [0, x! > 0 ? 0.45 : -0.45, r!] }))), soul);
    b.part('chest', loft([{ y: 0.29, rx: 0.19, rz: 0.165, open: 0.35 }, { y: 0.42, rx: 0.2, rz: 0.195, tz: -0.15, open: 0.45 }, { y: 0.5, rx: 0.23, rz: 0.225, tz: -0.3, open: 0.65 }], { n: 11, arc: [0.4, 5.88], thick: 0.026 }), plate);
    b.part('hips', loft([{ y: 0.07, rx: 0.235, rz: 0.19 }, { y: 0.145, rx: 0.232, rz: 0.187 }], { n: 10 }), { c: '#3a2c28', v: 0.1 }); b.part('hips', xf(rock(mulberry32(5), 0.062, { detail: 0, cuts: 3, squash: [1.1, 1, 0.5] }), { p: [0, 0.11, 0.195] }), trim);
    // Tassets, then the surcoat with half a charge still on it: a tower, struck through.
    b.part('hips', join(...[-1, 1].flatMap((s) => [0, 1].map((i) => xf(block(0.19 - i * 0.015, 0.15, 0.035, { bev: 0.014, tx: 0.9 }), { p: [s * (0.155 + i * 0.02), -0.02 - i * 0.11, 0.155 - i * 0.012], r: [-0.18, s * 0.5, s * 0.07] })))), plate);
    const coat = (cols: number): Paint => ({ v: 0.12, top: 0.14, fade: [-0.75, 0, 0.68], c: (f) => (clothRow(f.g, cols) >= 4 ? '#272a38' : '#36405e') });
    b.part('skirtF', cloth({ w0: 0.28, w1: 0.3, len: 0.6, cols: 4, rows: 6, thick: 0.022, curl: 0.04, hem: (u) => 0.13 * Math.sin(u * 7 + 0.6) }), coat(4)); b.part('skirtB', xf(cloth({ w0: 0.36, w1: 0.38, len: 0.56, cols: 4, rows: 6, thick: 0.022, curl: 0.05, hem: (u) => 0.12 * Math.sin(u * 8 + 2) }), { r: [0, Math.PI, 0] }), coat(4));
    b.part('skirtF', join(xf(block(0.1, 0.16, 0.012, { tx: 1.0 }), { p: [0, -0.24, 0.012] }), ...[-0.036, 0, 0.036].map((x) => xf(block(0.024, 0.036, 0.012), { p: [x, -0.142, 0.012] }))), { c: '#a29a80', v: 0.1, line: 0.4 });
    b.part('cape0', xf(cloth({ w0: 0.56, w1: 1.0, len: 1.36, cols: 8, rows: 9, thick: 0.026, curl: 0.18, flare: 0.08, pleat: 0.026, hem: (u) => 0.18 * Math.sin(u * 11 + 1) - 0.12 * Math.abs(Math.sin(u * 5)) }), { r: [0, Math.PI, 0] }), { v: 0.12, top: 0.14, fade: [-1.5, 0, 0.62], c: (f) => (clothRow(f.g, 8) >= 7 ? '#23242f' : '#36405e') }, chain([b.bone('cape0'), b.bone('cape1'), b.bone('cape2')], [0.42, 0.44, 0.46]));
    // Great helm: flat across the brow, a cross of light, breath-holes, and the crest burned away to its socket.
    b.part('head', loft([{ y: -0.05, rx: 0.135, rz: 0.15, z: 0.015, sq: 0.2 }, { y: 0.08, rx: 0.165, rz: 0.19, z: 0.02, sq: 0.25 }, { y: 0.24, rx: 0.168, rz: 0.188, z: 0.01, sq: 0.2 }, { y: 0.33, rx: 0.13, rz: 0.145 }, { y: 0.385, rx: 0.06, rz: 0.066 }], { n: 10 }), plate);
    b.part('head', join(xf(block(0.034, 0.34, 0.03, { bev: 0.008 }), { p: [0, 0.13, 0.205] }), loft([{ y: 0.205, rx: 0.176, rz: 0.2, z: 0.015, sq: 0.25 }, { y: 0.24, rx: 0.175, rz: 0.198, z: 0.013, sq: 0.25 }], { n: 10 }), loft([{ y: 0.37, r: 0.06 }, { y: 0.4, r: 0.052 }], { n: 8 })), trim);
    b.part('head', join(...[-1, 1].map((s) => xf(block(0.105, 0.03, 0.02, { bev: 0.006 }), { p: [s * 0.075, 0.168, 0.198], r: [0, s * 0.32, -s * 0.12] }))), soul);
    b.part('head', join(...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => xf(block(0.013, 0.026, 0.012), { p: [s * (0.045 + (i % 2) * 0.03), 0.08 - i * 0.03, 0.2 - (i % 2) * 0.012] })))), { c: '#15161c', v: 0, line: 0 });
    // Two short wings of iron at the temples, one bent.
    for (const s of [-1, 1]) b.part('head', join(...[0, 1, 2].map((i) => horn([[s * 0.16, 0.2 - i * 0.035, -0.02 - i * 0.02], [s * (0.24 + (s > 0 ? 0.06 : 0)), 0.32 - i * 0.05, -0.07 - i * 0.03], [s * (0.26 + (s > 0 ? 0.12 : 0)), (s > 0 ? 0.36 : 0.52) - i * 0.09, -0.14 - i * 0.05]], 0.036 - i * 0.005, 5))), trim);
    b.part('plume0', join(...[[0, 0, 0.34, 0.06], [0.03, -0.03, 0.24, 0.045], [-0.035, -0.02, 0.27, 0.045], [0.0, -0.08, 0.22, 0.04]].map(([x, z, h, r]) => tube([[x!, -0.04, z!], [x! * 1.8, h! * 0.4, z! * 1.6 - 0.03], [x! * 0.6, h! * 0.75, z! * 2 - 0.09], [x! * 1.5, h!, z! * 2 - 0.17]], [r!, r! * 1.05, r! * 0.55, 0.002], 5))), { c: (f) => (f.y > 0.14 ? DEEP : SOUL), glow: 0.95, v: 0, top: 0, line: 0 });
    b.sides((s, n) => {
      const at = { p: [0.08, 0.04, -0.01] as V3, r: [0, 0, -0.3] as V3 };
      b.part(`pad${n}`, b.mir(s, xf(join(loft([{ y: -0.13, rx: 0.17, rz: 0.2, sq: 0.45 }, { y: 0.0, rx: 0.175, rz: 0.205, sq: 0.45 }, { y: 0.09, rx: 0.115, rz: 0.14, sq: 0.35 }, { y: 0.125, rx: 0.04, rz: 0.055 }], { n: 9 }), loft([{ y: -0.25, rx: 0.145, rz: 0.175, sq: 0.4 }, { y: -0.12, rx: 0.16, rz: 0.19, sq: 0.4 }], { n: 9 })), at)), plate);
      b.part(`pad${n}`, b.mir(s, xf(join(loft([{ y: -0.155, rx: 0.178, rz: 0.208, sq: 0.45 }, { y: -0.12, rx: 0.182, rz: 0.212, sq: 0.45 }], { n: 9 }), horn([[0.05, 0.1, 0], [0.12, 0.2, 0], [0.12, 0.34, -0.02]], 0.04, 5)), at)), trim);
      b.part(`arm${n}`, limb(0.34, 0.1, 0.08), mail); b.part(`fore${n}`, limb(0.33, 0.08, 0.075), mail);
      b.part(`fore${n}`, loft([{ y: -0.3, rx: 0.085, rz: 0.09 }, { y: -0.14, rx: 0.1, rz: 0.105 }, { y: 0.0, rx: 0.125, rz: 0.13 }], { n: 8 }), plate); b.part(`fore${n}`, horn([[0, 0.02, -0.08], [0, 0.07, -0.16], [0, 0.16, -0.2]], 0.045, 5), trim);
      b.part(`hand${n}`, xf(block(0.15, 0.15, 0.145, { bev: 0.03, n: 8 }), {}), plate); b.part(`hand${n}`, xf(block(0.16, 0.055, 0.15, { bev: 0.015 }), { p: [0, -0.06, 0.005] }), mail);
      b.part(`leg${n}`, limb(0.41, 0.135, 0.1, { bulge: 0.05 }), mail); b.part(`leg${n}`, loft([{ y: -0.36, rx: 0.115, rz: 0.12, z: 0.015 }, { y: -0.12, rx: 0.145, rz: 0.15, z: 0.015 }], { n: 8 }), plate);
      b.part(`shin${n}`, loft([{ y: -0.36, rx: 0.095, rz: 0.1, z: 0.01 }, { y: -0.14, rx: 0.118, rz: 0.125, z: 0.012 }, { y: 0.0, rx: 0.1, rz: 0.115, z: 0.02 }], { n: 8 }), plate); b.part(`shin${n}`, xf(loft([{ y: -0.08, rx: 0.05, rz: 0.03 }, { y: 0.03, rx: 0.085, rz: 0.055 }, { y: 0.15, rx: 0.012, rz: 0.012, z: 0.03 }], { n: 5 }), { p: [0, 0.01, 0.105] }), trim);
      b.part(`foot${n}`, loft([{ y: -0.14, rx: 0.1, rz: 0.18, z: 0.07, sq: 0.45 }, { y: -0.05, rx: 0.095, rz: 0.15, z: 0.05, sq: 0.4, tz: -0.15 }, { y: 0.04, rx: 0.09, rz: 0.095, sq: 0.2 }], { n: 8 }), plate); b.part(`foot${n}`, tube([[0, -0.1, 0.22], [0, -0.095, 0.31], [0, -0.07, 0.37]], [0.05, 0.03, 0.002], 5), plate);
    });
    // Longsword with the oath running down the fuller; shield like a gravestone.
    b.part('handR', toGrip(blade([{ y: 0.12, l: 0.062, r: 0.062, t: 0.024 }, { y: 0.34, l: 0.066, r: 0.066, t: 0.024 }, { y: 0.4, l: 0.05, r: 0.066, t: 0.022 }, { y: 0.48, l: 0.064, r: 0.064, t: 0.022 }, { y: 0.92, l: 0.056, r: 0.056, t: 0.018 }, { y: 1.12, l: 0.04, r: 0.044, t: 0.012 }, { y: 1.26, l: 0.003, r: 0.004, t: 0.003 }])), { c: (f) => (isBladeEdge(f.g) ? '#9aa0ac' : '#4a4d5c'), v: 0.1, top: 0.1 });
    for (const z of [0.026, -0.026]) b.part('handR', toGrip(xf(block(0.022, 0.72, 0.006, { y0: 0.2, tx: 0.5 }), { p: [0, 0, z] })), { c: DEEP, glow: 0.85, v: 0, line: 0 });
    b.part('handR', toGrip(join(tube([[-0.2, 0.12, 0], [-0.1, 0.095, 0], [0, 0.09, 0], [0.1, 0.095, 0], [0.2, 0.12, 0]], [0.012, 0.03, 0.036, 0.03, 0.012], 5), loft([{ y: -0.26, r: 0.02 }, { y: -0.22, r: 0.05 }, { y: -0.17, r: 0.042 }, { y: -0.16, r: 0.022 }], { n: 6 }))), trim); b.part('handR', toGrip(loft([{ y: -0.17, r: 0.026 }, { y: 0.07, r: 0.028 }], { n: 6 })), { c: '#2d2422', v: 0.1 });
    const out = OUTLINES.kite(0.66, 1.0).map(([x, y]) => [x, y + (y > 0.2 && Math.abs(x) < 0.2 ? 0.06 : 0) - (x > 0.2 && y > 0.3 ? 0.1 : 0)] as [number, number]);
    b.part('handL', xf(dome(out, [{ s: 0.97, z: -0.03 }, { s: 1, z: 0.02 }, { s: 0.86, z: 0.05 }], 0.02), { p: [0.02, -0.04, 0.1] }), { v: 0.12, top: 0.2, c: (f) => (f.g < 18 ? '#8c8264' : '#36405e') });
    b.part('handL', xf(join(xf(block(0.15, 0.3, 0.02, { tx: 0.94 }), { p: [0, -0.06, 0] }), ...[-0.055, 0, 0.055].map((x) => xf(block(0.036, 0.05, 0.02), { p: [x, 0.115, 0] }))), { p: [0.02, 0.0, 0.158] }), { c: '#a29a80', v: 0.1, line: 0.5 });
    b.part('handL', tube([[-0.16, 0.24, 0.166], [-0.05, 0.08, 0.176], [0.02, -0.02, 0.178], [0.1, -0.22, 0.162]], [0.006, 0.02, 0.016, 0.003], 4), { c: '#15161c', v: 0, line: 0 });
  },
};
