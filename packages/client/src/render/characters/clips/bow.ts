import type { AnimSet } from '../animator.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { deathClip, lootClip } from './shared.ts';

/**
 * Longbow in the left hand. Shots are taken side-on: the chest turns about a radian to the right,
 * so the bow arm's grip in chest space swings out to the left by the same angle. The string and
 * arrow are pinned to the right hand by the `draw` channel, so draw length is whatever the pose is.
 */
export function bowAnims(s: RigSpec): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o);
  const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, hipX: 0, fLz: 0, fRz: 0, hipRy: 0, draw: 0 };
  // Bow arm out along the shot, bow upright with a slight cant.
  const bowOut = { lx: 0.74, ly: 0.24, lz: 0.32, lh: 1.02, lp: -1.57, lr: 0, le: 0.45 };
  const full = { rx: 0.05, ry: 0.27, rz: -0.03, rh: 1.0, rp: 0, rr: 0, re: 1 };

  const snap = (lean: number): Clip => k(380, [zero,
    { t: 0.1, e: 'out', chRy: -0.34, spRy: -0.12, hdRy: 0.42, hipY: -0.03, draw: 0.35, ...bowOut, lx: 0.62, ly: 0.18, rx: 0.32, ry: 0.22, rz: 0.12, rh: 1, rp: 0, re: 0.9 },
    { t: C - 0.05, e: 'out', chRy: -0.4, spRy: -0.14, spRx: lean, hdRy: 0.5, hipY: -0.05, draw: 1, ...bowOut, ...full },
    { t: C, chRy: -0.4, spRy: -0.14, spRx: lean, hdRy: 0.5, hipY: -0.05, draw: 1, ...bowOut, ...full },
    // Loose: string hand whips back past the ear, bow arm kicks out.
    { t: C + 0.04, e: 'lin', draw: 0 },
    { t: 0.5, e: 'out', chRy: -0.52, spRy: -0.18, spRx: lean - 0.06, hdRy: 0.66, hipY: -0.04, draw: 0, ...bowOut, lx: 0.77, lp: -1.4, rx: -0.42, ry: 0.32, rz: -0.12, rh: -0.4, rp: -0.4, rr: 0, re: 0.9 },
    { t: 0.64, chRy: -0.48, spRy: -0.16, spRx: lean - 0.05, hdRy: 0.6, hipY: -0.04, ...bowOut, lx: 0.74, lp: -1.38, rx: -0.44, ry: 0.26, rz: -0.08, rh: -0.4, rp: -0.2, rr: 0, re: 0.7 },
  ], { out: 0.62, entry: C - 0.03 });

  // Vault backward: knees up, bow swept out for balance.
  const dash = k(460, [zero,
    { t: 0.1, e: 'out', spRx: 0.3, hipY: -0.16, hdRx: -0.2, lx: 0.5, ly: 0.0, lz: 0.25, lh: 0.8, lp: -1.2, rx: -0.44, ry: 0.0, rz: 0.2 },
    { t: 0.4, e: 'out', spRx: -0.1, chRx: 0.12, hipY: 0.06, hdRx: 0.05, fRy: 0.2, fLy: 0.26, fRz: 0.26, fLz: 0.34, lx: 0.66, ly: 0.3, lz: 0.16, lh: 1.1, lp: -1.0, le: 0.7, rx: -0.6, ry: 0.26, rz: 0.02, re: 0.7 },
    { t: 0.75, spRx: 0.24, hipY: -0.1, hdRx: -0.1, fRy: 0.05, fLy: 0.04, fRz: -0.1, fLz: 0.22, lx: 0.6, ly: 0.12, lz: 0.2, lh: 1.0, lp: -1.1, le: 0.5, rx: -0.54, ry: 0.06, rz: 0.06, re: 0.5 },
  ], { out: 0.78 });
  const kick = k(420, [zero,
    { t: 0.13, e: 'out', chRy: 0.3, spRx: -0.1, hdRy: -0.2, lx: 0.4, ly: 0.2, lz: 0.1, lh: 0.3, lp: -1.4, le: 0.6 },
    { t: C, e: 'in', chRy: -0.45, spRx: 0.22, hipZ: 0.16, fLz: 0.22, hdRy: 0.42, lx: 0.2, ly: 0.12, lz: 0.6, lh: 0.2, lp: -1.2, lr: 0, rx: -0.5, ry: 0.0, rz: -0.1 },
    { t: 0.52, e: 'out', chRy: -0.48, spRx: 0.2, hipZ: 0.16, fLz: 0.22, hdRy: 0.45, lx: 0.22, ly: 0.12, lz: 0.58, lh: 0.25, lp: -1.2, lr: 0, rx: -0.5, ry: 0.0, rz: -0.12 },
  ]);
  const shout = k(560, [zero,
    { t: 0.12, e: 'out', spRx: 0.12, hipY: -0.06, lx: 0.3, ly: 0.02, lz: 0.38, rx: -0.2, ry: 0.0, rz: 0.3 },
    { t: C, e: 'back', spRx: -0.1, chRx: -0.1, hdRx: -0.16, lx: 0.46, ly: 0.5, lz: 0.2, lh: 0.4, lp: -1.3, le: 0.6, rx: -0.44, ry: -0.1, rz: 0.1 },
    { t: 0.66, spRx: -0.08, chRx: -0.08, hdRx: -0.12, lx: 0.46, ly: 0.47, lz: 0.2, lh: 0.4, lp: -1.3, le: 0.6, rx: -0.44, ry: -0.1, rz: 0.1 },
  ], { out: 0.68 });

  // Aimed Shot: nock early, then a slow heavy draw as the stance sinks.
  const aimed = clip(1400, fitKeys(f, [
    { t: 0, spRx: 0, spRy: -0.06, chRy: -0.2, hdRy: 0.26, hipY: 0, hipX: 0, hipZ: 0, fLz: 0, fRz: 0, draw: 0.3, ...bowOut, lx: 0.6, ly: 0.12, rx: 0.34, ry: 0.14, rz: 0.16, rh: 1, rp: 0, rr: 0, re: 0.8 },
    { t: 0.18, spRx: 0.02, spRy: -0.12, chRy: -0.36, hdRy: 0.46, hipY: -0.05, hipX: 0, hipZ: 0, fLz: 0.06, fRz: -0.06, draw: 1, ...bowOut, rx: 0.36, ry: 0.24, rz: 0.12, rh: 1, rp: 0, rr: 0, re: 0.9 },
    { t: 0.85, e: 'out', spRx: -0.04, spRy: -0.16, chRy: -0.46, hdRy: 0.6, hipY: -0.13, hipX: 0, hipZ: -0.03, fLz: 0.14, fRz: -0.12, draw: 1, ...bowOut, lx: 0.76, ...full, rx: -0.02, ry: 0.28, rz: -0.08 },
    { t: 1, spRx: -0.05, spRy: -0.16, chRy: -0.48, hdRy: 0.62, hipY: -0.14, hipX: 0, hipZ: -0.04, fLz: 0.14, fRz: -0.12, draw: 1, ...bowOut, lx: 0.77, ...full, rx: -0.04, ry: 0.28, rz: -0.1 },
  ]));

  const shots = [snap(0.02), snap(-0.03)];
  return {
    relax: poseOf(fitPose(f, {
      hipX: -0.02, hipRy: -0.12, chRy: 0.04, fRx: -0.02, fLx: 0.03, fLz: 0.06, fRh: -0.3, fLh: 0.18, hdRy: 0.06,
      lx: 0.46, ly: -0.14, lz: 0.2, lh: 1.05, lp: -1.2, lr: 0.0, le: 0.15, rx: -0.36, ry: -0.27, rz: 0.08, rh: 0, rp: 0.3, rr: 0, re: 0.1,
    })),
    ready: poseOf(fitPose(f, {
      hipY: -0.08, hipRy: -0.42, spRx: 0.1, chRy: -0.04, hdRy: 0.44, hdRx: -0.06, fRx: -0.05, fRz: -0.2, fRh: -0.8, fLx: 0.03, fLz: 0.18, fLh: -0.05,
      // Bow held across the body, not end-on: its arc is what identifies the archer from front or back.
      lx: 0.56, ly: 0.04, lz: 0.34, lh: 1.45, lp: -1.28, lr: 0, le: 0.35, rx: 0.06, ry: -0.04, rz: 0.36, rh: 0.6, rp: 0, rr: 0, re: 0.55,
    })),
    run: fitPose(f, { lx: 0.42, ly: -0.12, lz: 0.16, lh: 0.25, lp: -0.55, lr: 0, le: 0.3, rx: -0.36, ry: -0.08, rz: 0.1, rh: 0, rp: 0, re: 0.3, spRx: 0.05 }),
    gait: { stride: 1.08, lift: 1.1, bob: 0.05, lean: 0.32, twist: 0.34, sway: 0.7, swingR: 0.3, swingL: 0.14, swingUp: 0.5 },
    clips: { attack: shots, shoot: shots, throw: shots, dash: [dash], bash: [kick], swing: [kick], slam: [kick], shout: [shout], bless: [shout], nova: [shout], loot: [lootClip(f)] },
    casts: { shoot: aimed, channel: aimed },
    death: deathClip(f, { dir: 'back', thick: 0.17, twist: -0.35, dur: 780 }),
    idle: { breath: 0.95, rate: 2, sway: 1.1 },
    flinch: 1.15,
  };
}
