import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { impAnims } from '../../clips/beast.ts';
import { surgeAnims } from '../../clips/monsters/surge.ts';
import { castGlow, horn } from '../../parts.ts';
import type { ExtraBone, RigSpec } from '../../rig.ts';
import { lump, ring } from '../giants/kit.ts';
import { fire, floating, tongue } from './kit.ts';

/** Firelands: what is left of a house, and what is left of the light in it. */

const blaze = (name: string, parent: string, pos: V3): ExtraBone => ({ name, parent, pos, drive: { k: 'fire', dies: true } });
const HEM = 7;
const RIG = floating({ hip: 0.78, spine: 1.0, chest: 1.36, neck: 1.88, neckZ: 0.2, shX: 0.62, shY: 1.8, arm: 0.52, fore: 0.54, extras: [
  blaze('coreB', 'root', [0, 0, 0]), blaze('coreS', 'spine', [0, 1.0, 0]), blaze('coreC', 'chest', [0, 1.36, 0]), blaze('face', 'head', [0, 1.88, 0.2]), blaze('crown', 'head', [0, 2.2, 0.14]), blaze('back', 'chest', [0, 1.62, -0.24]),
  blaze('burnR', 'padR', [-0.62, 1.84, -0.04]), blaze('burnL', 'padL', [0.62, 1.84, -0.04]), blaze('fistR', 'handR', [-0.62, 0.74, 0]), blaze('fistL', 'handL', [0.62, 0.74, 0]),
  ...Array.from({ length: HEM }, (_, i): ExtraBone => { const a = (i / HEM) * Math.PI * 2 + 0.3, r = i % 2 ? 0.5 : 0.38; return blaze(`hem${i}`, 'root', [Math.sin(a) * r, 0, Math.cos(a) * r]); }),
  { name: 'door', parent: 'chest', pos: [0, 1.5, 0.36], drive: { k: 'cloth', stiff: 34, lift: 0.03, back: 0, min: -0.12, max: 0.5, flutter: 1 } }, { name: 'glowC', parent: 'chest', pos: [0, 2.5, 0.5], drive: { k: 'glow' } },
  ...[0, 1, 2, 3].map((i): ExtraBone => ({ name: `ash${i}`, parent: 'root', pos: [Math.sin(i * 1.9) * (0.8 + i * 0.09), 0.9 + i * 0.42, Math.cos(i * 1.9) * (0.8 + i * 0.09)], drive: { k: 'orbit', rate: 0.9 + i * 0.13, bob: 0.2, tumble: 1.6 } })),
] });

const CHAR: Paint = { v: 0.16, top: 0.26, c: (f) => (f.g % 7 === 3 ? '#4a3a3c' : '#2c2428') }, COAL: Paint = { v: 0.1, c: (f) => (f.g % 3 === 0 ? '#ff8a2a' : f.g % 3 === 1 ? '#5a2a22' : '#2c2428'), glow: (f) => (f.g % 3 === 0 ? 0.9 : 0), top: 0.1 };
/** A beam from `a` to `b` that has been through a fire: square, waisted where it burnt longest, the end a stump. */
function beam(a: V3, b: V3, w: number, seed = 1): Poly {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = mulberry32(seed), at = (t: number): V3 => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], k = 0.3 + g() * 0.4;
  return tube([at(0), at(0.04), at(k), at(0.9), at(1)], [w * 0.8, w, w * 0.78, w * 0.94, w * 0.4], 4);
}

/** Somebody's house, to begin with. It still has the door. */
export const fireElemental: CharacterDefinition = {
  rig: RIG, anim: surgeAnims(RIG, { end: 'gutter', lean: 0.45, breath: 1.8, rate: 3.4, flinch: 0.9 }), height: 2.7, radius: 0.8, rim: '#ffb060', rimStrength: 0.9,
  muzzle: { bone: 'handR', at: [0, 0, 0.3] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: '#ff9a3c',
  build(b) {
    // Flame first: three bells of it, one over the other, so it can be snuffed out and leave the timber standing in its own ash.
    b.part('coreB', join(tongue(1.25, 0.4, 0.15, 9)), fire(1.35)); b.part('coreS', loft([{ y: -0.3, r: 0.24 }, { y: 0.02, r: 0.3 }, { y: 0.36, r: 0.36, z: 0.02 }, { y: 0.56, r: 0.2 }], { n: 9 }), { c: (f) => (f.y < 0.0 ? '#ff8a26' : f.y < 0.22 ? '#ffa432' : '#ffbe48'), glow: 1, v: 0.07, line: 0.3 });
    b.part('coreC', loft([{ y: -0.1, rx: 0.32, rz: 0.28 }, { y: 0.16, rx: 0.42, rz: 0.32, z: 0.02 }, { y: 0.42, rx: 0.42, rz: 0.27 }, { y: 0.6, rx: 0.2, rz: 0.18, z: 0.05 }], { n: 9 }), { c: (f) => (f.y < 0.06 ? '#ff9a2e' : f.y < 0.34 ? '#ffb23c' : '#ffcf62'), glow: 1, v: 0.07, line: 0.3 });
    b.part('back', join(...[[-0.26, 0.7, -0.3], [0.02, 1.0, 0.34], [0.28, 0.76, 0.3]].map(([x, h, k]) => xf(tongue(h!, 0.17, k!), { p: [x!, 0, 0], r: [-0.42, 0, -x! * 0.9] }))), fire(1.0));
    for (let i = 0; i < HEM; i++) { const a = (i / HEM) * Math.PI * 2 + 0.3; b.part(`hem${i}`, xf(tongue(i % 2 ? 0.5 : 0.8, i % 2 ? 0.17 : 0.2, i % 2 ? 0.5 : -0.4), { r: [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3] }), fire(i % 2 ? 0.52 : 0.8)); }
    // Face: the only cool places in it.
    b.part('face', loft([{ y: -0.1, rx: 0.12, rz: 0.12, z: 0.02 }, { y: 0.04, rx: 0.2, rz: 0.17, z: 0.02 }, { y: 0.22, rx: 0.23, rz: 0.18 }, { y: 0.4, rx: 0.15, rz: 0.13, z: -0.02 }], { n: 9 }), { c: (f) => (f.nz > 0.35 ? '#ffe89a' : '#ffb63a'), glow: 1, v: 0.03, line: 0.4 });
    const hole: Paint = { c: '#4a0f0a', line: 0, v: 0, top: 0 }; for (const s of [-1, 1]) b.part('face', xf(block(0.12, 0.085, 0.05, { bev: 0.02, tx: 0.7 }), { p: [s * 0.095, 0.17, 0.17], r: [0, s * 0.35, s * 0.4] }), hole); b.part('face', join(...[-0.1, -0.034, 0.034, 0.1].map((x, i) => xf(loft([{ y: -0.055 - (i % 3 ? 0.03 : 0), rx: 0.012, rz: 0.016 }, { y: 0.0, rx: 0.036, rz: 0.02 }, { y: 0.034 - Math.abs(x) * 0.1, rx: 0.02, rz: 0.018 }], { n: 4, phase: 0.78 }), { p: [x, 0.0, 0.185 - Math.abs(x) * 0.42], r: [0, x * 3.4, 0] }))), hole);
    b.part('crown', join(tongue(0.72, 0.2, 0.35, 6), xf(tongue(0.46, 0.13, -0.5), { p: [-0.14, 0, 0], r: [0, 0, 0.4] }), xf(tongue(0.42, 0.12, 0.5), { p: [0.15, 0, 0], r: [0, 0, -0.44] })), fire(0.72));
    // The frame. Rafters crossed over it as they were over the gable, a tie beam for shoulders, the lintel for a brow.
    b.part('chest', join(beam([0.74, -0.06, -0.12], [-0.5, 1.5, -0.24], 0.1, 3), beam([-0.74, -0.06, -0.18], [0.44, 1.3, -0.3], 0.1, 5)), CHAR); b.part('chest', beam([-0.78, 0.43, 0.02], [0.78, 0.47, 0.02], 0.105, 7), CHAR); b.part('chest', join(...[-0.3, 0.3].map((x) => beam([x, 0.44, 0.2], [x * 0.7, -0.52, 0.2], 0.062, 9 + x))), CHAR);
    b.part('chest', join(lump(2, 0.07, [1, 1, 1], [-0.5, 1.5, -0.24]), lump(3, 0.065, [1, 1, 1], [0.44, 1.3, -0.3])), COAL); b.part('head', xf(block(0.56, 0.1, 0.16, { bev: 0.02, tx: 0.94 }), { p: [0.01, 0.285, 0.12], r: [0.12, 0, -0.07] }), CHAR); b.part('head', xf(block(0.3, 0.02, 0.012), { p: [0.02, 0.278, 0.206], r: [0.12, 0, -0.07] }), { c: '#ff8a2a', glow: 1, line: 0 });
    // The door, on its one hinge. The knocker survived; nobody has used it since.
    const plank = (x: number, l: number, top: number): Poly => xf(block(0.115, l, 0.045, { bev: 0.012 }), { p: [x, top - l / 2, 0.02] });
    b.part('door', join(plank(-0.18, 0.72, 0.03), plank(-0.06, 0.86, 0.05), plank(0.06, 0.62, 0.05), plank(0.18, 0.78, 0.02)), { v: 0.14, top: 0.2, c: (f) => (f.y < -0.5 ? '#2c2428' : f.g % 5 === 2 ? '#7a4436' : '#5f3a34') }); b.part('door', join(...[-0.18, -0.06, 0.06, 0.18].map((x, i) => xf(block(0.1, 0.03, 0.05), { p: [x, [-0.69, -0.81, -0.57, -0.76][i]!, 0.02] }))), { c: '#ff8a2a', glow: 1, line: 0, v: 0 });
    b.part('door', join(xf(block(0.5, 0.05, 0.03), { p: [0, -0.1, 0.05] }), xf(block(0.42, 0.05, 0.03), { p: [-0.03, -0.46, 0.05] }), xf(ring(0.055, 0.055, 0.013, 8, 4), { p: [0.1, -0.3, 0.075], r: [1.57, 0, 0] }), xf(rock(mulberry32(2), 0.026, { detail: 0, cuts: 0 }), { p: [0.1, -0.245, 0.06] })), { c: '#6f6a70', v: 0.1, top: 0.3 });
    b.sides((s, n) => {
      b.part(`burn${n}`, join(xf(tongue(0.62, 0.19, s * 0.4), { r: [-0.2, 0, -s * 0.35] }), xf(tongue(0.4, 0.13, -s * 0.5), { p: [s * 0.14, -0.04, 0.06], r: [0, 0, -s * 0.8] })), fire(0.62));
      b.part(`arm${n}`, beam([0, 0.1, 0], [0, -0.56, 0], 0.095, 4 + s), CHAR); b.part(`fore${n}`, join(beam([-s * 0.05, 0.08, 0.02], [0, -0.56, 0.02], 0.085, 6 + s), beam([s * 0.08, 0.0, -0.05], [s * 0.05, -0.5, -0.04], 0.06, 8 + s)), CHAR); b.part(`fore${n}`, join(ring(0.14, 0.13, 0.018, 8, 4, [0.01 * s, -0.2, 0]), ring(0.14, 0.13, 0.018, 8, 4, [0.01 * s, -0.4, 0])), { c: '#6f6a70', v: 0.12, top: 0.3 });
      b.part(`fist${n}`, join(lump(5, 0.2, [1, 0.95, 1.05], [0, -0.06, 0], [0, 0, 0], 0.12), ...[-0.12, 0.02, 0.14].map((z, i) => xf(tongue(0.4 + (i % 2) * 0.14, 0.1, s * 0.4, 4), { p: [s * 0.06, 0.06, z], r: [z * 1.4, 0, -s * 0.3] }))), { ...fire(0.7, -0.2), line: 0.35 }); b.part(`hand${n}`, join(...[-0.12, -0.03, 0.06, 0.14].map((z, i) => horn([[-s * 0.02, -0.12, z], [s * 0.06, -0.3, z * 1.2], [-s * 0.08, -0.44 + (i % 2) * 0.04, z * 1.3]], 0.045, 4))), CHAR); castGlow(b, `glow${n}`, 0.24);
    }); castGlow(b, 'glowC', 0.34);
    for (let i = 0; i < 4; i++) b.part(`ash${i}`, xf(block(0.05 + (i % 2) * 0.05, 0.09, 0.03, { bev: 0.01 }), { r: [i, i * 2, 0] }), COAL);
  },
};

const WICK: RigSpec = {
  hipY: 0.44, hipW: 0.14, thigh: 0.18, shin: 0.17, ankle: 0.07, toe: 0.12, heel: 0.05, spineY: 0.52, chestY: 0.66, neckY: 0.86, neckZ: 0.03, shoulderX: 0.25, shoulderY: 0.8, upperArm: 0.22, foreArm: 0.22,
  extras: [{ name: 'jaw', parent: 'head', pos: [0, 0.93, 0.08], drive: { k: 'jaw' } }, { name: 'flame', parent: 'head', pos: [0.01, 1.3, 0], drive: { k: 'fire', dies: true } }, { name: 'snuff', parent: 'hips', pos: [-0.24, 0.5, 0.04], drive: { k: 'cloth', stiff: 16, lift: 0.06, back: 0, min: -0.6, max: 0.6, flutter: 1.4 } }, ...[0, 1].map((i): ExtraBone => ({ name: `drop${i}`, parent: 'head', pos: [i ? 0.2 : -0.17, 1.1, i ? 0.02 : 0.1], drive: { k: 'cloth', stiff: 60, lift: 0, back: 0, min: -0.2, max: 0.3, flutter: 1 } }))],
};
/** Cinderwick. A candle nobody blew out. It carries the snuffer itself, on a string, so that nobody else can. */
export const cinderwick: CharacterDefinition = {
  rig: WICK, anim: impAnims(WICK), height: 1.5, radius: 0.45, rim: '#ffcf8a', rimStrength: 0.9, muzzle: { bone: 'handR', at: [0, 0, 0.2] }, castTint: '#ffb040',
  build(b) {
    const wax: Paint = { v: 0.07, top: 0.12, glow: 0.16, c: (f) => (f.y > 0.24 ? '#fff0c8' : f.ny < -0.3 ? '#c79a62' : f.g % 6 === 0 ? '#e0bf86' : '#f6e0ac') }, tallow: Paint = { ...wax, c: (f) => (f.ny < -0.2 ? '#c79a62' : f.g % 5 === 0 ? '#e0bf86' : '#f6e0ac') }, brass: Paint = { c: (f) => (f.g % 6 === 0 ? '#8a5f22' : '#cf963a'), v: 0.1, top: 0.32 }, cord: Paint = { c: (f) => (f.g % 3 ? '#3a2e30' : '#6a4a3a'), v: 0.1 }, lit: Paint = { c: '#ffb43c', glow: 1, line: 0, v: 0 };
    // Stub of a body, run over itself so often that it has a coat.
    b.part('hips', loft([{ y: -0.13, r: 0.17 }, { y: -0.02, r: 0.225 }, { y: 0.08, r: 0.21 }], { n: 10 }), tallow); b.part('spine', loft([{ y: -0.06, r: 0.2 }, { y: 0.18, r: 0.195 }], { n: 10 }), tallow); b.part('chest', loft([{ y: -0.05, r: 0.195 }, { y: 0.12, r: 0.215 }, { y: 0.24, r: 0.16 }], { n: 10 }), tallow);
    const run = (a: number, l: number, w: number): Poly => tube([[Math.sin(a) * 0.15, 0.24, Math.cos(a) * 0.15], [Math.sin(a) * 0.225, 0.1, Math.cos(a) * 0.225], [Math.sin(a) * 0.235, 0.1 - l * 0.6, Math.cos(a) * 0.235], [Math.sin(a) * 0.23, 0.1 - l, Math.cos(a) * 0.23]], [w * 0.8, w, w * 0.85, w * 1.15], 5); b.part('chest', join(...[0.3, 0.95, 1.7, 2.4, 3.1, 3.8, 4.5, 5.2, 5.8].map((a, i) => run(a, 0.16 + ((i * 7) % 4) * 0.07, 0.045 + (i % 3) * 0.01))), tallow);
    // The dish it was sold with, worn as a skirt, handle behind.
    b.part('hips', loft([{ y: -0.1, r: 0.22 }, { y: -0.115, r: 0.33 }, { y: -0.03, r: 0.385 }, { y: -0.025, r: 0.36 }, { y: -0.09, r: 0.3 }], { n: 12, capTop: false, capBot: false }), brass); b.part('hips', xf(ring(0.085, 0.085, 0.022, 10, 5), { p: [0, -0.05, -0.45], r: [0, 0, 1.57] }), brass);
    // Head: the top third of the candle, burnt hollow, with the light coming out where a face would be.
    b.part('head', loft([{ y: -0.04, r: 0.17 }, { y: 0.08, r: 0.225, z: 0.01 }, { y: 0.26, r: 0.235, z: 0.01 }, { y: 0.37, r: 0.22 }, { y: 0.43, r: 0.245 }, { y: 0.4, r: 0.17 }], { n: 11 }), { ...wax, c: (f) => (f.y > 0.36 ? '#fff0c8' : f.g % 7 === 0 ? '#d3bd94' : '#ecdcb6'), glow: (f) => (f.y > 0.3 ? 0.34 : 0.18) }); b.part('head', loft([{ y: 0.37, r: 0.19 }, { y: 0.405, r: 0.18 }], { n: 9 }), { c: '#ffe08a', glow: 0.9, line: 0, v: 0 }); b.part('head', tube([[0, 0.38, 0], [0.012, 0.44, 0], [-0.004, 0.5, 0.01]], [0.018, 0.018, 0.012], 5), { c: '#2a2022', line: 0.5 });
    b.part('head', join(...[0.7, 2.2, 3.4, 4.4, 5.6].map((a, i) => { const l = 0.2 + (i % 3) * 0.08; return tube([[Math.sin(a) * 0.22, 0.42, Math.cos(a) * 0.22], [Math.sin(a) * 0.252, 0.32, Math.cos(a) * 0.252], [Math.sin(a) * 0.245, 0.42 - l, Math.cos(a) * 0.245]], [0.04, 0.036, 0.05], 5); })), tallow);
    for (const s of [-1, 1]) { b.part('head', xf(block(0.11, 0.095, 0.05, { bev: 0.025, tx: 0.55 }), { p: [s * 0.098, 0.225, 0.212], r: [0.04, s * 0.4, s * 0.5] }), lit); b.part('head', xf(block(0.13, 0.035, 0.05, { bev: 0.01 }), { p: [s * 0.1, 0.292, 0.222], r: [0, s * 0.38, s * 0.42] }), tallow); }
    // Grin cut like a turnip lantern's: a lit band, wax teeth across it.
    b.part('head', loft([{ y: 0.035, rx: 0.2, rz: 0.2, z: 0.024 }, { y: 0.125, rx: 0.226, rz: 0.222, z: 0.02 }], { n: 9, arc: [-1.0, 1.0], thick: 0.01 }), lit); b.part('head', join(...[-0.72, -0.28, 0.16, 0.6].map((a, i) => xf(loft([{ y: 0, rx: 0.03, rz: 0.014 }, { y: -0.06 - (i % 2) * 0.02, r: 0.006 }], { n: 4 }), { p: [Math.sin(a) * 0.236, 0.135, Math.cos(a) * 0.234 + 0.02], r: [0, a, 0] }))), wax); b.part('jaw', loft([{ y: -0.1, r: 0.15, z: -0.06 }, { y: -0.03, r: 0.2, z: -0.06 }, { y: 0.0, r: 0.19, z: -0.06 }], { n: 10 }), wax); b.part('jaw', join(...[-0.5, -0.06, 0.38].map((a) => xf(loft([{ y: 0, rx: 0.026, rz: 0.014 }, { y: 0.055, r: 0.006 }], { n: 4 }), { p: [Math.sin(a) * 0.2, -0.02, Math.cos(a) * 0.2 - 0.055], r: [0, a, 0] }))), wax);
    b.part('flame', join(tongue(0.5, 0.13, 0.4, 7)), fire(0.5)); b.part('flame', xf(tongue(0.26, 0.07, 0.2, 5), { p: [0, 0.01, 0.075] }), { c: '#fff6d0', glow: 1, line: 0, v: 0 }); for (const i of [0, 1]) b.part(`drop${i}`, tube([[0, 0.02, 0], [0, -0.06, 0.01], [0, -0.13 - i * 0.05, 0.005]], [0.02, 0.018, 0.036], 5), tallow);
    b.part('snuff', join(tube([[0, 0.02, 0], [0, -0.1, 0]], [0.007, 0.007], 3)), cord); b.part('snuff', loft([{ y: -0.3, r: 0.085 }, { y: -0.27, r: 0.085 }, { y: -0.13, r: 0.022 }, { y: -0.1, r: 0.028 }], { n: 8 }), brass);
    // Arms and legs are wick: they smoulder at the ends.
    b.sides((s, n) => {
      b.part(`pad${n}`, lump(3, 0.075, [1, 0.9, 1], [0, 0.0, 0]), tallow); b.part(`arm${n}`, tube([[0, 0.02, 0], [s * 0.012, -0.1, 0.01], [0, -0.23, 0]], [0.038, 0.034, 0.034], 6), cord); b.part(`fore${n}`, tube([[0, 0.02, 0], [-s * 0.012, -0.1, 0.01], [0, -0.21, 0]], [0.036, 0.036, 0.042], 6), cord); b.part(`fore${n}`, loft([{ y: -0.24, r: 0.066 }, { y: -0.12, r: 0.05 }, { y: -0.07, r: 0.03 }], { n: 7 }), tallow); b.part(`hand${n}`, lump(5, 0.082, [1, 0.9, 1.1], [0, -0.01, 0]), tallow);
      b.part(`hand${n}`, join(...[-0.055, 0.005, 0.06].map((z) => horn([[0, -0.04, z], [-s * 0.02, -0.12, z * 1.4 + 0.02], [-s * 0.07, -0.17, z * 1.5 + 0.05]], 0.03, 4))), { c: (f) => (f.y < -0.1 ? '#ffb43c' : '#4a3a3a'), glow: (f) => (f.y < -0.1 ? 1 : 0), line: 0.5 }); castGlow(b, `glow${n}`, 0.1);
      b.part(`leg${n}`, tube([[0, 0.02, 0], [0, -0.18, 0]], [0.05, 0.04], 6), cord); b.part(`shin${n}`, tube([[0, 0.02, 0], [0, -0.17, 0]], [0.04, 0.042], 6), cord); b.part(`foot${n}`, loft([{ y: -0.07, rx: 0.085, rz: 0.13, z: 0.04 }, { y: -0.03, rx: 0.078, rz: 0.11, z: 0.035 }, { y: 0.03, r: 0.046 }], { n: 8 }), tallow);
    });
  },
};
