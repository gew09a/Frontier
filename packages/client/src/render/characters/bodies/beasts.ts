import { mulberry32 } from '@frontier/shared';
import { PAL } from '../../materials/palette.ts';
import { block, fin, join, loft, rock, tube, warp, xf, type Poly, type V3 } from '../../materials/geo/index.ts';
import type { CharacterDefinition } from '../body.ts';
import { impAnims, titanAnims } from '../clips/beast.ts';
import { castGlow, eyes, horn, limb } from '../parts.ts';
import type { RigSpec } from '../rig.ts';
import { bone, ember, emberHot, obsidian, obsidianLight, seam } from './ai-kit.ts';

// ── Cinderling: a fistful of coals with a grudge ────────────────────────────────

const IMP: RigSpec = {
  hipY: 0.5, hipW: 0.16, thigh: 0.22, shin: 0.2, ankle: 0.08, toe: 0.12, heel: 0.06,
  spineY: 0.58, chestY: 0.7, neckY: 0.9, neckZ: 0.06, shoulderX: 0.26, shoulderY: 0.86, upperArm: 0.24, foreArm: 0.24,
  extras: [
    { name: 'jaw', parent: 'head', pos: [0, 0.98, 0.1], drive: { k: 'jaw' } },
    { name: 'm0', parent: 'root', pos: [0.05, 1.5, 0], drive: { k: 'float', bob: 0.09, rate: 2.7, spin: 2, orbit: 0.42 } },
    { name: 'm1', parent: 'root', pos: [0, 1.15, 0], drive: { k: 'float', bob: 0.08, rate: 2.1, spin: -1.6, orbit: 0.6 } },
    { name: 'm2', parent: 'root', pos: [-0.05, 0.8, 0], drive: { k: 'float', bob: 0.07, rate: 2.4, spin: 1.3, orbit: 0.55 } },
  ],
};

export const cinderling: CharacterDefinition = {
  rig: IMP,
  anim: impAnims(IMP),
  height: 1.36,
  rim: '#ffb060',
  rimStrength: 0.8,
  muzzle: { bone: 'handR', at: [0, 0, 0.2] },
  build(b) {
    const coal = { c: PAL.coal, v: 0.2, top: 0.4 }, r = mulberry32(77);
    // Molten body showing through a loose shell of coal plates.
    b.part('chest', xf(rock(r, 0.25, { detail: 1, cuts: 0, rough: 0.08, squash: [1, 0.95, 0.9] }), { p: [0, 0.0, 0] }), { c: (f) => (f.y < -0.08 ? PAL.emberHot : PAL.ember), glow: 0.95, v: 0.1, line: 0 });
    const shell: Poly[] = [];
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, y = 0.22 - (i / 11) * 0.42, k = Math.sqrt(Math.max(0.1, 1 - (y / 0.3) ** 2)) * 0.25;
      shell.push(xf(rock(r, 0.105 + r() * 0.035, { detail: 0, cuts: 2, squash: [1.1, 0.95, 0.65] }), { r: [-y * 1.8, a, 0], p: [Math.sin(a) * k, y, Math.cos(a) * k] }));
    }
    b.part('chest', join(...shell), coal);
    // Spikes everywhere, longest along the spine.
    b.part('chest', join(...[[0, 0.2, -0.16, 0, 0.5, -0.4], [0.14, 0.17, -0.12, 0.3, 0.42, -0.3], [-0.14, 0.17, -0.12, -0.34, 0.38, -0.28], [0, 0.0, -0.22, 0.02, 0.12, -0.52], [0.17, -0.02, -0.14, 0.36, 0.06, -0.34], [-0.17, -0.02, -0.14, -0.36, 0.08, -0.34]].map((q) => horn([[q[0]!, q[1]!, q[2]!], [(q[0]! + q[3]!) / 2, (q[1]! + q[4]!) / 2, (q[2]! + q[5]!) / 2], [q[3]!, q[4]!, q[5]!]], 0.06, 4))), { c: (f) => (Math.hypot(f.x, f.y, f.z) > 0.44 ? PAL.ember : PAL.coal), glow: (f) => (Math.hypot(f.x, f.y, f.z) > 0.44 ? 0.8 : 0), v: 0.15 });
    // Head: mostly mouth.
    b.part('head', xf(rock(mulberry32(5), 0.22, { detail: 1, cuts: 5, squash: [1.1, 0.85, 1] }), { p: [0, 0.17, 0.03] }), coal);
    eyes(b, [0, 0.21, 0.225], 0.085, 0.085, 0.05, emberHot, 0.45);
    b.part('head', xf(block(0.27, 0.06, 0.05), { p: [0, 0.075, 0.2] }), { c: PAL.ember, glow: 1, line: 0, v: 0 });
    b.part('jaw', xf(block(0.3, 0.09, 0.22, { bev: 0.03, tx: 1.05 }), { p: [0, -0.045, 0.07] }), coal);
    b.part('jaw', join(...[-0.09, -0.03, 0.03, 0.09].map((x, i) => horn([[x, 0, 0.16], [x, 0.04, 0.17], [x, 0.08 + (i % 2) * 0.02, 0.165]], 0.02, 4))), bone);
    // Flame crest instead of hair, ears like shrapnel.
    b.part('head', join(horn([[0, 0.32, 0.0], [0, 0.48, -0.06], [0, 0.66, -0.2]], 0.085, 5), horn([[0.09, 0.3, 0], [0.13, 0.42, -0.06], [0.16, 0.55, -0.17]], 0.06, 4), horn([[-0.09, 0.3, 0], [-0.14, 0.41, -0.05], [-0.2, 0.5, -0.14]], 0.06, 4)), { c: (f) => (f.y > 0.44 ? PAL.emberHot : PAL.ember), glow: 0.95, v: 0.1, line: 0.6 });
    b.sides((s, n) => {
      b.part('head', b.mir(s, horn([[0.17, 0.2, 0.02], [0.33, 0.27, -0.02], [0.45, 0.4, -0.1]], 0.06, 4)), coal);
      b.part(`arm${n}`, limb(0.24, 0.05, 0.035, { n: 5 }), ember);
      b.part(`arm${n}`, xf(rock(mulberry32(3 + s), 0.09, { detail: 0, squash: [1, 1.2, 1] }), { p: [s * 0.02, -0.03, 0] }), coal);
      b.part(`fore${n}`, limb(0.24, 0.055, 0.075, { n: 6 }), coal);
      b.part(`hand${n}`, xf(rock(mulberry32(8), 0.1, { detail: 0 }), {}), coal);
      for (const [x, z] of [[-0.05, 0.05], [0.0, 0.07], [0.05, 0.05]] as const) b.part(`hand${n}`, horn([[x, -0.02, z], [x * 1.5, -0.05, z + 0.09], [x * 1.6, -0.12, z + 0.16]], 0.03, 4), { c: PAL.ember, glow: 0.8, line: 0.6 });
      b.part(`leg${n}`, limb(0.22, 0.06, 0.045, { n: 5 }), ember);
      b.part(`shin${n}`, limb(0.2, 0.06, 0.05, { n: 5 }), coal);
      b.part(`foot${n}`, xf(rock(mulberry32(12), 0.1, { detail: 0, squash: [0.95, 0.75, 1.35] }), { p: [0, -0.015, 0.045] }), coal);
      castGlow(b, `glow${n}`, 0.1);
    });
    for (const m of ['m0', 'm1', 'm2']) b.part(m, xf(rock(mulberry32(m.charCodeAt(1)), 0.05, { detail: 0, squash: [0.8, 1.5, 0.8] }), {}), { c: PAL.ember, glow: 0.9, line: 0.5 });
  },
};

// ── Morghul, the Siegebreaker: a siege engine that breathes ─────────────────────

const TITAN: RigSpec = {
  hipY: 0.92, hipW: 0.26, thigh: 0.42, shin: 0.36, ankle: 0.14, toe: 0.2, heel: 0.12,
  spineY: 1.02, chestY: 1.32, neckY: 1.68, neckZ: 0.2, shoulderX: 0.6, shoulderY: 1.62, upperArm: 0.58, foreArm: 0.6,
  extras: [{ name: 'jaw', parent: 'head', pos: [0, 1.68, 0.38], drive: { k: 'jaw' } }],
};

export const worldboss: CharacterDefinition = {
  rig: TITAN,
  anim: titanAnims(TITAN, { sp: 0.6, ch: 0.28, hd: -0.78, quad: { x: 0.68, y: 0.2, z: 0.92 } }),
  height: 1.95,
  rim: '#ff7a3a',
  rimStrength: 0.95,
  muzzle: { bone: 'head', at: [0, 0.02, 0.5] },
  castMuzzle: { bone: 'head', at: [0, 0.02, 0.55] },
  build(b) {
    const hide = { c: PAL.slag, v: 0.12, top: 0.28 }, plate = { ...obsidian, v: 0.18 }, r = mulberry32(99);
    const chip = (p: Poly, k: number): Poly => warp(p, (x, y, z) => [x + (r() - 0.5) * k, y + (r() - 0.5) * k, z + (r() - 0.5) * k]);

    b.part('hips', loft([{ y: -0.24, rx: 0.2, rz: 0.2 }, { y: -0.05, rx: 0.33, rz: 0.29 }, { y: 0.16, rx: 0.33, rz: 0.28 }], { n: 9 }), hide);
    b.part('spine', loft([{ y: -0.1, rx: 0.32, rz: 0.28 }, { y: 0.12, rx: 0.36, rz: 0.32, z: 0.02 }, { y: 0.32, rx: 0.46, rz: 0.36, z: 0.03 }], { n: 10 }), hide);
    b.part('chest', loft([{ y: -0.1, rx: 0.46, rz: 0.36, z: 0.02 }, { y: 0.1, rx: 0.58, rz: 0.42, z: 0.03, sq: 0.25 }, { y: 0.32, rx: 0.6, rz: 0.4, z: 0.02, sq: 0.25 }, { y: 0.46, rx: 0.36, rz: 0.28, z: 0.05 }], { n: 12 }), hide);

    // Open furnace in the breast, caged by rib-plates.
    b.part('chest', xf(rock(mulberry32(41), 0.27, { detail: 1, cuts: 0, rough: 0.05, squash: [1, 0.95, 0.6] }), { p: [0, 0.1, 0.36] }), { c: (f) => (f.nz > 0.75 ? PAL.emberHot : PAL.ember), glow: 1, v: 0.08, line: 0 });
    for (const s of [-1, 1]) for (const [y, h] of [[0.32, 0.12], [0.12, 0.11], [-0.08, 0.1]] as const) b.part('chest', xf(chip(block(0.36, h, 0.13, { bev: 0.03, tx: 0.85 }), 0.02), { p: [s * 0.3, y, 0.42], r: [0, s * 0.42, s * 0.28] }), plate);

    // Carapace: ram-plates in rows down the back with a dorsal ridge of tusk-spikes.
    const row = (bone_: string, y: number, z: number, w: number, h: number, tilt: number): void => {
      for (const s of [-1, 0, 1]) b.part(bone_, xf(chip(block(w, h, 0.16, { bev: 0.045, n: 8, tx: 0.7, tz: 0.6 }), 0.035), { p: [s * w * 0.72, y - Math.abs(s) * 0.03, z + Math.abs(s) * 0.1], r: [tilt, s * -0.55, s * -0.18] }), plate);
    };
    row('chest', 0.46, -0.27, 0.5, 0.44, 0.55); row('chest', 0.16, -0.41, 0.54, 0.44, 0.2); row('spine', 0.15, -0.37, 0.46, 0.4, 0.05); row('hips', 0.06, -0.3, 0.34, 0.32, -0.15);
    b.part('chest', xf(loft([{ y: -0.35, rx: 0.34, rz: 0.1 }, { y: 0.15, rx: 0.46, rz: 0.16 }, { y: 0.46, rx: 0.36, rz: 0.15 }], { n: 8 }), { p: [0, 0.05, -0.3] }), { c: PAL.ember, glow: 0.95, v: 0.1, line: 0 });
    b.part('spine', xf(loft([{ y: -0.1, rx: 0.26, rz: 0.08 }, { y: 0.28, rx: 0.34, rz: 0.1 }], { n: 7 }), { p: [0, 0.02, -0.29] }), ember);
    const tusk = (p: V3, d: V3, k: number): Poly => horn([p, [p[0] + d[0] * 0.5, p[1] + d[1] * 0.45, p[2] + d[2] * 0.6], [p[0] + d[0], p[1] + d[1], p[2] + d[2]]], k, 5);
    const tip = { c: (f: { y: number; z: number }) => (f.z < -0.86 ? PAL.ember : f.z < -0.66 ? PAL.boneShade : PAL.obsidianLight), glow: (f: { z: number }) => (f.z < -0.86 ? 0.7 : 0), v: 0.1, top: 0.25 };
    b.part('chest', join(tusk([0, 0.55, -0.3], [0, 0.42, -0.62], 0.12), tusk([0, 0.24, -0.46], [0, 0.22, -0.6], 0.11), tusk([0.28, 0.44, -0.3], [0.16, 0.36, -0.5], 0.09), tusk([-0.28, 0.44, -0.3], [-0.18, 0.32, -0.52], 0.09)), tip);
    b.part('spine', tusk([0, 0.14, -0.42], [0, 0.1, -0.44], 0.09), { c: PAL.boneShade, v: 0.1 });
    b.part('hips', tusk([0, 0.02, -0.34], [0, 0.0, -0.36], 0.075), { c: PAL.boneShade, v: 0.1 });

    // Ram head: a single wedge of plate, two forward-hooked horns, furnace throat.
    b.part('head', loft([{ y: -0.12, rx: 0.17, rz: 0.2, z: 0.05 }, { y: 0.06, rx: 0.2, rz: 0.25, z: 0.1 }, { y: 0.2, rx: 0.17, rz: 0.22, z: 0.05 }], { n: 8 }), hide);
    b.part('head', xf(chip(loft([{ y: -0.2, rx: 0.08, rz: 0.05 }, { y: -0.05, rx: 0.17, rz: 0.08 }, { y: 0.14, rx: 0.24, rz: 0.09 }, { y: 0.3, rx: 0.2, rz: 0.07, z: -0.05 }, { y: 0.42, rx: 0.07, rz: 0.04, z: -0.13 }], { n: 8 }), 0.012), { p: [0, 0.12, 0.33], r: [-0.45, 0, 0] }), plate);
    b.part('head', xf(block(0.36, 0.06, 0.04), { p: [0, 0.075, 0.36] }), { c: '#170c12', v: 0, line: 0 });
    eyes(b, [0, 0.085, 0.4], 0.1, 0.09, 0.035, emberHot, 0.35);
    b.part('head', xf(block(0.2, 0.09, 0.16), { p: [0, -0.05, 0.28] }), emberHot);
    b.part('jaw', xf(chip(block(0.33, 0.11, 0.36, { bev: 0.035, n: 8, tx: 0.9 }), 0.015), { p: [0, -0.09, 0.05] }), plate);
    b.part('jaw', join(...[-1, 1].map((s) => horn([[s * 0.12, -0.04, 0.18], [s * 0.16, 0.06, 0.24], [s * 0.14, 0.18, 0.24]], 0.04, 5))), bone);
    b.sides((s) => b.part('head', b.mir(s, horn([[0.16, 0.2, 0.08], [0.38, 0.3, 0.0], [0.56, 0.26, 0.14], [0.6, 0.18, 0.42], [0.5, 0.16, 0.62]], 0.115, 6)), { c: (f) => (f.z > 0.4 ? PAL.bone : f.z > 0.12 ? PAL.boneShade : PAL.obsidianLight), v: 0.1, top: 0.25 }));

    b.sides((s, n) => {
      b.part(`pad${n}`, xf(chip(loft([{ y: -0.28, rx: 0.28, rz: 0.32, sq: 0.45 }, { y: -0.05, rx: 0.33, rz: 0.36, sq: 0.45 }, { y: 0.14, rx: 0.24, rz: 0.27, sq: 0.35 }, { y: 0.24, rx: 0.08, rz: 0.1 }], { n: 8 }), 0.03), { p: [s * 0.1, 0.04, -0.02], r: [0, 0, -s * 0.3] }), plate);
      b.part(`pad${n}`, b.mir(s, join(horn([[0.2, 0.14, 0.0], [0.38, 0.3, -0.04], [0.42, 0.58, -0.12]], 0.09, 5), horn([[0.24, 0.04, 0.16], [0.42, 0.12, 0.2], [0.52, 0.3, 0.2]], 0.065, 4), horn([[0.24, 0.04, -0.18], [0.42, 0.12, -0.24], [0.5, 0.3, -0.32]], 0.065, 4))), { c: PAL.boneShade, v: 0.1, top: 0.25 });
      b.part(`arm${n}`, limb(0.58, 0.21, 0.15, { bulge: 0.1, n: 8 }), hide);
      b.part(`arm${n}`, b.mir(s, seam([[0.18, -0.16, 0.08], [0.2, -0.26, 0.04], [0.17, -0.34, 0.1], [0.17, -0.46, 0.05]], 0.03)), ember);
      // Forearms swell into battering-ram gauntlets.
      b.part(`fore${n}`, limb(0.6, 0.16, 0.2, { bulge: 0.15, at: 0.5, n: 8 }), hide);
      b.part(`fore${n}`, chip(loft([{ y: -0.52, rx: 0.24, rz: 0.26, sq: 0.45 }, { y: -0.28, rx: 0.25, rz: 0.27, sq: 0.45 }, { y: -0.06, rx: 0.2, rz: 0.22, sq: 0.3 }], { n: 8 }), 0.03), plate);
      b.part(`fore${n}`, b.mir(s, seam([[0.23, -0.1, 0.1], [0.265, -0.2, 0.06], [0.25, -0.32, 0.13], [0.265, -0.44, 0.07]], 0.028)), ember);
      b.part(`fore${n}`, b.mir(s, fin([[0.22, -0.02, -0.05], [0.24, -0.24, -0.05], [0.22, -0.44, -0.05]], [[0.42, 0.2, -0.1], [0.38, -0.08, -0.08], [0.3, -0.34, -0.06]], 0.045, 0.004)), obsidianLight);
      b.part(`hand${n}`, xf(chip(block(0.42, 0.34, 0.44, { bev: 0.08, n: 8, tx: 0.95 }), 0.03), { p: [0, 0.0, 0.02] }), hide);
      b.part(`hand${n}`, join(...[-0.14, 0, 0.14].map((x) => xf(chip(block(0.12, 0.2, 0.2, { bev: 0.03, tz: 0.8 }), 0.015), { p: [x, -0.08, 0.22] }))), plate);
      b.part(`leg${n}`, limb(0.42, 0.24, 0.17, { bulge: 0.08, n: 8, zs: 1.15 }), hide);
      b.part(`leg${n}`, xf(chip(block(0.16, 0.36, 0.36, { bev: 0.04, n: 8, tz: 0.8 }), 0.02), { p: [s * 0.2, -0.14, 0.02], r: [0, 0, s * 0.12] }), plate);
      b.part(`shin${n}`, limb(0.36, 0.18, 0.14, { n: 8 }), hide);
      b.part(`shin${n}`, chip(loft([{ y: -0.32, rx: 0.17, rz: 0.18 }, { y: -0.1, rx: 0.2, rz: 0.21 }, { y: 0.06, rx: 0.13, rz: 0.15, z: 0.05 }], { n: 7 }), 0.02), plate);
      b.part(`foot${n}`, loft([{ y: -0.14, rx: 0.2, rz: 0.24, z: 0.06, sq: 0.6 }, { y: -0.04, rx: 0.19, rz: 0.21, z: 0.05, sq: 0.5, tz: -0.1 }, { y: 0.06, rx: 0.14, rz: 0.14, z: 0, sq: 0.3 }], { n: 8 }), hide);
      for (const x of [-0.12, 0, 0.12]) b.part(`foot${n}`, horn([[x, -0.07, 0.24], [x * 1.15, -0.05, 0.34], [x * 1.2, -0.135, 0.42]], 0.055, 4), bone);
      castGlow(b, `glow${n}`, 0.24);
    });
    b.part('hips', tube([[0, 0.0, -0.28], [0, -0.12, -0.5], [0.05, -0.3, -0.74], [0.02, -0.38, -1.0]], [0.14, 0.11, 0.075, 0.004], 6), plate);
  },
};
