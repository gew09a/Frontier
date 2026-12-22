import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, tube, warp, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { ritualAnims } from '../../clips/ritual.ts';
import { castGlow, horn } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { skirtWeights } from '../mage.ts';
import { barnacles, SHELL, weeds, WEED } from './kit.ts';

/** Bog wraith: peat, roots and a wisp. The bog took her in one piece and has been handing her back in this one. */
const WISP = '#d2ff8a', DEEP = '#7fc24e';
const RIG: RigSpec = {
  hipY: 1.12, hipW: 0.1, thigh: 0.44, shin: 0.44, ankle: 0.1, toe: 0.14, heel: 0.06,
  spineY: 1.26, chestY: 1.46, neckY: 1.8, neckZ: 0.12, shoulderX: 0.28, shoulderY: 1.72, upperArm: 0.42, foreArm: 0.46,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.8, 0.16], drive: { k: 'jaw' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 1.14, 0.1], drive: { k: 'cloth', stiff: 24, lift: 0.08, back: 0.0, min: -0.25, max: 1.0, flutter: 1.3 } }, { name: 'skirtB', parent: 'hips', pos: [0, 1.14, -0.1], drive: { k: 'cloth', stiff: 18, lift: 0.12, back: 0.1, min: -0.2, max: 1.3, flutter: 1.4 } },
    { name: 'skirtR', parent: 'hips', pos: [-0.1, 1.14, 0], drive: { k: 'cloth', stiff: 21, lift: 0.1, back: 0.03, min: -0.2, max: 1.1, flutter: 1.5 } }, { name: 'skirtL', parent: 'hips', pos: [0.1, 1.14, 0], drive: { k: 'cloth', stiff: 22, lift: 0.1, back: 0.03, min: -0.2, max: 1.1, flutter: 1.3 } },
    { name: 'tail', parent: 'skirtB', pos: [0, 0.6, -0.24], drive: { k: 'cloth', stiff: 13, lift: 0.1, back: 0.1, min: -0.3, max: 1.2, flutter: 2 } },
    { name: 'hair0', parent: 'head', pos: [0, 2.1, -0.06], drive: { k: 'cloth', stiff: 20, lift: 0.12, back: 0.12, min: 0, max: 1.4, flutter: 1.6 } }, { name: 'hair1', parent: 'hair0', pos: [0, 1.7, -0.12], drive: { k: 'cloth', stiff: 15, lift: 0.08, back: 0.05, min: -0.2, max: 1.2, flutter: 2.4 } },
    ...[0, 1, 2].map((i): ExtraBone => ({ name: `wisp${i}`, parent: 'root', pos: [Math.sin(i * 2.1 + 0.6) * 0.6, 1.1 + i * 0.42, Math.cos(i * 2.1 + 0.6) * 0.5], drive: { k: 'float', bob: 0.16, rate: 0.9 + i * 0.25, orbit: 0.2, spin: 1 } })),
    { name: 'glowC', parent: 'chest', pos: [0, 2.5, 0.3], drive: { k: 'glow' } }, { name: 'heart', parent: 'chest', pos: [0, 1.54, 0.06], drive: { k: 'float', bob: 0.02, rate: 1.3 } },
  ],
};
const set = ritualAnims(RIG);
export const bogWraith: CharacterDefinition = {
  rig: RIG, height: 2.3, radius: 0.6, rim: '#d8f5b0', rimStrength: 1.05, muzzle: { bone: 'handL', at: [0, -0.1, 0.1] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: DEEP,
  anim: { ...set, idle: { breath: 1.1, rate: 1.0, sway: 1.8 } },
  build(b) {
    const peat: Paint = { v: 0.15, top: 0.26, c: (f) => (f.g % 6 === 1 ? '#74764a' : f.g % 6 === 4 ? '#574a38' : '#6a5a43') }, root: Paint = { c: (f) => (f.g % 4 === 0 ? '#a08c62' : '#7a6749'), v: 0.13, top: 0.24 }, wisp: Paint = { c: WISP, glow: 1, v: 0, top: 0, line: 0 };
    const w = skirtWeights(b, 0.02, 0.34), tail = b.bone('tail');
    // A skirt of mud that never finishes running off, thinning to roots.
    b.part('hips', warp(loft([{ y: -0.7, rx: 0.24, rz: 0.25, z: -0.09 }, { y: -0.46, rx: 0.25, rz: 0.24, z: -0.05 }, { y: -0.18, rx: 0.2, rz: 0.18, z: -0.01 }, { y: 0.04, rx: 0.145, rz: 0.125 }, { y: 0.16, rx: 0.13, rz: 0.11 }], { n: 14, capBot: false }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.12 * Math.sin(a * 5 + y * 6) * Math.min(1, 0.2 - y); return [x * k, y - (y < -0.65 ? 0.12 + 0.16 * Math.max(0, Math.sin(a * 5)) : 0), z * k]; }), peat, (x, y, z) => (y > -0.42 || z > 0.05 ? w(x, y, z) : [[tail, 0.7], [b.bone('skirtB'), 0.3]]));
    b.part('hips', join(...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7, r = 0.14 + (i % 3) * 0.03, x = Math.sin(a), z = Math.cos(a) - 0.25, l = 0.36 + (i % 4) * 0.09; return tube([[x * r, -0.5, z * r - 0.04], [x * r * 1.25 + 0.03 * Math.sin(i * 3), -0.68, z * r * 1.2 - 0.07], [x * r * 0.9, -0.68 - l * 0.55, z * r * 1.3 - 0.1], [x * r * 1.2 + 0.04 * Math.cos(i * 5), -0.68 - l, z * r * 1.5 - 0.16]], [0.03, 0.026, 0.016, 0.002], 5); })), root, (x, y, z) => (y > -0.55 ? w(x, y, z) : [[tail, 0.8], [b.bone('skirtB'), 0.2]]));
    b.part('spine', loft([{ y: -0.04, rx: 0.115, rz: 0.1 }, { y: 0.1, rx: 0.1, rz: 0.085 }, { y: 0.22, rx: 0.15, rz: 0.12 }], { n: 9 }), peat);
    // Ribs are roots, wound round the light.
    b.part('chest', join(...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => { const y = -0.04 + i * 0.078, k = 0.8 + 0.2 * Math.sin(i + 0.6); return tube([[s * 0.02, y + 0.05, -0.13], [s * 0.17 * k, y + 0.06, -0.09], [s * 0.215 * k, y, 0.02], [s * 0.14 * k, y - 0.05, 0.13], [s * -0.03, y - 0.055 + 0.02 * s, 0.16]], [0.02, 0.026, 0.026, 0.022, 0.006], 5); }))), root);
    b.part('chest', loft([{ y: -0.1, rx: 0.13, rz: 0.06, z: -0.1 }, { y: 0.12, rx: 0.2, rz: 0.08, z: -0.1 }, { y: 0.28, rx: 0.22, rz: 0.12, z: -0.05 }, { y: 0.36, rx: 0.1, rz: 0.09, z: 0.02 }], { n: 9 }), peat);
    b.part('chest', tube([[0, 0.28, 0.0], [0, 0.36, 0.07], [0, 0.42, 0.13]], [0.07, 0.055, 0.06], 7), peat);
    b.part('heart', rock(mulberry32(6), 0.085, { detail: 1, cuts: 0, rough: 0.16 }), wisp);
    // Long face like a drowned mask, mouth too far down, eyes that are holes with a light a long way in.
    b.part('head', loft([{ y: -0.02, rx: 0.055, rz: 0.06, z: 0.06 }, { y: 0.08, rx: 0.095, rz: 0.1, z: 0.035 }, { y: 0.19, rx: 0.12, rz: 0.13, z: 0.0 }, { y: 0.29, rx: 0.11, rz: 0.125, z: -0.02 }, { y: 0.37, rx: 0.045, rz: 0.055, z: -0.03 }], { n: 9 }), { v: 0.1, top: 0.2, c: (f) => (f.nz > 0.3 ? '#a8a57c' : '#747252') });
    b.part('head', join(...[-1, 1].map((s) => xf(loft([{ y: -0.05, rx: 0.018, rz: 0.012 }, { y: 0.0, rx: 0.036, rz: 0.016 }, { y: 0.045, rx: 0.02, rz: 0.012 }], { n: 7 }), { p: [s * 0.05, 0.18, 0.115], r: [0, s * 0.35, s * 0.35] }))), { c: '#1c1a14', v: 0, line: 0 });
    b.part('head', join(...[-1, 1].map((s) => xf(rock(mulberry32(3), 0.015, { detail: 0, cuts: 0, rough: 0 }), { p: [s * 0.05, 0.175, 0.132] }))), wisp);
    b.part('jaw', join(xf(loft([{ y: -0.15, rx: 0.02, rz: 0.018, z: 0.0 }, { y: -0.08, rx: 0.045, rz: 0.03, z: 0.0 }, { y: 0.0, rx: 0.06, rz: 0.04, z: -0.02 }], { n: 7 }), {})), { c: '#a8a57c', v: 0.1 }); b.part('jaw', xf(loft([{ y: -0.08, rx: 0.02, rz: 0.01 }, { y: 0.0, rx: 0.04, rz: 0.014 }, { y: 0.05, rx: 0.026, rz: 0.01 }], { n: 7 }), { p: [0, 0.0, 0.024] }), { c: '#1c1a14', v: 0, line: 0 });
    // Antler of drift wood on one side; hair that used to be hair.
    b.part('head', join(tube([[-0.08, 0.3, 0.0], [-0.19, 0.44, -0.03], [-0.2, 0.62, -0.08], [-0.3, 0.76, -0.1]], [0.034, 0.028, 0.02, 0.002], 5), tube([[-0.19, 0.46, -0.03], [-0.32, 0.5, 0.02], [-0.38, 0.6, 0.05]], [0.022, 0.016, 0.002], 5), tube([[-0.2, 0.6, -0.07], [-0.12, 0.7, -0.04], [-0.12, 0.8, 0.0]], [0.018, 0.013, 0.002], 5), tube([[0.08, 0.31, 0.0], [0.15, 0.4, -0.02], [0.14, 0.47, -0.03]], [0.032, 0.026, 0.02], 5)), root);
    const tress: V3[] = [[-0.11, 0.0, 0.08], [-0.13, 0.0, 0.0], [-0.08, 0.02, -0.07], [0.0, 0.03, -0.09], [0.08, 0.02, -0.07], [0.13, 0.0, 0.0], [0.11, 0.0, 0.08]], hw = (_x: number, y: number) => (y > -0.35 ? [[b.bone('hair0'), 1]] : [[b.bone('hair1'), 1]]) as [number, number][];
    b.part('hair0', weeds(tress, (i) => 0.78 + (i % 3) * 0.16, 0.055, 4), { ...WEED, c: (f) => (f.g % 3 ? '#4a5a38' : '#5f6b3c') }, hw);
    b.part('chest', weeds([[-0.24, 0.27, 0.06], [-0.27, 0.25, -0.03], [0.25, 0.27, 0.05], [0.28, 0.25, -0.04], [0.12, 0.3, 0.1]], (i) => 0.36 + (i % 2) * 0.2, 0.05, 8), WEED); b.part('chest', barnacles([[[0.22, 0.27, -0.06], 0.036], [[-0.2, 0.28, -0.08], 0.042], [[-0.14, 0.31, -0.04], 0.03]]), SHELL);
    for (const i of [0, 1, 2]) { b.part(`wisp${i}`, rock(mulberry32(i + 2), 0.045 + i * 0.008, { detail: 0, cuts: 0, rough: 0.2 }), wisp); b.part(`wisp${i}`, horn([[0, 0.02, -0.02], [0.02, 0.06, -0.08], [0.0, 0.12, -0.17]], 0.03, 4), { ...wisp, c: DEEP, glow: 0.8 }); }
    b.sides((s, n) => {
      // Arms of two roots each, twisted; fingers that keep growing.
      b.part(`arm${n}`, join(tube([[0, 0.05, 0], [0.03 * s, -0.12, 0.03], [-0.02 * s, -0.27, -0.02], [0, -0.43, 0]], [0.055, 0.042, 0.036, 0.036], 6), tube([[-0.02 * s, 0.02, -0.02], [-0.035 * s, -0.14, -0.02], [0.03 * s, -0.28, 0.02], [0, -0.42, 0.01]], [0.03, 0.026, 0.022, 0.02], 5)), root);
      b.part(`fore${n}`, join(tube([[0, 0.02, 0], [-0.025 * s, -0.16, 0.02], [0.02 * s, -0.32, -0.01], [0, -0.46, 0]], [0.042, 0.036, 0.03, 0.03], 6), tube([[0.02 * s, 0, 0.01], [0.03 * s, -0.17, -0.02], [-0.02 * s, -0.32, 0.02], [0, -0.45, 0]], [0.024, 0.02, 0.018, 0.016], 5)), root);
      b.part(`fore${n}`, weeds([[0, -0.06, -0.03], [0.02 * s, -0.2, -0.03], [0, -0.34, -0.02]], (i) => 0.26 - i * 0.04, 0.045, 12 + s), WEED);
      b.part(`hand${n}`, join(...[-0.06, -0.02, 0.025, 0.065].map((z, i) => tube([[0, 0, z * 0.6], [s * 0.05, -0.1, z * 1.2], [s * 0.03, -0.22 - (i % 2) * 0.05, z * 1.7], [-s * 0.05, -0.34 - (i % 2) * 0.07, z * 1.8]], [0.02, 0.018, 0.013, 0.001], 4)), tube([[-s * 0.02, 0, 0.04], [-s * 0.06, -0.08, 0.09], [-s * 0.08, -0.17, 0.09]], [0.018, 0.015, 0.001], 4)), root);
      castGlow(b, `glow${n}`, 0.08, [0, -0.14, 0.06]);
    });
    castGlow(b, 'glowC', 0.17);
  },
};
