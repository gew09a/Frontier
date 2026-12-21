import type { AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { deathClip, lootClip } from './shared.ts';

/** Champion-class knight. Upright, unhurried, enormous arcs; the off hand is free for sorcery. */
export function greatswordAnims(s: RigSpec): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, fLz: 0, fRz: 0, fLy: 0, hipRy: 0, chRz: 0 };
  const T = { two: 1, twoAt: -0.24 };

  const chop = k(1080, [zero,
    { t: 0.17, e: 'out', spRy: -0.25, chRy: -0.5, spRx: -0.16, chRx: -0.08, hipZ: -0.08, hdRy: 0.6, rx: -0.34, ry: 0.52, rz: 0.06, rh: -0.5, rp: -2.3, rr: 0.2, re: 0.8, ...T },
    { t: C, e: 'in3', spRy: 0.16, chRy: 0.3, spRx: 0.28, chRx: 0.1, hipZ: 0.18, hipY: -0.12, fLz: 0.26, hdRy: -0.28, rx: -0.04, ry: -0.06, rz: 0.54, rh: 0.2, rp: 0.22, rr: 0.6, re: 0.4, ...T },
    { t: 0.46, e: 'out', spRy: 0.28, chRy: 0.52, spRx: 0.32, chRx: 0.12, hipZ: 0.19, hipY: -0.15, fLz: 0.26, hdRy: -0.5, rx: 0.18, ry: -0.2, rz: 0.42, rh: 1.1, rp: 0.6, rr: 0.7, re: 0.3, ...T },
    { t: 0.62, spRy: 0.27, chRy: 0.5, spRx: 0.3, chRx: 0.12, hipZ: 0.18, hipY: -0.14, fLz: 0.24, hdRy: -0.48, rx: 0.18, ry: -0.2, rz: 0.4, rh: 1.16, rp: 0.62, rr: 0.7, re: 0.3, ...T },
  ], { out: 0.64 });
  const backhand = k(1080, [zero,
    { t: 0.17, e: 'out', spRy: 0.3, chRy: 0.6, spRx: 0.08, hipY: -0.05, hdRy: -0.7, rx: 0.2, ry: 0.0, rz: 0.36, rh: 2.3, rp: 0.0, rr: -1.4, re: 0.5, ...T },
    { t: C, e: 'in3', spRy: -0.08, chRy: -0.16, spRx: 0.14, hipZ: 0.18, hipY: -0.08, fRz: 0.28, hdRy: 0.18, rx: -0.1, ry: 0.06, rz: 0.56, rh: 0.05, rp: -0.05, rr: -1.5, re: 0.6, ...T },
    { t: 0.48, e: 'out', spRy: -0.3, chRy: -0.55, spRx: 0, hipZ: 0.17, hipY: -0.05, fRz: 0.28, hdRy: 0.65, rx: -0.5, ry: 0.2, rz: 0.2, rh: -1.5, rp: -0.45, rr: -1.4, re: 0.7, two: 0, twoAt: -0.24, lx: 0.4, ly: 0.06, lz: 0.36, le: 0.4 },
    { t: 0.62, spRy: -0.28, chRy: -0.52, spRx: 0, hipZ: 0.16, hipY: -0.05, fRz: 0.26, hdRy: 0.62, rx: -0.5, ry: 0.2, rz: 0.18, rh: -1.58, rp: -0.45, rr: -1.4, re: 0.7, two: 0, twoAt: -0.24, lx: 0.42, ly: 0.06, lz: 0.34, le: 0.4 },
  ], { out: 0.64 });
  // Sweeping Blade: the whole cone in one flat stroke. Cast coils, action uncoils.
  // Coil keeps the blade out to the side, not hidden behind the back: players in front must see it.
  const coil = { spRy: -0.26, chRy: -0.5, hipRy: -0.2, spRx: 0.08, hipY: -0.16, hipZ: -0.08, hdRy: 0.85, rx: -0.62, ry: 0.26, rz: 0.08, rh: -0.85, rp: -0.42, rr: 1.3, re: 0.8, two: 0, twoAt: -0.24, lx: 0.1, ly: 0.1, lz: 0.5, lh: 0, lp: -0.6, lr: 0, le: 0.7 };
  const sweep = k(900, [zero,
    { t: 0.17, e: 'out', ...coil },
    { t: C, e: 'in', spRy: 0.1, chRy: 0.2, hipRy: 0.1, spRx: 0.18, hipY: -0.18, hipZ: 0.2, fLz: 0.28, hdRy: -0.1, rx: -0.06, ry: -0.02, rz: 0.56, rh: 0.05, rp: 0.05, rr: 1.5, re: 0.6, ...T },
    { t: 0.47, e: 'out', spRy: 0.32, chRy: 0.58, hipRy: 0.24, spRx: 0.12, hipY: -0.15, hipZ: 0.2, fLz: 0.28, hdRy: -0.7, rx: 0.3, ry: 0.06, rz: 0.36, rh: 1.35, rp: -0.1, rr: 1.5, re: 0.6, two: 0.4, twoAt: -0.24, lx: 0.5, ly: 0.1, lz: 0.05, le: 0.6 },
    { t: 0.64, spRy: 0.3, chRy: 0.56, hipRy: 0.23, spRx: 0.12, hipY: -0.14, hipZ: 0.19, fLz: 0.26, hdRy: -0.68, rx: 0.3, ry: 0.06, rz: 0.34, rh: 1.45, rp: -0.1, rr: 1.5, re: 0.6, two: 0.4, twoAt: -0.24, lx: 0.5, ly: 0.1, lz: 0.05, le: 0.6 },
  ], { out: 0.66, entry: C - 0.15 });
  const swingCast = clip(1500, fitKeys(f, [
    { t: 0, spRy: 0, chRy: 0, hipRy: 0, spRx: 0, hipY: 0, hipZ: 0, hdRy: 0, rx: -0.3, ry: 0.04, rz: 0.36, rh: -0.3, rp: -0.9, rr: 0.4, re: 0.5, ...T },
    { t: 0.35, e: 'out', ...coil, spRy: -0.18, chRy: -0.36, hdRy: 0.62, hipY: -0.06, ry: 0.42, rp: -0.95, rh: -0.6 },
    { t: 0.94, ...coil },
    { t: 1, e: 'in', ...coil, spRy: -0.2, chRy: -0.38, hdRy: 0.65, rh: -0.6, rz: 0.2 },
  ]));
  const up = { rx: -0.08, ry: 0.68, rz: 0.12, rh: 0, rp: -2.2, rr: 0, re: 0.8, ...T };
  const slam = k(900, [zero,
    { t: 0.17, e: 'out', spRx: -0.36, chRx: -0.24, hipY: 0.05, hipZ: -0.08, hdRx: 0.3, fLy: 0.1, ...up },
    { t: C, e: 'in3', spRx: 0.46, chRx: 0.24, hipY: -0.32, hipZ: 0.2, hdRx: -0.5, fLz: 0.3, fRz: -0.1, rx: -0.05, ry: -0.24, rz: 0.52, rh: 0, rp: 0.5, rr: 0, re: 0.3, ...T },
    { t: 0.66, spRx: 0.44, chRx: 0.22, hipY: -0.3, hipZ: 0.19, hdRx: -0.46, fLz: 0.3, fRz: -0.1, rx: -0.05, ry: -0.24, rz: 0.52, rh: 0, rp: 0.5, rr: 0, re: 0.3, ...T },
  ], { out: 0.7, entry: C - 0.085 });
  const slamCast = clip(1700, fitKeys(f, [
    { t: 0, spRx: 0.08, chRx: 0, hipY: -0.04, hipZ: 0, hdRx: 0, fLz: 0, rx: -0.12, ry: 0.0, rz: 0.42, rh: 0, rp: -0.8, rr: 0, re: 0.4, ...T },
    { t: 0.5, spRx: -0.2, chRx: -0.12, hipY: 0.02, hipZ: -0.04, hdRx: 0.14, fLz: 0.1, rx: -0.1, ry: 0.52, rz: 0.26, rh: 0, rp: -1.7, rr: 0, re: 0.7, ...T },
    { t: 0.93, spRx: -0.4, chRx: -0.26, hipY: 0.06, hipZ: -0.1, hdRx: 0.34, fLz: 0.14, ...up },
    { t: 1, e: 'in', spRx: -0.18, chRx: -0.1, hipY: -0.04, hipZ: 0, hdRx: 0.1, fLz: 0.2, ...up, rp: -1.7, rz: 0.3 },
  ]));
  // Command: sword to the sky. Used by Cinderfall and Call Cinders, so it holds until the sky answers.
  const raised = { spRx: -0.2, chRx: -0.18, hdRx: -0.32, chRy: -0.14, hipY: 0.04, rx: -0.38, ry: 0.72, rz: 0.12, rh: 0, rp: -1.57, rr: 0, re: 0.6, two: 0, twoAt: -0.24, lx: 0.56, ly: 0.1, lz: 0.26, lh: 0.4, lp: -1.2, lr: 0, le: 0.6 };
  const shoutCast = clip(1500, fitKeys(f, [
    { t: 0, spRx: 0.1, chRx: 0, hdRx: 0.1, chRy: 0, hipY: -0.06, rx: -0.34, ry: 0.0, rz: 0.36, rh: 0, rp: -1.2, rr: 0, re: 0.4, two: 0, twoAt: -0.24, lx: 0.4, ly: -0.05, lz: 0.36, lh: 0.2, lp: -0.6, lr: 0, le: 0.3 },
    { t: 0.35, e: 'out', ...raised }, { t: 1, ...raised, ry: 0.78, spRx: -0.24, ly: 0.2 },
  ]));
  const shout = k(900, [zero,
    { t: 0.16, e: 'out', ...raised },
    { t: C, e: 'in', spRx: 0.24, chRx: 0.08, hdRx: -0.2, hipY: -0.1, rx: -0.3, ry: 0.16, rz: 0.52, rh: 0, rp: -0.25, rr: 0, re: 0.4, two: 0, twoAt: -0.24, lx: 0.52, ly: -0.05, lz: 0.05, lh: 0.4, lp: 0, le: 0.4 },
    { t: 0.6, spRx: 0.22, chRx: 0.08, hdRx: -0.2, hipY: -0.1, rx: -0.3, ry: 0.14, rz: 0.52, rh: 0, rp: -0.2, rr: 0, re: 0.4, two: 0, twoAt: -0.24, lx: 0.52, ly: -0.05, lz: 0.05, lh: 0.4, lp: 0, le: 0.4 },
  ], { entry: C - 0.12 });
  // Dread Bolt: blade grounded to one side, the free claw crushes the bolt into being.
  const channel = clip(2600, fitKeys(f, [
    { t: 0, spRx: 0.06, chRy: 0, spRy: 0, hdRy: 0, hipY: 0, hipRy: 0, two: 0, rx: -0.44, ry: -0.1, rz: 0.2, rh: -0.5, rp: 0.3, rr: 0, re: 0.3, lx: 0.34, ly: 0.05, lz: 0.42, lh: 0, lp: -0.6, lr: 0, le: 0.3 },
    { t: 0.2, e: 'out', spRx: -0.06, chRy: -0.24, spRy: -0.08, hdRy: 0.3, hipY: -0.05, hipRy: -0.1, two: 0, rx: -0.54, ry: 0.0, rz: 0.02, rh: -0.8, rp: 0.35, rr: 0, re: 0.5, lx: 0.24, ly: 0.36, lz: 0.5, lh: 0, lp: -1.3, lr: 0, le: 0.5 },
    { t: 0.92, spRx: -0.2, chRy: 0.3, spRy: 0.12, hdRy: -0.32, hipY: -0.1, hipRy: 0.1, two: 0, rx: -0.56, ry: 0.0, rz: 0.12, rh: -0.7, rp: 0.3, rr: 0, re: 0.5, lx: 0.5, ly: 0.52, lz: 0.1, lh: 0, lp: -1.6, lr: 0, le: 0.8 },
    { t: 1, e: 'in', spRx: -0.12, chRy: 0.36, spRy: 0.14, hdRy: -0.4, hipY: -0.1, hipRy: 0.1, two: 0, rx: -0.56, ry: 0.0, rz: 0.12, rh: -0.7, rp: 0.3, rr: 0, re: 0.5, lx: 0.5, ly: 0.48, lz: 0.02, lh: 0, lp: -1.6, lr: 0, le: 0.8 },
  ]));
  const hurl = k(760, [zero,
    { t: 0.16, e: 'out', chRy: 0.45, spRy: 0.18, spRx: -0.16, hdRy: -0.45, two: 0, rx: -0.54, ry: 0.0, rz: 0.12, rh: -0.7, rp: 0.3, lx: 0.5, ly: 0.48, lz: -0.02, lh: 0, lp: -1.6, lr: 0, le: 0.8 },
    { t: C, e: 'in3', chRy: -0.4, spRy: -0.18, spRx: 0.26, hipZ: 0.18, hipY: -0.12, fLz: 0.3, hdRy: 0.4, two: 0, rx: -0.6, ry: 0.0, rz: -0.12, rh: -1.0, rp: 0.3, lx: 0.12, ly: 0.2, lz: 0.58, lh: 0.3, lp: -0.1, lr: 0, le: 0.4 },
    { t: 0.55, e: 'out', chRy: -0.46, spRy: -0.2, spRx: 0.26, hipZ: 0.18, hipY: -0.12, fLz: 0.3, hdRy: 0.46, two: 0, rx: -0.6, ry: 0.0, rz: -0.14, rh: -1.0, rp: 0.3, lx: 0.08, ly: 0.18, lz: 0.57, lh: 0.35, lp: -0.3, lr: 0, le: 0.4 },
  ], { entry: C - 0.13 });

  return {
    // At rest: sword point-down, both hands stacked on the pommel. A gate, not a guard.
    relax: poseOf(fitPose(f, {
      fRx: -0.05, fLx: 0.06, fRh: -0.3, fLh: 0.3, spRx: -0.03, hdRx: 0.12,
      rx: -0.07, ry: 0.05, rz: 0.42, rh: 0, rp: 1.52, rr: 1.57, re: 0.55, lx: 0.1, ly: 0.09, lz: 0.42, lh: 0, lp: 1.5, lr: 0, le: 0.75, two: 0.85, twoAt: -0.16,
    })),
    ready: poseOf(fitPose(f, {
      hipY: -0.08, hipRy: -0.28, spRx: 0.08, chRy: 0.06, hdRy: 0.2, hdRx: -0.02, fRx: -0.08, fLx: 0.06, fRz: -0.2, fLz: 0.18, fRh: -0.55,
      rx: -0.4, ry: 0.02, rz: 0.26, rh: -0.25, rp: -1.0, rr: 0.1, re: 0.5, lx: 0.4, ly: -0.05, lz: 0.32, lh: 0.2, lp: -0.3, lr: 0, le: 0.45, two: 0, twoAt: -0.24,
    })),
    run: fitPose(f, { rx: -0.46, ry: -0.1, rz: 0.06, rh: -0.5, rp: 0.1, rr: 0, re: 0.5, two: 0, lx: 0.44, ly: -0.05, lz: 0.16, lh: 0, lp: 0, le: 0.45 }),
    gait: { stride: 1.1, lift: 0.85, bob: 0.055, lean: 0.2, twist: 0.26, sway: 1.1, swingR: 0.12, swingL: 0.24, swingUp: 0.3 },
    clips: { attack: [chop, backhand], swing: [sweep], slam: [slam], shout: [shout], throw: [hurl], shoot: [hurl], nova: [slam], bless: [shout], bash: [backhand], dash: [chop], loot: [lootClip(f)] },
    casts: { swing: swingCast, slam: slamCast, shout: shoutCast, channel, throw: channel, nova: shoutCast, bless: shoutCast },
    death: deathClip(f, { dir: 'back', thick: 0.24, twist: 0.2, dur: 1050 }),
    idle: { breath: 1.2, rate: 1.3, sway: 0.6 },
    flinch: 0.45,
  };
}
