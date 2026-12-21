import type { AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';

/** Hovering robed caster: glides, never steps. The cast is a tall Y with the bolt gathering overhead. */
export function ritualAnims(s: RigSpec): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const zero = { t: 0, rootY: 0, rootZ: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipRx: 0 };

  // Censer lash: a long lazy arc that ends in a snap.
  const lash = k(740, [zero,
    { t: 0.16, e: 'out', chRy: -0.5, spRy: -0.2, spRx: -0.14, rootZ: -0.06, hdRy: 0.5, rx: -0.5, ry: 0.5, rz: -0.1, rh: 0, rp: -1.2, re: 0.8, lx: 0.3, ly: 0.0, lz: 0.4 },
    { t: C, e: 'in', chRy: 0.4, spRy: 0.2, spRx: 0.24, rootZ: 0.2, hdRy: -0.4, rx: -0.04, ry: 0.12, rz: 0.58, rh: 0, rp: 0, re: 0.4, lx: 0.5, ly: 0.06, lz: -0.05, le: 0.5 },
    { t: 0.55, e: 'out', chRy: 0.52, spRy: 0.24, spRx: 0.22, rootZ: 0.2, hdRy: -0.5, rx: 0.22, ry: -0.04, rz: 0.44, rh: 0.4, rp: 0.2, re: 0.4, lx: 0.52, ly: 0.08, lz: -0.08, le: 0.5 },
  ]);
  // Loose the bolt: arms come down from the Y and both palms punch forward.
  const loose = k(560, [zero,
    { t: 0.12, e: 'out', spRx: -0.24, chRx: -0.14, hdRx: -0.1, rootY: 0.1, rootZ: -0.08, rx: -0.4, ry: 0.62, rz: 0.0, rh: 0, rp: -1.6, re: 0.8, lx: 0.4, ly: 0.62, lz: 0.0, lh: 0, lp: -1.6, le: 0.8 },
    { t: C, e: 'in', spRx: 0.36, chRx: 0.16, hdRx: -0.3, hipRx: 0.14, rootY: -0.06, rootZ: 0.18, rx: -0.12, ry: 0.2, rz: 0.58, rh: 0, rp: -0.1, re: 0.5, lx: 0.12, ly: 0.22, lz: 0.58, lh: 0, lp: -0.1, le: 0.5 },
    { t: 0.55, e: 'out', spRx: 0.34, chRx: 0.14, hdRx: -0.28, hipRx: 0.14, rootY: -0.05, rootZ: 0.18, rx: -0.14, ry: 0.16, rz: 0.57, rh: 0, rp: 0.1, re: 0.5, lx: 0.14, ly: 0.18, lz: 0.57, lh: 0, lp: 0.1, le: 0.5 },
  ], { entry: C - 0.1 });
  const shout = k(640, [zero,
    { t: 0.12, e: 'out', spRx: 0.2, chRx: 0.1, rootY: -0.1, rx: -0.2, ry: 0.0, rz: 0.4, lx: 0.2, ly: 0.0, lz: 0.4 },
    { t: C, e: 'back', spRx: -0.2, chRx: -0.2, hdRx: -0.3, rootY: 0.14, rx: -0.56, ry: 0.42, rz: 0.08, rh: 0, rp: -1.3, re: 0.7, lx: 0.56, ly: 0.42, lz: 0.08, lh: 0, lp: -1.3, le: 0.7 },
    { t: 0.68, spRx: -0.18, chRx: -0.18, hdRx: -0.26, rootY: 0.12, rx: -0.56, ry: 0.4, rz: 0.08, rh: 0, rp: -1.3, re: 0.7, lx: 0.56, ly: 0.4, lz: 0.08, lh: 0, lp: -1.3, le: 0.7 },
  ], { out: 0.7 });
  const channel = clip(2100, fitKeys(f, [
    { t: 0, spRx: 0.08, chRx: 0.02, hdRx: 0.1, rootY: 0, rootZ: 0, rx: -0.24, ry: 0.06, rz: 0.42, rh: 0, rp: -0.8, rr: 0, re: 0.4, lx: 0.24, ly: 0.06, lz: 0.42, lh: 0, lp: -0.8, lr: 0, le: 0.4 },
    { t: 0.16, e: 'out', spRx: -0.06, chRx: -0.06, hdRx: -0.14, rootY: 0.08, rootZ: 0, rx: -0.44, ry: 0.44, rz: 0.2, rh: 0, rp: -1.3, rr: 0, re: 0.7, lx: 0.44, ly: 0.44, lz: 0.2, lh: 0, lp: -1.3, lr: 0, le: 0.7 },
    { t: 0.9, spRx: -0.16, chRx: -0.12, hdRx: -0.3, rootY: 0.22, rootZ: -0.04, rx: -0.42, ry: 0.68, rz: 0.1, rh: 0, rp: -1.57, rr: 0, re: 0.8, lx: 0.42, ly: 0.68, lz: 0.1, lh: 0, lp: -1.57, lr: 0, le: 0.8 },
    { t: 1, e: 'in', spRx: -0.22, chRx: -0.16, hdRx: -0.2, rootY: 0.2, rootZ: -0.1, rx: -0.4, ry: 0.66, rz: 0.0, rh: 0, rp: -1.8, rr: 0, re: 0.8, lx: 0.4, ly: 0.66, lz: 0.0, lh: 0, lp: -1.8, lr: 0, le: 0.8 },
  ]));
  // No legs to buckle: the lift goes out of the robe and it folds down onto itself.
  const death = clip(860, fitKeys(f, [
    { t: 0, rootY: 0, rootRx: 0, rootRz: 0, rootZ: 0, squash: 0, spRx: 0, chRx: 0, hdRx: 0, hdRz: 0, hipY: 0, hipRx: 0 },
    { t: 0.14, e: 'out', rootY: 0.12, spRx: -0.3, chRx: -0.35, hdRx: -0.4, rx: -0.6, ry: 0.4, rz: 0.0, re: 0.7, lx: 0.6, ly: 0.44, lz: 0.05, le: 0.7 },
    { t: 0.5, e: 'in', rootY: -0.1, hipY: -0.42, spRx: 0.4, chRx: 0.3, hdRx: 0.4, squash: -0.12, rootRx: 0.2, rx: -0.44, ry: -0.05, rz: 0.2, re: 0.3, lx: 0.44, ly: 0.0, lz: 0.2, le: 0.3 },
    { t: 0.74, e: 'in', rootY: 0.06, hipY: -0.52, rootRx: 1.36, rootZ: -0.25, spRx: 0.16, chRx: 0.0, hdRx: -0.1, squash: -0.1, rx: -0.6, ry: 0.26, rz: 0.1, re: 0.3, lx: 0.62, ly: 0.18, lz: 0.1, le: 0.3 },
    { t: 0.84, e: 'out', rootY: 0.11, rootRx: 1.3, hdRx: 0.1 },
    { t: 1, e: 'in', rootY: 0.06, rootRx: 1.38, hdRx: -0.05, hdRz: 0.3, hipY: -0.52, rootZ: -0.25, squash: -0.1, spRx: 0.16, chRx: 0, rx: -0.6, ry: 0.24, rz: 0.1, lx: 0.62, ly: 0.16, lz: 0.1 },
  ]), { out: 1 });

  return {
    relax: poseOf(fitPose(f, { spRx: 0.06, hdRx: 0.14, rx: -0.26, ry: -0.04, rz: 0.36, rh: 0, rp: 0, rr: 0, re: 0.15, lx: 0.2, ly: -0.02, lz: 0.36, lh: 0, lp: -0.6, lr: 0, le: 0.15 })),
    ready: poseOf(fitPose(f, { spRx: 0.12, chRx: 0.04, hdRx: 0.02, hipRy: -0.15, chRy: 0.1, rx: -0.38, ry: 0.08, rz: 0.36, rh: 0, rp: -0.2, rr: 0, re: 0.4, lx: 0.36, ly: 0.12, lz: 0.4, lh: 0.2, lp: -0.9, lr: 0, le: 0.4 })),
    run: fitPose(f, { rx: -0.4, ry: -0.02, rz: 0.06, re: 0.4, lx: 0.4, ly: 0.0, lz: 0.06, le: 0.4 }),
    gait: { stride: 1.6, lift: 0, bob: 0, lean: 0.42, twist: 0.08, sway: 0, swingR: 0.03, swingL: 0.03, swingUp: 0, hover: 1 },
    clips: { attack: [lash], swing: [lash], throw: [loose], shoot: [loose], slam: [loose], bash: [lash], shout: [shout], nova: [shout], bless: [shout], dash: [shout] },
    casts: { channel, throw: channel, shout: channel, bless: channel, shoot: channel, nova: channel },
    death,
    idle: { breath: 1.2, rate: 1.4, sway: 1.2 },
    flinch: 1.2,
  };
}
