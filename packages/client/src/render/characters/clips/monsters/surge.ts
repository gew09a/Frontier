import type { AnimSet } from '../../animator.ts';
import { poseOf, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../../clip.ts';
import { fitFor, fitKeys, fitPose } from '../../fit.ts';
import type { RigSpec } from '../../rig.ts';

/**
 * Weather with a temper: no feet, nothing that has to bend at a knee. It pours itself at people. The
 * whole body rises before a blow and is lower and wider after it.
 */
export interface SurgeStyle {
  /** What is left: water makes a puddle, fire burns down, ice and stone come apart where they stand. */
  end: 'puddle' | 'gutter' | 'fall';
  slow?: number;
  /** How far it leans when it moves. */
  lean?: number;
  /** How high it hangs in the air. */
  hover?: number;
  breath?: number; rate?: number; flinch?: number;
}
type Side = 1 | -1;

export function surgeAnims(s: RigSpec, o: SurgeStyle): AnimSet {
  const f = fitFor(s), slow = o.slow ?? 1, k = (dur: number, keys: readonly Key[], c?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), c);
  const zero = { t: 0, rootY: 0, rootZ: 0, squash: 0, hipRx: 0, spRx: 0, spRy: 0, spRz: 0, chRx: 0, chRy: 0, chRz: 0, hdRx: 0, hdRy: 0, jaw: 0, draw: 0 };
  const hand = (d: Side, x: number, y: number, z: number, p = 0, h = 0, e = 0.6): PoseSpec => (d > 0 ? { rx: -x, ry: y, rz: z, rp: p, rh: -h, rr: 0, re: e } : { lx: x, ly: y, lz: z, lp: p, lh: h, lr: 0, le: e });
  const both = (x: number, y: number, z: number, p = 0, h = 0, e = 0.6): PoseSpec => ({ ...hand(1, x, y, z, p, h, e), ...hand(-1, x, y, z, p, h, e) });
  const lash = (d: Side): Clip => k(900 * slow, [zero,
    { t: 0.17, e: 'out', rootY: 0.1, rootZ: -0.08, squash: 0.08, spRx: -0.16, spRy: -0.24 * d, chRy: -0.5 * d, hdRy: 0.6 * d, jaw: 0.3, ...hand(d, 0.6, 0.5, -0.2, -1.2, 0.2, 0.9), ...hand(-d as Side, 0.4, -0.04, 0.38, -0.2) },
    { t: C, e: 'in3', rootY: -0.06, rootZ: 0.24, squash: -0.08, hipRx: 0.1, spRx: 0.24, spRy: 0.2 * d, chRy: 0.38 * d, hdRy: -0.4 * d, hdRx: -0.2, jaw: 0.8, ...hand(d, 0.0, 0.02, 0.62, 0.1, -0.2, 0.5), ...hand(-d as Side, 0.6, 0.06, -0.16, 0, 0.6, 0.6) },
    { t: 0.5, e: 'out', rootY: -0.04, rootZ: 0.22, squash: -0.05, hipRx: 0.1, spRx: 0.22, spRy: 0.28 * d, chRy: 0.58 * d, hdRy: -0.6 * d, jaw: 0.3, ...hand(d, -0.28, -0.14, 0.46, 0.3, -0.9, 0.4), ...hand(-d as Side, 0.64, 0.08, -0.2, 0, 0.7, 0.6) },
    { t: 0.64, rootY: -0.02, rootZ: 0.18, hipRx: 0.08, spRx: 0.18, spRy: 0.24 * d, chRy: 0.5 * d, hdRy: -0.5 * d, ...hand(d, -0.26, -0.16, 0.44, 0.3, -0.9, 0.4), ...hand(-d as Side, 0.6, 0.02, -0.16, 0, 0.6, 0.6) },
  ], { out: 0.66 });
  // Stands up to its full height, hangs there, comes down as one.
  const crest = { rootY: 0.36, rootZ: -0.12, squash: 0.22, hipRx: -0.08, spRx: -0.3, chRx: -0.26, hdRx: 0.24, jaw: 0.6, ...both(0.28, 0.76, 0.06, -2.1, 0, 0.8) }, crash = { rootY: -0.1, rootZ: 0.26, squash: -0.3, hipRx: 0.22, spRx: 0.42, chRx: 0.22, hdRx: -0.5, jaw: 1, ...both(0.26, -0.3, 0.58, 0.5, 0.1, 0.3) };
  const slam = k(1050 * slow, [zero, { t: 0.18, e: 'out', ...crest }, { t: C, e: 'in3', ...crash }, { t: 0.48, e: 'out', ...crash, squash: -0.2, rootY: -0.04 }, { t: 0.68, ...crash, squash: -0.14, spRx: 0.34, jaw: 0.3 }], { out: 0.7, entry: C - 0.1 });
  const slamCast = k(1700, [{ ...zero, ...both(0.4, -0.2, 0.34) }, { t: 0.16, e: 'out', rootY: -0.08, squash: -0.16, spRx: 0.2, ...both(0.5, -0.24, 0.24, 0.2) }, { t: 0.62, ...crest }, { t: 0.94, ...crest, rootY: 0.46, squash: 0.28, ry: 0.82, ly: 0.82 }, { t: 1, e: 'in', ...crest, rootZ: 0, spRx: -0.12, rz: 0.24, lz: 0.24 }]);
  const wide = { rootY: 0.14, squash: 0.06, spRx: -0.2, chRx: -0.16, spRy: -0.5, chRy: -0.7, hdRy: 0.9, ...hand(1, 0.72, 0.24, -0.1, 0, 0.6, 0.9), ...hand(-1, 0.5, 0.2, 0.5, 0, 0.2, 0.7) };
  const sweepCast = k(1500, [{ ...zero, ...both(0.4, -0.2, 0.34) }, { t: 0.4, e: 'out', ...wide }, { t: 0.95, ...wide, spRy: -0.6, rootY: 0.2 }, { t: 1, e: 'in', ...wide, chRy: -0.5 }]);
  const sweep = k(950 * slow, [zero, { t: 0.17, e: 'out', ...wide }, { t: C, e: 'in', rootY: -0.04, rootZ: 0.2, squash: -0.08, spRx: 0.24, spRy: 0.3, chRy: 0.4, hdRy: -0.4, jaw: 0.8, ...hand(1, 0.08, 0, 0.6, 0, -0.2, 0.5), ...hand(-1, 0.6, 0.06, 0.2, 0, 0.6, 0.7) }, { t: 0.5, e: 'out', rootZ: 0.18, squash: -0.04, spRx: 0.18, spRy: 0.6, chRy: 0.66, hdRy: -0.9, jaw: 0.4, ...hand(1, -0.32, 0.0, 0.44, 0, -1.1, 0.5), ...hand(-1, 0.68, 0.1, -0.1, 0, 0.9, 0.7) }], { out: 0.6, entry: C - 0.14 });
  // Something gathered between the palms, and then not between the palms any more.
  const gather = (x: number, y: number, z: number): PoseSpec => both(x, y, z, -0.5, -0.4, 0.8);
  const channel = k(1700, [{ ...zero, ...both(0.4, -0.16, 0.36) }, { t: 0.2, e: 'out', rootY: 0.06, spRx: 0.1, ...gather(0.4, 0.1, 0.4) }, { t: 0.9, rootY: 0.24, squash: 0.08, spRx: -0.18, chRx: -0.14, hdRx: -0.1, jaw: 0.5, ...gather(0.24, 0.5, 0.36) }, { t: 1, e: 'in', rootY: 0.24, rootZ: -0.08, spRx: -0.26, chRx: -0.16, jaw: 0.6, ...gather(0.22, 0.52, 0.2) }]);
  const loose = k(720, [zero, { t: 0.14, e: 'out', rootY: 0.16, rootZ: -0.1, spRx: -0.26, chRx: -0.14, ...gather(0.22, 0.52, 0.16) }, { t: C, e: 'in', rootY: 0, rootZ: 0.2, hipRx: 0.12, spRx: 0.32, chRx: 0.12, hdRx: -0.3, jaw: 1, ...both(0.16, 0.18, 0.62, -0.1, 0, 0.5) }, { t: 0.6, e: 'out', rootZ: 0.18, hipRx: 0.1, spRx: 0.26, chRx: 0.1, hdRx: -0.24, jaw: 0.4, ...both(0.24, 0.12, 0.58, 0.1, 0.2, 0.5) }], { entry: C - 0.12 });
  const spread = { rootY: 0.24, squash: 0.16, spRx: -0.26, chRx: -0.24, hdRx: -0.26, jaw: 1, ...both(0.7, 0.36, 0.0, -0.7, 0.7, 0.8) };
  const roar = k(950, [zero, { t: 0.14, e: 'out', rootY: -0.08, squash: -0.16, spRx: 0.24, ...both(0.24, -0.1, 0.44) }, { t: C, e: 'back', ...spread }, { t: 0.7, ...spread, squash: 0.1 }], { out: 0.74, entry: 0.3 });
  const rush = k(760 * slow, [zero, { t: 0.16, e: 'out', rootZ: -0.16, squash: 0.14, spRx: -0.22, ...both(0.4, 0.3, -0.2, 0, 0, 0.8) }, { t: C, e: 'in3', rootY: -0.06, rootZ: 0.36, squash: -0.14, hipRx: 0.3, spRx: 0.34, hdRx: -0.5, jaw: 1, ...both(0.3, 0.0, 0.6, 0, 0, 0.5) }, { t: 0.62, rootZ: 0.24, hipRx: 0.16, spRx: 0.2, hdRx: -0.3, ...both(0.4, -0.06, 0.48) }], { entry: C - 0.12 });
  const end: Record<SurgeStyle['end'], readonly Key[]> = {
    // The lift goes out of it and it is only water again.
    puddle: [zero, { t: 0.16, e: 'out', rootY: 0.24, squash: 0.24, spRx: -0.4, chRx: -0.4, hdRx: -0.4, jaw: 1, ...both(0.66, 0.6, -0.1, -1, 0.5, 0.9) }, { t: 0.5, e: 'in3', rootY: 0, squash: -0.62, spRx: 0.24, chRx: 0.3, hdRx: 0.3, jaw: 0.2, ...both(0.62, -0.1, 0.24, 0.3, 0.4, 0.4) }, { t: 0.62, e: 'out', squash: -0.68 }, { t: 0.76, squash: -0.8, ...both(0.66, -0.3, 0.2, 0.4, 0.5, 0.2) }, { t: 1, squash: -0.86, rootY: 0, spRx: 0.24, chRx: 0.34, hdRx: 0.4, ...both(0.68, -0.38, 0.2, 0.4, 0.5, 0.2) }],
    // Flares up once, then there is nothing left to burn.
    gutter: [zero, { t: 0.18, e: 'out', rootY: 0.34, squash: 0.36, spRx: -0.36, chRx: -0.3, hdRx: -0.4, jaw: 1, ...both(0.66, 0.66, 0, -1.2, 0.4, 0.9) }, { t: 0.55, e: 'in', rootY: 0.02, squash: -0.44, spRx: 0.5, chRx: 0.3, hdRx: 0.4, ...both(0.44, -0.24, 0.34, 0.3, 0, 0.3) }, { t: 1, e: 'out', rootY: 0, squash: -0.66, spRx: 0.7, chRx: 0.4, hdRx: 0.5, ...both(0.5, -0.34, 0.36, 0.4, 0, 0.2) }],
    fall: [zero, { t: 0.14, e: 'out', rootY: 0.14, spRx: -0.3, chRx: -0.3, hdRx: -0.4, jaw: 1, ...both(0.62, 0.4, 0, -0.6, 0.4, 0.8) }, { t: 0.5, e: 'in3', rootY: -0.12, hipRx: 0.3, spRx: 0.5, chRx: 0.3, squash: -0.1, ...both(0.56, -0.16, 0.3, 0.2, 0, 0.4) }, { t: 0.58, e: 'out', rootY: -0.04 }, { t: 0.74, e: 'in', rootY: -0.1, hipRx: 0.9, spRx: 0.4, chRx: 0.2, squash: -0.24, ...both(0.62, 0.1, 0.24, 0, 0.3, 0.4) }, { t: 1, rootY: -0.12, hipRx: 1.05, spRx: 0.36, chRx: 0.16, hdRx: 0.2, squash: -0.3, ...both(0.62, 0.12, 0.2, 0, 0.3, 0.4) }],
  };
  return {
    relax: poseOf(fitPose(f, { spRx: 0.08, hdRx: -0.04, rx: -0.46, ry: -0.2, rz: 0.2, rh: 0, rp: 0.1, rr: 0, re: 0.4, lx: 0.48, ly: -0.16, lz: 0.24, lh: 0, lp: 0, lr: 0, le: 0.45 })),
    ready: poseOf(fitPose(f, { spRx: 0.16, chRx: 0.06, hdRx: -0.16, hipRy: -0.1, chRy: 0.08, rx: -0.54, ry: 0.06, rz: 0.3, rh: 0.1, rp: -0.4, rr: 0, re: 0.75, lx: 0.5, ly: 0.0, lz: 0.42, lh: 0.1, lp: -0.4, lr: 0, le: 0.7 })),
    run: fitPose(f, { rx: -0.52, ry: -0.06, rz: -0.06, re: 0.5, lx: 0.52, ly: -0.04, lz: -0.02, le: 0.5 }),
    gait: { stride: 1.6, lift: 0, bob: 0, lean: o.lean ?? 0.4, twist: 0.12, sway: 0, swingR: 0.05, swingL: 0.05, swingUp: 0, hover: o.hover ?? 1 },
    clips: { attack: [lash(1), lash(-1)], swing: [sweep], slam: [slam], nova: [slam], bash: [rush], dash: [rush], throw: [loose], shoot: [loose], shout: [roar], bless: [roar] },
    casts: { channel, throw: channel, shoot: channel, slam: slamCast, nova: slamCast, swing: sweepCast, shout: channel, bless: channel, dash: k(900, [{ ...zero }, { t: 0.4, e: 'out', rootZ: -0.14, squash: 0.12, spRx: -0.2, ...both(0.4, 0.3, -0.2, 0, 0, 0.8) }, { t: 1, rootZ: -0.2, squash: 0.18, spRx: -0.26, ...both(0.4, 0.34, -0.26, 0, 0, 0.8) }]) },
    death: clip(o.end === 'puddle' ? 1100 : 1000, fitKeys(f, end[o.end]), { out: 1 }),
    idle: { breath: o.breath ?? 1.4, rate: o.rate ?? 1.9, sway: 1.6 }, flinch: o.flinch ?? 0.7,
  };
}
