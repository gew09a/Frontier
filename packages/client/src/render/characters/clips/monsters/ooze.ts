import type { AnimSet } from '../../animator.ts';
import { poseOf, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../../clip.ts';
import { fitFor, fitKeys, fitPose } from '../../fit.ts';
import type { RigSpec } from '../../rig.ts';

/** Jelly. Every blow is the whole of it going somewhere; the arms are only where it gets there first. */
export function oozeAnims(s: RigSpec, o: { slow?: number } = {}): AnimSet {
  const f = fitFor(s), slow = o.slow ?? 1, k = (dur: number, keys: readonly Key[], c?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), c);
  const both = (x: number, y: number, z: number): PoseSpec => ({ rx: -x, ry: y, rz: z, rp: 0, rh: 0, rr: 0, re: 0.6, lx: x, ly: y, lz: z, lp: 0, lh: 0, lr: 0, le: 0.6 });
  const one = (d: 1 | -1, x: number, y: number, z: number): PoseSpec => (d > 0 ? { rx: -x, ry: y, rz: z, rp: 0, rh: 0, rr: 0, re: 0.7 } : { lx: x, ly: y, lz: z, lp: 0, lh: 0, lr: 0, le: 0.7 });
  const zero = { t: 0, squash: 0, rootZ: 0, rootY: 0, spRx: 0, spRy: 0, spRz: 0, chRx: 0, chRy: 0, chRz: 0, hdRx: 0, hdRz: 0 };
  const slap = (d: 1 | -1): Clip => k(820 * slow, [zero,
    { t: 0.18, e: 'out', squash: 0.16, rootZ: -0.1, spRx: -0.16, chRx: -0.2, chRy: -0.4 * d, chRz: 0.16 * d, ...one(d, 0.66, 0.62, -0.1) },
    { t: C, e: 'in3', squash: -0.18, rootZ: 0.24, spRx: 0.3, chRx: 0.36, chRy: 0.3 * d, chRz: -0.1 * d, hdRx: 0.3, ...one(d, 0.06, -0.14, 0.62) },
    { t: 0.46, e: 'out', squash: -0.08, rootZ: 0.2, spRx: 0.22, chRx: 0.26, hdRx: 0.1, ...one(d, 0.0, -0.2, 0.52) }, { t: 0.62, squash: 0.05, rootZ: 0.1, spRx: 0.08, chRx: 0.06, hdRx: -0.1, ...one(d, 0.3, -0.16, 0.36) },
  ], { out: 0.66 });
  const tower = { squash: 0.42, rootZ: -0.06, spRx: -0.12, chRx: -0.2, hdRx: -0.24, ...both(0.44, 0.5, 0.1) }, flat = { squash: -0.52, rootZ: 0.16, spRx: 0.3, chRx: 0.3, hdRx: 0.3, ...both(0.62, -0.2, 0.36) };
  const slam = k(980 * slow, [zero, { t: 0.18, e: 'out', ...tower, rootY: 0.12 }, { t: C, e: 'in3', ...flat, rootY: 0 }, { t: 0.46, e: 'out', ...flat, squash: -0.2, spRx: 0.1, chRx: 0 }, { t: 0.56, squash: 0.12, rootZ: 0.1, spRx: 0, chRx: -0.1, hdRx: -0.16, ...both(0.44, -0.1, 0.34) }, { t: 0.66, squash: -0.08, spRx: 0, chRx: 0, hdRx: 0 }], { out: 0.7, entry: C - 0.1 });
  const slamCast = k(1600, [{ ...zero, ...both(0.4, -0.2, 0.34) }, { t: 0.18, e: 'out', squash: -0.3, spRx: 0.1, ...both(0.56, -0.24, 0.3) }, { t: 0.6, ...tower, squash: 0.3 }, { t: 0.94, ...tower, squash: 0.52 }, { t: 1, e: 'in', ...tower, squash: 0.44, spRx: 0.05, chRx: 0.05 }]);
  const swell = k(1400, [{ ...zero, ...both(0.4, -0.2, 0.34) }, { t: 0.25, e: 'out', squash: -0.24, spRx: -0.06, ...both(0.34, -0.1, 0.4) }, ...[0.4, 0.52, 0.64, 0.76, 0.88].map((t, i): Key => ({ t, squash: (i % 2 ? -0.1 : 0.16) + i * 0.02, chRx: -0.1 - i * 0.04, hdRx: -0.16 })), { t: 1, e: 'in', squash: 0.3, spRx: -0.16, chRx: -0.34, hdRx: -0.3, ...both(0.4, 0.1, 0.3) }]);
  const spit = k(700, [zero, { t: 0.14, e: 'out', squash: 0.24, spRx: -0.2, chRx: -0.4, hdRx: -0.3, ...both(0.4, 0.1, 0.24) }, { t: C, e: 'in', squash: -0.26, rootZ: 0.18, spRx: 0.24, chRx: 0.4, hdRx: 0.3, ...both(0.5, -0.1, 0.2) }, { t: 0.5, e: 'out', squash: 0.1, spRx: 0.04, chRx: 0.02, hdRx: -0.08 }, { t: 0.62, squash: -0.05 }], { entry: C - 0.12 });
  const burp = k(1500, [zero, { t: 0.2, squash: -0.12 }, { t: 0.4, e: 'out', squash: 0.14, chRx: -0.12, hdRx: -0.2 }, { t: 0.5, e: 'in', squash: -0.1, chRx: 0.05, hdRx: 0.1 }, { t: 0.62, squash: 0.06 }, { t: 0.74, squash: -0.03 }, { ...zero, t: 1 }], { out: 0.9 });
  return {
    relax: poseOf(fitPose(f, { ...both(0.42, -0.24, 0.24) })), ready: poseOf(fitPose(f, { squash: 0.05, spRx: 0.05, chRx: 0.06, hdRx: -0.08, ...both(0.46, -0.04, 0.38) })),
    run: fitPose(f, both(0.42, -0.16, 0.3)),
    gait: { stride: 1.15, lift: 0, bob: 0.17, lean: 0.42, twist: 0, sway: 1, swingR: 0, swingL: 0, swingUp: 0 },
    clips: { attack: [slap(1), slap(-1)], swing: [slap(1)], slam: [slam], nova: [slam], bash: [slap(-1)], dash: [slam], throw: [spit], shoot: [spit], shout: [burp], bless: [burp] },
    casts: { slam: slamCast, nova: slamCast, swing: slamCast, dash: slamCast, channel: swell, throw: swell, shoot: swell, shout: swell },
    // Holds together out of habit, then stops.
    death: k(1300, [zero, { t: 0.14, e: 'out', squash: 0.4, spRx: -0.14, chRx: -0.2, hdRx: -0.3, ...both(0.5, 0.5, 0.1) }, { t: 0.4, e: 'in3', squash: -0.5, spRx: 0.1, chRx: 0.14, hdRx: 0.1, ...both(0.64, -0.2, 0.3) }, { t: 0.52, e: 'out', squash: -0.34 }, { t: 0.66, squash: -0.62 }, { t: 1, squash: -0.78, spRx: 0.06, chRx: 0.1, hdRx: 0.1, spRz: 0.05, ...both(0.68, -0.34, 0.2) }], { out: 1 }),
    idle: { breath: 1.3, rate: 2.2, sway: 1.2 }, flinch: 1.1, fidgets: { clips: [burp], every: 5 },
  };
}
