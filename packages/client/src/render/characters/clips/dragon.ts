import type { AnimSet } from '../animator.ts';
import { CH, poseOf, type Channel, type PoseSpec } from '../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../clip.ts';
import type { FlightStyle } from '../wings/style.ts';

/**
 * Drakes, wyverns and everything else with a long neck, a long tail and wings. Lengths are written for
 * the riding wyvern (hind legs of 1.6 m) and scaled by `k`. Every blow works on the ground and in the
 * air alike, because it only ever adds to what neck, tail and wings are doing already.
 */
export interface DragonFit {
  k: number;
  /** How far it stands on bent legs. */ crouch: number;
  /** How high its middle lies above the ground once it is down. */ thick: number;
  /** Height of the middle, standing. */ tall: number;
  /** Heavier is slower: 1 for the wyvern. */ slow: number;
  /** Carriage of the neck: S, lift, and the head brought back to level. */ neck: { s: number; lift: number };
  /** Four real legs: it can rear up and strike with the front ones. */ paws?: boolean;
}
const LENGTH = new Set<Channel>(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ', 'fRx', 'fRy', 'fRz', 'fLx', 'fLy', 'fLz', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz']);
function fit<T extends PoseSpec>(k: number, p: T): T {
  const o: Record<string, unknown> = { ...p };
  for (const c in p) { const v = p[c as Channel]; if (LENGTH.has(c as Channel) && c in CH && typeof v === 'number') o[c] = v * k; }
  return o as T;
}
const still = { t: 0, hipX: 0, hipY: 0, hipZ: 0, hipRx: 0, hipRy: 0, hipRz: 0, spRx: 0, spRy: 0, spRz: 0, chRx: 0, chRy: 0, chRz: 0, hdRx: 0, hdRy: 0, hdRz: 0, jaw: 0, neckS: 0, tailX: 0, tailY: 0, wFold: 0, wUp: 0, wSweep: 0, wCup: 0, wTwist: 0, wUpD: 0, wFoldD: 0 };

export function dragonAnims(f: DragonFit, flight: FlightStyle, o: { gait?: Partial<AnimSet['gait']>; beast?: AnimSet['beast']; flinch?: number } = {}): AnimSet {
  const k = (dur: number, keys: readonly Key[], q?: Parameters<typeof clip>[2]): Clip => clip(dur * f.slow, keys.map((x) => fit(f.k, x)), q);
  // The neck is drawn back into its S like a bow and let go; the teeth are shut a blink after it lands.
  const bite = (d: 1 | -1): Clip => k(760, [still,
    { t: 0.17, e: 'out', hipZ: -0.16, hipY: -0.05, chRx: -0.45, chRy: -0.38 * d, neckS: 0.42, hdRx: 0.4, hdRz: -0.2 * d, jaw: 0.5, tailX: 0.25, wFold: -0.12, wUp: 0.12 },
    { t: C, e: 'in3', hipZ: 0.3, hipY: -0.08, hipRx: 0.05, chRx: 0.62, chRy: 0.2 * d, neckS: -0.36, hdRx: -0.42, hdRz: 0.45 * d, jaw: 0.95, tailX: -0.2, wFold: -0.06, wUp: 0.06 },
    { t: C + 0.05, e: 'in', jaw: 0.05, chRx: 0.66, hipZ: 0.32 },
    { t: 0.54, e: 'out', hipZ: 0.16, chRx: 0.34, chRy: -0.4 * d, neckS: -0.1, hdRx: -0.24, hdRz: -0.5 * d, jaw: 0.05, tailX: 0 },
    { t: 0.66, hipZ: 0.08, chRx: 0.16, chRy: 0.12 * d, neckS: 0.05, hdRx: -0.1, hdRz: 0.12 * d, wFold: 0, wUp: 0 },
  ], { out: 0.68 });
  // Turns its flank and lets the whole length of the tail come round after it.
  const sweep = k(1150, [{ ...still, rootRy: 0 },
    { t: 0.17, e: 'out', hipY: -0.12, rootRy: -0.35, hipRy: -0.1, spRy: 0.2, chRy: 0.65, hdRy: 0.35, tailY: -1.5, tailX: 0.35, wFold: -0.25, wUp: 0.25, jaw: 0.3 },
    { t: C, e: 'in', hipY: -0.16, rootRy: 1.7, hipRy: 0.12, spRy: -0.1, chRy: -0.7, hdRy: -0.4, tailY: 2.3, tailX: 0.12, wFold: -0.3, wUp: 0.35, jaw: 0.6 },
    { t: 0.5, e: 'out', hipY: -0.12, rootRy: 2.35, chRy: -0.9, hdRy: -0.4, tailY: 1.2, tailX: 0.1, wFold: -0.25, wUp: 0.3, jaw: 0.4 },
    { t: 1, rootRy: 0, chRy: 0, tailY: 0 },
  ], { out: 0.99 });
  // Up on its haunches, wings high, and then all that air at once.
  const high = { plant: 0, hipRx: -0.72, hipY: -0.05, hipZ: -0.2, spRx: -0.12, chRx: 0.3, neckS: 0.3, hdRx: 0.32, jaw: 0.5, wFold: -1, wUp: 0.95, wSweep: 0.1, wCup: 0.3, wTwist: 0.2, tailX: 0.1, rx: -0.1, ry: 0.4, rz: 0.2, lx: 0.1, ly: 0.4, lz: 0.2, rp: -0.8, lp: -0.8 };
  const paws0 = { plant: 1, rx: 0, ry: 0, rz: 0, rp: 0, lx: 0, ly: 0, lz: 0, lp: 0 };
  const buffet = k(1250, [{ ...still, ...paws0 },
    { t: 0.17, e: 'out', ...high },
    { t: C, e: 'in3', plant: 0, hipRx: -0.42, hipY: -0.1, hipZ: 0.02, spRx: 0.05, chRx: 0.42, neckS: 0.0, hdRx: -0.02, jaw: 1, wFold: -1, wUp: -0.62, wSweep: 0.75, wCup: 0.45, wTwist: -0.4, tailX: -0.15, rx: -0.1, ry: 0.3, rz: 0.3, lx: 0.1, ly: 0.3, lz: 0.3 },
    { t: 0.52, e: 'out', plant: 0, hipRx: -0.36, wUp: -0.75, wSweep: 0.9, wFold: -0.92, wCup: 0.1, chRx: 0.4, hdRx: -0.05, jaw: 0.8 },
    { t: 0.82, hipRx: 0.02, hipY: -0.14, hipZ: 0.06, spRx: 0, chRx: 0.1, neckS: 0, hdRx: 0, jaw: 0.1, wFold: -0.1, wUp: 0.1, wSweep: 0, wCup: 0, wTwist: 0, tailX: 0, ...paws0 },
  ], { out: 0.86, entry: C - 0.1 });
  const buffetCast = k(1500, [{ ...still, ...paws0 }, { t: 0.2, e: 'out', hipY: -0.16, hipZ: -0.08, spRx: 0.06, chRx: 0.24, hdRx: -0.1, wFold: -0.2, ...paws0 }, { t: 0.6, ...high, wUp: 0.75 }, { t: 0.94, ...high, wUp: 1.1, hipRx: -0.82 }, { t: 1, e: 'in', ...high, wUp: 0.9 }]);
  // Breath: a long pull of air, the chest swelling, throat to the sky; then the head comes down with it and swings.
  const draw = { hipZ: -0.2, hipRx: -0.12, hipY: -0.02, spRx: -0.12, chRx: -0.55, neckS: 0.55, hdRx: 0.2, jaw: 0.22, wFold: -0.35, wUp: 0.4, tailX: 0.25 };
  const inhale = k(1700, [still, { t: 0.14, e: 'out', hipY: -0.08, chRx: 0.1, hdRx: 0.1 }, { t: 0.75, ...draw }, { t: 0.94, ...draw, hdRx: 0.05, jaw: 0.35, squash: 0.03 }, { t: 1, e: 'in', ...draw, chRx: -0.4, jaw: 0.6, squash: 0 }]);
  const spew = { hipZ: 0.18, hipY: -0.1, hipRx: 0.04, spRx: 0.04, chRx: 0.3, neckS: -0.18, hdRx: -0.02, jaw: 0.95, wFold: -0.3, wUp: 0.25, tailX: -0.1 };
  const breath = k(1500, [still,
    { t: 0.17, e: 'out', ...draw },
    { t: C, e: 'in', ...spew, chRy: 0 }, { t: 0.46, ...spew, chRy: -0.32, hdRy: -0.16 }, { t: 0.6, ...spew, chRy: 0.32, hdRy: 0.16 }, { t: 0.72, ...spew, chRy: 0, hdRy: 0, jaw: 0.9 },
  ], { out: 0.76, entry: C - 0.07 });
  const channel = k(2400, [still, { t: 0.12, e: 'out', ...draw }, { t: 0.2, e: 'in', ...spew }, ...[0.3, 0.42, 0.54, 0.66, 0.78, 0.9].map((t, i): Key => ({ t, ...spew, chRy: (i % 2 ? 0.34 : -0.34), hdRy: (i % 2 ? 0.16 : -0.16) })), { t: 1, ...spew }]);
  const sky = { hipRx: -0.2, hipZ: -0.12, spRx: -0.1, chRx: -0.5, neckS: 0.12, hdRx: -0.25, jaw: 1, wFold: -0.8, wUp: 0.62, wCup: 0.25, tailX: 0.3 };
  const roar = k(1400, [still, { t: 0.16, e: 'out', hipY: -0.12, chRx: 0.4, neckS: 0.2, hdRx: 0.2, wFold: 0 }, { t: C, e: 'back', ...sky, hdRz: 0.12 }, { t: 0.5, ...sky, hdRz: -0.14, chRy: 0.16 }, { t: 0.62, ...sky, hdRz: 0.12, chRy: -0.14 }, { t: 0.74, ...sky, hdRz: 0 }], { out: 0.76, entry: 0.3 });
  const roarCast = k(1500, [still, { t: 0.25, e: 'out', hipY: -0.12, chRx: 0.45, neckS: 0.25, hdRx: 0.25, wFold: 0 }, { t: 0.6, ...sky }, { t: 1, ...sky, chRx: -0.6 }]);
  // From the crouch into the air: one leap and the first great stroke under it.
  const lunge = k(1000, [{ ...still, ...paws0, rootY: 0, rootZ: 0 },
    { t: 0.17, e: 'out', ...paws0, hipY: -0.32, hipZ: -0.2, hipRx: 0.02, chRx: -0.3, neckS: 0.4, wFold: -0.6, wUp: 0.8, tailX: 0.2 },
    { t: C, e: 'in', plant: 0, rootY: 0.55, hipY: 0.05, hipZ: 0.3, hipRx: -0.35, chRx: 0.5, neckS: -0.3, hdRx: -0.1, jaw: 1, wFold: -1, wUp: -0.45, wSweep: 0.2, tailX: -0.3, fRy: 0.4, fLy: 0.36, fRz: 0.5, fLz: 0.44, rz: 0.4, lz: 0.4, ry: 0.3, ly: 0.3 },
    { t: 0.56, e: 'in', plant: 0.3, rootY: 0, hipY: -0.24, hipZ: 0.26, hipRx: 0.06, chRx: 0.4, neckS: -0.1, hdRx: -0.3, jaw: 0.2, wFold: -0.7, wUp: 0.3, wSweep: 0, tailX: 0.2, fRy: 0, fLy: 0, fRz: 0.2, fLz: 0.16, rz: 0.2, lz: 0.2, ry: 0, ly: 0 },
    { t: 0.78, ...paws0, hipY: -0.1, hipZ: 0.12, wFold: -0.1, wUp: 0.1, chRx: 0.1, hdRx: -0.05, neckS: 0, jaw: 0, fRz: 0.05, fLz: 0.05 },
  ], { out: 0.8, entry: C - 0.12 });
  const rake = (d: 1 | -1): Clip => { const paw = (x: number, y: number, z: number, p: number): PoseSpec => (d > 0 ? { rx: -x, ry: y, rz: z, rp: p } : { lx: x, ly: y, lz: z, lp: p }); return k(900, [{ ...still, ...paws0 },
    { t: 0.16, e: 'out', plant: 1, hipZ: -0.1, hipRx: -0.2, spRy: -0.26 * d, chRx: -0.1, chRy: 0.3 * d, neckS: 0.2, jaw: 0.4, wFold: -0.3, wUp: 0.3, ...paw(0.35, 0.8, 0.2, -0.7) },
    { t: C, e: 'in3', plant: 1, hipZ: 0.24, hipRx: 0.03, hipY: -0.08, spRy: 0.26 * d, chRx: 0.22, chRy: -0.2 * d, neckS: 0.05, jaw: 0.8, wFold: -0.2, wUp: 0.1, ...paw(-0.15, 0.6, 0.9, 0.3) },
    { t: 0.48, e: 'out', plant: 1, hipZ: 0.26, hipY: -0.1, spRy: 0.36 * d, chRy: -0.28 * d, jaw: 0.4, ...paw(-0.5, 0.06, 0.5, 0) },
    { t: 0.64, plant: 1, hipZ: 0.16, spRy: 0.26 * d, chRy: -0.16 * d, jaw: 0.1, wFold: 0, wUp: 0, ...paw(-0.4, 0, 0.36, 0) },
  ], { out: 0.66 }); };

  // Down on its belly, not over on its side: the legs go, the neck comes after, the wings last of all.
  const low = -(f.tall - f.crouch - f.thick) / f.k;
  const death = k(1900, [{ ...still, ...paws0, rootRz: 0, fRx: 0, fLx: 0, fRz: 0, fLz: 0, limp: 0 },
    { t: 0.12, e: 'out', hipZ: -0.12, chRx: -0.7, neckS: 0.4, hdRx: -0.3, hdRz: 0.4, jaw: 1, wFold: -0.75, wUp: 0.7, tailX: 0.5 },
    { t: 0.34, e: 'in', hipY: low * 0.35, hipRx: -0.08, chRx: -0.4, chRy: 0.3, neckS: 0.35, hdRx: 0.1, jaw: 0.7, wFold: -0.8, wUp: 0.45, plant: 0.7, limp: 0.3 },
    { t: 0.55, e: 'in', hipY: low, hipRx: 0.06, hipRz: 0.14, spRx: 0.02, chRx: 0.0, chRy: 0.5, neckS: 0.3, hdRx: 0.3, hdRz: 0.3, jaw: 0.5, wFold: -0.75, wUp: 0.12, wCup: -0.2, tailX: 0, plant: 0.2, limp: 0.8, fRx: -0.25, fLx: 0.35, fRz: -0.3, fLz: -0.2 },
    { t: 0.62, e: 'out', hipY: low + 0.06, chRx: 0.15 },
    { t: 0.78, e: 'in', hipY: low, chRx: 0.62, chRy: 0.75, neckS: -0.1, hdRx: 0.02, hdRz: 0.4, jaw: 0.35, wUp: -0.1, wCup: -0.25, wUpD: 0.06 },
    { t: 0.85, e: 'out', chRx: 0.56, hdRx: 0.08 },
    { t: 1, e: 'in', hipY: low, hipRx: 0.06, hipRz: 0.16, chRx: 0.62, chRy: 0.8, neckS: -0.12, hdRx: 0.04, hdRz: 0.42, jaw: 0.3, wFold: -0.68, wUp: -0.12, wCup: -0.3, wUpD: 0.08, plant: 0.1, limp: 1, fRx: -0.25, fLx: 0.35, fRz: -0.3, fLz: -0.2 },
  ], { out: 1 });

  // What it does when nobody asks anything of it.
  const look = k(4200, [still, { t: 0.16, chRy: 0.6, hdRy: 0.35, chRx: -0.1, neckS: 0.1 }, { t: 0.36, chRy: 0.64, hdRy: 0.45, hdRz: 0.2 }, { t: 0.56, chRy: -0.55, hdRy: -0.3, hdRz: 0, chRx: 0.05 }, { t: 0.76, chRy: -0.6, hdRy: -0.4, hdRz: -0.18 }, { ...still, t: 1 }], { out: 0.94 });
  const preen = k(4600, [still, { t: 0.18, chRy: 1.3, chRx: 0.1, neckS: 0.1, hdRy: 0.7, hdRx: 0.5, wFoldD: -0.05, wUpD: 0.12 }, ...[0.28, 0.36, 0.44, 0.52, 0.6].map((t, i): Key => ({ t, chRy: 1.35, chRx: 0.12 + 0.07 * (i % 2), hdRy: 0.75, hdRx: 0.55 + 0.12 * (i % 2), jaw: 0.14 * (i % 2), wUpD: 0.12 })), { t: 0.78, chRy: 0.2, hdRy: 0, hdRx: 0, jaw: 0, wUpD: 0 }, { ...still, t: 1 }], { out: 0.94 });
  const shake = k(1300, [still, ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((t, i): Key => { const s = (i % 2 ? -1 : 1) * Math.sin(Math.PI * t); return { t, hdRz: 0.55 * s, chRz: 0.25 * s, chRy: -0.12 * s, spRz: -0.08 * s, tailY: 0.5 * s, wFold: -0.12, wUp: 0.1 + 0.06 * s, chRx: 0.16 }; }), { ...still, t: 1 }], { out: 0.95 });
  // Up on its hind legs to give the wings the air they have been missing.
  const stretch = k(4400, [{ ...still, ...paws0 }, { t: 0.1, e: 'out', hipY: -0.12, hipZ: -0.08, chRx: 0.2, ...paws0 }, { t: 0.32, ...high, chRx: 0.1, wUp: 0.5, hipRx: -0.6, jaw: 0.25 }, { t: 0.5, ...high, chRx: -0.1, neckS: 0.1, wUp: 0.72, hipRx: -0.66, wCup: 0.4, jaw: 0.6 }, { t: 0.68, ...high, wUp: 0.45, hipRx: -0.56, jaw: 0.1 }, { t: 0.88, hipY: -0.1, hipRx: 0, wFold: -0.08, wUp: 0.05, chRx: 0.05, ...paws0 }, { ...still, ...paws0, t: 1 }], { out: 0.96 });

  const { s, lift } = f.neck;
  const stand = { plant: 1, wFold: 1, hipY: -f.crouch / f.k };
  return {
    relax: poseOf(fit(f.k, { ...stand, neckS: s, chRx: -lift, hdRx: lift * 0.9, fRz: -0.06, fLz: 0.08, rz: 0.05, lz: -0.06 })),
    ready: poseOf(fit(f.k, { ...stand, hipY: (-f.crouch - 0.07 * f.k) / f.k, neckS: s + 0.2, chRx: -lift + 0.2, hdRx: lift * 0.6 - 0.1, jaw: 0.16, wFold: 0.94, wUp: 0.05, fRz: -0.14, fLz: 0.1, fRx: -0.04, fLx: 0.04, rz: 0.1, lz: -0.06, tailX: 0.12 })),
    run: {},
    gait: { stride: 0.95, lift: 0.95, bob: 0.05, lean: 0.12, twist: 1, sway: 1, swingR: 0, swingL: 0, swingUp: 0, ...o.gait },
    beast: o.beast ?? { trot: 0.9, gallop: 1.7, flex: 0.6, roll: 1.25 },
    flight,
    clips: { attack: f.paws ? [bite(1), rake(1), bite(-1), rake(-1)] : [bite(1), bite(-1)], swing: [sweep], slam: [buffet], bash: [bite(1)], dash: [lunge], shout: [roar], bless: [roar], nova: [buffet], throw: [breath], shoot: [breath], cut: f.paws ? [rake(1), rake(-1)] : [bite(1)] },
    casts: { throw: inhale, shoot: inhale, channel, slam: buffetCast, nova: buffetCast, swing: buffetCast, shout: roarCast, bless: roarCast, dash: buffetCast },
    death,
    idle: { breath: 1.4, rate: 1.35 / Math.sqrt(f.slow), sway: 0.9 },
    flinch: o.flinch ?? 0.5,
    fidgets: { clips: [look, preen, shake, stretch], every: 7 },
  };
}
