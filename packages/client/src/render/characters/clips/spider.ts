import type { AnimSet } from '../animator.ts';
import { poseOf, type PoseSpec } from '../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../clip.ts';

/**
 * Spiders. Channels as in motors/crawler.ts: `sp` is the abdomen, `r*`/`l*` the front pair of legs
 * from where they stand, `limp` folds all eight. `k` is the length of a front leg's reach in metres.
 */
export function spiderAnims(k: number, o: { /** How high it lies on its back. */ down: number; heavy?: boolean; small?: boolean }): AnimSet {
  const down = o.down / k, slow = o.heavy ? 1.35 : o.small ? 0.8 : 1;
  const len = new Set(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz']);
  const fit = <T extends PoseSpec>(p: T): T => { const q: Record<string, unknown> = { ...p }; for (const c in p) { const v = (p as Record<string, unknown>)[c]; if (len.has(c) && typeof v === 'number') q[c] = v * k; } return q as T; };
  const make = (dur: number, keys: readonly Key[], c?: Parameters<typeof clip>[2]): Clip => clip(dur * slow, keys.map(fit), c);
  const feet = { rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, lz: 0 };
  const still = { t: 0, hipX: 0, hipY: 0, hipZ: 0, hipRx: 0, hipRy: 0, hipRz: 0, spRx: 0, spRy: 0, hdRx: 0, jaw: 0 };
  const zero = { ...still, ...feet, plant: 1 };
  // Both front legs go up like a gate, then the fangs come through it.
  const up = { plant: 0, hipRx: -0.5, hipY: 0.1, hipZ: -0.12, spRx: 0.24, rx: 0.02, ry: 0.72, rz: 0.1, lx: -0.02, ly: 0.78, lz: 0.1, jaw: 0.9 };
  const bite = (d: 1 | -1): Clip => make(560, [zero,
    { t: 0.16, e: 'out', ...up, hipRz: 0.12 * d, ry: d > 0 ? 0.8 : 0.5, ly: d > 0 ? 0.5 : 0.8 },
    { t: C, e: 'in3', plant: 0.4, hipRx: 0.26, hipY: -0.05, hipZ: 0.32, hipRz: -0.06 * d, spRx: -0.1, hdRx: 0.2, jaw: 1, rx: 0.06, ry: 0.06, rz: 0.24, lx: -0.06, ly: 0.06, lz: 0.24 },
    { t: C + 0.07, e: 'in', jaw: 0.05, hipZ: 0.34 },
    { t: 0.56, e: 'out', plant: 1, hipRx: 0.14, hipY: -0.04, hipZ: 0.2, hipRz: 0, spRx: 0.05, hdRx: 0.05, jaw: 0.3, rx: 0, ry: 0, rz: 0.12, lx: 0, ly: 0, lz: 0.12 },
  ], { out: 0.6 });
  const stab = make(620, [zero,
    { t: 0.17, e: 'out', plant: 0, hipRx: -0.4, hipZ: -0.16, hipY: 0.06, spRx: 0.2, jaw: 1, rx: 0.1, ry: 0.5, rz: 0.1, lx: -0.1, ly: 0.5, lz: 0.1 },
    { t: C, e: 'in3', plant: 0.2, hipRx: 0.42, hipY: 0.0, hipZ: 0.4, spRx: -0.24, hdRx: 0.45, jaw: 1, rx: 0.12, ry: 0.12, rz: 0.3, lx: -0.12, ly: 0.12, lz: 0.3 },
    { t: 0.5, hipRx: 0.4, hipZ: 0.4, hdRx: 0.4, jaw: 0.1, spRx: -0.1, plant: 0.2, rx: 0.12, ry: 0.1, rz: 0.3, lx: -0.12, ly: 0.1, lz: 0.3 },
    { t: 0.58, e: 'out', hipRx: 0.2, hipZ: 0.2, spRx: 0.1, jaw: 0.4 },
  ], { out: 0.62 });
  // Web: the abdomen comes round underneath, right between the legs, and pumps.
  const curl = { hipRx: -0.62, hipY: 0.24, hipZ: -0.1, spRx: -1.5, plant: 0, rx: -0.12, ry: 0.5, rz: 0.12, lx: 0.12, ly: 0.5, lz: 0.12, jaw: 0.3 };
  const webCast = make(1500 / slow, [zero, { t: 0.2, e: 'out', hipY: -0.06, spRx: 0.2, plant: 1, ...feet }, { t: 0.5, ...curl }, ...[0.6, 0.7, 0.8, 0.9].map((t, i): Key => ({ t, ...curl, spRx: i % 2 ? -1.5 : -1.72, hipY: i % 2 ? 0.24 : 0.2 })), { t: 1, ...curl, spRx: -1.2 }]);
  const webShot = make(520, [zero, { t: 0.18, e: 'out', ...curl, spRx: -1.2 }, { t: C, e: 'in', ...curl, spRx: -1.95, hipZ: -0.24, hipRx: -0.7 }, { t: 0.55, e: 'out', ...curl, spRx: -1.6 }], { out: 0.58, entry: C - 0.13 });
  // Spray and brood calls: reared, everything open.
  const reared = { ...up, hipRx: -0.72, hipY: 0.2, ry: 0.95, ly: 0.95, rx: -0.24, lx: 0.24, spRx: 0.34 };
  const sprayCast = make(1500 / slow, [zero, { t: 0.16, e: 'out', hipY: -0.1, hipRx: 0.08, plant: 1, ...feet }, { t: 0.5, ...reared }, { t: 0.72, ...reared, spRx: 0.5, hipRz: 0.06 }, { t: 0.92, ...reared, spRx: 0.2, hipRx: -0.8, hipRz: -0.06 }, { t: 1, e: 'in', ...reared, hipRx: -0.5, hipRz: 0 }]);
  const spray = make(800, [zero, { t: 0.16, e: 'out', ...reared }, { t: C, e: 'in3', plant: 0, hipRx: 0.2, hipY: 0.04, hipZ: 0.24, spRx: -0.4, jaw: 1, hdRx: -0.1, rx: -0.4, ry: 0.4, rz: 0.1, lx: 0.4, ly: 0.4, lz: 0.1 }, { t: 0.62, plant: 0, hipRx: 0.16, hipY: 0.03, hipZ: 0.22, hipRy: 0, spRx: -0.3, jaw: 1, rx: -0.38, ry: 0.34, rz: 0.1, lx: 0.38, ly: 0.34, lz: 0.1 }], { out: 0.66, entry: C - 0.12 });
  const coil = make(1100 / slow, [zero, { t: 0.4, hipY: -0.16, hipZ: -0.16, hipRx: -0.06, spRx: 0.3, ...feet, plant: 1, jaw: 0.4 }, { t: 0.9, hipY: -0.26, hipZ: -0.24, hipRx: -0.14, spRx: 0.4, ...feet, plant: 1, jaw: 0.8 }, { t: 1, e: 'in', hipY: -0.18, hipZ: -0.1, hipRx: -0.2, spRx: 0.3, ...feet, plant: 1, jaw: 1 }]);
  const leap = make(760, [zero, { t: 0.15, e: 'out', hipY: -0.24, hipZ: -0.14, plant: 1, ...feet }, { t: C, e: 'in', ...up, hipY: 0.2, hipZ: 0.2 }, { t: 0.6, ...up, hipRx: 0.0, hipY: 0.1, hipZ: 0.24, ry: 0.4, ly: 0.4, rz: 0.4, lz: 0.4 }, { t: 0.74, e: 'in', plant: 1, hipRx: 0.16, hipY: -0.2, hipZ: 0.16, spRx: -0.2, jaw: 0.2, ...feet }], { out: 0.8, entry: C - 0.09 });
  // On its back, legs first thrashing, then folding one after another. Nobody mistakes that for resting.
  const death = make(1150, [{ ...zero, rootRx: 0, rootY: 0, rootZ: 0, rootRz: 0, limp: 0 },
    { t: 0.14, e: 'out', hipRx: -0.4, hipY: 0.14, rootY: 0.1, rootRz: 0.3, jaw: 1, plant: 0, ry: 0.6, ly: 0.5, limp: 0 },
    { t: 0.42, e: 'io', rootRz: 2.7, rootY: down + 0.2, hipRx: 0, hipY: 0, spRx: 0.2, limp: 0.35, jaw: 0.8 },
    { t: 0.56, e: 'in', rootRz: Math.PI, rootY: down, limp: 0.45 }, { t: 0.64, e: 'out', rootY: down + 0.06 }, { t: 0.72, e: 'in', rootY: down, limp: 0.7 },
    { t: 1, e: 'io', rootRz: Math.PI, rootY: down, limp: 1, spRx: 0.12, hipRx: 0.04, jaw: 0.5, plant: 1, ...feet }], { out: 1 });
  const rub = make(2200, [zero, ...[0.16, 0.26, 0.36, 0.46, 0.56, 0.66, 0.76].map((t, i): Key => ({ t, hipRx: -0.14, plant: 0, rx: 0.34, ry: 0.42 + (i % 2) * 0.14, rz: 0.0, lx: -0.34, ly: 0.56 - (i % 2) * 0.14, lz: 0.02, jaw: 0.3 + (i % 2) * 0.3 })), { ...zero, t: 1 }], { out: 0.92 });
  const stretch = make(1600, [zero, { t: 0.3, hipY: 0.12, spRx: 0.34, hipRx: 0.08 }, { t: 0.5, hipY: 0.12, spRx: 0.4 }, { t: 0.6, spRx: 0.26 }, { t: 0.7, spRx: 0.4 }, { ...zero, t: 1 }], { out: 0.92 });
  return {
    relax: poseOf(fit({ plant: 1, hipRx: -0.04 })),
    ready: poseOf(fit({ plant: 1, hipY: -0.05, hipRx: -0.14, spRx: 0.14, jaw: 0.35, ry: 0.16, rz: 0.06, ly: 0.05, lz: 0.02 })),
    run: {},
    gait: { stride: o.heavy ? 0.95 : 1, lift: o.heavy ? 0.9 : 1.05, bob: o.heavy ? 1.4 : 1, lean: 0.06, twist: 0, sway: o.heavy ? 1.3 : 1, swingR: 0, swingL: 0, swingUp: 0 },
    clips: { attack: [bite(1), bite(-1)], swing: [stab], bash: [stab], slam: [spray], throw: [webShot], shoot: [webShot], shout: [spray], bless: [spray], nova: [spray], dash: [leap] },
    casts: { channel: webCast, throw: webCast, shout: sprayCast, dash: coil, swing: coil, slam: sprayCast },
    death,
    idle: { breath: o.heavy ? 1.5 : 1, rate: o.heavy ? 1.3 : 2.6, sway: 1 },
    flinch: o.heavy ? 0.35 : 1,
    fidgets: { clips: [rub, stretch], every: o.small ? 3 : 6 },
  };
}
