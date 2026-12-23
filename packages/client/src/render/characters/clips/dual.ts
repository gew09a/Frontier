import type { AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { deathClip, lootClip } from './shared.ts';

/** Two short blades, permanently crouched. Fast, scrappy, never still. */
export function dualBladeAnims(s: RigSpec, hunch: { sp: number; ch: number; hd: number; crouch: number }): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, fLz: 0, fRz: 0, hipRy: 0, chRz: 0 };

  const slashR = k(700, [zero,
    { t: 0.17, e: 'out', spRy: -0.25, chRy: -0.6, hipZ: -0.06, hipY: -0.04, spRx: -0.12, hdRy: 0.6, rx: -0.62, ry: 0.36, rz: -0.12, rh: -0.9, rp: -1.7, rr: 0.4, re: 0.9, lx: 0.4, ly: -0.05, lz: 0.4, lh: 0.1, lp: -0.3 },
    { t: C, e: 'in3', spRy: 0.24, chRy: 0.5, hipZ: 0.18, hipY: -0.1, fRz: 0.34, spRx: 0.16, hdRy: -0.45, rx: -0.02, ry: -0.02, rz: 0.58, rh: 0.3, rp: 0.15, rr: 0.9, re: 0.6, lx: 0.58, ly: 0.0, lz: -0.12, lh: 1.4, lp: -0.3 },
    { t: 0.46, e: 'out', spRy: 0.3, chRy: 0.66, hipZ: 0.2, hipY: -0.1, fRz: 0.34, spRx: 0.16, hdRy: -0.6, rx: 0.3, ry: -0.16, rz: 0.4, rh: 1.5, rp: 0.5, rr: 0.9, re: 0.4, lx: 0.6, ly: 0.04, lz: -0.16, lh: 1.5, lp: -0.3 },
    { t: 0.58, spRy: 0.28, chRy: 0.62, hipZ: 0.18, hipY: -0.08, fRz: 0.3, spRx: 0.14, hdRy: -0.56, rx: 0.3, ry: -0.16, rz: 0.38, rh: 1.55, rp: 0.5, rr: 0.9, re: 0.4, lx: 0.6, ly: 0.04, lz: -0.14, lh: 1.5, lp: -0.3 },
  ], { out: 0.6 });
  const slashL = k(700, [zero,
    { t: 0.17, e: 'out', spRy: 0.25, chRy: 0.6, hipZ: -0.06, hipY: -0.04, spRx: -0.12, hdRy: -0.6, lx: 0.62, ly: 0.36, lz: -0.12, lh: 0.9, lp: -1.7, lr: -0.4, le: 0.9, rx: -0.4, ry: -0.05, rz: 0.4, rh: -0.1, rp: -0.3 },
    { t: C, e: 'in3', spRy: -0.24, chRy: -0.5, hipZ: 0.18, hipY: -0.1, fLz: 0.34, spRx: 0.16, hdRy: 0.45, lx: 0.02, ly: -0.02, lz: 0.58, lh: -0.3, lp: 0.15, lr: -0.9, le: 0.6, rx: -0.58, ry: 0.0, rz: -0.12, rh: -1.4, rp: -0.3 },
    { t: 0.46, e: 'out', spRy: -0.3, chRy: -0.66, hipZ: 0.2, hipY: -0.1, fLz: 0.34, spRx: 0.16, hdRy: 0.6, lx: -0.3, ly: -0.16, lz: 0.4, lh: -1.5, lp: 0.5, lr: -0.9, le: 0.4, rx: -0.6, ry: 0.04, rz: -0.16, rh: -1.5, rp: -0.3 },
    { t: 0.58, spRy: -0.28, chRy: -0.62, hipZ: 0.18, hipY: -0.08, fLz: 0.3, spRx: 0.14, hdRy: 0.56, lx: -0.3, ly: -0.16, lz: 0.38, lh: -1.55, lp: 0.5, lr: -0.9, le: 0.4, rx: -0.6, ry: 0.04, rz: -0.14, rh: -1.5, rp: -0.3 },
  ], { out: 0.6 });
  // Lunge: airborne with both blades cocked behind the head, then a double stab as the feet land.
  const lunge = k(620, [zero,
    { t: 0.1, e: 'out', hipY: -0.16, spRx: 0.2, hdRx: -0.15, rx: -0.5, ry: 0.0, rz: -0.18, rh: -0.6, rp: -0.4, lx: 0.5, ly: 0.0, lz: -0.18, lh: 0.6, lp: -0.4 },
    { t: 0.3, e: 'out', hipY: 0.06, spRx: -0.4, chRx: -0.2, hdRx: 0.3, fRz: 0.24, fLz: -0.2, rx: -0.42, ry: 0.56, rz: -0.02, rh: 0, rp: -2.2, rr: 0, re: 0.8, lx: 0.42, ly: 0.56, lz: -0.02, lh: 0, lp: -2.2, lr: 0, le: 0.8 },
    { t: 0.52, e: 'in3', hipY: -0.24, spRx: 0.42, chRx: 0.2, hdRx: -0.45, hipZ: 0.16, fRz: 0.36, fLz: -0.16, rx: -0.16, ry: 0.02, rz: 0.58, rh: 0.1, rp: 0.02, rr: 0, re: 0.4, lx: 0.16, ly: 0.02, lz: 0.58, lh: -0.1, lp: 0.02, lr: 0, le: 0.4 },
    { t: 0.72, e: 'out', hipY: -0.24, spRx: 0.42, chRx: 0.2, hdRx: -0.45, hipZ: 0.16, fRz: 0.36, fLz: -0.16, rx: -0.2, ry: -0.04, rz: 0.54, rh: 0.1, rp: 0.12, rr: 0, re: 0.4, lx: 0.2, ly: -0.04, lz: 0.54, lh: -0.1, lp: 0.12, lr: 0, le: 0.4 },
  ], { out: 0.74 });
  const cross = k(560, [zero,
    { t: 0.15, e: 'out', spRx: -0.2, chRx: -0.15, hipY: 0.02, rx: -0.6, ry: 0.42, rz: 0.02, rh: -0.8, rp: -1.6, rr: 0, re: 0.9, lx: 0.6, ly: 0.42, lz: 0.02, lh: 0.8, lp: -1.6, lr: 0, le: 0.9 },
    { t: C, e: 'in', spRx: 0.26, chRx: 0.1, hipY: -0.14, hipZ: 0.14, fLz: 0.2, rx: 0.1, ry: -0.04, rz: 0.52, rh: 0.9, rp: 0.2, rr: 0.8, re: 0.5, lx: -0.1, ly: 0.02, lz: 0.55, lh: -0.9, lp: 0.2, lr: -0.8, le: 0.5 },
    { t: 0.58, e: 'out', spRx: 0.26, chRx: 0.1, hipY: -0.14, hipZ: 0.14, fLz: 0.2, rx: 0.3, ry: -0.12, rz: 0.36, rh: 1.5, rp: 0.3, rr: 0.8, re: 0.5, lx: -0.3, ly: -0.08, lz: 0.38, lh: -1.5, lp: 0.3, lr: -0.8, le: 0.5 },
  ]);
  const shout = k(620, [zero,
    { t: 0.12, e: 'out', spRx: 0.22, hipY: -0.12, rx: -0.2, ry: -0.05, rz: 0.4, rh: 0.5, rp: 0, lx: 0.2, ly: -0.05, lz: 0.4, lh: -0.5, lp: 0 },
    { t: C, e: 'back', spRx: -0.5, chRx: -0.3, hdRx: 0.1, hipY: 0.05, rx: -0.66, ry: 0.26, rz: 0.06, rh: -0.9, rp: -1.1, rr: 0, re: 0.7, lx: 0.66, ly: 0.26, lz: 0.06, lh: 0.9, lp: -1.1, lr: 0, le: 0.7 },
    { t: 0.68, spRx: -0.45, chRx: -0.27, hdRx: 0.1, hipY: 0.04, rx: -0.66, ry: 0.24, rz: 0.06, rh: -0.9, rp: -1.05, rr: 0, re: 0.7, lx: 0.66, ly: 0.24, lz: 0.06, lh: 0.9, lp: -1.05, lr: 0, le: 0.7 },
  ], { out: 0.7 });

  // Whatever takes a moment, for those who borrow these moves: one blade over the shoulder, the other hand feeling for the distance.
  const poised = { spRy: -0.2, chRy: -0.4, spRx: -0.1, hipZ: -0.08, hipY: -0.06, hdRy: 0.5, fRz: -0.1, rx: -0.5, ry: 0.44, rz: -0.1, rh: -0.3, rp: -1.3, rr: 0, re: 0.9, lx: 0.3, ly: 0.1, lz: 0.46, lh: 0.4, lp: -0.2, lr: 0, le: 0.5 };
  const heave = k(1200, [zero, { t: 0.32, e: 'out', ...poised }, { t: 1, ...poised, chRy: -0.5, ry: 0.5, hipZ: -0.12 }]);

  const back = -hunch.crouch;
  return {
    relax: poseOf(fitPose(f, {
      hipY: back * 0.75, spRx: hunch.sp * 0.85, chRx: hunch.ch, hdRx: hunch.hd * 0.95, hipRy: 0.12, chRy: -0.08, fRx: -0.05, fLx: 0.07, fRz: 0.08, fLz: -0.06, fRh: -0.25, fLh: 0.35,
      rx: -0.42, ry: -0.24, rz: 0.2, rh: -0.25, rp: 0.55, rr: 0, re: 0.25, lx: 0.44, ly: -0.2, lz: 0.12, lh: 0.45, lp: 0.5, lr: 0, le: 0.25,
    })),
    ready: poseOf(fitPose(f, {
      hipY: back, spRx: hunch.sp, chRx: hunch.ch, hdRx: hunch.hd, hipRy: 0.3, spRy: -0.1, chRy: -0.12, hdRy: -0.08, fRx: -0.1, fLx: 0.1, fRz: 0.16, fLz: -0.18, fRh: -0.1, fLh: 0.6,
      rx: -0.5, ry: -0.02, rz: 0.36, rh: 0.05, rp: -0.5, rr: 0, re: 0.6, lx: 0.56, ly: 0.02, lz: 0.2, lh: 0.65, lp: -0.35, lr: 0, le: 0.7,
    })),
    run: fitPose(f, { rx: -0.46, ry: -0.04, rz: -0.06, rh: -0.5, rp: 0.25, re: 0.7, lx: 0.46, ly: -0.04, lz: -0.06, lh: 0.5, lp: 0.25, le: 0.7, spRx: 0.08 }),
    gait: { stride: 1.1, lift: 1.15, bob: 0.08, lean: 0.24, twist: 0.42, sway: 1.5, swingR: 0.2, swingL: 0.2, swingUp: 0.3 },
    clips: { attack: [slashR, slashL], swing: [cross], slam: [cross], dash: [lunge], bash: [slashL], shout: [shout], throw: [slashR], shoot: [slashR], nova: [shout], bless: [shout], loot: [lootClip(f)] },
    casts: { channel: heave },
    death: deathClip(f, { dir: 'back', thick: 0.17, twist: 0.4, dur: 760 }),
    idle: { breath: 1.7, rate: 2.9, sway: 1.6 },
    flinch: 1.3,
  };
}
