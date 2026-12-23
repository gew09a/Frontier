import { mulberry32 } from '@frontier/shared';
import { join, loft, rock, tube, xf, type Paint, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { phantomAnims } from '../../clips/phantom.ts';
import { castGlow, horn } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { at3, flake, GLOAM, hooks, moon, solid, streamer, thinning, violet } from './kit.ts';

/**
 * The eclipse horror. The cult asked for the light to be put out, and this came down to do it and has
 * not left. It has the sun's place where a head would be, four arms to hold it there, and it does not
 * stand on the ground so much as reach down to it.
 */
const RIG: RigSpec = {
  hipY: 1.42, hipW: 0.12, thigh: 0.56, shin: 0.56, ankle: 0.12, toe: 0.14, heel: 0.06,
  spineY: 1.6, chestY: 1.9, neckY: 2.52, neckZ: 0.06, shoulderX: 0.5, shoulderY: 2.24, upperArm: 0.62, foreArm: 0.66,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 2.98, 0.1], drive: { k: 'jaw' } },
    // Lower pair: they follow the upper one, a heartbeat late.
    ...([-1, 1] as const).flatMap((s): ExtraBone[] => { const n = s < 0 ? 'R' : 'L'; return [{ name: `arm2${n}`, parent: 'chest', pos: [s * 0.36, 1.92, 0.02], drive: { k: 'echo', of: s < 0 ? 'armR' : 'armL', lag: 0.22, mul: 0.85, add: [0.35, 0, -s * 0.12] } }, { name: `fore2${n}`, parent: `arm2${n}`, pos: [s * 0.36, 1.4, 0.02], drive: { k: 'echo', of: s < 0 ? 'foreR' : 'foreL', lag: 0.26, mul: 0.9, add: [-0.3, 0, 0] } }]; }),
    ...Array.from({ length: 9 }, (_, i): ExtraBone => { const p = at3(i * 0.698, 0.2, 1.36, 0.17); return { name: `leg${i}a`, parent: 'hips', pos: p, drive: { k: 'cloth', stiff: 13 + (i % 3) * 4, lift: 0.08, back: p[2] < -0.05 ? 0.16 : p[2] > 0.08 ? -0.1 : 0.02, min: -0.5, max: 1.1, side: p[0] * 1.1, flutter: 1.7 } }; }),
    ...Array.from({ length: 9 }, (_, i): ExtraBone => { const p = at3(i * 0.698, 0.2, 0.78, 0.17); return { name: `leg${i}b`, parent: `leg${i}a`, pos: p, drive: { k: 'cloth', stiff: 10 + (i % 3) * 3, lift: 0.05, back: 0.03, min: -0.6, max: 0.9, side: -p[0] * 0.5, flutter: 2.6 } }; }),
    ...Array.from({ length: 8 }, (_, i): ExtraBone => ({ name: `piece${i}`, parent: 'head', pos: [Math.sin(i * 0.785 + 0.3) * (0.98 + (i % 2) * 0.16), 3.0 + Math.cos(i * 0.785 + 0.3) * (0.98 + (i % 2) * 0.16), -0.05], drive: { k: 'float', bob: 0.05, rate: 0.7 + (i % 3) * 0.2, spin: 0.5, orbit: 0.06 } })),
    ...[-1, 1].map((s): ExtraBone => ({ name: s < 0 ? 'robeR' : 'robeL', parent: 'chest', pos: [s * 0.3, 2.3, -0.2], drive: { k: 'cloth', stiff: 18, lift: 0.08, back: 0.14, min: 0, max: 1.1, side: s * 0.12, flutter: 1.5 } })),
    { name: 'glowC', parent: 'chest', pos: [0, 1.96, 0.62], drive: { k: 'glow' } },
  ],
};
const DISC = 0.62, UP = 0.48;
const set = withPosture(RIG, phantomAnims(RIG, { lunge: 0.45, slow: 1.55 }), { spRx: 0.05, hdRx: 0.02, rx: -0.6, ry: -0.02, rz: 0.24, rp: -0.3, re: 0.75, lx: 0.6, ly: 0.04, lz: 0.24, lp: -0.3, le: 0.75 }, { rx: -0.62, ry: 0.2, rz: 0.24, rp: -0.8, re: 0.9, lx: 0.62, ly: 0.24, lz: 0.24, lp: -0.8, le: 0.9 });
export const eclipseHorror: CharacterDefinition = {
  rig: RIG, size: 1.75, height: 3.6, radius: 1.0, reach: 2.6, rim: '#d8ccff', rimStrength: 1.4, muzzle: { bone: 'head', at: [0, UP, 0.3] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: GLOAM.violet,
  anim: { ...set, idle: { breath: 1.3, rate: 0.75, sway: 0.7 }, flinch: 0.2 },
  build(b) {
    const skin: Paint = { v: 0.1, top: 0.34, c: (f) => (f.g % 6 === 1 ? '#544c82' : f.g % 6 === 3 ? GLOAM.dark : '#3f3964') }, bone: Paint = { v: 0.08, top: 0.28, c: (f) => (f.g % 5 === 0 ? '#8880b4' : '#b3abd6') };
    b.part('hips', loft([{ y: -0.2, rx: 0.2, rz: 0.17 }, { y: 0.0, rx: 0.2, rz: 0.165 }, { y: 0.2, rx: 0.15, rz: 0.12 }], { n: 9 }), skin);
    b.part('spine', loft([{ y: -0.05, rx: 0.15, rz: 0.12 }, { y: 0.14, rx: 0.13, rz: 0.1 }, { y: 0.32, rx: 0.21, rz: 0.16 }], { n: 9 }), skin);
    b.part('chest', loft([{ y: -0.06, rx: 0.21, rz: 0.17 }, { y: 0.14, rx: 0.36, rz: 0.24 }, { y: 0.34, rx: 0.46, rz: 0.24, z: -0.02 }, { y: 0.48, rx: 0.3, rz: 0.19, z: -0.03 }, { y: 0.58, rx: 0.12, rz: 0.11 }], { n: 11 }), skin);
    b.part('chest', tube([[0, 0.5, 0], [0, 0.62, 0.05], [0, 0.72, 0.05]], [0.12, 0.085, 0.1], 7), skin);
    // Breast torn open by the light behind it, and ribs folded back like the doors of a shrine.
    b.part('chest', xf(loft([{ y: -0.24, rx: 0.02, rz: 0.02 }, { y: -0.08, rx: 0.1, rz: 0.04 }, { y: 0.08, rx: 0.12, rz: 0.045 }, { y: 0.24, rx: 0.02, rz: 0.02 }], { n: 7 }), { p: [0, 0.16, 0.22], r: [-0.08, 0, 0] }), moon);
    b.part('chest', join(...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => { const y = -0.04 + i * 0.12, l = 0.2 + 0.08 * Math.sin(i + 0.5); return horn([[s * 0.13, y, 0.2], [s * 0.24, y + 0.01, 0.2 + l * 0.8], [s * 0.36, y + 0.05, 0.22 + l], [s * 0.44, y + 0.12, 0.16 + l]], 0.034, 5); }))), bone);
    b.part('chest', join(...[-1, 1].flatMap((s) => [[0.3, 0.44, -0.06, 0.42], [0.42, 0.36, -0.1, 0.5], [0.18, 0.5, -0.12, 0.34], [0.36, 0.42, -0.2, 0.44]].map(([x, y, z, l]) => horn([[s * x!, y!, z!], [s * (x! + l! * 0.35), y! + l! * 0.35, z! - 0.05], [s * (x! + l! * 0.42), y! + l! * 0.95, z! - 0.12]], 0.06, 5)))), bone);
    // The disc, black, and round it all the light there was.
    b.part('head', xf(loft([{ y: -0.035, r: DISC * 0.94 }, { y: 0.0, r: DISC }, { y: 0.035, r: DISC * 0.94 }], { n: 26 }), { r: [Math.PI / 2, 0, 0], p: [0, UP, 0.02] }), { c: '#17142a', v: 0.04, top: 0 });
    b.part('head', xf(tube(Array.from({ length: 27 }, (_, i): V3 => { const a = (i / 26) * Math.PI * 2; return [Math.sin(a) * DISC * 1.03, Math.cos(a) * DISC * 1.03, 0]; }), Array.from({ length: 27 }, (_, i) => 0.03 + 0.016 * Math.sin(i * 1.9)), 5), { p: [0, UP, 0.0] }), { ...moon, line: 0.5 });
    const flames = (from: number, n: number, l: (i: number) => number, r: number, turn: number): ReturnType<typeof join> => join(...Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2, k = l(i), sw = 0.16; return tube([[Math.sin(a) * from, UP + Math.cos(a) * from, -0.02], [Math.sin(a + sw * 0.4) * (from + k * 0.5), UP + Math.cos(a + sw * 0.4) * (from + k * 0.5), -0.03], [Math.sin(a + sw) * (from + k), UP + Math.cos(a + sw) * (from + k), -0.05]], [r, r * 0.75, 0.002], 4); }));
    b.part('head', flames(DISC * 1.02, 13, (i) => 0.24 + 0.14 * ((i * 5) % 4) / 3, 0.055, 0), { c: (f) => (Math.hypot(f.x, f.y - UP) > DISC * 1.32 ? GLOAM.wisp : GLOAM.moon), glow: 0.95, v: 0, top: 0, line: 0.5 });
    b.part('head', flames(DISC * 0.98, 13, (i) => 0.16 + 0.1 * ((i * 3) % 4) / 3, 0.06, 0.24), violet);
    // Something in the middle of it looks. The lids are its jaw.
    b.part('head', xf(loft([{ y: -0.26, rx: 0.004, rz: 0.01 }, { y: -0.1, rx: 0.075, rz: 0.025 }, { y: 0.1, rx: 0.075, rz: 0.025 }, { y: 0.26, rx: 0.004, rz: 0.01 }], { n: 7 }), { p: [0, UP, 0.055], r: [0, 0, 0] }), violet); b.part('head', xf(rock(mulberry32(4), 0.05, { detail: 0, cuts: 0, squash: [0.5, 1.6, 0.5] }), { p: [0, UP, 0.078] }), moon);
    for (const s of [-1, 1]) b.part('head', tube([[s * 0.01, UP - 0.32, 0.05], [s * 0.1, UP - 0.12, 0.075], [s * 0.1, UP + 0.12, 0.075], [s * 0.01, UP + 0.32, 0.05]], [0.008, 0.028, 0.028, 0.008], 5), { c: '#3f3964', v: 0.08, top: 0.2 });
    b.part('head', join(...[0.5, 1.9, 3.6, 5.1].map((a, i) => tube([[Math.sin(a) * 0.16, UP + Math.cos(a) * 0.16, 0.055], [Math.sin(a + 0.1) * 0.34, UP + Math.cos(a + 0.1) * 0.34, 0.055], [Math.sin(a - 0.05 * i) * 0.56, UP + Math.cos(a - 0.05 * i) * 0.56, 0.05]], [0.003, 0.009, 0.004], 4))), { c: GLOAM.violet, glow: 0.7, v: 0, top: 0, line: 0 });
    for (let i = 0; i < 8; i++) b.part(`piece${i}`, flake(0.1 + (i % 3) * 0.035, i + 5), { v: 0.12, top: 0.3, c: (f) => (f.g % 3 ? '#544c82' : '#8f86c4') });
    for (let i = 0; i < 9; i++) {
      const w = 0.13 + (i % 2) * 0.025, a = b.bone(`leg${i}a`), c = b.bone(`leg${i}b`);
      b.part(`leg${i}a`, tube([[0, 0.1, 0], [0, -0.2, 0], [0.01, -0.58, 0.0], [-0.01, -0.95, 0.01], [0.0, -1.2 - (i % 3) * 0.07, 0.05]], [w * 0.8, w, w * 0.72, w * 0.42, 0.002], 6, 0.6), thinning(0.1, -1.25), (_x, y) => { const t = Math.min(1, Math.max(0, (-y - 0.44) / 0.28)); return [[a, 1 - t], [c, t]]; });
    }
    b.sides((s, n) => {
      b.part(`robe${n}`, join(streamer(0.26, 1.5, 6 + s, 0.2), xf(streamer(0.2, 1.25, 10 + s, 0.22), { p: [s * 0.17, -0.02, 0.03] }), xf(streamer(0.14, 1.7, 14 + s, 0.24), { p: [-s * 0.13, 0, -0.02] })), thinning(0.05, -1.65));
      const arm = (up: string, fore: string, a: number, f: number, k: number): void => {
        b.part(up, tube([[0, 0.06, 0], [0, -a * 0.3, 0.02], [0, -a * 0.75, 0], [0, -a, 0]], [0.125 * k, 0.11 * k, 0.07 * k, 0.076 * k], 7), skin);
        b.part(fore, tube([[0, 0.04, 0], [0, -f * 0.28, -0.02], [0, -f * 0.8, 0], [0, -f, 0]], [0.08 * k, 0.092 * k, 0.056 * k, 0.062 * k], 7), thinning(0.2, -f * 1.5)); b.part(fore, join(horn([[0, 0.02, -0.04], [0, 0.1, -0.16], [0, 0.26, -0.24]], 0.05 * k, 5), horn([[0, -f * 0.35, -0.05], [0, -f * 0.25, -0.13], [0, -f * 0.1, -0.17]], 0.03 * k, 4)), bone);
      };
      b.part(`pad${n}`, loft([{ y: -0.14, rx: 0.1, rz: 0.11 }, { y: 0.0, rx: 0.13, rz: 0.14 }, { y: 0.12, rx: 0.06, rz: 0.07 }], { n: 8 }), skin);
      arm(`arm${n}`, `fore${n}`, 0.62, 0.66, 1); arm(`arm2${n}`, `fore2${n}`, 0.52, 0.56, 0.82);
      b.part(`hand${n}`, hooks(s, 0.25, 1.4), solid); b.part(`fore2${n}`, xf(hooks(s, 0.2, 1.35), { p: [0, -0.56, 0] }), solid);
      castGlow(b, `glow${n}`, 0.15, [0, -0.24, 0.08]);
    });
    castGlow(b, 'glowC', 0.3);
  },
};
