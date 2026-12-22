import type { AnimSet } from '../../animator.ts';
import { poseOf } from '../../channels.ts';
import { CONTACT as C, type Clip, type Key } from '../../clip.ts';
import { fall, fit, maker, still, type BeastFit } from '../fourlegs.ts';

/** Things with hooves and something on their heads. They graze, they stare, and they put the whole weight of the body behind the skull. */
export interface HoofStyle {
  /** How far neck and nose come down to bring the weapon forward. */
  bow: readonly [neck: number, head: number];
  /** Rears up and strikes with the front feet as its second blow. */
  rears?: boolean;
  /** A straight ram instead of a hook and toss. */
  butts?: boolean;
  /** Slower, and hits do not move it much. */
  heavy?: number;
  /** Bearing at rest: neck and head. */
  neck?: readonly [number, number];
  /** How far the neck has to come down to reach the grass. */
  graze?: number;
}

export function hoofAnims(f: BeastFit, o: HoofStyle): AnimSet {
  const k = maker(f), h = o.heavy ?? 1, [bn, bh] = o.bow, legs = { rx: 0, ry: 0, rz: 0, rp: 0, lx: 0, ly: 0, lz: 0, lp: 0 };
  const set = { hipY: -0.05, hipZ: -0.14, hipRx: 0.05, spRx: 0.05, chRx: bn, hdRx: bh };
  // Down, forward, and then up through whoever was standing there.
  const toss = (d: 1 | -1): Clip => k(720 * h, [still,
    { t: 0.17, e: 'out', ...set, chRy: -0.22 * d, hdRz: -0.2 * d },
    { t: 0.28, e: 'in', ...set, hipZ: 0.14, chRx: bn * 1.05, chRy: -0.08 * d },
    { t: C, e: 'in', hipZ: 0.3, hipY: -0.04, hipRx: 0.02, spRx: 0, chRx: bn * 0.86, chRy: 0.1 * d, hdRx: bh * 0.7, hdRz: 0.18 * d, jaw: 0.15 },
    { t: 0.48, e: 'out', hipZ: 0.24, hipY: 0.01, hipRx: -0.1, spRx: -0.08, chRx: bn * 0.18, chRy: 0.3 * d, hdRx: bh * 0.2, hdRz: 0.4 * d },
    { t: 0.62, hipZ: 0.1, hipRx: -0.02, spRx: 0, chRx: bn * 0.12, chRy: 0.1 * d, hdRx: 0, hdRz: 0.1 * d },
  ], { out: 0.64 });
  // No finesse at all: back a step, and the wall comes forward.
  const butt = (d: 1 | -1): Clip => k(640 * h, [{ ...still, plant: 1, ...legs },
    { t: 0.18, e: 'out', plant: 0.4, hipZ: -0.2, hipY: 0.02, hipRx: -0.2, spRx: -0.06, chRx: -0.1, chRy: 0.12 * d, hdRx: bh * 0.5, ...legs, ry: 0.14, ly: 0.1 },
    { t: C, e: 'in3', plant: 1, hipZ: 0.36, hipY: -0.06, hipRx: 0.1, spRx: 0.05, chRx: bn, chRy: -0.06 * d, hdRx: bh, hdRz: 0.1 * d, ...legs, rz: 0.1, lz: 0.14 },
    { t: C + 0.05, e: 'out', hipZ: 0.27, hipY: -0.03, chRx: bn * 0.86, spRx: -0.05 },
    { t: 0.56, hipZ: 0.18, hipY: -0.04, hipRx: 0.02, spRx: 0, chRx: bn * 0.7, chRy: 0, hdRx: bh * 0.7, hdRz: 0 },
  ], { out: 0.6 });
  const up = { plant: 0, hipRx: -0.86, hipY: 0.02, hipZ: -0.12, spRx: -0.1, chRx: 0.62, hdRx: 0.2, rx: -0.04, ry: 0.4, rz: 0.2, rp: -1.5, lx: 0.04, ly: 0.28, lz: 0.1, lp: -1.4 };
  const strike = k(860 * h, [{ ...still, plant: 1, ...legs },
    { t: 0.17, e: 'out', ...up },
    { t: C, e: 'in3', plant: 0.1, hipRx: -0.3, hipY: -0.02, hipZ: 0.2, spRx: 0.02, chRx: 0.5, hdRx: 0.1, jaw: 0.3, rx: 0, ry: 0.22, rz: 0.52, rp: 0.1, lx: 0, ly: 0.3, lz: 0.34, lp: -0.6 },
    { t: 0.52, e: 'in', plant: 1, hipRx: 0.04, hipY: -0.07, hipZ: 0.16, chRx: 0.3, hdRx: 0, jaw: 0, ...legs, rz: 0.16, lz: 0.08 },
  ], { out: 0.6, entry: C - 0.12 });
  // The charge announces itself: head down, one hoof tearing at the ground.
  const paw = (t: number, z: number, y: number): Key => ({ t, ...set, hipZ: -0.1, chRx: bn * 0.85, rx: 0, ry: y, rz: z, rp: y > 0 ? -0.7 : 0 });
  const scrape = k(1100, [{ ...still, rx: 0, ry: 0, rz: 0, rp: 0 }, { ...paw(0.14, 0.18, 0.13), e: 'out' }, { ...paw(0.24, 0.2, 0), e: 'in' }, paw(0.38, -0.26, 0), paw(0.5, 0, 0.16), paw(0.58, 0.2, 0.08), { ...paw(0.64, 0.2, 0), e: 'in' }, paw(0.8, -0.26, 0), { ...paw(0.92, 0, 0.05), hipZ: -0.18 }, { ...paw(1, 0, 0), hipZ: -0.08 }]);
  const charge = k(900 * h, [still, { t: 0.15, e: 'out', ...set }, { t: C, e: 'in', ...set, hipZ: 0.08 }, { t: 0.62, ...set, hipZ: 0.12 },
    { t: 0.7, e: 'in', hipY: 0.02, hipZ: 0.22, hipRx: -0.14, spRx: -0.08, chRx: o.butts ? bn : bn * 0.3, hdRx: bh * 0.6, hdRz: 0.2 }, { t: 0.82, e: 'out', hipZ: 0.14, hipRx: -0.1, chRx: bn * 0.2, hdRx: 0 }], { out: 0.84, entry: C - 0.08 });
  const sky = { hipRx: -0.04, spRx: -0.08, chRx: -0.3, hdRx: -0.62, jaw: 0.4 };
  const callCast = k(1300, [still, { t: 0.2, e: 'out', chRx: 0.3, hdRx: 0.2 }, { t: 0.5, ...sky }, { t: 0.8, ...sky, chRx: -0.36, jaw: 0.5 }, { t: 1, ...sky }]);
  const call = k(1000, [still, { t: 0.16, e: 'out', chRx: -0.2, hdRx: -0.3 }, { t: C, e: 'back', ...sky }, { t: 0.7, ...sky }], { out: 0.74, entry: 0.3 });
  const stomp = k(900 * h, [{ ...still, plant: 1, ...legs }, { t: 0.17, e: 'out', ...up, hipRx: -0.6 }, { t: C, e: 'in3', plant: 1, hipRx: 0.1, hipY: -0.14, hipZ: 0.08, spRx: 0.05, chRx: 0.34, hdRx: 0.1, jaw: 0.4, ...legs, rz: 0.1, lz: 0.1 }, { t: 0.62, plant: 1, hipRx: 0.06, hipY: -0.1, hipZ: 0.06, chRx: 0.24, hdRx: 0, ...legs, rz: 0.08, lz: 0.08 }], { out: 0.66, entry: C - 0.1 });
  const g = o.graze ?? 1.5;
  const eat = k(5200, [still, { t: 0.12, spRx: 0.08, chRx: g, hdRx: 0.0, rz: 0.14, lz: -0.1 }, ...[0.2, 0.28, 0.36, 0.44, 0.52, 0.6].map((t, i): Key => ({ t, spRx: 0.08, chRx: g - (i % 2) * 0.08, chRy: 0.14 * Math.sin(i * 1.7), hdRx: i % 2 ? -0.18 : 0.04, jaw: i % 2 ? 0.18 : 0, rz: 0.14, lz: -0.1 })),
    // Something moved. Everything stops, jaw included.
    { t: 0.7, e: 'out', spRx: 0, chRx: -0.1, chRy: 0.4, hdRx: 0, hdRy: 0.2, jaw: 0, rz: 0.03, lz: 0 }, { t: 0.86, spRx: 0, chRx: -0.1, chRy: 0.42, hdRy: 0.2, jaw: 0 }, { ...still, t: 1, rz: 0, lz: 0 }], { out: 0.95 });
  const toss2 = k(1100, [still, ...[0.16, 0.32, 0.48, 0.64].map((t, i): Key => ({ t, chRx: i % 2 ? -0.1 : 0.3, hdRx: i % 2 ? -0.24 : 0.2, hdRz: (i % 2 ? -1 : 1) * 0.16 })), { ...still, t: 1 }], { out: 0.9 });
  const second = o.rears ? strike : o.butts ? butt(-1) : toss(-1), first = o.butts ? butt(1) : toss(1), [nk, hd] = o.neck ?? [0, 0];
  return {
    relax: poseOf(fit(f, { plant: 1, hipY: -f.crouch, chRx: nk, hdRx: hd, fRz: -0.05, fLz: 0.06, rz: 0.03, lz: -0.04 })),
    ready: poseOf(fit(f, { plant: 1, hipY: -f.crouch - 0.04, hipRx: 0.03, chRx: nk + bn * 0.5, hdRx: hd + bh * 0.42, fRx: -0.02, fLx: 0.02, fRz: -0.1, fLz: 0.03, rx: -0.03, lx: 0.03, rz: 0.08, lz: -0.05 })),
    run: {},
    gait: { stride: 1.02, lift: 1.1, bob: 0.06 / Math.sqrt(h), lean: 0.12, twist: 1, sway: 1, swingR: 0, swingL: 0, swingUp: 0 },
    beast: { trot: 0.7, gallop: 1.35 * h, flex: 0.8 / h, roll: 0.8 },
    clips: { attack: [first, second], swing: [first], slam: [stomp], bash: [butt(1)], dash: [charge], shout: [call], bless: [call], nova: [stomp], throw: [first], shoot: [first] },
    casts: { dash: scrape, swing: scrape, slam: scrape, shout: callCast, channel: callCast },
    death: fall(f, 900 * h, -1),
    idle: { breath: 0.9 * h, rate: 2.1 / h, sway: 1 },
    flinch: 0.9 / h,
    fidgets: { clips: [eat, toss2], every: 4.5 },
  };
}
