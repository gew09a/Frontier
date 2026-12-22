import type { AnimSet } from '../../animator.ts';
import { CH, poseOf } from '../../channels.ts';
import { clip, CONTACT as C, layer, type Clip, type Key } from '../../clip.ts';
import { fall, fit, maker, still, wolfAnims, type BeastFit } from '../fourlegs.ts';

/** Hunters on four legs that are not wolves, though they learned some of it from them. */

/** Laughs at its own jokes, and most of them are about you. */
export function hyenaAnims(f: BeastFit): AnimSet {
  const w = wolfAnims(f), k = maker(f);
  const laugh = k(1700, [still, ...[0.1, 0.17, 0.24, 0.31, 0.38, 0.45, 0.52, 0.59].map((t, i): Key => ({ t, hipRx: 0.05, spRx: 0.05, chRx: 0.34 - i * 0.05, hdRx: i % 2 ? -0.42 : -0.18, hdRz: 0.16 * Math.sin(i), jaw: i % 2 ? 0.75 : 0.2 })), { t: 0.72, chRx: -0.3, hdRx: -0.4, jaw: 0.6 }, { ...still, t: 1 }], { out: 0.85 });
  return { ...w, clips: { ...w.clips, shout: [laugh], bless: [laugh], nova: [laugh] }, casts: { ...w.casts, shout: laugh, channel: laugh }, fidgets: { clips: [laugh, ...w.fidgets!.clips], every: 6 } };
}

/** Big cats. Everything a wolf does, lower, later and once. What stands up on the neck when it means it is the `draw` channel. */
export function catAnims(f: BeastFit): AnimSet {
  const w = wolfAnims(f, { heavy: true }), k = maker(f), ready = w.ready.slice(), relax = w.relax.slice();
  ready[CH.draw] = 1; ready[CH.hipY]! -= 0.06 * f.k; ready[CH.chRx]! -= 0.05;
  const arm = { rx: 0, ry: 0, rz: 0, rp: 0, lx: 0, ly: 0, lz: 0, lp: 0, plant: 1 };
  const swat = (d: 1 | -1): Clip => { const h = (x: number, y: number, z: number, p: number) => (d > 0 ? { rx: -x, ry: y, rz: z, rp: p } : { lx: x, ly: y, lz: z, lp: p }); return k(640, [{ ...still, ...arm },
    { t: 0.16, e: 'out', hipZ: -0.08, hipRx: -0.12, spRy: -0.22 * d, spRz: -0.1 * d, chRy: 0.16 * d, jaw: 0.4, ...h(0.2, 0.42, 0.14, -0.9) }, { t: C, e: 'in3', hipZ: 0.2, hipY: -0.05, spRy: 0.2 * d, spRz: 0.06 * d, chRy: -0.14 * d, chRx: 0.1, hdRx: -0.2, jaw: 0.95, ...h(-0.12, 0.3, 0.46, 0.2) },
    { t: 0.47, e: 'out', hipZ: 0.2, hipY: -0.08, spRy: 0.3 * d, chRy: -0.2 * d, chRx: 0.12, hdRx: -0.2, jaw: 0.3, ...h(-0.3, 0.04, 0.28, 0) }, { t: 0.6, hipZ: 0.12, hipY: -0.05, spRy: 0.2 * d, chRy: -0.1 * d, ...h(-0.2, 0, 0.18, 0) }], { out: 0.62 }); };
  const roar = k(1100, [{ ...still, draw: 0 }, { t: 0.15, e: 'out', hipY: -0.08, chRx: 0.24, hdRx: 0.1 }, { t: C, e: 'back', draw: 0.25, hipRx: 0.04, chRx: 0.0, hdRx: -0.34, hdRz: 0.12, jaw: 1 }, { t: 0.54, hdRz: -0.12, jaw: 0.9 }, { t: 0.72, draw: 0.2, chRx: -0.04, hdRx: -0.3, jaw: 0.95 }], { out: 0.76, entry: 0.3 });
  const yawn = k(2600, [still, { t: 0.2, chRx: -0.1, hdRx: -0.1, jaw: 0.1 }, { t: 0.4, chRx: -0.16, hdRx: -0.5, jaw: 1 }, { t: 0.55, chRx: -0.14, hdRx: -0.46, hdRz: 0.1, jaw: 0.95 }, { t: 0.66, hdRx: 0, jaw: 0 }, { ...still, t: 1 }], { out: 0.92 });
  return { ...w, relax, ready, clips: { ...w.clips, attack: [swat(1), swat(-1), w.clips.attack![0]!], shout: [roar], bless: [roar], nova: [roar] }, casts: { ...w.casts, shout: k(1300, [{ ...still, draw: 0 }, { t: 0.3, e: 'out', hipY: -0.1, chRx: 0.3, hdRx: 0.14, jaw: 0.1 }, { t: 1, draw: 0.3, hipY: -0.05, chRx: 0.1, hdRx: -0.1, jaw: 0.7 }]) }, fidgets: { clips: [yawn, w.fidgets!.clips[1]!], every: 7 }, beast: { trot: 0.75, gallop: 1.4, flex: 1.25, roll: 1.5 }, idle: { breath: 1.2, rate: 1.9, sway: 0.9 }, flinch: 0.7 };
}

export interface LowStyle { slow?: number; /** Rolls with what it has caught. */ rolls?: boolean; /** Spits instead of just opening its mouth. */ spits?: boolean; quick?: boolean }
/** Belly to the ground, elbows out: crocodiles, salamanders, lizards. The whole back swings with every step. `draw` whips the tail. */
export function lowAnims(f: BeastFit, o: LowStyle = {}): AnimSet {
  const k = maker(f), slow = o.slow ?? 1, base = { ...still, rootRz: 0, draw: 0, plant: 1 };
  const snap = (d: 1 | -1): Clip => k(720 * slow, [base,
    { t: 0.17, e: 'out', hipZ: -0.14, spRy: -0.22 * d, chRy: -0.4 * d, chRx: -0.14, hdRy: -0.1 * d, jaw: 0.56, hipRy: 0.14 * d },
    { t: C, e: 'in3', hipZ: 0.3, hipRy: -0.06 * d, spRy: 0.16 * d, chRy: 0.34 * d, chRx: 0.06, hdRx: 0.04, jaw: 0.56 }, { t: C + 0.04, e: 'in', jaw: 0 },
    { t: 0.5, e: 'out', hipZ: 0.24, spRy: 0.2 * d, chRy: 0.46 * d, hdRz: 0.4 * d, hdRy: 0.1 * d, jaw: 0 }, { t: 0.62, hipZ: 0.14, chRy: 0.1 * d, spRy: 0.05 * d, hdRz: -0.1 * d, hdRy: 0 },
  ], { out: 0.64 });
  // The tail does the talking: he turns away, and it arrives.
  const tail = k(900 * slow, [base, { t: 0.18, e: 'out', hipRy: 0.5, spRy: -0.2, chRy: -0.3, hipZ: 0.06, draw: -0.7 }, { t: C, e: 'in3', hipRy: -0.75, spRy: 0.3, chRy: 0.45, hipZ: 0.02, draw: 1, jaw: 0.4 }, { t: 0.48, e: 'out', hipRy: -0.9, spRy: 0.35, chRy: 0.5, draw: 0.7, jaw: 0.2 }, { t: 0.64, hipRy: -0.5, spRy: 0.2, chRy: 0.3, draw: 0.2 }], { out: 0.66, entry: C - 0.12 });
  const roll = k(1300 * slow, [base, { t: 0.14, e: 'out', hipZ: -0.1, chRx: -0.14, jaw: 0.56 }, { t: 0.26, e: 'in3', hipZ: 0.32, jaw: 0.56 }, { t: 0.29, jaw: 0 }, { t: C, e: 'lin', hipZ: 0.3, hipY: 0.1, rootRz: 0.6, plant: 0.6, jaw: 0 }, { t: 0.72, e: 'lin', rootRz: 6.283, hipY: 0.1, plant: 0.6, hipZ: 0.26 }, { t: 0.8, e: 'out', rootRz: 6.283, hipY: 0, plant: 1, hipZ: 0.16 }], { out: 1 });
  const rear = { hipRx: -0.3, hipY: 0.05, spRx: -0.14, chRx: -0.05, hdRx: 0.24, jaw: 0.45, plant: 0.2, ry: 0.1, ly: 0.1, rz: 0.06, lz: 0.06 };
  const rearCast = k(1400, [{ ...base, ry: 0, ly: 0, rz: 0, lz: 0 }, { t: 0.3, e: 'out', ...rear, jaw: 0.3 }, { t: 0.92, ...rear, hipRx: -0.38 }, { t: 1, e: 'in', ...rear }]);
  const slam = k(900 * slow, [{ ...base, ry: 0, ly: 0, rz: 0, lz: 0 }, { t: 0.17, e: 'out', ...rear, hipRx: -0.42 }, { t: C, e: 'in3', hipRx: 0.06, hipY: -0.1, hipZ: 0.18, chRx: 0.14, hdRx: -0.1, jaw: 0.4, plant: 1, ry: 0, ly: 0, rz: 0.1, lz: 0.1 }, { t: 0.62, hipRx: 0.04, hipY: -0.08, hipZ: 0.12, chRx: 0.1, jaw: 0.2 }], { out: 0.66, entry: C - 0.1 });
  const throat = { spRx: -0.12, chRx: -0.3, hdRx: 0.06, jaw: 0.35 };
  const spitCast = k(1400, [base, { t: 0.3, e: 'out', ...throat, hipZ: -0.08 }, { t: 0.92, ...throat, chRx: -0.42, jaw: 0.6, hipZ: -0.14 }, { t: 1, e: 'in', ...throat, hipZ: -0.04 }]);
  const spit = k(720, [base, { t: 0.15, e: 'out', ...throat, hipZ: -0.1 }, { t: C, e: 'in', chRx: 0.16, hdRx: -0.16, spRx: 0.04, hipZ: 0.2, jaw: 0.6 }, { t: 0.6, chRx: 0.12, hdRx: -0.14, hipZ: 0.16, jaw: 0.45 }], { entry: C - 0.12 });
  const hiss = k(1000, [base, { t: 0.15, e: 'out', chRx: 0.1 }, { t: C, e: 'back', hipRx: -0.1, chRx: -0.2, hdRx: -0.1, jaw: 0.6 }, { t: 0.5, chRy: 0.14, jaw: 0.52 }, { t: 0.7, chRy: -0.14, jaw: 0.56 }], { out: 0.74, entry: 0.3 });
  const bask = k(4200, [base, { t: 0.2, jaw: 0.4, chRx: -0.1, hipY: -0.03 }, { t: 0.7, jaw: 0.42, chRx: -0.1, hipY: -0.03 }, { t: 0.74, e: 'in', jaw: 0 }, { ...base, t: 1 }], { out: 0.9 });
  return {
    relax: poseOf(fit(f, { plant: 1, hipY: -f.crouch, fRz: -0.1, fLz: 0.1, rz: 0.08, lz: -0.1 })), ready: poseOf(fit(f, { plant: 1, hipY: -f.crouch + 0.06, hipRx: -0.05, chRx: -0.08, hdRx: 0.06, jaw: 0.16, fRz: -0.14, fLz: 0.06, rz: 0.12, lz: -0.06 })),
    run: {}, gait: { stride: 0.95, lift: 0.75, bob: 0.03, lean: 0.02, twist: 1, sway: 1, swingR: 0, swingL: 0, swingUp: 0 },
    // Never gallops; when it hurries it only swings harder.
    beast: { trot: o.quick ? 0.6 : 0.5, gallop: 9, flex: 0.2, roll: 3.2 },
    clips: { attack: [snap(1), snap(-1)], swing: [tail], slam: [slam], nova: [slam], bash: [tail], dash: [o.rolls ? roll : snap(1)], throw: [o.spits ? spit : snap(1)], shoot: [o.spits ? spit : snap(1)], shout: [hiss], bless: [hiss] },
    casts: { slam: rearCast, nova: rearCast, swing: rearCast, dash: rearCast, throw: spitCast, shoot: spitCast, channel: spitCast, shout: spitCast },
    // Goes over on its back, and that is the first time anyone sees the pale side.
    death: o.quick ? fall(f, 700) : clip(1300 * slow, [base, { t: 0.14, e: 'out', chRx: -0.3, jaw: 1, spRy: 0.2 }, { t: 0.36, e: 'in', hipY: -0.06 * f.k, chRy: -0.3, chRx: 0.1, jaw: 0.6, rootRz: 0 }, { t: 0.5, spRy: -0.2, chRy: 0.3, draw: -0.5, jaw: 0.45 }, { t: 0.62, e: 'in', spRy: 0, chRy: 0, chRx: 0.12, hdRx: 0.06, draw: 0, jaw: 0.3, hipY: -0.12 * f.k, rootRz: 0.1 }, { t: 0.72, e: 'out', hipY: -0.1 * f.k }, { t: 1, e: 'in', hipY: -0.13 * f.k, chRx: 0.14, hdRx: 0.05, chRy: 0.16, spRy: 0.1, jaw: 0.24, rootRz: 0.14, limp: 0.6 }], { out: 1 }),
    idle: { breath: 1.1, rate: o.quick ? 3 : 1.3, sway: 0.6 }, flinch: o.quick ? 1.1 : 0.5, fidgets: { clips: [bask], every: 8 },
  };
}
/** The same clips, with the mouth open wherever `k` says how wide. */
export const agape = (c: Clip, k: number): Clip => layer(c, [{ t: 0, jaw: 0 }, { t: 0.2, jaw: k }, { t: 0.7, jaw: 0 }]);
