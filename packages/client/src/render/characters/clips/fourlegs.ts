import type { AnimSet } from '../animator.ts';
import { CH, poseOf, type Channel, type PoseSpec } from '../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../clip.ts';

/**
 * Wolves, boars and bears. Channels mean what motors/beast.ts says they mean: `ch` is the neck,
 * `r*`/`l*` are the front paws measured from where they stand. Lengths are written for a wolf and
 * scaled by `k`, so a boar's shorter legs crouch less.
 */
export interface BeastFit {
  /** Leg length compared with a wolf's 0.82 m. */
  k: number;
  /** How far the stance sinks on bent legs (at k = 1). */
  crouch: number;
  /** Half the width of the body: how high it lies once it is down. */
  thick: number;
  /** Height of the body's axis: how far it swings out when it falls over. */
  tall: number;
}
const LENGTH = new Set<Channel>(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ', 'fRx', 'fRy', 'fRz', 'fLx', 'fLy', 'fLz', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz']);
export function fit<T extends PoseSpec>(f: BeastFit, p: T): T {
  const o: Record<string, unknown> = { ...p };
  for (const c in p) { const v = p[c as Channel]; if (LENGTH.has(c as Channel) && c in CH && typeof v === 'number') o[c] = v * f.k; }
  return o as T;
}
export const maker = (f: BeastFit) => (dur: number, keys: readonly Key[], o?: Parameters<typeof clip>[2]): Clip => clip(dur, keys.map((q) => fit(f, q)), o);
export const still = { t: 0, hipX: 0, hipY: 0, hipZ: 0, hipRx: 0, hipRy: 0, hipRz: 0, spRx: 0, spRy: 0, spRz: 0, chRx: 0, chRy: 0, chRz: 0, hdRx: 0, hdRy: 0, hdRz: 0, jaw: 0 };

/** Over on its side: struck, front legs fold, the weight goes, one bounce, and the last of the breath. */
export function fall(f: BeastFit, dur: number, side: 1 | -1 = 1): Clip {
  const lie = { rootRz: 1.5 * side, rootX: (f.tall * 0.62 * side) / f.k, rootY: f.thick / f.k };
  return maker(f)(dur, [
    { ...still, rootRz: 0, rootX: 0, rootY: 0, plant: 1, limp: 0, rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, lz: 0, fRy: 0, fLy: 0, fRz: 0, fLz: 0 },
    { t: 0.12, e: 'out', hipZ: -0.06, hipRx: -0.12, chRx: -0.5, hdRx: 0.1, hdRz: 0.4 * side, jaw: 0.8, ry: 0.06 },
    { t: 0.36, e: 'in', hipY: -0.2, hipRx: 0.2, spRz: 0.12 * side, chRx: 0.3, hdRx: 0.1, jaw: 0.4, rootRz: 0.24 * side, rootX: 0, rootY: 0, plant: 1, limp: 0.2, ry: 0, rz: -0.1, lz: 0.06 },
    { t: 0.66, e: 'in', ...lie, hipY: 0.06, hipRx: 0, spRz: -0.05 * side, chRx: 0.12, chRz: 0.18 * side, hdRx: 0.05, hdRz: 0.1 * side, jaw: 0.55, plant: 0.6, limp: 0.6, rz: 0.12, lz: 0.2, ly: 0.05, fRz: -0.06, fLz: 0.1, fLy: 0.05 },
    { t: 0.77, e: 'out', ...lie, rootRz: 1.36 * side, rootY: (f.thick + 0.05) / f.k, chRz: -0.1 * side, hdRz: 0.25 * side, ly: 0.1, fLy: 0.09 },
    { t: 1, e: 'in', ...lie, hipY: 0.06, hipRx: 0, chRx: 0.14, chRz: 0.2 * side, hdRx: 0.12, hdRz: 0.12 * side, jaw: 0.34, plant: 0.6, limp: 1, rz: 0.16, lz: 0.06, ly: 0.02, fRz: 0.02, fLz: 0.14, fLy: 0.02 },
  ], { out: 1 });
}

export function wolfAnims(f: BeastFit, o: { heavy?: boolean } = {}): AnimSet {
  const k = maker(f), slow = o.heavy ? 1.18 : 1;
  // Snap: a rocking back, a lunge, teeth shut a blink after contact, and the head wrenches sideways.
  const bite = (d: 1 | -1): Clip => k(620 * slow, [still,
    { t: 0.15, e: 'out', hipZ: -0.13, hipY: -0.05, spRx: 0.05, chRx: -0.25, chRy: -0.3 * d, hdRx: 0.1, hdRz: -0.2 * d, jaw: 0.35 },
    { t: C, e: 'in3', hipZ: 0.26, hipY: -0.05, hipRx: 0.03, spRx: -0.04, chRx: 0.3, chRy: 0.14 * d, hdRx: -0.3, hdRz: 0.4 * d, jaw: 0.95 },
    { t: C + 0.05, e: 'in', jaw: 0, hipZ: 0.27, chRx: 0.34, hdRz: 0.5 * d },
    { t: 0.52, e: 'out', hipZ: 0.18, hipY: -0.05, spRx: -0.02, chRx: 0.2, chRy: -0.26 * d, hdRx: -0.22, hdRz: -0.35 * d, jaw: 0.02 },
    { t: 0.64, hipZ: 0.12, hipY: -0.04, spRx: 0, chRx: 0.14, chRy: 0.1 * d, hdRx: -0.14, hdRz: 0.12 * d, jaw: 0.05 },
  ], { out: 0.66 });
  // Hamstring: in low under the shield, bite, and tear away backward.
  const rip = k(640, [still,
    { t: 0.14, e: 'out', hipZ: -0.08, hipY: -0.09, spRx: 0.12, chRx: 0.2, hdRx: -0.25, jaw: 0.5 },
    { t: C, e: 'in3', hipZ: 0.24, hipY: -0.13, hipRx: 0.1, spRx: 0.12, chRx: 0.62, chRy: 0.2, hdRx: -0.62, hdRz: 0.95, jaw: 0.95 },
    { t: C + 0.05, e: 'in', jaw: 0.05 },
    { t: 0.56, e: 'out', hipZ: -0.14, hipY: -0.08, hipRx: 0, spRx: 0.05, chRx: 0.1, chRy: -0.5, hdRx: -0.1, hdRz: 0.5, jaw: 0.05 },
  ], { out: 0.62 });
  // Paw swipe for the big one: up on the haunches, then across with everything.
  const high = { plant: 0, hipRx: -0.62, hipY: -0.06, hipZ: -0.1, spRx: -0.16, chRx: 0.38, hdRx: 0.12, jaw: 0.75, rx: -0.2, ry: 0.32, rz: 0.12, rp: -0.8, lx: 0.05, ly: 0.06, lz: 0.14, lp: -0.9 };
  const swipe = k(760, [{ ...still, plant: 1, rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, lz: 0 },
    { t: 0.16, e: 'out', ...high },
    { t: C, e: 'in3', plant: 0.15, hipRx: -0.16, hipY: -0.08, hipZ: 0.2, spRx: 0.04, spRy: 0.24, chRx: 0.2, hdRx: -0.24, jaw: 0.95, rx: 0.12, ry: 0.22, rz: 0.36, rp: 0.3, lx: 0.02, ly: 0, lz: 0.02, lp: 0 },
    { t: 0.48, e: 'out', plant: 0.8, hipRx: 0.05, hipY: -0.12, hipZ: 0.2, spRy: 0.4, spRx: 0.06, chRx: 0.16, hdRx: -0.24, jaw: 0.4, rx: 0.34, ry: 0.02, rz: 0.2, rp: 0, lx: 0, ly: 0, lz: 0, lp: 0 },
    { t: 0.62, plant: 1, hipRx: 0.04, hipY: -0.1, hipZ: 0.16, spRy: 0.34, chRx: 0.14, hdRx: -0.2, jaw: 0.2, rx: 0.3, ry: 0, rz: 0.16, lx: 0, ly: 0, lz: 0 },
  ], { out: 0.64, entry: C - 0.12 });
  const swipeCast = k(1400, [{ ...still, plant: 1, rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, lz: 0 },
    { t: 0.16, e: 'out', plant: 1, hipY: -0.1, hipZ: -0.06, spRx: 0.08, chRx: 0.2, hdRx: -0.1, jaw: 0.1, rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, lz: 0 },
    { t: 0.45, ...high, hipRx: -0.5 }, { t: 0.92, ...high, hipRx: -0.72, ry: 0.4 }, { t: 1, e: 'in', ...high, hipRx: -0.5, rz: 0.2 }]);
  // Pounce: belly to the ground, rump up and working, then gone.
  const coilCast = k(1100, [still,
    { t: 0.3, e: 'out', hipY: -0.12, hipZ: -0.16, hipRx: 0.16, spRx: 0.06, chRx: -0.16, hdRx: -0.04, jaw: 0.1 },
    { t: 0.55, hipX: 0.04, hipY: -0.17, hipZ: -0.22, hipRx: 0.17, spRx: 0.06, chRx: -0.12, hdRx: -0.08, jaw: 0.3 }, { t: 0.68, hipX: -0.05 }, { t: 0.8, hipX: 0.05 }, { t: 0.9, hipX: -0.03 },
    { t: 0.93, hipX: 0, hipY: -0.24, hipZ: -0.27, hipRx: 0.1, spRx: 0.04, chRx: -0.02, hdRx: -0.14, jaw: 0.4 }, { t: 1, e: 'in', hipX: 0, hipY: -0.2, hipZ: -0.16, hipRx: -0.05, spRx: 0, chRx: 0, hdRx: -0.14, jaw: 0.6 }]);
  const leap = k(820, [{ ...still, plant: 1 },
    { t: 0.14, e: 'out', hipY: -0.2, hipZ: -0.14, hipRx: 0.02, chRx: -0.05, jaw: 0.4, plant: 1 },
    { t: C, e: 'in', hipY: 0.03, hipZ: 0.18, hipRx: -0.3, spRx: -0.1, chRx: 0.24, hdRx: -0.05, jaw: 1, plant: 0, rx: -0.04, ry: 0.2, rz: 0.34, lx: 0.04, ly: 0.24, lz: 0.4 },
    { t: 0.6, hipY: 0.02, hipZ: 0.18, hipRx: -0.02, spRx: 0, chRx: 0.26, hdRx: -0.2, jaw: 1, plant: 0, rx: -0.04, ry: 0.1, rz: 0.3, lx: 0.04, ly: 0.12, lz: 0.34 },
    { t: 0.74, e: 'in', hipY: -0.16, hipZ: 0.16, hipRx: 0.12, spRx: 0.05, chRx: 0.3, hdRx: -0.3, jaw: 0.1, plant: 1, rx: 0, ry: 0, rz: 0.08, lx: 0, ly: 0, lz: 0.1 },
  ], { out: 0.8, entry: C - 0.09 });
  // Howl: the throat opens to the sky and stays there.
  const sky = { hipRx: -0.08, hipZ: -0.06, hipY: -0.04, spRx: -0.12, chRx: -0.62, hdRx: -0.55, jaw: 0.62 };
  const howlCast = k(1300, [still, { t: 0.2, e: 'out', hipY: -0.07, spRx: 0.06, chRx: 0.34, hdRx: 0.2, jaw: 0 }, { t: 0.5, ...sky }, { t: 0.8, ...sky, chRx: -0.7, jaw: 0.7 }, { t: 1, ...sky }]);
  const howl = k(1000, [still, { t: 0.16, e: 'out', chRx: -0.4, hdRx: -0.3, jaw: 0.3 }, { t: C, e: 'back', ...sky }, { t: 0.7, ...sky, chRx: -0.7 }], { out: 0.72, entry: 0.3 });

  const sniff = k(3000, [still, { t: 0.18, hipRx: 0.06, spRx: 0.08, chRx: 0.95, hdRx: -0.32 }, { t: 0.3, spRx: 0.08, chRx: 1.0, chRy: 0.22, hdRx: -0.24 }, { t: 0.38, hdRx: -0.36 }, { t: 0.46, hdRx: -0.24 }, { t: 0.55, spRx: 0.08, chRx: 0.98, chRy: -0.26, hdRx: -0.36 }, { t: 0.64, hdRx: -0.24 }, { t: 0.72, hdRx: -0.34, chRx: 0.9, chRy: -0.1, hipRx: 0.05 }, { t: 0.85, chRx: -0.18, hdRx: -0.05, chRy: 0.1, spRx: 0, hipRx: 0 }, { t: 1, chRx: 0, hdRx: 0, chRy: 0 }], { out: 0.94 });
  const shake = k(900, [still, ...[0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82].map((t, i): Key => { const s = (i % 2 ? -1 : 1) * Math.sin(Math.PI * t); return { t, hdRz: 0.7 * s, chRy: -0.15 * s, spRz: -0.2 * s, hipRz: 0.16 * s, hipY: -0.03, chRx: 0.16 }; }), { ...still, t: 1 }], { out: 0.95 });
  return {
    relax: poseOf(fit(f, { plant: 1, hipY: -f.crouch, chRx: 0.12, hdRx: -0.1, fRz: -0.05, fLz: 0.06, rz: 0.03, lz: -0.04 })),
    ready: poseOf(fit(f, { plant: 1, hipY: -f.crouch - 0.05, hipRx: 0.04, chRx: 0.42, hdRx: -0.46, jaw: 0.16, fRx: -0.03, fLx: 0.03, fRz: -0.1, fLz: 0.02, rx: -0.04, lx: 0.04, rz: 0.08, lz: -0.05 })),
    run: {},
    gait: { stride: 1, lift: 1.05, bob: 0.055, lean: 0.2, twist: 1, sway: 1, swingR: 0, swingL: 0, swingUp: 0 },
    beast: { trot: 0.7, gallop: 1.45, flex: 1.05, roll: 1.1 },
    clips: { attack: [bite(1), bite(-1)], swing: [o.heavy ? swipe : rip], slam: [swipe], bash: [bite(1)], dash: [leap], shout: [howl], bless: [howl], nova: [howl], throw: [bite(1)], shoot: [bite(-1)] },
    casts: { swing: swipeCast, dash: coilCast, shout: howlCast, slam: swipeCast, channel: howlCast },
    death: fall(f, 860 * slow),
    idle: { breath: o.heavy ? 1.4 : 1, rate: o.heavy ? 1.7 : 2.4, sway: 1 },
    flinch: o.heavy ? 0.5 : 1.1,
    fidgets: { clips: [sniff, shake], every: 7 },
  };
}

export function boarAnims(f: BeastFit): AnimSet {
  const k = maker(f);
  // Tusks: head low and to one side, then ripped upward. The whole front of the animal leaves the ground a little.
  const gore = (d: 1 | -1): Clip => k(660, [still,
    { t: 0.16, e: 'out', hipZ: -0.12, hipY: -0.05, hipRx: 0.08, spRx: 0.08, chRx: 0.34, chRy: -0.3 * d, hdRx: 0.18, hdRz: -0.3 * d },
    { t: 0.28, e: 'in', hipZ: 0.16, hipRx: 0.08, spRx: 0.08, chRx: 0.42, chRy: -0.1 * d, hdRx: 0.2, hdRz: -0.2 * d, jaw: 0.2 },
    { t: C, e: 'in', hipZ: 0.24, hipY: 0.0, hipRx: -0.1, spRx: -0.06, chRx: -0.2, chRy: 0.24 * d, hdRx: -0.35, hdRz: 0.42 * d, jaw: 0.4 },
    { t: 0.46, e: 'out', hipZ: 0.22, hipY: 0.02, hipRx: -0.17, spRx: -0.08, chRx: -0.42, chRy: 0.36 * d, hdRx: -0.4, hdRz: 0.6 * d, jaw: 0.3 },
    { t: 0.62, hipZ: 0.12, hipY: -0.02, hipRx: -0.02, spRx: 0, chRx: -0.1, chRy: 0.12 * d, hdRx: -0.08, hdRz: 0.15 * d, jaw: 0.05 },
  ], { out: 0.64 });
  // The charge announces itself: head down, one hoof tearing at the ground.
  const low = { hipY: -0.05, hipZ: -0.1, hipRx: 0.1, spRx: 0.06, chRx: 0.4, hdRx: 0.05 };
  const paw = (t: number, z: number, y: number): Key => ({ t, ...low, rx: 0, ry: y, rz: z, rp: y > 0 ? -0.5 : 0 });
  const scrape = k(750, [{ ...still, rx: 0, ry: 0, rz: 0, rp: 0 }, { ...paw(0.14, 0.16, 0.1), e: 'out' }, { ...paw(0.24, 0.17, 0), e: 'in' }, paw(0.38, -0.24, 0), { ...paw(0.5, 0.0, 0.13) }, paw(0.58, 0.18, 0.07), { ...paw(0.64, 0.18, 0), e: 'in' }, paw(0.8, -0.24, 0), { ...paw(0.92, 0, 0.05), hipZ: -0.16, hipY: -0.09 }, { ...paw(1, 0, 0), hipZ: -0.08 }]);
  const charge = k(900, [still,
    { t: 0.15, e: 'out', ...low, hipZ: -0.14 },
    { t: C, e: 'in', hipY: -0.02, hipZ: 0.06, hipRx: 0.06, spRx: 0.04, chRx: 0.44, hdRx: 0.06, jaw: 0.1 },
    { t: 0.62, hipY: -0.02, hipZ: 0.1, hipRx: 0.07, spRx: 0.05, chRx: 0.46, hdRx: 0.08, jaw: 0.1 },
    // Three tenths of a second later it arrives, and up go the tusks.
    { t: 0.7, e: 'in', hipY: 0.02, hipZ: 0.16, hipRx: -0.2, spRx: -0.08, chRx: -0.45, chRy: 0.14, hdRx: -0.42, hdRz: 0.3, jaw: 0.5 },
    { t: 0.8, e: 'out', hipY: 0.0, hipZ: 0.12, hipRx: -0.16, spRx: -0.06, chRx: -0.4, chRy: 0.16, hdRx: -0.36, hdRz: 0.35, jaw: 0.3 },
  ], { out: 0.82, entry: C - 0.08 });
  const squeal = k(800, [still, { t: 0.14, e: 'out', chRx: 0.2, hipY: -0.05 }, { t: C, e: 'back', hipRx: -0.08, chRx: -0.4, hdRx: -0.3, jaw: 0.8 }, { t: 0.66, chRx: -0.36, hipRx: -0.06, hdRx: -0.26, jaw: 0.7 }], { out: 0.7, entry: 0.3 });
  // Rooting: nose in the dirt, shoving.
  const root_ = k(3600, [still, { t: 0.14, hipRx: 0.07, spRx: 0.1, chRx: 0.62, hdRx: 0.12 }, ...[0.22, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7].map((t, i): Key => ({ t, hipRx: 0.08, spRx: 0.1, chRx: 0.62 - (i % 2) * 0.12, hdRx: i % 2 ? -0.22 : 0.2, chRy: 0.12 * Math.sin(i * 1.4), hipZ: (i % 2) * 0.05 })), { t: 0.84, hipRx: 0, spRx: 0, chRx: -0.12, hdRx: -0.1, jaw: 0.2, hipZ: 0 }, { t: 0.88, jaw: 0 }, { t: 0.92, jaw: 0.2 }, { ...still, t: 1 }], { out: 0.95 });
  const shudder = k(700, [still, ...[0.14, 0.26, 0.38, 0.5, 0.62, 0.74].map((t, i): Key => { const s = (i % 2 ? -1 : 1) * Math.sin(Math.PI * t); return { t, hdRz: 0.4 * s, spRz: -0.16 * s, hipRz: 0.12 * s, chRx: 0.1 }; }), { ...still, t: 1 }], { out: 0.95 });
  return {
    relax: poseOf(fit(f, { plant: 1, hipY: -f.crouch, chRx: 0.08, fRz: -0.03, fLz: 0.03, rz: 0.03, lz: -0.02 })),
    ready: poseOf(fit(f, { plant: 1, hipY: -f.crouch - 0.03, hipRx: 0.05, chRx: 0.24, hdRx: -0.02, fRz: -0.07, fLz: 0.03, rx: -0.03, lx: 0.03, rz: 0.06, lz: -0.04 })),
    run: {},
    gait: { stride: 0.95, lift: 1.05, bob: 0.075, lean: 0.12, twist: 1, sway: 1, swingR: 0, swingL: 0, swingUp: 0 },
    beast: { trot: 0.8, gallop: 1.7, flex: 0.62, roll: 0.9 },
    clips: { attack: [gore(1), gore(-1)], swing: [gore(1)], slam: [gore(-1)], bash: [gore(1)], dash: [charge], shout: [squeal], bless: [squeal], nova: [squeal], throw: [gore(1)], shoot: [gore(1)] },
    casts: { dash: scrape, shout: scrape, swing: scrape, channel: scrape },
    death: fall(f, 800, -1),
    idle: { breath: 1.2, rate: 2.7, sway: 0.8 },
    flinch: 0.9,
    fidgets: { clips: [root_, shudder], every: 5 },
  };
}

export function bearAnims(f: BeastFit): AnimSet {
  const k = maker(f);
  const at = { rx: 0, ry: 0, rz: 0, rp: 0, lx: 0, ly: 0, lz: 0, lp: 0 };
  // A paw the size of a shield: lifted out to the side, dragged across.
  const rake = (d: 1 | -1): Clip => {
    const hand = (x: number, y: number, z: number, p: number): PoseSpec => (d > 0 ? { rx: -x, ry: y, rz: z, rp: p } : { lx: x, ly: y, lz: z, lp: p });
    return k(920, [{ ...still, plant: 1, ...at },
      { t: 0.16, e: 'out', plant: 1, hipZ: -0.08, hipRx: -0.16, hipY: -0.04, spRy: -0.3 * d, spRz: -0.12 * d, chRx: 0.12, chRy: 0.24 * d, jaw: 0.3, ...hand(0.28, 0.5, 0.1, -0.7) },
      { t: C, e: 'in3', plant: 1, hipZ: 0.18, hipRx: 0.02, hipY: -0.05, spRy: 0.26 * d, spRz: 0.06 * d, chRx: 0.1, chRy: -0.2 * d, jaw: 0.75, ...hand(-0.1, 0.42, 0.52, 0.3) },
      { t: 0.47, e: 'out', plant: 1, hipZ: 0.2, hipRx: 0.06, hipY: -0.08, spRy: 0.36 * d, spRz: 0.08 * d, chRx: 0.1, chRy: -0.26 * d, jaw: 0.4, ...hand(-0.32, 0.08, 0.32, 0) },
      { t: 0.62, plant: 1, hipZ: 0.14, hipRx: 0.04, hipY: -0.06, spRy: 0.3 * d, chRy: -0.2 * d, jaw: 0.1, ...hand(-0.26, 0, 0.22, 0) },
    ], { out: 0.64 });
  };
  // Great Swipe: up on the hind legs, a head taller than anyone, and down across the whole front.
  const tall = { plant: 0, hipRx: -0.98, hipY: 0.02, hipZ: -0.12, spRx: -0.22, chRx: 0.62, hdRx: 0.3, jaw: 0.8, rx: -0.24, ry: 0.4, rz: 0.1, rp: -0.6, lx: 0.12, ly: 0.12, lz: 0.16, lp: -0.6, fRx: -0.05, fLx: 0.05 };
  const standCast = k(1400, [{ ...still, plant: 1, ...at, fRx: 0, fLx: 0 },
    { t: 0.14, e: 'out', plant: 1, hipY: -0.12, hipZ: -0.06, spRx: 0.08, chRx: 0.16, ...at },
    { t: 0.5, ...tall, hipRx: -0.86 }, { t: 0.74, ...tall, spRy: -0.24 }, { t: 0.94, ...tall, hipRx: -1.04, spRy: -0.4, ry: 0.5, rx: -0.34 }, { t: 1, e: 'in', ...tall, hipRx: -0.8, spRy: -0.3, ry: 0.46, rz: 0.2 }]);
  const crash = k(900, [{ ...still, plant: 1, ...at },
    { t: 0.17, e: 'out', ...tall, spRy: -0.3 },
    { t: C, e: 'in3', plant: 0.1, hipRx: -0.24, hipY: -0.06, hipZ: 0.2, spRx: 0.06, spRy: 0.28, chRx: 0.26, hdRx: -0.1, jaw: 1, rx: 0.1, ry: 0.24, rz: 0.4, rp: 0.3, lx: 0.02, ly: 0.02, lz: 0.02, lp: 0 },
    { t: 0.46, e: 'out', plant: 0.9, hipRx: 0.08, hipY: -0.17, hipZ: 0.2, spRx: 0.05, spRy: 0.42, chRx: 0.16, hdRx: -0.2, jaw: 0.6, rx: 0.42, ry: 0.02, rz: 0.26, rp: 0, lx: 0, ly: 0, lz: 0, lp: 0 },
    { t: 0.64, plant: 1, hipRx: 0.05, hipY: -0.12, hipZ: 0.14, spRy: 0.32, chRx: 0.14, hdRx: -0.16, jaw: 0.2, rx: 0.34, ry: 0, rz: 0.2, lx: 0, ly: 0, lz: 0 },
  ], { out: 0.66, entry: C - 0.12 });
  const roar = k(1000, [still, { t: 0.15, e: 'out', hipY: -0.08, spRx: 0.06, chRx: 0.3 }, { t: C, e: 'back', hipRx: -0.12, chRx: -0.3, hdRx: -0.3, hdRz: 0.14, jaw: 0.95 }, { t: 0.7, hipRx: -0.1, chRx: -0.26, hdRx: -0.26, hdRz: -0.14, jaw: 0.9 }], { out: 0.74, entry: 0.3 });
  const forage = k(4200, [still, { t: 0.16, spRx: 0.06, chRx: 0.62, hdRx: -0.05 }, { t: 0.3, spRx: 0.06, chRx: 0.66, chRy: 0.3, hdRx: 0.06, jaw: 0.2 }, { t: 0.42, chRy: 0.1, hdRx: -0.08, jaw: 0 }, { t: 0.56, chRx: 0.64, chRy: -0.3, hdRx: 0.06, jaw: 0.2 }, { t: 0.7, chRy: -0.1, jaw: 0, spRx: 0.05 }, { t: 0.84, chRx: -0.15, hdRx: -0.14, spRx: 0, jaw: 0.1 }, { ...still, t: 1 }], { out: 0.95 });
  // Weight off one side: the itch no bear can reach.
  const scratch = k(1900, [{ ...still, rx: 0, ry: 0, rz: 0, rp: 0 }, ...[0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((t, i): Key => ({ t, hipX: 0.06, spRz: -0.1, chRy: -0.34, chRx: 0.36, hdRz: 0.3, rx: 0.02, ry: 0.34 + (i % 2) * 0.12, rz: 0.24 + (i % 2) * 0.1, rp: -0.9 })), { ...still, t: 1, rx: 0, ry: 0, rz: 0, rp: 0 }], { out: 0.94 });
  return {
    relax: poseOf(fit(f, { plant: 1, hipY: -f.crouch, chRx: 0.1, hdRx: 0.02, fRz: -0.05, fLz: 0.05, rz: 0.05, lz: -0.04, rx: 0.02, lx: -0.02 })),
    ready: poseOf(fit(f, { plant: 1, hipY: -f.crouch - 0.04, hipRx: 0.02, chRx: 0.26, hdRx: -0.2, jaw: 0.18, fRz: -0.08, fLz: 0.04, rz: 0.08, lz: -0.05 })),
    run: {},
    gait: { stride: 0.98, lift: 0.95, bob: 0.075, lean: 0.1, twist: 1, sway: 1, swingR: 0, swingL: 0, swingUp: 0 },
    beast: { trot: 0.95, gallop: 1.55, flex: 0.85, roll: 1.7 },
    clips: { attack: [rake(1), rake(-1)], swing: [crash], slam: [crash], bash: [rake(-1)], dash: [crash], shout: [roar], bless: [roar], nova: [roar], throw: [rake(1)], shoot: [rake(1)] },
    casts: { swing: standCast, slam: standCast, shout: standCast, dash: standCast, channel: standCast },
    death: fall(f, 1150),
    idle: { breath: 1.7, rate: 1.4, sway: 0.9 },
    flinch: 0.45,
    fidgets: { clips: [forage, scratch], every: 6 },
  };
}
