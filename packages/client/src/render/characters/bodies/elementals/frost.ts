import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Facet, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { CharacterDefinition } from '../../body.ts';
import { surgeAnims } from '../../clips/monsters/surge.ts';
import { castGlow } from '../../parts.ts';
import type { ExtraBone } from '../../rig.ts';
import { lump } from '../giants/kit.ts';
import { crystal, floating } from './kit.ts';

/** Frosthollow. The ice keeps what it takes, and now and then takes it for a walk. */

const RIG = floating({ hip: 1.0, spine: 1.22, chest: 1.56, neck: 2.16, neckZ: 0.16, shX: 0.7, shY: 2.02, arm: 0.54, fore: 0.6, extras: [
  { name: 'glowC', parent: 'chest', pos: [0, 2.7, 0.5], drive: { k: 'glow' } }, { name: 'lamp', parent: 'chest', pos: [0.15, 1.62, 0.32], drive: { k: 'pulse', amount: 0.14, rate: 2.6 } }, { name: 'jaw', parent: 'head', pos: [0, 2.2, 0.14], drive: { k: 'jaw' } },
  ...[0, 1, 2, 3, 4].map((i): ExtraBone => ({ name: `shard${i}`, parent: 'root', pos: [Math.sin(i * 1.257 + 0.4) * (0.95 + (i % 2) * 0.2), 0.5 + (i % 3) * 0.55, Math.cos(i * 1.257 + 0.4) * (0.95 + (i % 2) * 0.2)], drive: { k: 'orbit', rate: 0.5, bob: 0.12, tumble: 0.2 } })),
] });

const dice = (f: Facet): number => { const s = Math.sin(f.g * 17.1 + f.x * 61.7 + f.y * 23.9) * 43758.5453; return s - Math.floor(s); };
/** Ice: white where it looks up, blue where it looks down, and one facet in five that catches the sky. */
const ICE: Paint = { v: 0.06, top: 0.2, glow: 0.12, c: (f) => { const d = dice(f); return f.ny > 0.45 ? '#f1fbff' : d > 0.8 ? '#d5f1fb' : f.ny < -0.3 ? '#4a83b4' : d < 0.34 ? '#6ba6cf' : '#98cce6'; } }, DEEP: Paint = { v: 0.07, top: 0.16, glow: 0.1, c: (f) => { const d = dice(f); return f.ny > 0.5 ? '#a9d6ea' : d < 0.4 ? '#2f5f92' : '#4a83b4'; } }, SNOW: Paint = { c: (f) => (f.ny > 0 ? '#f7fcff' : '#c3dcea'), v: 0.03, top: 0.08 };
/** Shards standing out of one place: [x, y, z, length, thickness, lean x, lean z][]. */
const cluster = (list: readonly (readonly [number, number, number, number, number, number, number])[], n = 5): Poly => join(...list.map(([x, y, z, l, r, rx, rz], i) => xf(crystal(l, r, n + (i % 2)), { p: [x, y, z], r: [rx, i * 0.7, rz] })));

/** He went out to look for the others. His lantern is still lit. */
export const frostElemental: CharacterDefinition = {
  rig: RIG, anim: surgeAnims(RIG, { end: 'fall', slow: 1.08, lean: 0.24, breath: 0.4, rate: 1.1, flinch: 0.45 }), height: 2.95, radius: 0.85, rim: '#e6fbff', rimStrength: 1.05,
  muzzle: { bone: 'handR', at: [0, -0.2, 0.2] }, castMuzzle: { bone: 'glowC', at: [0, 0, 0] }, glows: ['glowC', 'glowL', 'glowR'], castTint: '#a8ecff',
  build(b) {
    // Hangs like something under a roof: all of it points at the ground and none of it touches.
    b.part('hips', join(...[[0, 0, 0.94, 0.2, 0, 0], [0.2, 0.12, 0.66, 0.13, 0.12, 0.14], [-0.2, 0.1, 0.72, 0.13, 0.1, -0.16], [0.05, -0.22, 0.6, 0.13, -0.16, 0.03], [0.27, -0.1, 0.46, 0.11, -0.1, 0.28], [-0.26, -0.12, 0.5, 0.11, -0.12, -0.26], [0.02, 0.24, 0.44, 0.1, 0.22, 0]].map(([x, z, l, r, rx, rz], i) => xf(crystal(l!, r!, 5), { p: [x!, 0.06, z!], r: [Math.PI + rx!, i * 0.8, rz!] }))), ICE); b.part('hips', loft([{ y: -0.12, r: 0.26 }, { y: 0.1, r: 0.36 }, { y: 0.24, r: 0.26 }], { n: 7 }), DEEP); b.part('spine', loft([{ y: -0.08, rx: 0.26, rz: 0.24 }, { y: 0.18, rx: 0.24, rz: 0.22 }, { y: 0.4, rx: 0.36, rz: 0.3 }], { n: 7 }), DEEP);
    // The block. Dark behind, clear in front, and somebody in between.
    b.part('chest', loft([{ y: -0.12, rx: 0.34, rz: 0.28, sq: 0.3 }, { y: 0.16, rx: 0.52, rz: 0.36, sq: 0.35 }, { y: 0.46, rx: 0.56, rz: 0.32, sq: 0.35 }, { y: 0.62, rx: 0.3, rz: 0.22, sq: 0.2 }], { n: 9 }), ICE); const pane = loft([{ y: -0.16, rx: 0.2, rz: 0.03 }, { y: -0.02, rx: 0.33, rz: 0.045 }, { y: 0.32, rx: 0.37, rz: 0.05 }, { y: 0.52, rx: 0.2, rz: 0.03 }], { n: 6 }); b.part('chest', xf(pane, { p: [0, 0.02, 0.345], r: [-0.02, 0, 0] }), { c: (f) => (f.nz > 0.4 ? '#c3e8f6' : '#f1fbff'), glow: 0.2, v: 0.03, top: 0 });
    const man: Paint = { c: '#56809f', line: 0, v: 0.04, top: 0 }, faint: Paint = { c: '#83aec6', line: 0, v: 0.03, top: 0 }, z = 0.398, flat = (p: readonly V3[], r: readonly number[]): Poly => tube(p, r, 5, 0.3); b.part('chest', join(xf(rock(mulberry32(3), 0.07, { detail: 1, cuts: 0, rough: 0, squash: [0.85, 1.1, 0.3] }), { p: [-0.04, 0.37, z] }), flat([[-0.04, 0.3, z], [-0.05, 0.16, z + 0.004], [-0.04, 0.02, z - 0.004]], [0.05, 0.095, 0.075])), man); b.part('chest', join(flat([[-0.09, 0.26, z], [-0.19, 0.3, z], [-0.21, 0.42, z - 0.01]], [0.035, 0.03, 0.026]), flat([[0.02, 0.24, z], [0.1, 0.14, z + 0.004], [0.14, 0.16, z + 0.004]], [0.035, 0.03, 0.024])), man); b.part('chest', join(flat([[-0.07, 0.04, z - 0.004], [-0.09, -0.12, z - 0.02]], [0.045, 0.03]), flat([[0.0, 0.04, z - 0.004], [0.03, -0.1, z - 0.02]], [0.045, 0.03])), faint);
    b.part('chest', xf(join(tube([[-0.06, -0.03, 0], [-0.03, 0.03, 0], [0.03, 0.03, 0], [0.06, -0.03, 0]], [0.012, 0.014, 0.014, 0.012], 4)), { p: [-0.04, 0.43, z + 0.012] }), man); b.part('lamp', xf(rock(mulberry32(2), 0.052, { detail: 0, cuts: 0, squash: [0.8, 1.2, 0.35] }), { p: [0, 0, 0.09] }), { c: '#ffc45a', glow: 1, line: 0, v: 0 });
    // Everything above the shoulders is growing.
    b.part('chest', cluster([[0, 0.42, -0.24, 1.46, 0.19, -0.34, 0.04], [-0.24, 0.4, -0.2, 1.18, 0.16, -0.36, 0.36], [0.25, 0.4, -0.2, 1.26, 0.16, -0.4, -0.32], [-0.42, 0.32, -0.16, 0.86, 0.14, -0.34, 0.72], [0.44, 0.32, -0.16, 0.8, 0.14, -0.34, -0.74], [-0.1, 0.4, -0.3, 0.8, 0.13, -0.8, 0.2], [0.14, 0.38, -0.3, 0.7, 0.13, -0.86, -0.2]]), ICE); b.part('chest', join(...[[-0.36, 0.56, 0.06], [0.02, 0.6, -0.08], [0.36, 0.55, 0.05]].map(([x, y, q], i) => lump(i + 5, 1, [0.17, 0.07, 0.17], [x!, y!, q!], [0, i, 0], 0.12))), SNOW);
    // A face like the front of a helmet: a ridge, two slits, a beard of icicles.
    b.part('head', loft([{ y: -0.08, rx: 0.13, rz: 0.14 }, { y: 0.1, rx: 0.2, rz: 0.2, z: 0.02 }, { y: 0.28, rx: 0.19, rz: 0.19 }, { y: 0.42, rx: 0.08, rz: 0.1 }], { n: 7 }), DEEP); b.part('head', loft([{ y: -0.02, rx: 0.1, rz: 0.13, z: 0.07 }, { y: 0.13, rx: 0.17, rz: 0.18, z: 0.06 }, { y: 0.3, rx: 0.16, rz: 0.17, z: 0.05 }, { y: 0.5, rx: 0.03, rz: 0.05, z: 0.0 }], { n: 6, phase: 0.52 }), ICE); b.part('head', xf(crystal(0.42, 0.05, 4), { p: [0, 0.12, 0.23], r: [-0.12, 0.78, 0] }), ICE);
    for (const s of [-1, 1]) { b.part('head', xf(block(0.13, 0.036, 0.04, { bev: 0.008 }), { p: [s * 0.095, 0.16, 0.195], r: [0, s * 0.52, s * 0.26] }), { c: '#eaffff', glow: 1, line: 0, v: 0 }); b.part('head', xf(crystal(0.36, 0.07, 5), { p: [s * 0.15, 0.24, 0.0], r: [-0.3, 0, -s * 0.8] }), ICE); }
    b.part('jaw', loft([{ y: -0.12, rx: 0.07, rz: 0.06, z: 0.07 }, { y: 0.0, rx: 0.13, rz: 0.12, z: 0.06 }], { n: 7 }), DEEP); b.part('jaw', join(...[[-0.09, 0.08, 0.2], [-0.03, 0.13, 0.3], [0.04, 0.13, 0.25], [0.1, 0.07, 0.16]].map(([x, q, l]) => xf(crystal(l!, 0.034, 4), { p: [x!, -0.04, q!], r: [Math.PI, 0, 0] }))), ICE);
    b.sides((s, n) => {
      b.part(`pad${n}`, lump(4 + s, 1, [0.25, 0.22, 0.25], [s * 0.02, 0, 0], [0, 0, 0], 0.12), DEEP); b.part(`pad${n}`, cluster([[s * 0.06, 0.06, 0, 0.62, 0.13, -0.12, -s * 0.62], [s * 0.14, -0.02, 0.06, 0.46, 0.11, 0.3, -s * 1.1], [s * 0.1, -0.02, -0.1, 0.5, 0.11, -0.5, -s * 0.95], [-s * 0.02, 0.08, 0.08, 0.38, 0.1, 0.24, -s * 0.2]]), ICE);
      b.part(`arm${n}`, loft([{ y: -0.52, r: 0.09 }, { y: -0.26, r: 0.13 }, { y: 0, r: 0.16 }], { n: 6 }), DEEP);
      // Gauntlets of ice, four long blades to a hand.
      b.part(`fore${n}`, loft([{ y: -0.6, r: 0.14 }, { y: -0.42, r: 0.21 }, { y: -0.1, r: 0.14 }, { y: 0.06, r: 0.08 }], { n: 6 }), ICE); b.part(`fore${n}`, cluster([[s * 0.1, -0.28, 0, 0.44, 0.09, 0, -s * 0.34], [s * 0.06, -0.34, -0.12, 0.36, 0.08, -0.4, -s * 0.2]]), ICE); b.part(`hand${n}`, lump(6, 1, [0.13, 0.13, 0.17], [0, -0.02, 0], [0, 0, 0], 0.1), DEEP);
      b.part(`hand${n}`, join(...[-0.13, -0.045, 0.045, 0.13].map((q, i) => xf(crystal(0.44 + (i === 1 || i === 2 ? 0.14 : 0), 0.052, 4), { p: [0, -0.06, q], r: [Math.PI - q * 1.6, 0, s * 0.16] })), xf(crystal(0.28, 0.05, 4), { p: [-s * 0.06, 0.0, 0.14], r: [Math.PI - 0.9, 0, 0] })), ICE); castGlow(b, `glow${n}`, 0.24);
    }); castGlow(b, 'glowC', 0.32);
    for (let i = 0; i < 5; i++) b.part(`shard${i}`, xf(join(crystal(0.24 + (i % 3) * 0.08, 0.06, 5), xf(crystal(0.12, 0.05, 5), { r: [Math.PI, 0, 0] })), { r: [i * 0.5, 0, i * 0.8] }), ICE);
  },
};
