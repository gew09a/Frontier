import { blade, cloth, clothRow, dome, isBladeEdge, warp } from '../../../materials/geo/index.ts';
import * as F from '../../clips/fidgets.ts';
import { horn, OUTLINES } from '../../parts.ts';
import type { ExtraBone } from '../../rig.ts';
import { tufts } from '../beast-kit.ts';
import { stub } from '../burrowkin.ts';
import { band, bandage, cowl, GRIME, hood, LINEN, patch } from '../costume.ts';
import { apron, block, brass, capeChain, gown, headscarf, hide, hideDark, iron, join, lantern, loft, mulberry32, PAL, person, rock, shaft, toGrip, tube, wood, xf, type Paint, type V3 } from './kit.ts';

/** People outside the walls. They were asked to come in. */

/** Brimmed hat on a warped plan: `up` lifts the sides, `down` drops the front. */
const brim = (r: number, crown: number, up: number, down: number, seed: number) => warp(loft([{ y: 0.24, rx: r, rz: r * 1.02 }, { y: 0.262, rx: r, rz: r * 1.02 }, { y: 0.3, rx: 0.175, rz: 0.185 }, { y: 0.3 + crown * 0.8, rx: 0.14, rz: 0.15 }, { y: 0.3 + crown, rx: 0.075, rz: 0.09 }], { n: 12 }), (x, y, z) => [x, y + (y < 0.29 ? Math.max(0, Math.abs(x) - 0.15) * up - Math.max(0, z - 0.12) * down + 0.014 * Math.sin(x * 21 + seed) : 0), z]);

export const farmer = person({
  look: { tunic: '#7a6a52', trim: '#5c4c3b', sleeve: '#a59a7f', legs: '#5a4c40', skin: '#b87f5c', hair: '#6a5546', beard: '#75604f', boots: '#5a4434', long: 0.24 },
  relax: { spRx: 0.12, chRx: 0.06, hdRx: -0.04, rx: -0.42 }, fidgets: [F.stretchBack, F.wipeBrow, F.lookUp],
  dress(b) {
    b.part('head', brim(0.34, 0.13, 0.1, 0.35, 1), { c: (f) => (f.g % 7 === 0 ? '#927642' : '#b3975c'), v: 0.12, top: 0.18 }); b.part('head', loft([{ y: 0.29, rx: 0.182, rz: 0.192 }, { y: 0.33, rx: 0.172, rz: 0.182 }], { n: 12 }), hideDark);
    b.part('chest', loft([{ y: 0.24, rx: 0.15, rz: 0.142 }, { y: 0.33, rx: 0.135, rz: 0.13, tz: -0.2 }], { n: 9 }), { c: '#9c3f36', v: 0.1 }); for (const s of [-1, 1]) b.part('chest', tube([[s * 0.13, 0.3, 0.06], [s * 0.12, 0.12, 0.19], [s * 0.11, -0.08, 0.17]], [0.02, 0.022, 0.02], 4, 0.4), hideDark);
    patch(b, 'spine', [0.09, 0.05, 0.165], [0, 0.35, 0.1], 0.1, '#5f6b5c'); patch(b, 'legR', [0, -0.26, 0.1], [0, 0, 0.1], 0.09, '#7f7057'); b.part('foreL', bandage(-0.24, -0.16, 0.063, 2), LINEN);
    // Scythe. The harvest is late; people see him against the sky and take the other road.
    shaft(b, -0.98, 0.95, 0.024); b.part('handR', toGrip(xf(warp(blade([{ y: 0.0, l: 0.05, r: 0.02, t: 0.012 }, { y: 0.25, l: 0.058, r: 0.02, t: 0.011 }, { y: 0.55, l: 0.04, r: 0.018, t: 0.009 }, { y: 0.8, l: 0.0, r: 0.006, t: 0.002 }]), (x, y, z) => [x + y * y * 0.42, y, z]), { r: [0, 0, 1.75], p: [0.02, 0.92, 0] })), { c: (f) => (isBladeEdge(f.g) ? '#c9c2b2' : '#77706a'), v: 0.1, top: 0.1 });
    b.part('handR', toGrip(join(loft([{ y: 0.86, r: 0.036 }, { y: 0.95, r: 0.036 }], { n: 6 }), tube([[0, 0.3, 0], [0, 0.31, 0.14]], [0.018, 0.02], 5))), hideDark);
  },
});
export const farmwife = person({
  look: { tunic: '#5b6672', trim: '#48505a', sleeve: '#a59a7f', legs: '#4a4240', skin: '#c08e6d', hair: '#7a5c44', bareHead: true, long: 0.3 },
  relax: { rx: -0.4, ry: -0.2, rz: 0.18, rp: 0.2, lx: 0.32, ly: 0.0, lz: 0.3, lh: -0.4, le: 0.3, spRx: 0.08 }, fidgets: [F.hitch, F.wipeBrow, F.lookUp], height: 1.9,
  dress(b) {
    gown(b, 0.72, 0.31, { c: (f) => (f.y < -0.62 ? '#4b4a48' : '#5b6672'), v: 0.08, fade: [-0.74, 0, 0.76] }); apron(b, '#9d9378', { len: 0.52, w: 0.42, z: 0.02 }); headscarf(b, '#7d8f9c'); patch(b, 'hips', [-0.13, -0.3, 0.24], [0, -0.4, 0.1], 0.12, '#7a6a52');
    // The last good sheaf, held like a child; a sickle in the other hand, in case.
    b.part('handL', xf(join(...Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, r = 0.02 + (i % 4) * 0.015; return tube([[Math.sin(a) * r * 1.6, -0.32, Math.cos(a) * r * 1.6], [Math.sin(a) * r * 0.8, 0.0, Math.cos(a) * r * 0.8], [Math.sin(a) * r * 2.2, 0.3, Math.cos(a) * r * 2.2], [Math.sin(a) * r * 2.9, 0.46, Math.cos(a) * r * 2.9]], [0.007, 0.009, 0.02, 0.004], 4); })), { p: [-0.05, 0.02, 0.1], r: [0.25, 0, 0.35] }), { c: (f) => (f.g % 5 ? '#b99d57' : '#96793f'), v: 0.14 }); b.part('handL', xf(loft([{ y: -0.02, r: 0.065 }, { y: 0.03, r: 0.065 }], { n: 8 }), { p: [-0.05, 0.02, 0.1], r: [0.25, 0, 0.35] }), { c: '#5b6672', v: 0.1 });
    shaft(b, -0.1, 0.08, 0.022); b.part('handR', toGrip(tube([[0, 0.08, 0], [0.09, 0.2, 0], [0.11, 0.34, 0], [0.02, 0.45, 0], [-0.1, 0.45, 0]], [0.02, 0.034, 0.034, 0.026, 0.002], 5, 0.35)), { c: '#b8b0a2', v: 0.08, top: 0.2 });
  },
});
export const trapper = person({
  look: { tunic: '#5f4f3d', trim: '#40352c', sleeve: '#6f5f4b', legs: '#4c4138', skin: '#a9754f', hair: '#3d2f28', beard: '#4a3a30', boots: '#4a382c', long: 0.28 },
  relax: { spRx: 0.16, chRx: 0.08, hdRx: -0.1, rx: -0.4 }, fidgets: [F.lookUp, F.shiver, F.cough], muzzle: [0, 0, 0.5],
  dress(b) {
    const fur: Paint = { c: (f) => (f.g % 3 ? '#7c6b57' : '#5e5044'), v: 0.14, top: 0.2 };
    // Fox on his head, face and all. It looks better rested than he does.
    b.part('head', loft([{ y: 0.2, rx: 0.178, rz: 0.185, z: -0.01 }, { y: 0.3, rx: 0.18, rz: 0.185, z: -0.01 }, { y: 0.4, rx: 0.11, rz: 0.12, z: -0.02 }], { n: 9 }), { ...fur, c: (f) => (f.g % 3 ? '#8f5a3a' : '#6d452f') }); b.part('head', join(xf(loft([{ y: 0, rx: 0.07, rz: 0.045 }, { y: 0.1, rx: 0.045, rz: 0.035 }, { y: 0.16, rx: 0.016, rz: 0.014 }], { n: 6 }), { p: [0, 0.31, 0.15], r: [1.9, 0, 0] }), ...[-1, 1].map((s) => horn([[s * 0.07, 0.37, 0.09], [s * 0.09, 0.44, 0.08], [s * 0.085, 0.49, 0.06]], 0.034, 4)), tube([[0, 0.24, -0.17], [0.03, 0.08, -0.25], [0.04, -0.12, -0.22]], [0.045, 0.06, 0.008], 6)), { c: '#8f5a3a', v: 0.12 });
    b.part('chest', cowl(0.13, 1.05), fur); b.part('chest', tufts([-0.28, -0.15, 0.0, 0.15, 0.28].flatMap((x) => [[[x, 0.12, 0.14 - Math.abs(x) * 0.3], [x * 1.12, 0.0, 0.24 - Math.abs(x) * 0.4], 0.06], [[x, 0.12, -0.14], [x * 1.12, 0.0, -0.22], 0.06]] as const)), fur);
    // The big trap, on his back where he can feel that it is shut.
    const jaw = (a: number) => xf(join(tube([[-0.2, 0, 0], [-0.15, 0.17, 0], [0, 0.23, 0], [0.15, 0.17, 0], [0.2, 0, 0]], [0.016, 0.018, 0.018, 0.018, 0.016], 5), ...[-0.13, -0.05, 0.05, 0.13].map((x) => horn([[x, 0.21 - Math.abs(x) * 0.5, 0], [x, 0.17 - Math.abs(x) * 0.5, 0.015], [x, 0.12 - Math.abs(x) * 0.5, 0.03]], 0.018, 4))), { r: [a, 0, 0] });
    b.part('chest', xf(join(jaw(0.2), jaw(Math.PI - 0.2), tube([[-0.22, 0, 0], [0.22, 0, 0]], [0.024, 0.024], 5)), { p: [0.02, 0.06, -0.25], r: [0, 0, 0.5] }), { c: (f) => (f.g % 4 ? '#5d5658' : '#7b5444'), v: 0.14, top: 0.24 }); b.part('chest', band(0.1, 0.17, 0.25, 0.2, 0.026, -0.9, 0, 0.22), hideDark);
    b.part('hips', join(...[0, 1, 2].map((i) => tube(Array.from({ length: 7 }, (_, j): V3 => { const a = (j / 6) * Math.PI * 2; return [0.21 + i * 0.012, -0.08 + Math.cos(a) * 0.07, 0.06 + Math.sin(a) * 0.06 - i * 0.03]; }), Array(7).fill(0.006) as number[], 4))), { c: '#8d877d', line: 0.5 });
    // Three fingers of the left hand are cloth. The trap had been set by a professional.
    b.part('handL', loft([{ y: -0.08, r: 0.068 }, { y: 0.0, r: 0.082 }, { y: 0.08, r: 0.07 }], { n: 7 }), LINEN); b.part('shinL', bandage(-0.12, 0.02, 0.1, 3), LINEN);
    shaft(b, -0.28, 0.42, 0.024); b.part('handR', toGrip(blade([{ y: 0.24, l: 0.02, r: 0.02, t: 0.02 }, { y: 0.27, l: 0.17, r: 0.03, t: 0.018 }, { y: 0.4, l: 0.21, r: 0.03, t: 0.016 }, { y: 0.45, l: 0.1, r: 0.02, t: 0.014 }])), iron);
  },
});
/** Out since Tuesday, with a web over his head and its owner on top. He has both hands out before him, in case of trees. */
export const webbed = person({
  look: { tunic: '#6c7052', trim: '#4d5140', sleeve: '#8c8468', legs: '#51463a', skin: '#b98a68', hair: '#5b4636', boots: '#4a382c', long: 0.26 },
  relax: { rx: -1.15, ry: 0.12, rz: 0.1, lx: -1.3, ly: -0.12, lz: 0.1, hdRx: -0.16, chRx: 0.05 }, fidgets: [F.lookUp, F.shiver],
  dress(b) {
    const silk: Paint = { c: (f) => (f.g % 4 ? '#dcdfda' : '#c3c8c4'), v: 0.06, top: 0.1 };
    // Down over the eyes, and wound round twice more for luck.
    b.part('head', loft([{ y: 0.0, rx: 0.172, rz: 0.182, z: 0.012 }, { y: 0.1, rx: 0.186, rz: 0.196, z: 0.012 }, { y: 0.24, rx: 0.186, rz: 0.196 }, { y: 0.34, rx: 0.14, rz: 0.15 }, { y: 0.39, rx: 0.05, rz: 0.055 }], { n: 11 }), silk);
    b.part('head', join(...[0.06, 0.15, 0.24].map((y, i) => tube(Array.from({ length: 13 }, (_, k): V3 => { const q = (k / 12) * Math.PI * 2; return [Math.sin(q) * 0.196, y + Math.sin(q * 2 + i) * 0.025, Math.cos(q) * 0.206 + 0.01]; }), Array(13).fill(0.009) as number[], 3))), { c: '#f0f2ee', v: 0.04, line: 0.4 });
    // What is left of it hangs from him, and has caught a leaf or two.
    b.part('head', join(...[-2.4, -1.3, -0.5, 0.6, 1.5, 2.6].map((q, i) => tube([[Math.sin(q) * 0.18, 0.04, Math.cos(q) * 0.19], [Math.sin(q) * 0.25, -0.14, Math.cos(q) * 0.24], [Math.sin(q) * (0.24 + (i % 2) * 0.05), -0.3 - (i % 3) * 0.05, Math.cos(q) * 0.23]], [0.008, 0.007, 0.005], 3))), { c: '#e4e7e2', v: 0.04, line: 0.4 });
    b.part('head', join(...[[0.6, 0.2], [-1.3, 0.1]].map(([q, y]) => xf(block(0.05, 0.008, 0.07), { p: [Math.sin(q!) * 0.26, -y!, Math.cos(q!) * 0.25], r: [0.6, q!, 0.4] }))), { c: '#a1792f', v: 0.1 });
    // She has a foot in his ear. She is listening.
    b.part('head', join(xf(rock(mulberry32(3), 0.085, { detail: 1, cuts: 0, rough: 0.03, squash: [1, 0.8, 1.2] }), { p: [0.02, 0.45, -0.05] }), xf(rock(mulberry32(4), 0.05, { detail: 1, cuts: 0, rough: 0.02 }), { p: [0.02, 0.43, 0.06] })), { c: '#3b3137', v: 0.08, top: 0.2 });
    b.part('head', join(...[-1, 1].flatMap((x) => [0.09, 0.03, -0.04, -0.1].map((z, i) => tube([[0.02 + x * 0.04, 0.44, z * 0.5], [0.02 + x * (0.15 + i * 0.01), 0.5, z * 1.1], [0.02 + x * 0.19, x > 0 && i === 1 ? 0.12 : 0.3, z * 1.6]], [0.014, 0.012, 0.006], 4)))), { c: '#2d262b', v: 0.06, line: 0.6 });
  },
});
export const fisher = person({
  look: { tunic: '#8d7a45', trim: '#6b5c36', sleeve: '#8d7a45', legs: '#4d4740', skin: '#b17e60', hair: '#c4bcae', beard: '#cfc7b8', boots: '#443a34', long: 0.42 },
  relax: { spRx: 0.2, chRx: 0.14, hdRx: -0.2, rx: -0.36, rz: 0.34, rp: -1.35, lx: 0.4, ly: -0.2, lz: 0.12 }, gait: { stride: 0.78 }, fidgets: [F.cough, F.lookUp, F.shiver], height: 1.92, bones: [{ name: 'catch', parent: 'handL', pos: [0.25, 0.84, 0.02], drive: { k: 'hang', stiff: 22, swing: 0.4 } }],
  dress(b) {
    // Oilskin the colour of old mustard, stiff with salt that no lake ever had.
    const oil: Paint = { c: (f) => (f.g % 6 === 0 ? '#75663a' : '#94814a'), v: 0.1, top: 0.24 };
    b.part('chest', cowl(0.15, 1.04), oil); b.part('skirtF', xf(cloth({ w0: 0.36, w1: 0.46, len: 0.5, cols: 5, rows: 4, thick: 0.026, curl: 0.1, flare: 0.05 }), { p: [0, 0.02, 0.015] }), oil); b.part('skirtB', xf(cloth({ w0: 0.38, w1: 0.48, len: 0.54, cols: 5, rows: 4, thick: 0.026, curl: 0.1, flare: 0.05 }), { r: [0, Math.PI, 0], p: [0, 0.02, -0.015] }), oil);
    b.part('head', warp(loft([{ y: 0.23, rx: 0.25, rz: 0.27, z: -0.03 }, { y: 0.25, rx: 0.25, rz: 0.27, z: -0.03 }, { y: 0.29, rx: 0.17, rz: 0.18 }, { y: 0.38, rx: 0.14, rz: 0.15 }, { y: 0.43, rx: 0.06, rz: 0.07 }], { n: 11 }), (x, y, z) => [x, y - (y < 0.27 && z < -0.1 ? (-z - 0.1) * 0.7 : 0), z - (y < 0.27 && z < 0 ? 0.03 : 0)]), oil);
    b.part('head', loft([{ y: -0.26, r: 0.006, z: 0.16 }, { y: -0.1, rx: 0.09, rz: 0.05, z: 0.15 }, { y: 0.04, rx: 0.12, rz: 0.06, z: 0.12 }], { n: 7 }), { c: '#cfc7b8', v: 0.09 }); b.part('head', join(tube([[0.05, 0.07, 0.18], [0.09, 0.05, 0.24], [0.1, 0.07, 0.27]], [0.009, 0.01, 0.01], 4), xf(loft([{ y: 0, r: 0.018 }, { y: 0.045, r: 0.026 }], { n: 6 }), { p: [0.1, 0.065, 0.275] })), wood);
    // Rod in one hand; in the other the day's catch: two, and one of them has too many eyes.
    b.part('handR', toGrip(tube([[0, -0.75, 0], [0, 0.2, 0], [0.02, 0.9, 0], [0.12, 1.45, 0]], [0.022, 0.02, 0.013, 0.005], 5)), { c: '#8a6d45', v: 0.1 }); b.part('handR', toGrip(tube([[0.12, 1.45, 0], [0.13, 1.1, 0.1], [0.05, 0.5, 0.04]], [0.003, 0.003, 0.003], 3)), { c: PAL.cream, line: 0.3 });
    const fish = (k: number) => xf(join(loft([{ y: -0.2, r: 0.01 }, { y: -0.14, rx: 0.03, rz: 0.05 }, { y: 0.0, rx: 0.045, rz: 0.075 }, { y: 0.12, rx: 0.02, rz: 0.035 }, { y: 0.16, rx: 0.01, rz: 0.02 }], { n: 7 }), loft([{ y: 0.14, rx: 0.008, rz: 0.02 }, { y: 0.24, rx: 0.006, rz: 0.08 }], { n: 4 })), { s: k, r: [Math.PI, 0, 0] });
    b.part('catch', join(tube([[0, 0, 0], [0.02, -0.12, 0.02]], [0.006, 0.006], 3), tube([[0, 0, 0], [-0.03, -0.18, -0.02]], [0.006, 0.006], 3)), { c: PAL.creamShade, line: 0.4 }); b.part('catch', join(xf(fish(1), { p: [0.02, -0.3, 0.03] }), xf(fish(0.85), { p: [-0.035, -0.34, -0.03], r: [0, 0.7, 0] })), { c: (f) => (f.nz > 0.3 ? '#a9aca3' : '#66716f'), v: 0.12, top: 0.1 }); b.part('catch', join(...[0, 1, 2].map((i) => xf(rock(mulberry32(3), 0.014, { detail: 0, cuts: 0 }), { p: [0.05, -0.38 - i * 0.035, 0.065 - i * 0.01] }))), { c: '#e0b04a', glow: 0.4, line: 0 });
  },
});
export const miner = person({
  look: { tunic: '#5d5550', trim: '#454040', sleeve: '#77695a', legs: '#443d3c', skin: '#a57556', hair: '#33292a', beard: '#3c3030', belly: 0.03, long: 0.22 },
  rig: { shoulderX: 0.28 }, relax: { spRx: 0.12, chRx: 0.06, hdRx: -0.02, rx: -0.44, ry: -0.22, rz: 0.18, rp: 0.55, lx: 0.4, ly: -0.12, lz: 0.22 }, fidgets: [F.cough, F.wipeBrow, F.stretchBack], every: 5.5, muzzle: [0, 0, 0.6],
  dress(b) {
    apron(b, '#4c3c33', { len: 0.4, w: 0.36, z: 0.035 }); b.part('chest', cowl(0.1, 1.0), { c: '#4b4644', v: 0.1 });
    // Leather cap with a lamp bracket, a bandage under it that has soaked through once and dried.
    b.part('head', loft([{ y: 0.265, rx: 0.175, rz: 0.185 }, { y: 0.31, rx: 0.165, rz: 0.175 }, { y: 0.39, rx: 0.1, rz: 0.11 }, { y: 0.42, rx: 0.03, rz: 0.04 }], { n: 9 }), hide); b.part('head', join(loft([{ y: 0.225, rx: 0.168, rz: 0.172, tx: 0.12 }, { y: 0.27, rx: 0.17, rz: 0.174, tx: 0.12 }], { n: 9 })), LINEN); b.part('head', xf(rock(mulberry32(4), 0.035, { detail: 0, cuts: 0, squash: [1.3, 0.8, 0.2] }), { p: [0.08, 0.25, 0.148], r: [0, 0.5, 0] }), { c: '#7d3a34', line: 0, v: 0.05 });
    b.part('head', xf(loft([{ y: 0, r: 0.032 }, { y: 0.05, r: 0.045 }, { y: 0.06, r: 0.03 }], { n: 7 }), { p: [0, 0.33, 0.165], r: [1.3, 0, 0] }), brass); b.part('head', xf(rock(mulberry32(2), 0.028, { detail: 0, cuts: 0 }), { p: [0, 0.345, 0.225] }), { c: '#ffd98a', glow: 1, line: 0, v: 0 });
    // Coal dust: under the eyes, down the front, for good.
    b.part('head', join(...[-1, 1].map((s) => xf(block(0.055, 0.024, 0.01), { p: [s * 0.068, 0.152, 0.155], r: [0, s * 0.4, s * 0.15] }))), GRIME);
    shaft(b, -0.42, 0.6, 0.024); b.part('handR', toGrip(join(tube([[-0.3, 0.44, 0], [-0.16, 0.55, 0], [0, 0.58, 0], [0.16, 0.55, 0], [0.3, 0.44, 0]], [0.003, 0.032, 0.042, 0.032, 0.003], 5), loft([{ y: 0.52, r: 0.042 }, { y: 0.63, r: 0.036 }], { n: 6 }))), iron);
    b.part('hips', xf(join(...[0, 1, 2].map((i) => tube(Array.from({ length: 8 }, (_, j): V3 => { const a = (j / 7) * Math.PI * 2; return [i * 0.018, Math.cos(a) * 0.09, Math.sin(a) * 0.08]; }), Array(8).fill(0.013) as number[], 4))), { p: [0.22, -0.03, 0.03] }), { c: '#9c8a63', v: 0.1, line: 0.6 });
  },
});

export const warden = person({
  look: { tunic: '#57583f', trim: '#6b5a3d', sleeve: '#6f6a50', legs: '#4a4035', skin: '#a97b5a', hair: '#8f8a80', bareHead: true, long: 0.5 },
  relax: { spRx: 0.08, hdRx: 0.1, rx: -0.4, rp: -1.55 }, fidgets: [F.pray, F.lookUp, F.shiver], height: 2.02, muzzle: [0, 0, 1.0],
  dress(b) {
    gown(b, 0.6, 0.28, { c: '#57583f', v: 0.1, fade: [-0.62, 0, 0.74] });
    // Cloak sewn from the wood itself: bark at the shoulders, last year's leaves below, a few of them still trying to turn.
    b.part('cape0', xf(cloth({ w0: 0.44, w1: 0.72, len: 0.92, cols: 6, rows: 7, thick: 0.026, curl: 0.13, pleat: 0.02, hem: (u) => 0.12 * Math.sin(u * 11) }), { r: [0, Math.PI, 0] }), { c: (f) => ['#5a5a38', '#6d5a35', '#4a4a32', '#7a4e2e'][f.g % 4]!, v: 0.14, fade: [-1.0, 0, 0.74] }, capeChain(b));
    const bark: Paint = { c: (f) => (f.g % 3 ? '#5b4a3a' : '#6f5c47'), v: 0.14, top: 0.22 }; b.part('chest', cowl(0.14, 1.03), bark); b.part('chest', join(...Array.from({ length: 9 }, (_, i) => { const a = -2.0 + i * 0.5, x = Math.sin(a), z = Math.cos(a); return xf(loft([{ y: -0.12, rx: 0.02, rz: 0.008 }, { y: 0.0, rx: 0.07, rz: 0.016 }, { y: 0.1, rx: 0.05, rz: 0.012 }], { n: 4 }), { p: [x * 0.31, 0.1 + (i % 2) * 0.03, z * 0.235], r: [0.25, a, 0] }); })), bark);
    b.part('chest', join(...[[-0.2, 0.2, 0.16], [0.24, 0.2, 0.06], [0.1, 0.24, 0.17]].map((p, i) => xf(xf(loft([{ y: -0.07, r: 0.004 }, { y: 0, rx: 0.045, rz: 0.01 }, { y: 0.06, r: 0.006 }], { n: 4 }), { r: [0.4, i * 1.4, 0.5] }), { p: p as unknown as V3 }))), { c: PAL.leafWarm, v: 0.12, line: 0.6 });
    // Long grey hair, twigs in it by now on purpose.
    b.part('head', loft([{ y: -0.22, rx: 0.13, rz: 0.05, z: -0.13 }, { y: 0.0, rx: 0.155, rz: 0.085, z: -0.1 }, { y: 0.18, rx: 0.166, rz: 0.135, z: -0.045 }, { y: 0.3, rx: 0.157, rz: 0.158, z: -0.015 }, { y: 0.38, rx: 0.08, rz: 0.09, z: -0.02 }], { n: 9 }), { c: '#8f8a80', v: 0.12 }); b.part('head', join(...[-1, 1].map((s) => tube([[s * 0.14, 0.26, 0.05], [s * 0.165, 0.08, 0.09], [s * 0.15, -0.14, 0.11]], [0.03, 0.034, 0.01], 5))), { c: '#8f8a80', v: 0.12 });
    b.part('head', join(tube([[-0.1, 0.33, 0.06], [-0.18, 0.45, 0.04], [-0.17, 0.56, 0.02]], [0.014, 0.011, 0.002], 4), tube([[-0.17, 0.44, 0.04], [-0.26, 0.5, 0.05]], [0.009, 0.002], 4), tube([[0.09, 0.34, 0.05], [0.15, 0.47, 0.02], [0.22, 0.54, 0.0]], [0.013, 0.01, 0.002], 4), loft([{ y: 0.27, rx: 0.165, rz: 0.17 }, { y: 0.295, rx: 0.163, rz: 0.168 }], { n: 9 })), wood);
    b.part('handR', toGrip(join(tube([[0, -0.98, 0], [0.03, -0.4, 0.01], [-0.02, 0.2, 0], [0.02, 0.7, 0], [-0.04, 0.95, 0]], [0.028, 0.034, 0.032, 0.036, 0.03], 6), tube([[0.02, 0.7, 0], [0.14, 0.84, 0], [0.13, 1.04, 0]], [0.028, 0.022, 0.004], 5), tube([[-0.04, 0.95, 0], [-0.12, 1.08, 0.02], [-0.06, 1.22, 0]], [0.026, 0.02, 0.003], 5))), wood); lantern(b, '#e8b65a', [0, 0.05, 0.03], 0.95);
  },
});
export const corporal = person({
  look: { tunic: '#42646a', trim: '#8c8069', sleeve: '#6a6560', legs: '#4a403a', skin: '#c99b7a', hair: '#7b5236', bareHead: true, long: 0.36 },
  relax: { rx: -0.4, spRx: 0.1, chRx: 0.06, hdRx: 0.02, lx: 0.3, ly: 0.0, lz: 0.3, lh: -0.7, lp: 0, le: 0.3 }, fidgets: [F.shiver, F.lookUp, F.shiver], every: 5, height: 1.94, muzzle: [0, 0, 1.2],
  dress(b) {
    const mail: Paint = { c: (f) => (f.g % 4 === 0 ? '#6d5a50' : '#807a74'), v: 0.12, top: 0.2 };
    b.part('chest', loft([{ y: -0.02, rx: 0.212, rz: 0.168 }, { y: 0.12, rx: 0.248, rz: 0.19, z: 0.01 }, { y: 0.24, rx: 0.222, rz: 0.164 }], { n: 10 }), { ...mail, c: (f) => (Math.abs(f.x) < 0.1 && f.nz > 0.3 ? '#42646a' : '#8a7f72') }); patch(b, 'chest', [0.05, 0.02, 0.192], [0, 0.2, -0.1], 0.09, '#6a7a72');
    // Helmet made for a bigger man, who is not coming back for it.
    b.part('head', xf(loft([{ y: 0.17, rx: 0.2, rz: 0.21 }, { y: 0.2, rx: 0.205, rz: 0.215 }, { y: 0.3, rx: 0.185, rz: 0.195 }, { y: 0.4, rx: 0.11, rz: 0.12 }, { y: 0.46, rx: 0.02, rz: 0.03 }], { n: 9 }), { r: [0.1, 0, 0.12], p: [-0.02, 0.01, 0] }), mail); b.part('head', xf(block(0.036, 0.13, 0.02, { bev: 0.006 }), { p: [0.0, 0.165, 0.215], r: [0.1, 0, 0.12] }), mail); b.part('head', loft([{ y: 0.13, rx: 0.156, rz: 0.12, z: -0.05 }, { y: 0.19, rx: 0.162, rz: 0.166, tx: 0.2 }, { y: 0.225, rx: 0.162, rz: 0.166, tx: 0.2 }], { n: 9, capTop: false, capBot: false }), LINEN);
    // Scarf from home, wound twice. It is the only new thing on him.
    b.part('chest', join(loft([{ y: 0.24, rx: 0.165, rz: 0.155 }, { y: 0.31, rx: 0.17, rz: 0.16, tx: 0.1 }, { y: 0.37, rx: 0.145, rz: 0.14 }], { n: 9 })), { c: '#a34a3c', v: 0.12 }); b.part('chest', xf(cloth({ w0: 0.09, w1: 0.1, len: 0.34, cols: 2, rows: 4, thick: 0.02, hem: (u) => 0.03 * u }), { p: [0.1, 0.26, 0.19], r: [0.06, 0.2, -0.05] }), { c: (f) => (clothRow(f.g, 2) === 2 ? '#d0bd98' : '#a34a3c'), v: 0.1 });
    b.part('foreL', bandage(-0.25, -0.02, 0.07, 5), LINEN); b.part('shinR', bandage(-0.06, 0.05, 0.1, 2), LINEN);
    shaft(b, -0.95, 1.02, 0.022); b.part('handR', toGrip(loft([{ y: 1.0, rx: 0.032, rz: 0.028 }, { y: 1.09, rx: 0.075, rz: 0.018 }, { y: 1.36, rx: 0.004, rz: 0.003 }], { n: 4 })), iron); b.part('chest', band(0.1, 0.16, 0.245, 0.195, 0.026, -0.9, 0, 0.22), hideDark);
  },
});
export const monk = person({
  look: { tunic: '#5a4c42', trim: '#42383a', sleeve: '#5a4c42', legs: '#42383a', skin: '#b58868', hair: '#5a4a40', bareHead: true, long: 0.3 },
  relax: { spRx: 0.18, chRx: 0.12, hdRx: 0.12, rx: -0.3, ry: 0.0, rz: 0.4, rp: -0.1, re: 0.3, lx: 0.2, ly: 0.06, lz: 0.38, lh: -0.4, lp: -0.4, le: 0.3 }, gait: { stride: 0.78 }, fidgets: [F.pray, F.pray, F.lookUp], every: 5, height: 1.92,
  dress(b) {
    gown(b, 0.8, 0.29, { c: (f) => (f.y < -0.68 ? '#3b3130' : '#5a4c42'), v: 0.09, fade: [-0.82, 0, 0.72] }); b.part('chest', cowl(0.14, 1.02), { c: '#4f4239', v: 0.1 });
    b.part('head', hood(1, 0.05, 1.05), { c: (f) => (f.nx * f.x + f.nz * f.z < 0 && f.y < 0.3 ? '#2b2424' : '#4f4239'), v: 0.09 }); b.part('head', xf(block(0.05, 0.016, 0.01), { p: [0.066, 0.157, 0.156], r: [0, 0.4, 0] }), GRIME); b.part('head', xf(block(0.05, 0.016, 0.01), { p: [-0.066, 0.157, 0.156], r: [0, -0.4, 0] }), GRIME);
    b.part('hips', join(tube([[0.14, 0.08, 0.16], [0.16, -0.12, 0.23], [0.15, -0.4, 0.26]], [0.014, 0.014, 0.014], 5), ...[0.06, -0.08, -0.22].map((y) => xf(rock(mulberry32(3), 0.024, { detail: 0, cuts: 0 }), { p: [0.155, y, 0.21 - y * 0.12] }))), { c: '#a59468', v: 0.1 });
    b.sides((_s, n) => b.part(`fore${n}`, warp(loft([{ y: -0.24, rx: 0.1, rz: 0.14, z: -0.045 }, { y: -0.08, rx: 0.09, rz: 0.1, z: -0.01 }, { y: 0.03, rx: 0.08, rz: 0.08 }], { n: 8 }), (x, y, z) => [x, y - (z < -0.08 && y < -0.2 ? 0.06 : 0), z]), { c: (f) => (f.ny < -0.7 ? '#2b2424' : '#5a4c42'), v: 0.1 }));
    // Bell for them, book for him, and a candle on a chain because it is getting dark earlier.
    b.part('handR', join(tube([[0, 0.1, 0], [0, 0, 0], [0, -0.08, 0]], [0.016, 0.018, 0.014], 5), loft([{ y: -0.24, r: 0.088 }, { y: -0.2, r: 0.07 }, { y: -0.12, r: 0.05 }, { y: -0.08, r: 0.02 }], { n: 9 })), { ...brass, c: '#8f7a4c' }); b.part('handR', xf(rock(mulberry32(3), 0.026, { detail: 0, cuts: 0 }), { p: [0, -0.25, 0] }), iron);
    b.part('handL', xf(join(block(0.19, 0.03, 0.24, { bev: 0.006 }), xf(block(0.175, 0.024, 0.225), { p: [0, 0.024, 0] })), { p: [-0.04, 0.09, 0.06], r: [0.3, 0, 0.1] }), { c: (f) => (f.y > 0.105 ? '#d3c6a4' : '#3f3a45'), v: 0.07 });
    b.part('hips', xf(stub(0.036, 0.11, 4), { p: [-0.22, 0.02, 0.1] }), { c: '#d3c6a4', v: 0.06 });
  },
});

const PACK: ExtraBone[] = [{ name: 'pan', parent: 'chest', pos: [-0.34, 1.28, -0.34], drive: { k: 'hang', stiff: 26, swing: 0.5 } }];
export const peddler = person({
  look: { tunic: '#54465a', trim: '#8b7a5c', sleeve: '#66586b', legs: '#453c3e', skin: '#ad7d5c', hair: '#2f2628', long: 0.44 },
  relax: { spRx: 0.2, chRx: 0.12, hdRx: -0.22, rx: -0.3, ry: 0.0, rz: 0.4, rp: -0.6, rh: 0.4, re: 0.4, lx: 0.26, ly: 0.02, lz: 0.42, lh: -0.5, lp: -0.6, le: 0.3 }, gait: { sway: 1.8, stride: 0.86 }, fidgets: [F.hitch, F.lookUp, F.hitch], every: 5, bones: PACK, height: 2.0,
  dress(b) {
    // Coat with a pocket for every town he cannot go back to.
    b.part('chest', cowl(0.1, 1.02), { c: '#463a4c', v: 0.1 }); for (const [x, y, c] of [[-0.12, 0.02, '#7a5a3e'], [0.13, 0.0, '#5f6b5c'], [0.1, 0.1, '#7a5a3e']] as const) patch(b, 'chest', [x, y, 0.19], [0, x * 2.4, x], 0.08, c); patch(b, 'skirtF', [0.1, -0.18, 0.05], [0, 0.4, 0], 0.11, '#7a5a3e');
    // Nose first, then the hat, then him.
    b.part('head', xf(horn([[0, 0.17, 0.14], [0, 0.15, 0.22], [0.01, 0.09, 0.25]], 0.034, 5), {}), { c: '#ad7d5c', v: 0.04, glow: 0.2 }); b.part('head', brim(0.31, 0.2, 0.5, 0.1, 4), { c: '#3f343f', v: 0.1, top: 0.2 }); b.part('head', loft([{ y: 0.3, rx: 0.182, rz: 0.192 }, { y: 0.35, rx: 0.17, rz: 0.18 }], { n: 12 }), { c: '#b9873a', v: 0.1 });
    b.part('head', join(tube([[-0.155, 0.12, 0.02], [-0.175, 0.09, 0.02], [-0.155, 0.065, 0.02]], [0.008, 0.009, 0.008], 4)), brass); b.part('head', join(...[-1, 1].map((s) => horn([[s * 0.01, 0.09, 0.175], [s * 0.05, 0.065, 0.17], [s * 0.09, 0.04, 0.14]], 0.016, 4))), { c: '#2f2628' });
    // The pack: a chest of drawers that has been taught to walk.
    b.part('chest', xf(block(0.52, 0.72, 0.3, { bev: 0.025, tx: 0.92 }), { p: [0, 0.12, -0.36], r: [-0.05, 0, 0.03] }), { c: '#6a4e39', v: 0.1 });
    for (const [x, y, w] of [[-0.12, 0.34, 0.2], [0.12, 0.34, 0.2], [0, 0.14, 0.44], [-0.12, -0.06, 0.2], [0.12, -0.06, 0.2]] as const) { b.part('chest', xf(block(w, 0.16, 0.02, { bev: 0.005 }), { p: [x, y, -0.525], r: [-0.05, 0, 0.03] }), { c: '#83634a', v: 0.12 }); b.part('chest', xf(rock(mulberry32(3), 0.018, { detail: 0, cuts: 0 }), { p: [x, y, -0.545] }), brass); }
    b.part('chest', xf(loft([{ y: -0.34, r: 0.085 }, { y: 0.34, r: 0.085 }], { n: 8 }), { r: [0, 0, Math.PI / 2], p: [0, 0.57, -0.35] }), { c: (f) => (Math.abs(f.x) > 0.2 ? '#8b7a5c' : '#7d3a3e'), v: 0.1 }); for (const s of [-1, 1]) b.part('chest', tube([[s * 0.15, 0.3, -0.2], [s * 0.16, 0.31, 0.05], [s * 0.15, 0.12, 0.2], [s * 0.18, -0.06, 0.05]], [0.022, 0.024, 0.024, 0.02], 4, 0.5), hideDark);
    b.part('pan', join(tube([[0, 0, 0], [0, -0.16, 0]], [0.012, 0.014], 4), xf(dome(OUTLINES.round(0.12, 9), [{ s: 1, z: 0 }, { s: 0.92, z: 0.03 }, { s: 0.86, z: 0.01 }], 0.03), { p: [0, -0.27, 0], r: [0, -Math.PI / 2, 0] })), iron); b.part('chest', join(...[[0.33, 0.2, -0.36], [0.33, 0.0, -0.32]].map((p) => xf(loft([{ y: -0.09, r: 0.045 }, { y: 0.02, r: 0.05 }, { y: 0.06, r: 0.02 }, { y: 0.1, r: 0.022 }], { n: 7 }), { p: p as unknown as V3 }))), { c: (f) => (f.y > 0.1 ? '#4f7a6c' : '#7a4f6c'), v: 0.1, top: 0.24 });
  },
});
export const carter = person({
  look: { tunic: '#5b5046', trim: '#3f3833', sleeve: '#5b5046', legs: '#483f39', skin: '#b98363', hair: '#6b4a34', beard: '#7a5a42', belly: 0.055, boots: '#40342e', long: 0.44 },
  rig: { shoulderX: 0.29 }, relax: { rx: -0.42, ry: -0.18, rz: 0.2, rp: 0.3, lx: 0.4, ly: -0.16, lz: 0.02, lh: 1.9, le: 0.45 }, fidgets: [F.shiver, F.stretchBack, F.lookUp],
  dress(b) {
    // Road coat with three capes, against weather that comes from all sides at once.
    for (const [d, k] of [[0.2, 1.12], [0.12, 1.06], [0.04, 1.0]] as const) b.part('chest', cowl(d, k), { c: d > 0.15 ? '#51473e' : d > 0.1 ? '#5b5046' : '#675b50', v: 0.1 });
    b.part('skirtF', xf(cloth({ w0: 0.42, w1: 0.52, len: 0.56, cols: 5, rows: 4, thick: 0.026, curl: 0.12, flare: 0.05, hem: (u) => 0.03 * Math.sin(u * 9) }), { p: [0, 0.02, 0.06] }), { c: (f) => (clothRow(f.g, 5) >= 3 ? '#473d36' : '#5b5046'), v: 0.1 }); b.part('skirtB', xf(cloth({ w0: 0.46, w1: 0.56, len: 0.62, cols: 5, rows: 4, thick: 0.026, curl: 0.12, flare: 0.05 }), { r: [0, Math.PI, 0], p: [0, 0.02, -0.05] }), { c: (f) => (clothRow(f.g, 5) >= 3 ? '#473d36' : '#5b5046'), v: 0.1 });
    // Flat cap, striped muffler up to the beard.
    b.part('head', warp(loft([{ y: 0.25, rx: 0.175, rz: 0.185 }, { y: 0.29, rx: 0.2, rz: 0.215, z: 0.01 }, { y: 0.34, rx: 0.17, rz: 0.18, z: -0.01 }, { y: 0.37, rx: 0.08, rz: 0.1, z: -0.02 }], { n: 10 }), (x, y, z) => [x, y - (z > 0.14 ? 0.03 : 0), z]), { c: '#4c4a44', v: 0.12 }); b.part('head', xf(block(0.22, 0.018, 0.1, { bev: 0.006, tx: 0.8 }), { p: [0, 0.248, 0.21], r: [0.2, 0, 0] }), { c: '#3f3d39', v: 0.08 });
    b.part('chest', join(...[0, 1, 2].map((i) => loft([{ y: 0.24 + i * 0.045, rx: 0.17 - i * 0.008, rz: 0.158 - i * 0.006, tx: i % 2 ? 0.1 : -0.06 }, { y: 0.285 + i * 0.045, rx: 0.168 - i * 0.01, rz: 0.156 - i * 0.008, tx: i % 2 ? 0.1 : -0.06 }], { n: 9 }))), { c: (f) => (f.y > 0.28 && f.y < 0.34 ? '#c7b48a' : '#8f5a34'), v: 0.1 }); b.part('chest', xf(cloth({ w0: 0.1, w1: 0.11, len: 0.36, cols: 2, rows: 5, thick: 0.02 }), { p: [-0.1, 0.26, 0.22], r: [0.04, -0.2, 0.05] }), { c: (f) => (clothRow(f.g, 2) % 2 ? '#c7b48a' : '#8f5a34'), v: 0.1 });
    // Whip coiled in the fist: for the noise, never the horses.
    shaft(b, -0.16, 0.5, 0.018, hideDark); b.part('handR', toGrip(tube([[0, 0.5, 0], [0.1, 0.44, 0.02], [0.13, 0.25, 0.04], [0.04, 0.12, 0.05], [-0.07, 0.2, 0.04], [-0.05, 0.36, 0.03], [0.07, 0.36, 0.02], [0.09, 0.2, 0.02]], [0.012, 0.012, 0.011, 0.011, 0.01, 0.009, 0.008, 0.004], 5)), { c: '#6b4a34', v: 0.1 });
    b.part('hips', join(...[-0.22, 0.24].map((x) => xf(loft([{ y: -0.06, r: 0.02 }, { y: 0, r: 0.036 }, { y: 0.03, r: 0.012 }], { n: 6 }), { p: [x, -0.02, 0.12] }))), brass);
  },
});
