import type { AnimSet } from '../animator.ts';
import { CH, poseOf, type Channel, type PoseSpec } from '../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../clip.ts';
import type { FlightStyle } from '../wings/style.ts';

/**
 * Great birds. On the ground they are clumsy and know it; so whatever they do in earnest they do with
 * the wings open. Lengths for legs of 0.9 m, scaled by `k`.
 */
export interface BirdFit { k: number; crouch: number; tall: number; thick: number; slow: number; neck: { s: number; lift: number }; /** How far the body stands up: 0 level, 0.6 like an eagle on a post. */ stand: number }
const LENGTH = new Set<Channel>(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ', 'fRx', 'fRy', 'fRz', 'fLx', 'fLy', 'fLz']);
const fit = <T extends PoseSpec>(k: number, p: T): T => { const o: Record<string, unknown> = { ...p }; for (const c in p) { const v = p[c as Channel]; if (LENGTH.has(c as Channel) && c in CH && typeof v === 'number') o[c] = v * k; } return o as T; };
const still = { t: 0, rootY: 0, rootZ: 0, rootRx: 0, hipX: 0, hipY: 0, hipZ: 0, hipRx: 0, hipRy: 0, hipRz: 0, spRx: 0, spRy: 0, spRz: 0, chRx: 0, chRy: 0, chRz: 0, hdRx: 0, hdRy: 0, hdRz: 0, jaw: 0, neckS: 0, tailX: 0, tailY: 0, wFold: 0, wUp: 0, wSweep: 0, wCup: 0, wTwist: 0, wUpD: 0, wFoldD: 0, fRx: 0, fRy: 0, fRz: 0, fRp: 0, fLx: 0, fLy: 0, fLz: 0, fLp: 0 };

export function birdAnims(f: BirdFit, flight: FlightStyle, flinch = 0.9): AnimSet {
  const k = (dur: number, keys: readonly Key[], q?: Parameters<typeof clip>[2]): Clip => clip(dur * f.slow, keys.map((x) => fit(f.k, x)), q);
  const mantle = { wFold: -0.55, wUp: 0.5, wCup: -0.3 };
  const peck = (d: 1 | -1): Clip => k(600, [still,
    { t: 0.16, e: 'out', hipZ: -0.1, hipRx: -0.1, chRx: -0.5, chRy: -0.25 * d, neckS: 0.3, hdRx: 0.2, jaw: 0.3, wFold: -0.3, wUp: 0.3 },
    { t: C, e: 'in3', hipZ: 0.24, hipY: -0.08, hipRx: 0.22, chRx: 0.75, chRy: 0.1 * d, neckS: -0.3, hdRx: 0.15, hdRz: 0.2 * d, jaw: 0.7, wFold: -0.4, wUp: 0.35, tailX: 0.4 },
    { t: C + 0.05, e: 'in', jaw: 0 }, { t: 0.52, e: 'out', hipZ: 0.12, hipRx: 0.05, chRx: 0.1, chRy: -0.2 * d, hdRz: -0.35 * d, jaw: 0, wFold: -0.3, wUp: 0.25 },
  ], { out: 0.62 });
  // Both feet off the ground, claws first, and the wings behind them doing the holding up.
  const feet = { fRy: 0.62, fRz: 0.95, fRp: 0.9, fLy: 0.52, fLz: 0.86, fLp: 0.8, fRx: 0.04, fLx: -0.04 };
  const strike = k(900, [still,
    { t: 0.16, e: 'out', hipY: -0.24, hipZ: -0.12, hipRx: 0.06, chRx: -0.1, wFold: -0.9, wUp: 0.95, wTwist: 0.2, jaw: 0.3, tailX: -0.2 },
    { t: C, e: 'in', rootY: 0.62, hipZ: 0.16, hipRx: -0.75, spRx: 0.1, chRx: 0.75, hdRx: 0.12, jaw: 0.9, wFold: -1, wUp: -0.3, wSweep: 0.4, wCup: 0.2, tailX: -0.7, ...feet },
    { t: 0.52, e: 'out', rootY: 0.66, hipZ: 0.2, hipRx: -0.62, chRx: 0.7, hdRx: 0.1, jaw: 0.6, wFold: -1, wUp: 0.55, wSweep: 0.1, wCup: -0.2, tailX: -0.5, fRy: 0.5, fRz: 0.6, fRp: 0.7, fLy: 0.6, fLz: 0.8, fLp: 0.9 },
    { t: 0.78, e: 'in', rootY: 0, hipY: -0.2, hipZ: 0.08, hipRx: 0.08, chRx: 0.0, hdRx: 0, jaw: 0, wFold: -0.8, wUp: 0.1, wSweep: 0.1, wCup: 0, tailX: 0.2, fRx: 0, fRy: 0, fRz: 0.06, fRp: 0, fLx: 0, fLy: 0, fLz: 0.02, fLp: 0 },
  ], { out: 0.82, entry: C - 0.1 });
  const gather = k(1300, [still, { t: 0.3, e: 'out', hipY: -0.2, hipRx: 0.1, chRx: 0.1, wFold: -0.7, wUp: 0.6, jaw: 0.2 }, { t: 0.92, hipY: -0.26, hipRx: 0.12, chRx: 0.05, wFold: -0.95, wUp: 1.0, wTwist: 0.2, jaw: 0.4 }, { t: 1, e: 'in', hipY: -0.22, wFold: -1, wUp: 0.9, jaw: 0.5 }]);
  const gust = k(1100, [still,
    { t: 0.17, e: 'out', hipRx: -0.4, hipY: 0.04, chRx: 0.3, wFold: -1, wUp: 1.0, wCup: 0.2, wTwist: 0.2, jaw: 0.4, tailX: 0.3 },
    { t: C, e: 'in3', hipRx: -0.24, hipY: 0.0, chRx: 0.36, wFold: -1, wUp: -0.5, wSweep: 0.8, wCup: 0.4, wTwist: -0.4, jaw: 0.9, tailX: -0.2 },
    { t: 0.5, e: 'out', hipRx: -0.2, wUp: -0.6, wSweep: 0.95, chRx: 0.3, jaw: 0.7 }, { t: 0.66, hipRx: -0.32, wUp: 0.8, wSweep: 0.2, wCup: -0.2, chRx: 0.3 }, { t: 0.8, e: 'in', hipRx: -0.1, wUp: -0.3, wSweep: 0.6, wFold: -0.9, chRx: 0.16, jaw: 0.3 },
  ], { out: 0.84, entry: C - 0.1 });
  const cry = { hipRx: -0.16, chRx: -0.55, neckS: -0.1, hdRx: -0.2, jaw: 0.95, ...mantle, wUp: 0.7, tailX: 0.4 };
  const screech = k(1100, [still, { t: 0.15, e: 'out', hipY: -0.08, chRx: 0.36, hdRx: 0.2, wFold: -0.1 }, { t: C, e: 'back', ...cry }, { t: 0.52, ...cry, hdRz: 0.14 }, { t: 0.7, ...cry, hdRz: -0.1 }], { out: 0.74, entry: 0.3 });
  const cryCast = k(1300, [still, { t: 0.25, e: 'out', hipY: -0.08, chRx: 0.36, hdRx: 0.2 }, { t: 0.6, ...cry }, { t: 1, ...cry, chRx: -0.62 }]);
  const low = -(f.tall - f.crouch - f.thick) / f.k;
  const death = k(1300, [{ ...still, rootRz: 0, limp: 0 },
    { t: 0.13, e: 'out', hipRx: -0.4, chRx: -0.6, hdRz: 0.4, jaw: 1, wFold: -0.95, wUp: 0.9, hipZ: -0.1 },
    { t: 0.4, e: 'in', hipY: low * 0.4, hipRx: 0.0, chRx: -0.2, wFold: -0.9, wUp: 0.5, limp: 0.3, jaw: 0.6 },
    { t: 0.62, e: 'in', hipY: low, hipRx: f.stand + 0.12, hipRz: 0.2, chRx: 0.3, chRy: 0.5, hdRz: 0.4, wFold: -0.85, wUp: 0.05, wCup: -0.2, wUpD: -0.1, jaw: 0.4, fRz: -0.35, fLz: -0.2, fRy: 0.03, fLy: 0.06, fRp: -0.8, fLp: -0.6, limp: 1 },
    { t: 0.72, e: 'out', hipY: low + 0.05, wUp: 0.12 },
    { t: 1, e: 'in', hipY: low, hipRx: f.stand + 0.12, hipRz: 0.16, chRx: 0.5, chRy: 0.6, hdRx: 0.2, hdRz: 0.5, wFold: -0.74, wUp: -0.14, wCup: -0.3, wUpD: -0.18, jaw: 0.3, fRz: -0.35, fLz: -0.2, fRy: 0.03, fLy: 0.06, fRp: -0.8, fLp: -0.6, limp: 1 },
  ], { out: 1 });

  // Birds do not turn their heads, they have them somewhere else.
  const peer = k(3200, [still, { t: 0.1, e: 'out3', hdRy: 0.7, hdRz: 0.2 }, { t: 0.32, hdRy: 0.7, hdRz: 0.2 }, { t: 0.36, e: 'out3', hdRy: 0.2, hdRz: -0.45 }, { t: 0.56, hdRy: 0.2, hdRz: -0.45 }, { t: 0.6, e: 'out3', hdRy: -0.8, hdRz: 0.1, chRy: -0.2 }, { t: 0.84, hdRy: -0.8, hdRz: 0.1, chRy: -0.2 }, { t: 0.88, e: 'out3', hdRy: 0, hdRz: 0, chRy: 0 }, { ...still, t: 1 }], { out: 0.95 });
  const preen = k(3600, [still, { t: 0.16, chRy: 1.2, chRx: 0.3, hdRy: 0.8, hdRx: 0.6, wFoldD: 0.12, wUpD: 0.3 }, ...[0.26, 0.34, 0.42, 0.5, 0.58].map((t, i): Key => ({ t, chRy: 1.25, chRx: 0.34 + 0.1 * (i % 2), hdRy: 0.85, hdRx: 0.6 + 0.2 * (i % 2), jaw: 0.2 * (i % 2), wFoldD: 0.12, wUpD: 0.3 })), { t: 0.76, chRy: 0, hdRy: 0, hdRx: 0, wFoldD: 0, wUpD: 0 }, { t: 0.84, wFold: -0.14, wUp: 0.16, hdRz: 0.2 }, { t: 0.88, hdRz: -0.2 }, { ...still, t: 1 }], { out: 0.95 });
  const spread = k(3400, [still, { t: 0.2, hipY: -0.06, hipRx: 0.14, wFold: -0.9, wUp: 0.35, chRx: 0.1 }, { t: 0.36, hipRx: 0.1, wFold: -1, wUp: 0.75, wCup: 0.3, chRx: -0.1 }, { t: 0.6, hipRx: 0.1, wFold: -1, wUp: 0.6, wCup: 0.1, tailX: 0.3 }, { t: 0.82, wFold: -0.2, wUp: 0.1, hipRx: 0 }, { ...still, t: 1 }], { out: 0.95 });

  const up = f.stand, { s, lift } = f.neck, stand = { plant: 0, wFold: 1, hipY: -f.crouch / f.k, hipRx: -up, chRx: up * 0.55 - lift, hdRx: up * 0.45 + lift, neckS: s, tailX: 0.1 };
  return {
    relax: poseOf(fit(f.k, stand)), ready: poseOf(fit(f.k, { ...stand, hipY: (-f.crouch - 0.07 * f.k) / f.k, hipRx: -up * 0.35, chRx: up * 0.2 - lift + 0.1, hdRx: up * 0.15 + lift, wFold: 0.72, wUp: 0.32, jaw: 0.14, fRz: -0.08, fLz: 0.08, tailX: 0.25 })), run: {},
    gait: { stride: 0.9, lift: 1.5, bob: 0.09, lean: 0.12, twist: 1, sway: 1.6, swingR: 0, swingL: 0, swingUp: 0 }, beast: { trot: 0.8, gallop: 1.6, flex: 0, roll: 1.8, two: true }, flight,
    clips: { attack: [peck(1), strike, peck(-1)], cut: [strike], swing: [strike], bash: [peck(1)], slam: [gust], nova: [gust], dash: [strike], shout: [screech], bless: [screech], throw: [gust], shoot: [gust] },
    casts: { slam: gather, nova: gather, swing: gather, dash: gather, throw: gather, shoot: gather, shout: cryCast, channel: cryCast, bless: cryCast },
    death, idle: { breath: 1, rate: 1.8 / Math.sqrt(f.slow), sway: 0.5 }, flinch, fidgets: { clips: [peer, preen, peer, spread], every: 4 },
  };
}
