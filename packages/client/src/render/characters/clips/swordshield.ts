import type { CharacterAction } from '../../../contracts.ts';
import { poseOf } from '../channels.ts';
import { clip, CONTACT, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { AnimSet } from '../animator.ts';
import type { RigSpec } from '../rig.ts';
import { deathClip, lootClip } from './shared.ts';

/** Without a shield the left arm is what the blow is balanced with: it goes back as the blade comes forward. */
const loosen = (keys: Parameters<typeof fitKeys>[1]): Parameters<typeof fitKeys>[1] => keys.map((k) => (k.lx === undefined ? k : { ...k, ...(k.t < CONTACT ? { lx: 0.34, ly: 0.06, lz: 0.36, lh: 0.2, lp: -0.3 } : { lx: 0.52, ly: 0.0, lz: -0.1, lh: 0.5, lp: 0.2 }), lr: 0, le: 0.45 }));

/** One-handed blade in the right hand; on the left a shield, or nothing. */
export function swordShieldAnims(s: RigSpec, off: 'shield' | 'free' = 'shield'): AnimSet {
  const f = fitFor(s);
  const k = (dur: number, keys: Parameters<typeof fitKeys>[1], o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, off === 'free' ? loosen(keys) : keys), o);
  const C = CONTACT;

  // Diagonal cut, high right to low left. The chest leads, the hand follows, the tip arrives last.
  const slashDown = k(440, [
    { t: 0, spRy: 0, chRy: 0, hipRy: 0, hipZ: 0, spRx: 0, fLz: 0, hipY: 0, hdRy: 0 },
    { t: 0.14, e: 'out', spRy: -0.22, chRy: -0.52, hipRy: -0.12, spRx: -0.12, hipZ: -0.04, hdRy: 0.45, rx: -0.5, ry: 0.46, rz: 0.0, rh: -0.4, rp: -2.15, rr: 0.2, re: 0.7, lx: 0.24, ly: 0.02, lz: 0.4, lh: 0.1 },
    { t: C, e: 'in', spRy: 0.2, chRy: 0.34, hipRy: 0.1, spRx: 0.2, hipZ: 0.12, hipY: -0.06, fLz: 0.16, hdRy: -0.3, rx: -0.06, ry: 0.08, rz: 0.55, rh: 0.25, rp: 0.0, rr: 0.7, re: 0.4, lx: 0.42, ly: 0.0, lz: 0.22, lh: 0.7 },
    { t: 0.47, e: 'out', spRy: 0.24, chRy: 0.44, hipRy: 0.12, spRx: 0.24, hipZ: 0.13, hipY: -0.08, fLz: 0.16, hdRy: -0.36, rx: 0.28, ry: -0.16, rz: 0.42, rh: 1.15, rp: 0.62, rr: 0.8, re: 0.2, lx: 0.48, ly: 0.0, lz: 0.1, lh: 0.9 },
    { t: 0.62, spRy: 0.23, chRy: 0.42, hipRy: 0.11, spRx: 0.2, hipZ: 0.12, hipY: -0.06, fLz: 0.14, hdRy: -0.34, rx: 0.3, ry: -0.18, rz: 0.4, rh: 1.22, rp: 0.66, rr: 0.8, re: 0.2, lx: 0.47, ly: 0.0, lz: 0.12, lh: 0.9 },
  ]);
  // Rising backhand from the low left out to the right.
  const slashBack = k(440, [
    { t: 0, spRy: 0, chRy: 0, hipRy: 0, hipZ: 0, spRx: 0, fLz: 0, hipY: 0, hdRy: 0 },
    { t: 0.14, e: 'out', spRy: 0.28, chRy: 0.62, hipRy: 0.12, spRx: 0.12, hipY: -0.07, hdRy: -0.6, rx: 0.32, ry: 0.0, rz: 0.3, rh: 2.3, rp: 0.1, rr: -1.3, re: 0.5, lx: 0.46, ly: -0.02, lz: 0.16, lh: 0.8 },
    { t: C, e: 'in', spRy: -0.05, chRy: -0.12, hipRy: -0.06, spRx: 0.1, hipZ: 0.12, fLz: 0.16, hipY: -0.03, hdRy: 0.12, rx: -0.16, ry: 0.12, rz: 0.56, rh: 0.1, rp: -0.1, rr: -1.4, re: 0.5, lx: 0.36, ly: 0.02, lz: 0.3, lh: 0.5 },
    { t: 0.48, e: 'out', spRy: -0.22, chRy: -0.55, hipRy: -0.12, spRx: -0.04, hipZ: 0.1, fLz: 0.14, hipY: 0, hdRy: 0.5, rx: -0.6, ry: 0.26, rz: 0.18, rh: -1.35, rp: -0.5, rr: -1.2, re: 0.5, lx: 0.28, ly: 0.02, lz: 0.38, lh: 0.2 },
    { t: 0.62, spRy: -0.2, chRy: -0.5, hipRy: -0.1, spRx: -0.03, hipZ: 0.08, fLz: 0.12, hdRy: 0.45, rx: -0.6, ry: 0.24, rz: 0.17, rh: -1.45, rp: -0.55, rr: -1.2, re: 0.5, lx: 0.28, ly: 0.02, lz: 0.38, lh: 0.2 },
  ]);
  // Cleave: flat, wide, whole body behind it.
  const cleave = k(440, [
    { t: 0, spRy: 0, chRy: 0, hipRy: 0, hipZ: 0, spRx: 0, fLz: 0, hipY: 0, hdRy: 0, chRz: 0, fRz: 0 },
    { t: 0.15, e: 'out', spRy: -0.24, chRy: -0.5, hipRy: -0.15, spRx: 0.05, hipY: -0.12, hipZ: -0.05, hdRy: 0.65, chRz: 0.1, rx: -0.6, ry: 0.18, rz: 0.04, rh: -1.35, rp: -0.3, rr: 1.35, re: 0.8, lx: 0.2, ly: 0.06, lz: 0.42, lh: 0.2 },
    { t: C, e: 'in', spRy: 0.12, chRy: 0.22, hipRy: 0.12, spRx: 0.18, hipY: -0.15, hipZ: 0.18, fLz: 0.22, hdRy: -0.15, chRz: -0.05, rx: -0.08, ry: 0.0, rz: 0.57, rh: 0.12, rp: 0.02, rr: 1.5, re: 0.6, lx: 0.5, ly: 0.02, lz: 0.16, lh: 0.9 },
    { t: 0.5, e: 'out', spRy: 0.28, chRy: 0.56, hipRy: 0.2, spRx: 0.12, hipY: -0.12, hipZ: 0.18, fLz: 0.22, fRz: 0.1, hdRy: -0.55, chRz: -0.1, rx: 0.36, ry: 0.06, rz: 0.34, rh: 1.65, rp: -0.12, rr: 1.5, re: 0.6, lx: 0.54, ly: 0.05, lz: -0.05, lh: 1.4 },
    { t: 0.64, spRy: 0.27, chRy: 0.54, hipRy: 0.19, spRx: 0.12, hipY: -0.1, hipZ: 0.16, fLz: 0.2, fRz: 0.1, hdRy: -0.53, rx: 0.37, ry: 0.07, rz: 0.32, rh: 1.78, rp: -0.14, rr: 1.5, re: 0.6, lx: 0.54, ly: 0.05, lz: -0.05, lh: 1.4 },
  ], { out: 0.66 });
  // Bash: a short, fast shoulder-driven punch. Almost no wind-up because it is an interrupt.
  const bash = k(290, [
    { t: 0, spRy: 0, chRy: 0, hipZ: 0, spRx: 0, fLz: 0, hipY: 0, hdRy: 0, hipRy: 0, fRz: 0 },
    { t: 0.1, e: 'out', spRy: 0.12, chRy: 0.3, spRx: -0.05, hipZ: -0.06, hipY: -0.05, hdRy: -0.25, lx: 0.3, ly: 0.06, lz: 0.2, lh: 0.1, lp: 0, lr: 0, rx: -0.42, ry: -0.05, rz: 0.12 },
    { t: C, e: 'in', spRy: -0.22, chRy: -0.55, hipRy: -0.2, spRx: 0.26, hipZ: 0.3, hipY: -0.12, fLz: 0.36, fRz: -0.1, hdRy: 0.55, lx: 0.16, ly: 0.08, lz: 0.62, lh: 0.45, lp: 0.05, lr: 0, rx: -0.5, ry: -0.12, rz: -0.15, rh: -0.5, rp: 0.4 },
    { t: 0.55, e: 'out', spRy: -0.24, chRy: -0.6, hipRy: -0.2, spRx: 0.28, hipZ: 0.31, hipY: -0.12, fLz: 0.36, fRz: -0.1, hdRy: 0.6, lx: 0.16, ly: 0.09, lz: 0.6, lh: 0.45, lp: 0.05, lr: 0, rx: -0.5, ry: -0.12, rz: -0.18, rh: -0.5, rp: 0.4 },
  ], { out: 0.58 });
  // Shield Slam: hoist the shield overhead and drive its edge down with the whole torso.
  const slam = k(400, [
    { t: 0, spRy: 0, chRy: 0, hipZ: 0, spRx: 0, chRx: 0, fLz: 0, hipY: 0, hdRx: 0, hdRy: 0 },
    { t: 0.15, e: 'out', chRy: 0.42, spRy: 0.1, spRx: -0.22, chRx: -0.14, hipY: 0.03, hipZ: -0.05, hdRx: 0.2, hdRy: -0.3, lx: 0.3, ly: 0.56, lz: 0.2, lh: 0.1, lp: -0.7, lr: 0.2, le: 0.6, rx: -0.46, ry: -0.05, rz: 0.1 },
    { t: C, e: 'in', chRy: -0.4, spRy: -0.12, spRx: 0.36, chRx: 0.22, hipY: -0.2, hipZ: 0.22, fLz: 0.28, hdRx: -0.35, hdRy: 0.35, lx: 0.1, ly: -0.02, lz: 0.58, lh: 0.3, lp: 0.5, lr: 0.1, le: 0.3, rx: -0.52, ry: 0.0, rz: -0.22, rh: -0.7, rp: 0.2 },
    { t: 0.56, e: 'out', chRy: -0.44, spRy: -0.14, spRx: 0.38, chRx: 0.24, hipY: -0.23, hipZ: 0.22, fLz: 0.28, hdRx: -0.38, hdRy: 0.4, lx: 0.08, ly: -0.06, lz: 0.56, lh: 0.3, lp: 0.56, lr: 0.1, le: 0.3, rx: -0.52, ry: 0.0, rz: -0.24, rh: -0.7, rp: 0.2 },
  ], { out: 0.6 });
  // Savage Strike: the blade goes up behind the head and comes down with everything he weighs, then has to be torn loose.
  const hack = k(480, [
    { t: 0, spRy: 0, chRy: 0, chRx: 0, hipRy: 0, hipZ: 0, spRx: 0, fLz: 0, fRz: 0, hipY: 0, hdRy: 0, hdRx: 0 },
    { t: 0.17, e: 'out', spRy: -0.14, chRy: -0.34, hipRy: -0.1, spRx: -0.26, chRx: -0.16, hipY: 0.05, hipZ: -0.08, hdRy: 0.28, hdRx: 0.18, rx: -0.2, ry: 0.62, rz: -0.12, rh: -0.1, rp: -2.75, rr: 0, re: 0.8, lx: 0.34, ly: 0.12, lz: 0.4, lh: 0.2 },
    { t: C, e: 'in', spRy: 0.1, chRy: 0.2, hipRy: 0.08, spRx: 0.4, chRx: 0.22, hipZ: 0.24, hipY: -0.2, fLz: 0.32, fRz: -0.08, hdRy: -0.16, hdRx: -0.34, rx: -0.08, ry: -0.06, rz: 0.6, rh: 0.05, rp: 0.2, rr: 0, re: 0.3, lx: 0.44, ly: -0.02, lz: 0.02, lh: 1.0 },
    { t: 0.5, e: 'out', spRy: 0.14, chRy: 0.26, hipRy: 0.1, spRx: 0.46, chRx: 0.26, hipZ: 0.25, hipY: -0.24, fLz: 0.32, fRz: -0.08, hdRy: -0.2, hdRx: -0.4, rx: 0.04, ry: -0.34, rz: 0.46, rh: 0.2, rp: 0.85, rr: 0, re: 0.3, lx: 0.48, ly: 0.0, lz: -0.06, lh: 1.2 },
    { t: 0.7, e: 'back', spRy: -0.05, chRy: -0.16, hipRy: -0.04, spRx: 0.2, chRx: 0.08, hipZ: 0.12, hipY: -0.1, fLz: 0.2, hdRy: 0.12, hdRx: -0.1, rx: -0.36, ry: -0.02, rz: 0.3, rh: -0.3, rp: 0.2, rr: -0.5, re: 0.6, lx: 0.36, ly: 0.02, lz: 0.26, lh: 0.6 },
  ], { out: 0.74 });
  const shout = k(620, [
    { t: 0, spRx: 0, chRx: 0, hdRx: 0, hipY: 0, chRy: 0, fLz: 0 },
    { t: 0.12, e: 'out', spRx: 0.22, chRx: 0.16, hdRx: 0.2, hipY: -0.12, rx: -0.3, ry: 0.0, rz: 0.36, rh: 0.2, rp: -1.0, lx: 0.3, ly: 0.0, lz: 0.36, lh: 0.1 },
    { t: C, e: 'back', spRx: -0.2, chRx: -0.26, hdRx: -0.38, hipY: 0.02, fLz: 0.08, rx: -0.62, ry: 0.2, rz: 0.1, rh: -0.9, rp: -1.25, rr: 0, re: 0.4, lx: 0.62, ly: 0.12, lz: 0.12, lh: 1.15, lp: -0.15, le: 0.4 },
    { t: 0.68, spRx: -0.17, chRx: -0.22, hdRx: -0.32, hipY: 0.01, fLz: 0.08, rx: -0.61, ry: 0.18, rz: 0.12, rh: -0.9, rp: -1.2, rr: 0, re: 0.4, lx: 0.6, ly: 0.1, lz: 0.14, lh: 1.1, lp: -0.15, le: 0.4 },
  ], { out: 0.7 });

  const clips: Partial<Record<CharacterAction, readonly Clip[]>> = {
    attack: [slashDown, slashBack], cut: [hack], swing: [cleave], bash: [bash], slam: [slam], shout: [shout], bless: [shout], nova: [shout],
    throw: [slashDown], shoot: [slashDown], dash: [bash], loot: [lootClip(f)],
  };
  return {
    relax: poseOf(fitPose(f, {
      hipRy: -0.08, chRy: 0.05, hipX: -0.015, fRx: -0.035, fLx: 0.045, fLz: 0.05, fRh: -0.22, fLh: 0.24, hdRx: 0.03,
      rx: -0.43, ry: -0.22, rz: 0.13, rh: -0.3, rp: 0.78, rr: 0, re: 0.12, lx: 0.44, ly: -0.12, lz: 0.16, lh: 0.75, lp: 0, lr: 0, le: 0.1,
    })),
    ready: poseOf(fitPose(f, {
      hipY: -0.085, hipRy: -0.36, spRx: 0.1, chRy: 0.16, chRx: 0.04, hdRy: 0.18, hdRx: -0.08, fRx: -0.07, fRz: -0.2, fRh: -0.55, fLx: 0.05, fLz: 0.18, fLh: 0.02,
      rx: -0.47, ry: 0.0, rz: 0.2, rh: 0.12, rp: -0.95, rr: 0.05, re: 0.35, lx: 0.24, ly: 0.02, lz: 0.42, lh: 0.28, lp: 0, lr: 0, le: 0.15,
    })),
    run: fitPose(f, { rx: -0.46, ry: -0.06, rz: 0.1, rh: -0.35, rp: -0.12, rr: 0, re: 0.4, lx: 0.4, ly: 0.0, lz: 0.26, lh: 0.75, le: 0.3 }),
    gait: { stride: 1, lift: 1, bob: 0.06, lean: 0.26, twist: 0.36, sway: 1, swingR: 0.24, swingL: 0.13, swingUp: 0.35 },
    clips,
    casts: {},
    death: deathClip(f, { dir: 'back', thick: 0.2 }),
    idle: { breath: 1, rate: 1.9, sway: 1 },
    flinch: 1,
  };
}
