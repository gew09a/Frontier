import type { AnimSet } from '../../animator.ts';
import { poseOf } from '../../channels.ts';
import { clip, CONTACT as C, type Key } from '../../clip.ts';
import type { RigSpec } from '../../rig.ts';
import { stillAnims } from '../folk.ts';
import { fall, maker, still, type BeastFit } from '../fourlegs.ts';
import { hoofAnims } from './hoofed.ts';

/** Things that live here and want nothing from anybody. They still answer to every clip a fight could ask for: the players will ask. */

/** Hares: everything in hops, and between hops a statue with a nose. */
export function hareAnims(f: BeastFit): AnimSet {
  const k = maker(f), base = hoofAnims(f, { bow: [0.3, 0.3], butts: true, graze: 0.9 }), arms = { rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, lz: 0, rp: 0, lp: 0 };
  const up = { plant: 0, hipRx: -1.05, hipY: 0.02, hipZ: -0.1, spRx: -0.06, chRx: 0.5, hdRx: 0.5, rx: 0.02, ry: 0.14, rz: 0.06, rp: 0.9, lx: -0.02, ly: 0.14, lz: 0.06, lp: 0.9 };
  // Up on its haunches to look over the grass, one ear at a time.
  const lookout = k(3600, [{ ...still, plant: 1, ...arms }, { t: 0.08, e: 'out', ...up }, { t: 0.3, ...up, hdRy: 0.5 }, { t: 0.34, e: 'out', ...up, hdRy: -0.4 }, { t: 0.62, ...up, hdRy: -0.44 }, { t: 0.66, e: 'out', ...up, hdRy: 0.1 }, { t: 0.84, ...up }, { ...still, t: 0.94, e: 'in', plant: 1, ...arms }, { ...still, t: 1, plant: 1, ...arms }], { out: 0.96 });
  const kick = k(520, [{ ...still }, { t: 0.16, e: 'out', hipY: -0.06, hipRx: 0.1 }, { t: C, e: 'in3', hipY: 0.16, hipRx: 0.5, spRx: -0.2, fRy: 0.2, fRz: -0.3, fLy: 0.2, fLz: -0.3 }, { t: 0.6, e: 'in', hipY: 0, hipRx: 0, fRy: 0, fRz: 0, fLy: 0, fLz: 0 }], { out: 0.62 });
  return { ...base, clips: { ...base.clips, attack: [kick] }, gait: { ...base.gait, stride: 1.05, lift: 1.3, bob: 0.2 }, beast: { trot: 0.005, gallop: 0.01, flex: 1.5, roll: 0, hop: true }, idle: { breath: 1.8, rate: 6, sway: 0.6 }, flinch: 1.6, fidgets: { clips: [lookout, base.fidgets!.clips[0]!], every: 3 }, death: fall(f, 520, -1) };
}

/** Ground birds: a walk with a head in it, a peck, and two wings (`wingR`, `wingL` on a `petal`-like `jaw`) for show. */
export function birdAnims(s: RigSpec): AnimSet {
  const base = stillAnims(s), z = { spRx: 0, chRx: 0, hdRx: 0, hdRy: 0, hdRz: 0, hipY: 0, hipRx: 0, jaw: 0, draw: 0, rootY: 0 };
  const peck = (n: number): readonly Key[] => [{ t: 0, ...z }, ...Array.from({ length: n }, (_, i): Key[] => { const t = 0.12 + (i / n) * 0.7, w = 0.7 / n; return [{ t, e: 'in3', hipRx: 0.6, spRx: 0.3, chRx: 0.5, hdRx: 0.4, hipY: -0.03, jaw: 0.4 }, { t: t + w * 0.45, e: 'out', hipRx: 0.35, spRx: 0.2, chRx: 0.2, hdRx: 0, hipY: 0, jaw: 0 }]; }).flat(), { t: 1, ...z }];
  const flap = (n: number, lift: number): Key[] => [{ t: 0, ...z }, ...Array.from({ length: n * 2 }, (_, i): Key => ({ t: 0.08 + (i / (n * 2)) * 0.72, e: 'out', draw: i % 2 ? 0.2 : 1, rootY: lift * Math.sin(((i + 1) / (n * 2)) * Math.PI), spRx: -0.16, jaw: i % 2 ? 0 : 0.6 })), { t: 1, ...z }];
  const hop = clip(620, flap(3, 0.2), { out: 0.9 }), cry = clip(900, [{ t: 0, ...z }, { t: 0.2, e: 'out', chRx: -0.3, hdRx: -0.6, jaw: 0.9, draw: 0.25 }, { t: 0.34, jaw: 0.4 }, { t: 0.44, jaw: 0.9 }, { t: 0.62, chRx: -0.3, hdRx: -0.6, jaw: 0.7, draw: 0.2 }, { t: 0.8, ...z }], { out: 0.82 }), jab = clip(420, [{ t: 0, ...z }, { t: 0.16, e: 'out', hdRx: -0.4, chRx: -0.2 }, { t: C, e: 'in3', hipRx: 0.4, chRx: 0.4, hdRx: 0.1, jaw: 0.6, draw: 0.4 }, { t: 0.7, ...z }], { out: 0.72 });
  return {
    ...base, relax: poseOf({ rx: -0.1, lx: 0.1 }), ready: poseOf({ rx: -0.1, lx: 0.1, spRx: -0.1, draw: 0.15 }), idle: { breath: 1.2, rate: 4, sway: 2 }, flinch: 1.4,
    clips: { attack: [jab], swing: [jab], slam: [hop], nova: [hop], bash: [jab], dash: [hop], throw: [jab], shoot: [jab], shout: [cry], bless: [cry] }, casts: { channel: clip(1200, [{ t: 0, ...z }, { t: 0.4, chRx: -0.2, draw: 0.5 }, { t: 1, chRx: -0.2, draw: 0.6 }]) },
    fidgets: { every: 2, clips: [clip(1500, peck(3), { out: 0.94 }), hop, cry, clip(1300, [{ t: 0, ...z }, { t: 0.08, e: 'out', hdRy: 0.9, hdRz: 0.2 }, { t: 0.42, hdRy: 0.9, hdRz: 0.2 }, { t: 0.5, e: 'out', hdRy: -0.8 }, { t: 0.84, hdRy: -0.8 }, { t: 1, ...z }], { out: 0.94 })] },
    death: clip(620, [{ t: 0, ...z, rootRz: 0 }, { t: 0.24, e: 'out', rootY: 0.1, draw: 1, jaw: 1, hdRx: -0.4 }, { t: 0.6, e: 'in', rootY: -0.12, rootRz: 1.35, draw: 0.5, jaw: 0.3, hdRx: 0.4 }, { t: 1, rootY: -0.16, rootRz: 1.5, draw: 0.35, jaw: 0.2, hdRx: 0.6 }], { out: 1 }),
  };
}
