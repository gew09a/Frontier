import type { AnimSet } from '../../animator.ts';
import { poseOf } from '../../channels.ts';
import { CONTACT as C, type Clip } from '../../clip.ts';
import { fall, fit, maker, still, type BeastFit } from '../fourlegs.ts';

/** Sits. Waits. Is suddenly somewhere else. The tongue is the `draw` channel. */
export function toadAnims(f: BeastFit, o: { slow?: number } = {}): AnimSet {
  const k = maker(f), slow = o.slow ?? 1, base = { ...still, rootY: 0, rootRx: 0, draw: 0, plant: 1, rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, lz: 0, fRz: 0, fLz: 0 };
  const gulp = k(820 * slow, [base,
    { t: 0.18, e: 'out', hipZ: -0.16, hipY: -0.06, hipRx: -0.05, chRx: -0.1, hdRx: 0.05, jaw: 0.2 },
    { t: C, e: 'in3', hipZ: 0.4, hipY: 0.1, hipRx: -0.12, spRx: 0.02, chRx: 0.12, hdRx: -0.34, jaw: 1, rz: 0.2, lz: 0.2 },
    { t: C + 0.06, e: 'in', jaw: 0, hdRx: 0.08 }, { t: 0.54, e: 'out', hipZ: 0.22, hipY: -0.1, hipRx: 0.06, chRx: 0.05, hdRx: 0.1, jaw: 0, rz: 0.16, lz: 0.16 },
  ], { out: 0.62 });
  const lash = k(700 * slow, [base,
    { t: 0.17, e: 'out', hipZ: -0.08, hipRx: -0.1, chRx: -0.12, hdRx: -0.05, jaw: 0.35 }, { t: 0.27, e: 'in', jaw: 0.85, draw: 0.1, hipZ: 0 },
    { t: C, e: 'in3', hipZ: 0.1, hipRx: -0.02, chRx: 0.05, hdRx: -0.12, jaw: 0.8, draw: 1 }, { t: 0.42, draw: 0.95 }, { t: 0.54, e: 'in', draw: 0, jaw: 0.6 }, { t: 0.6, e: 'in', jaw: 0, hdRx: 0.12 },
  ], { out: 0.66 });
  // Up, all of it, and then down, all of it.
  const coil = { hipY: -0.14, hipZ: -0.12, hipRx: -0.12, spRx: 0.05, chRx: -0.05, jaw: 0.05 };
  const leap = k(1050 * slow, [base, { t: 0.13, e: 'out', ...coil }, { t: 0.24, e: 'out', rootY: 0.9, hipY: 0.3, hipZ: 0, hipRx: -0.3, plant: 0, jaw: 0.3, rz: 0.3, lz: 0.3, ry: 0.1, ly: 0.1, fRz: -0.5, fLz: -0.5 }, { t: C, e: 'in3', rootY: 0, plant: 1, hipY: -0.24, hipZ: 0.14, hipRx: 0.08, chRx: 0.05, hdRx: -0.1, jaw: 0.7, rx: -0.1, lx: 0.1, ry: 0, ly: 0, rz: 0.2, lz: 0.2, fRz: 0, fLz: 0 }, { t: 0.46, e: 'out', hipY: -0.12, jaw: 0.2 }, { t: 0.64, hipY: -0.16, hipZ: 0.08, hipRx: 0.04, jaw: 0, rz: 0.14, lz: 0.14 }], { out: 0.68, entry: 0.18 });
  const coilCast = k(1400, [base, { t: 0.3, e: 'out', ...coil }, { t: 0.9, ...coil, hipY: -0.22, hipZ: -0.2, hipRx: -0.18 }, { t: 1, e: 'in', ...coil, hipY: -0.1 }]);
  const puff = { hipRx: -0.22, hipY: 0.05, chRx: -0.12, hdRx: -0.22, jaw: 0.08 };
  const croakCast = k(1500, [base, { t: 0.2, e: 'out', hipY: -0.08, hdRx: 0.1 }, { t: 0.5, ...puff }, { t: 1, ...puff, hipRx: -0.28 }]);
  const croak = k(900, [base, { t: 0.15, e: 'out', ...puff }, { t: C, e: 'back', hipRx: -0.12, chRx: -0.06, hdRx: -0.4, jaw: 0.9, hipZ: 0.08 }, { t: 0.64, hipRx: -0.1, hdRx: -0.34, jaw: 0.6 }], { out: 0.7, entry: 0.26 });
  // A fly. There is always a fly.
  const fly = k(2400, [base, { t: 0.2, chRy: 0.3, hdRy: 0.2 }, { t: 0.42, chRy: 0.3, hdRy: 0.24 }, { t: 0.46, e: 'in', chRy: 0.3, hdRy: 0.24, jaw: 0.6, draw: 0.1 }, { t: 0.5, e: 'in', draw: 0.75, jaw: 0.6 }, { t: 0.57, e: 'in', draw: 0 }, { t: 0.6, jaw: 0 }, { t: 0.7, hdRx: 0.12 }, { t: 0.78, hdRx: 0 }, { ...base, t: 1 }], { out: 0.92 });
  return {
    relax: poseOf(fit(f, { plant: 1, hipY: -f.crouch, hipRx: -0.16, chRx: 0.06, hdRx: 0.06 })), ready: poseOf(fit(f, { plant: 1, hipY: -f.crouch + 0.05, hipRx: -0.12, chRx: 0.02, hdRx: 0.02, jaw: 0.1, fRz: -0.04, fLz: 0.05, rz: 0.06, lz: 0 })),
    run: {}, gait: { stride: 0.95, lift: 1.1, bob: 0.17, lean: 0.05, twist: 0, sway: 1, swingR: 0, swingL: 0, swingUp: 0 }, beast: { trot: 0.005, gallop: 0.01, flex: 0.7, roll: 0, hop: true },
    clips: { attack: [gulp, lash], swing: [gulp], slam: [leap], nova: [leap], bash: [gulp], dash: [leap], throw: [lash], shoot: [lash], shout: [croak], bless: [croak] },
    casts: { slam: coilCast, dash: coilCast, nova: coilCast, swing: coilCast, throw: croakCast, shoot: croakCast, channel: croakCast, shout: croakCast },
    death: fall(f, 1100 * slow, 1), idle: { breath: 1.5, rate: 1.6 / slow, sway: 0.5 }, flinch: 0.6, fidgets: { clips: [fly], every: 5 },
  };
}
