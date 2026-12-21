import type { AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { deathClip, lootClip } from './shared.ts';

/** Staff in the right hand, left hand free to shape the spell. */
export function staffAnims(s: RigSpec): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, fLz: 0, fRz: 0, hipRy: 0 };

  // Snap the staff tip at the target.
  const jab = k(400, [zero,
    { t: 0.13, e: 'out', chRy: -0.4, spRy: -0.12, spRx: -0.06, hdRy: 0.4, rx: -0.42, ry: 0.12, rz: 0.02, rh: 0.25, rp: -1.0, rr: 0, re: 0.6, lx: 0.26, ly: 0.12, lz: 0.44, lh: 0, lp: -0.6, lr: 0 },
    { t: C, e: 'in', chRy: 0.34, spRy: 0.12, spRx: 0.16, hipZ: 0.1, fLz: 0.12, hdRy: -0.36, rx: -0.12, ry: 0.14, rz: 0.55, rh: -0.32, rp: -0.22, rr: 0, re: 0.5, lx: 0.46, ly: 0.0, lz: 0.1, lh: 0.5, lp: -0.3 },
    { t: 0.52, e: 'out', chRy: 0.38, spRy: 0.13, spRx: 0.17, hipZ: 0.1, fLz: 0.12, hdRy: -0.4, rx: -0.12, ry: 0.17, rz: 0.53, rh: -0.36, rp: -0.34, rr: 0, re: 0.5, lx: 0.47, ly: 0.0, lz: 0.08, lh: 0.5, lp: -0.3 },
  ]);
  // Off-hand flick; staff swings back as counterweight.
  const flick = k(400, [zero,
    { t: 0.13, e: 'out', chRy: 0.4, spRy: 0.1, spRx: -0.05, hdRy: -0.38, lx: 0.4, ly: 0.22, lz: 0.04, lh: 0.2, lp: -1.4, lr: 0, le: 0.7, rx: -0.34, ry: 0.02, rz: 0.36, rh: 0.1, rp: -1.3 },
    { t: C, e: 'in', chRy: -0.36, spRy: -0.12, spRx: 0.14, hipZ: 0.1, fLz: 0.12, hdRy: 0.38, lx: 0.12, ly: 0.2, lz: 0.58, lh: 0.3, lp: -0.1, lr: 0, le: 0.5, rx: -0.5, ry: 0.0, rz: 0.02, rh: -0.5, rp: -1.3 },
    { t: 0.52, e: 'out', chRy: -0.4, spRy: -0.13, spRx: 0.14, hipZ: 0.1, fLz: 0.12, hdRy: 0.42, lx: 0.1, ly: 0.23, lz: 0.57, lh: 0.35, lp: -0.35, lr: 0, le: 0.5, rx: -0.5, ry: 0.0, rz: 0.0, rh: -0.5, rp: -1.35 },
  ]);
  // Arcane Blast: whole-body shove through the palm, sleeve and hat trailing.
  const hurl = k(480, [zero,
    { t: 0.14, e: 'out', chRy: 0.55, spRy: 0.18, spRx: -0.18, chRx: -0.06, hipZ: -0.08, hipY: -0.05, hdRy: -0.55, lx: 0.44, ly: 0.16, lz: -0.08, lh: 0.3, lp: -0.8, lr: 0, le: 0.8, rx: -0.3, ry: 0.22, rz: 0.4, rh: 0.1, rp: -1.45, rr: 0 },
    { t: C, e: 'in', chRy: -0.45, spRy: -0.18, spRx: 0.3, chRx: 0.08, hipZ: 0.22, hipY: -0.13, fLz: 0.3, fRz: -0.08, hdRy: 0.5, hdRx: -0.25, lx: 0.12, ly: 0.2, lz: 0.6, lh: 0.4, lp: -0.15, lr: 0, le: 0.4, rx: -0.58, ry: 0.06, rz: -0.14, rh: -0.9, rp: -1.1, rr: 0 },
    { t: 0.56, e: 'out', chRy: -0.5, spRy: -0.2, spRx: 0.28, chRx: 0.06, hipZ: 0.22, hipY: -0.13, fLz: 0.3, fRz: -0.08, hdRy: 0.55, hdRx: -0.22, lx: 0.1, ly: 0.25, lz: 0.58, lh: 0.45, lp: -0.5, lr: 0, le: 0.4, rx: -0.6, ry: 0.08, rz: -0.16, rh: -0.95, rp: -1.1, rr: 0 },
  ], { out: 0.62 });
  // Frost Nova: rise with the staff, then drive its heel into the ground.
  const nova = k(560, [zero,
    { t: 0.14, e: 'out', hipY: 0.05, spRx: -0.16, chRx: -0.1, hdRx: -0.1, rx: -0.2, ry: 0.48, rz: 0.3, rh: 0, rp: -1.57, rr: 0, re: 0.6, lx: 0.22, ly: 0.42, lz: 0.34, lh: 0, lp: -1.4, lr: 0, le: 0.5 },
    { t: C, e: 'in', hipY: -0.14, spRx: 0.32, chRx: 0.14, hdRx: 0.1, fLz: 0.08, rx: -0.2, ry: -0.02, rz: 0.48, rh: 0, rp: -1.62, rr: 0, re: 0.7, lx: 0.62, ly: 0.12, lz: 0.02, lh: 1.2, lp: -0.3, lr: 0, le: 0.5 },
    { t: 0.6, e: 'out', hipY: -0.12, spRx: 0.24, chRx: 0.06, hdRx: -0.06, fLz: 0.08, rx: -0.21, ry: 0.02, rz: 0.47, rh: 0, rp: -1.6, rr: 0, re: 0.7, lx: 0.66, ly: 0.2, lz: -0.02, lh: 1.3, lp: -0.6, lr: 0, le: 0.5 },
  ], { out: 0.66 });
  // Blessings open the chest and lift; nothing about them points at anyone.
  const bless = k(620, [zero,
    { t: 0.12, e: 'out', hipY: -0.06, spRx: 0.14, hdRx: 0.18, rx: -0.3, ry: -0.05, rz: 0.36, rh: 0, rp: -1.35, rr: 0, lx: 0.24, ly: -0.06, lz: 0.38, lh: 0, lp: -0.2, lr: 0 },
    { t: C, e: 'back', hipY: 0.03, spRx: -0.12, chRx: -0.16, hdRx: -0.32, rx: -0.4, ry: 0.5, rz: 0.24, rh: -0.1, rp: -1.45, rr: 0, re: 0.5, lx: 0.42, ly: 0.46, lz: 0.26, lh: 0.3, lp: -1.2, lr: 0, le: 0.5 },
    { t: 0.66, hipY: 0.02, spRx: -0.1, chRx: -0.13, hdRx: -0.26, rx: -0.4, ry: 0.47, rz: 0.25, rh: -0.1, rp: -1.42, rr: 0, re: 0.5, lx: 0.44, ly: 0.42, lz: 0.26, lh: 0.3, lp: -1.1, lr: 0, le: 0.5 },
  ], { out: 0.68 });
  const dash = k(420, [zero,
    { t: 0.2, e: 'out', spRx: 0.4, hipY: -0.1, hdRx: -0.3, rx: -0.5, ry: -0.05, rz: -0.12, rp: -0.9, lx: 0.45, ly: -0.05, lz: -0.12 },
    { t: 0.6, spRx: 0.3, hipY: -0.06, hdRx: -0.25, rx: -0.5, ry: -0.05, rz: -0.1, rp: -0.9, lx: 0.45, ly: -0.05, lz: -0.1 },
  ]);

  // Offensive cast: staff levelled across the body, off hand pulling the bolt together near its head.
  const channel = clip(1500, fitKeys(f, [
    { t: 0, hipY: -0.02, spRx: 0, chRy: 0, hdRy: 0, chRx: 0, hipZ: 0, fLz: 0.04, rx: -0.38, ry: 0.0, rz: 0.26, rh: 0.35, rp: -1.1, rr: 0, re: 0.4, lx: 0.24, ly: 0.05, lz: 0.42, lh: 0, lp: -0.8, lr: 0, le: 0.3 },
    { t: 0.25, hipY: -0.05, spRx: -0.04, chRy: -0.2, hdRy: 0.2, chRx: -0.02, hipZ: -0.02, fLz: 0.08, rx: -0.4, ry: 0.08, rz: 0.2, rh: 0.45, rp: -0.95, rr: 0, re: 0.6, lx: 0.14, ly: 0.2, lz: 0.48, lh: -0.2, lp: -0.9, lr: 0, le: 0.6 },
    { t: 0.9, hipY: -0.09, spRx: -0.12, chRy: -0.42, hdRy: 0.42, chRx: -0.07, hipZ: -0.07, fLz: 0.12, rx: -0.44, ry: 0.16, rz: 0.06, rh: 0.55, rp: -0.85, rr: 0, re: 0.8, lx: 0.08, ly: 0.28, lz: 0.42, lh: -0.3, lp: -1.0, lr: 0, le: 0.8 },
    { t: 1, e: 'in', hipY: -0.1, spRx: -0.06, chRy: -0.3, hdRy: 0.32, chRx: -0.04, hipZ: -0.02, fLz: 0.14, rx: -0.4, ry: 0.16, rz: 0.16, rh: 0.45, rp: -0.8, rr: 0, re: 0.8, lx: 0.12, ly: 0.26, lz: 0.46, lh: -0.2, lp: -0.8, lr: 0, le: 0.8 },
  ]));
  const prayer = clip(1500, fitKeys(f, [
    { t: 0, hipY: -0.03, spRx: 0.08, chRx: 0, hdRx: 0.12, rx: -0.3, ry: 0.0, rz: 0.36, rh: 0, rp: -1.5, rr: 0, lx: 0.2, ly: 0.0, lz: 0.42, lh: 0, lp: -0.4, lr: 0 },
    { t: 0.4, hipY: -0.02, spRx: 0, chRx: -0.05, hdRx: 0, rx: -0.32, ry: 0.18, rz: 0.34, rh: 0, rp: -1.52, rr: 0, re: 0.4, lx: 0.24, ly: 0.2, lz: 0.42, lh: 0.1, lp: -0.9, lr: 0, le: 0.3 },
    { t: 1, hipY: 0.02, spRx: -0.1, chRx: -0.12, hdRx: -0.22, rx: -0.36, ry: 0.42, rz: 0.28, rh: -0.05, rp: -1.5, rr: 0, re: 0.5, lx: 0.36, ly: 0.4, lz: 0.32, lh: 0.25, lp: -1.2, lr: 0, le: 0.5 },
  ]));

  return {
    relax: poseOf(fitPose(f, {
      hipX: 0.015, hipRy: -0.05, fRx: -0.02, fLx: 0.03, fLz: 0.04, fRh: -0.2, fLh: 0.2,
      rx: -0.46, ry: -0.02, rz: 0.24, rh: -0.1, rp: -1.52, rr: 0, re: 0.15, lx: 0.32, ly: -0.24, lz: 0.16, lh: 0.2, lp: 0.4, lr: 0, le: 0.1,
    })),
    ready: poseOf(fitPose(f, {
      hipY: -0.05, hipRy: -0.28, spRx: 0.06, chRy: 0.08, hdRy: 0.2, hdRx: -0.05, fRx: -0.05, fRz: -0.14, fRh: -0.45, fLx: 0.04, fLz: 0.14,
      rx: -0.42, ry: 0.0, rz: 0.24, rh: 0.3, rp: -1.2, rr: 0, re: 0.35, lx: 0.26, ly: 0.02, lz: 0.42, lh: 0.1, lp: -0.6, lr: 0, le: 0.2,
    })),
    run: fitPose(f, { rx: -0.44, ry: -0.06, rz: 0.12, rh: 0.12, rp: -0.72, rr: 0, re: 0.4, lx: 0.36, ly: -0.12, lz: 0.16, lh: 0, lp: 0, le: 0.3 }),
    gait: { stride: 0.98, lift: 0.9, bob: 0.055, lean: 0.24, twist: 0.32, sway: 0.9, swingR: 0.16, swingL: 0.26, swingUp: 0.4 },
    clips: { attack: [jab, flick], swing: [jab], throw: [hurl], shoot: [jab], nova: [nova], slam: [nova], bless: [bless], shout: [bless], bash: [jab], dash: [dash], loot: [lootClip(f)] },
    casts: { channel, bless: prayer, throw: channel, nova: prayer, shout: prayer },
    death: deathClip(f, { dir: 'front', thick: 0.17, twist: -0.3 }),
    idle: { breath: 1.05, rate: 1.7, sway: 1 },
    flinch: 1.1,
  };
}
