import { mulberry32 } from '@frontier/shared';
import { blade, block, isBladeEdge, join, loft, rock, tube, warp, xf, type Facet, type Paint } from '../../../materials/geo/index.ts';
import { toGrip, type CharacterDefinition } from '../../body.ts';
import { withPosture } from '../../clips/folk.ts';
import { cleaveCast } from '../../clips/sabre.ts';
import { shambleAnims } from '../../clips/shamble.ts';
import { swordShieldAnims } from '../../clips/swordshield.ts';
import { limb } from '../../parts.ts';
import type { RigSpec } from '../../rig.ts';
import { bareFoot, clawHand, deadHead, flesh, FROZEN, ICE, icicles, rag, ragPaint } from './kit.ts';

/** Frost dead: a soldier of the kingdom under the ice. It kept him, and it has been growing on him ever since. */
const RIG: RigSpec = {
  hipY: 0.92, hipW: 0.14, thigh: 0.39, shin: 0.37, ankle: 0.13, toe: 0.18, heel: 0.08,
  spineY: 1.05, chestY: 1.24, neckY: 1.58, neckZ: 0.05, shoulderX: 0.34, shoulderY: 1.5, upperArm: 0.33, foreArm: 0.32,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 1.6, 0.06], drive: { k: 'jaw' } },
    { name: 'skirtF', parent: 'hips', pos: [0, 0.98, 0.17], drive: { k: 'skirt', face: 'F', amount: 0.7 } }, { name: 'skirtB', parent: 'hips', pos: [0, 0.98, -0.16], drive: { k: 'skirt', face: 'B', amount: 0.7 } },
    { name: 'breath', parent: 'head', pos: [0, 1.62, 0.3], drive: { k: 'float', bob: 0.02, rate: 1.1 } },
  ],
};
const drill = swordShieldAnims(RIG), stiff = shambleAnims(RIG, { sp: 0.14, ch: 0.12, hd: -0.12, loll: -0.14, heavy: 1.2, thick: 0.24 });
export const frostDead: CharacterDefinition = {
  rig: RIG, height: 2.05, radius: 0.6, headScale: 1.1, rim: '#d2f2ff', rimStrength: 1.05, muzzle: { bone: 'handR', at: [0, 0, 0.8] }, glows: [], castTint: '#7fd8ff',
  // Drilled once, thawed never: his old blows, at the pace of something that creaks.
  anim: { ...withPosture(RIG, drill, { hipY: -0.05, spRx: 0.16, chRx: 0.12, hdRx: -0.1, hdRz: -0.14, rx: -0.42, ry: -0.24, rz: 0.24, rh: -0.1, rp: 0.7, lx: 0.44, ly: -0.3, lz: 0.16, lh: 0.4, lp: 0.5, le: 0.2 }, { spRx: 0.18, hdRx: -0.2, rp: -0.8, ry: 0.0, lx: 0.42, ly: 0.0, lz: 0.36, lp: -0.3 }, { stride: 0.84, lift: 0.55, bob: 0.06, sway: 2.4, lean: 0.24 }), casts: { ...stiff.casts, swing: cleaveCast(RIG, 1400) }, clips: { ...drill.clips, slam: stiff.clips.slam!, shout: stiff.clips.shout!, throw: stiff.clips.throw!, nova: stiff.clips.slam! }, death: stiff.death, idle: { breath: 0.3, rate: 0.8, sway: 1.4 }, flinch: 0.7, fidgets: stiff.fidgets },
  build(b) {
    const skin = flesh(FROZEN), mail: Paint = { c: (f: Facet) => (f.g % 5 === 1 ? '#5a6472' : '#454e5c'), v: 0.13, top: 0.28 }, iron: Paint = { c: (f) => (f.g % 6 === 1 ? '#6d625c' : '#6b7886'), v: 0.12, top: 0.32 }, fur: Paint = { c: (f) => (f.g % 3 ? '#8d8a84' : '#c9ced0'), v: 0.12, top: 0.22 }, rnd = mulberry32(5);
    b.part('hips', loft([{ y: -0.16, rx: 0.15, rz: 0.14 }, { y: 0.0, rx: 0.215, rz: 0.18 }, { y: 0.14, rx: 0.2, rz: 0.165 }], { n: 9 }), mail);
    b.part('spine', loft([{ y: -0.05, rx: 0.2, rz: 0.165 }, { y: 0.1, rx: 0.205, rz: 0.17 }, { y: 0.22, rx: 0.24, rz: 0.19 }], { n: 10 }), mail);
    b.part('chest', loft([{ y: -0.07, rx: 0.24, rz: 0.19 }, { y: 0.08, rx: 0.31, rz: 0.225, sq: 0.2 }, { y: 0.22, rx: 0.32, rz: 0.22, sq: 0.2 }, { y: 0.32, rx: 0.2, rz: 0.16 }], { n: 11 }), mail);
    b.part('chest', tube([[0, 0.28, 0.02], [0, 0.36, 0.05], [0, 0.4, 0.06]], [0.1, 0.085, 0.08], 7), skin);
    // Fur he pulled up round his neck at the end. It did not help.
    b.part('chest', join(...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); return tube([[x * 0.17, 0.33, z * 0.15], [x * 0.3, 0.31, z * 0.24], [x * 0.36, 0.18 - (i % 2) * 0.05, z * 0.29]], [0.07, 0.066, 0.004], 5); })), fur);
    b.part('hips', loft([{ y: 0.06, rx: 0.22, rz: 0.19 }, { y: 0.13, rx: 0.217, rz: 0.187 }], { n: 10 }), { c: '#4a3a34', v: 0.1 });
    const wool = ragPaint('#5a4a52', '#a9bcc6', 5, 4);
    b.part('skirtF', rag(0.34, 0.46, 1, { tear: 0.08 }), wool); b.part('skirtB', xf(rag(0.38, 0.48, 3, { tear: 0.1 }), { r: [0, Math.PI, 0] }), wool);
    b.part('skirtF', icicles([[[-0.13, -0.42, 0.0], 0.14], [[-0.04, -0.5, 0.01], 0.2], [[0.06, -0.45, 0.01], 0.13], [[0.14, -0.4, 0.0], 0.17]]), ICE);
    // The ice: a shell over the left half, spikes on the shoulder, a beard of it, one eye under it.
    b.part('chest', warp(loft([{ y: -0.02, rx: 0.32, rz: 0.24, z: 0.02 }, { y: 0.12, rx: 0.36, rz: 0.28, z: 0.02 }, { y: 0.26, rx: 0.33, rz: 0.25 }], { n: 11, arc: [0.15, 2.6], thick: 0.05 }), (x, y, z) => [x * (1 + 0.04 * Math.sin(y * 30 + z * 20)), y - 0.05 * Math.sin(x * 14), z * (1 + 0.04 * Math.sin(x * 22))]), ICE);
    b.part('padL', b.mir(1, join(...[[0.02, 0.06, 0.06, 0.36, 0.1], [0.08, 0.05, -0.04, 0.5, 0.26], [0.13, 0.02, 0.04, 0.3, 0.6], [0.03, 0.06, -0.12, 0.34, 0.2], [0.12, 0.0, -0.13, 0.24, 0.7]].map(([x, y, z, h, r], i) => xf(loft([{ y: -0.05, r: 0.05 }, { y: h! * 0.4, r: 0.052 }, { y: h!, r: 0.002 }], { n: 5, phase: i }), { p: [x!, y!, z!], r: [z! * -1.6, 0, -r!] })))), ICE);
    deadHead(b, 1.0, FROZEN, '#9fe8ff', {});
    b.part('jaw', icicles([[[-0.055, -0.03, 0.08], 0.11], [[-0.02, -0.045, 0.11], 0.18], [[0.02, -0.045, 0.11], 0.15], [[0.055, -0.03, 0.08], 0.09]]), ICE);
    b.part('head', loft([{ y: 0.19, rx: 0.156, rz: 0.178, z: -0.01 }, { y: 0.25, rx: 0.16, rz: 0.182, z: -0.012 }, { y: 0.34, rx: 0.125, rz: 0.145, z: -0.02 }, { y: 0.41, rx: 0.05, rz: 0.06, z: -0.025 }], { n: 10 }), iron);
    b.part('head', join(xf(block(0.036, 0.15, 0.024, { bev: 0.006, tx: 0.7 }), { p: [0, 0.155, 0.178] }), loft([{ y: 0.19, rx: 0.163, rz: 0.186, z: -0.01 }, { y: 0.22, rx: 0.163, rz: 0.186, z: -0.01 }], { n: 10 })), { c: '#8b8f92', v: 0.1, top: 0.3 });
    b.part('head', join(xf(rock(rnd, 0.1, { detail: 0, cuts: 0, rough: 0.2, squash: [0.6, 1.1, 0.9] }), { p: [0.12, 0.23, 0.08] }), xf(loft([{ y: -0.02, r: 0.035 }, { y: 0.22, r: 0.002 }], { n: 5 }), { p: [0.1, 0.32, 0.02], r: [0.1, 0, -0.35] })), ICE);
    b.part('breath', join(...[0, 1, 2].map((i) => xf(rock(mulberry32(i), 0.026 + i * 0.01, { detail: 0, cuts: 0 }), { p: [0.02 * Math.sin(i * 2), i * 0.03, i * 0.055] }))), { c: '#dff4fa', v: 0, line: 0, glow: 0.4 });
    b.sides((s, n) => {
      if (s < 0) b.part('padR', b.mir(s, xf(loft([{ y: -0.16, rx: 0.14, rz: 0.17, sq: 0.35 }, { y: -0.02, rx: 0.15, rz: 0.18, sq: 0.35 }, { y: 0.08, rx: 0.08, rz: 0.1 }], { n: 8 }), { p: [0.05, 0.03, 0], r: [0, 0, -0.35] })), iron);
      b.part(`arm${n}`, limb(0.33, 0.09, 0.072), mail); b.part(`fore${n}`, limb(0.32, 0.07, 0.058, { bulge: 0.14 }), skin);
      if (s > 0) { b.part('foreL', warp(loft([{ y: -0.34, rx: 0.1, rz: 0.11 }, { y: -0.18, rx: 0.11, rz: 0.12 }, { y: -0.02, rx: 0.085, rz: 0.09 }], { n: 6 }), (x, y, z) => [x * (1 + 0.1 * Math.sin(y * 40)), y, z]), ICE); clawHand(b, s, n, 0.13, 1.25, { ...ICE, glow: 0.2 }, ICE); b.part('foreL', icicles([[[0.0, -0.1, -0.11], 0.2], [[0.03, -0.2, -0.12], 0.24], [[-0.02, -0.3, -0.1], 0.16]]), ICE); }
      else { b.part('foreR', loft([{ y: -0.28, rx: 0.075, rz: 0.08 }, { y: -0.08, rx: 0.092, rz: 0.096 }], { n: 8 }), iron); clawHand(b, s, n, 0.12, 0.7, skin, { c: '#3a4656', v: 0.05 }); }
      b.part(`leg${n}`, limb(0.39, 0.125, 0.09, { bulge: 0.06 }), { c: '#5a4a52', v: 0.12 }); b.part(`shin${n}`, limb(0.37, 0.085, 0.06, { bulge: 0.12 }), skin);
      b.part(`shin${n}`, warp(loft([{ y: -0.34, rx: 0.085, rz: 0.09 }, { y: -0.08, rx: 0.105, rz: 0.11 }], { n: 8 }), (x, y, z) => [x, y - (y > -0.1 ? 0.03 * Math.sin(Math.atan2(x, z) * 5) : 0), z]), fur);
      bareFoot(b, n, 0.13, 0.26, 0.07, { c: '#4a3a34', v: 0.1 }, { c: '#4a3a34', v: 0.05 });
    });
    // Axe of the watch; the edge is more ice than iron by now.
    b.part('handR', toGrip(tube([[0, -0.4, 0], [0.01, 0.2, 0], [0, 0.86, 0]], [0.024, 0.027, 0.026], 6)), { c: '#5b4637', v: 0.12 });
    b.part('handR', toGrip(xf(blade([{ y: -0.02, l: 0.05, r: 0.055, t: 0.034 }, { y: 0.1, l: 0.06, r: 0.065, t: 0.03 }, { y: 0.2, l: 0.13, r: 0.12, t: 0.018 }, { y: 0.27, l: 0.19, r: 0.15, t: 0.004 }]), { p: [0, 0.72, 0], r: [0, 0, Math.PI / 2] })), { c: (f) => (isBladeEdge(f.g) ? '#bfe6f2' : '#6b7886'), v: 0.1, top: 0.12 });
    b.part('handR', toGrip(join(...[[-0.27, 0.62, 0.16, 1.2], [-0.29, 0.74, 0.2, 1.5], [-0.26, 0.86, 0.14, 1.9]].map(([x, y, h, r]) => xf(loft([{ y: 0, r: 0.022 }, { y: h!, r: 0.002 }], { n: 5 }), { p: [x!, y!, 0], r: [0, 0, r!] })), xf(rock(mulberry32(2), 0.06, { detail: 0, cuts: 0, rough: 0.2 }), { p: [0.04, 0.74, 0] }))), ICE);
  },
};
