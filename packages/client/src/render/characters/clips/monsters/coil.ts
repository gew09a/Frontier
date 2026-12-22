import type { AnimSet } from '../../animator.ts';
import { CH, poseOf, type Channel, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../../clip.ts';

/** Snakes, and things that are built like one. `k` is the height of the raised part compared with 1.6 m. */
const LENGTH = new Set<Channel>(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ']);
export interface CoilStyle { slow?: number; /** Comes out of the ground and goes back into it. */ burrows?: boolean; /** Bearing: how far the neck leans back and how far the head hangs forward. */ bend?: number }

export function coilAnims(k: number, o: CoilStyle = {}): AnimSet {
  const fit = <T extends PoseSpec>(p: T): T => { const q: Record<string, unknown> = { ...p }; for (const c in p) if (LENGTH.has(c as Channel) && c in CH) q[c] = (p[c as Channel] as number) * k; return q as T; };
  const slow = o.slow ?? 1, b = o.bend ?? 1, mk = (dur: number, keys: readonly Key[], c?: Parameters<typeof clip>[2]): Clip => clip(dur, keys.map(fit), c);
  const still = { t: 0, rootY: 0, hipX: 0, hipY: 0, hipZ: 0, hipRx: 0, hipRy: 0, hipRz: 0, spRx: 0, spRy: 0, spRz: 0, chRx: 0, chRy: 0, chRz: 0, hdRx: 0, hdRy: 0, hdRz: 0, jaw: 0, draw: 0, limp: 0 };
  // Back into the S, and then there is no S.
  const strike = (d: 1 | -1, low: number): Clip => mk(700 * slow, [still,
    { t: 0.18, e: 'out', hipZ: -0.16, spRx: -0.34, spRz: 0.12 * d, chRx: 0.24, chRy: -0.2 * d, hdRx: 0.1, jaw: 0.35, draw: 0.25 },
    { t: C, e: 'in3', hipZ: 0.5, hipY: -0.05, spRx: 0.86 + low, spRz: -0.06 * d, chRx: 0.36, chRy: 0.1 * d, hdRx: -0.95 - low * 0.5, hdRz: 0.2 * d, jaw: 0.95, draw: -0.4 }, { t: C + 0.05, e: 'in', jaw: 0.1 },
    { t: 0.5, e: 'out', hipZ: 0.34, spRx: 0.5, chRx: 0.2, hdRx: -0.6, hdRz: -0.2 * d, jaw: 0.1, draw: -0.2 }, { t: 0.64, hipZ: 0.08, spRx: 0.04, chRx: 0.04, hdRx: -0.06, hdRz: 0, draw: 0 },
  ], { out: 0.66 });
  const tall = { hipY: 0.16, hipZ: -0.12, spRx: -0.36, chRx: -0.16, hdRx: 0.42, jaw: 0.8, draw: 0.35 };
  const slam = mk(1000 * slow, [still, { t: 0.18, e: 'out', ...tall }, { t: C, e: 'in3', hipZ: 0.42, hipY: -0.05, spRx: 1.15, chRx: 0.42, hdRx: -0.8, jaw: 0.6, draw: -0.4 }, { t: 0.44, e: 'out', spRx: 1.04 }, { t: 0.5, e: 'in', spRx: 1.15 }, { t: 0.66, hipZ: 0.36, spRx: 1.08, chRx: 0.38, hdRx: -0.72, jaw: 0.1 }], { out: 0.7, entry: C - 0.1 });
  const slamCast = mk(1500, [still, { t: 0.3, e: 'out', ...tall, hipY: 0.06, spRx: -0.2 }, { t: 0.92, ...tall, chRy: 0.1 }, { t: 1, e: 'in', ...tall, spRx: -0.2 }]);
  const sweep = mk(950 * slow, [still, { t: 0.18, e: 'out', hipRy: -0.4, spRy: -0.3, spRx: 0.2, spRz: 0.3, chRy: -0.3, hdRy: 0.5, jaw: 0.4 }, { t: C, e: 'in3', hipRy: 0.2, spRy: 0.24, spRx: 0.7, spRz: -0.1, chRy: 0.2, hdRy: -0.2, hdRx: -0.6, hipZ: 0.26, jaw: 0.9 }, { t: 0.5, e: 'out', hipRy: 0.5, spRy: 0.4, spRx: 0.6, chRy: 0.3, hdRy: -0.5, hdRx: -0.5, hipZ: 0.22, jaw: 0.3 }, { t: 0.64, hipRy: 0.3, spRy: 0.2, spRx: 0.3, hdRy: -0.3, hdRx: -0.24 }], { out: 0.68, entry: C - 0.12 });
  const spitCast = mk(1400, [still, { t: 0.3, e: 'out', spRx: -0.26, chRx: -0.1, hdRx: 0.16, jaw: 0.3, draw: 0.2 }, { t: 0.92, spRx: -0.4, chRx: -0.2, hdRx: 0.24, jaw: 0.6, draw: 0.3 }, { t: 1, e: 'in', spRx: -0.26, chRx: -0.1, hdRx: 0.1, jaw: 0.7, draw: 0.2 }]);
  const spit = mk(700, [still, { t: 0.15, e: 'out', spRx: -0.36, chRx: -0.16, hdRx: 0.2, jaw: 0.5 }, { t: C, e: 'in', hipZ: 0.14, spRx: 0.24, chRx: 0.16, hdRx: -0.3, jaw: 1 }, { t: 0.6, spRx: 0.2, chRx: 0.12, hdRx: -0.24, jaw: 0.6 }], { entry: C - 0.12 });
  const hiss = mk(1100, [still, { t: 0.15, e: 'out', spRx: 0.1 }, { t: C, e: 'back', ...tall, hdRx: 0.3, jaw: 1 }, { t: 0.5, spRz: 0.1, hdRz: 0.14 }, { t: 0.66, ...tall, hdRx: 0.26, spRz: -0.1, hdRz: -0.14, jaw: 0.9 }], { out: 0.76, entry: 0.3 });
  // Down the hole, and up where you are standing.
  const under = { hipY: -2.3, spRx: 0.36, chRx: -0.76, hdRx: -0.6, jaw: -0.3 };
  const burst = mk(1200 * slow, [still, { t: 0.12, e: 'in', ...under }, { t: 0.2, ...under, jaw: 0.4 }, { t: C, e: 'out3', hipY: 0.5, spRx: 0.2, chRx: -0.6, hdRx: -0.5, jaw: 0.9 }, { t: 0.46, e: 'in', hipY: 0.36, jaw: 0.4 }, { t: 0.62, hipY: 0.05, spRx: 0.12, chRx: 0.1, hdRx: -0.1, jaw: 0.1 }], { out: 0.7, entry: 0.2 });
  const digCast = mk(1500, [still, { t: 0.25, e: 'out', hipY: 0.14, spRx: -0.1, jaw: 0.6 }, { t: 0.5, e: 'in', ...under }, { t: 1, ...under, hipY: -2.4 }]);
  const rx = -0.12 * b, cx = 0.36 * b, hx = -0.24 * b, bur = o.burrows === true;
  // A snake's face is on the front of its head; a worm's is the end of it, so its neck has to be a hook.
  const hook = { spRx: -0.36, chRx: 0.78, hdRx: 0.62 }, lay = bur ? 0.4 : 0;
  return {
    relax: poseOf(fit(bur ? { ...hook, spRx: -0.28, chRx: 0.6, hdRx: 0.42, jaw: 0.12, draw: 1 } : { spRx: rx + 0.16, chRx: cx, hdRx: hx - 0.14, draw: 1 })), ready: poseOf(fit(bur ? { ...hook, jaw: 0.42, draw: 1 } : { spRx: rx - 0.1, chRx: cx + 0.08, hdRx: hx - 0.02, jaw: 0.16, draw: 1 })),
    run: {}, gait: { stride: 1, lift: 0, bob: bur ? 1.35 * k : 0.1 * k, lean: bur ? 0.75 : 0.42, twist: 0, sway: 1, swingR: 0, swingL: 0, swingUp: 0 },
    clips: { attack: [strike(1, 0), strike(-1, 0.12)], swing: [sweep], slam: [bur ? burst : slam], nova: [slam], bash: [sweep], dash: [bur ? burst : strike(1, 0.1)], throw: [spit], shoot: [spit], shout: [hiss], bless: [hiss] },
    casts: { slam: bur ? digCast : slamCast, nova: slamCast, dash: bur ? digCast : slamCast, swing: slamCast, throw: spitCast, shoot: spitCast, channel: spitCast, shout: slamCast },
    death: mk(1500 * slow, [still, { t: 0.14, e: 'out', hipY: 0.14, spRx: -0.44, chRx: -0.4, hdRx: -0.3, hdRz: 0.3, jaw: 1 }, { t: 0.3, spRx: -0.2, spRz: 0.24, chRz: -0.3, hdRz: -0.4, jaw: 0.8 }, { t: 0.56, e: 'in3', hipY: -0.02, spRx: 1.24 + lay, spRz: 0.2, chRx: 0.24 - lay * 1.2, chRz: 0.1, hdRx: 0.05 - lay * 1.3, hdRz: 0.2, jaw: 0.4, limp: 0.6, draw: -0.4 }, { t: 0.64, e: 'out', spRx: 1.14 + lay }, { t: 0.74, e: 'in', spRx: 1.26 + lay }, { t: 1, hipY: -0.04, spRx: 1.28 + lay, spRz: 0.24, chRx: 0.22 - lay * 1.2, chRz: 0.14, hdRx: 0.05 - lay * 1.3, hdRz: 0.34, jaw: 0.3, limp: 1, draw: -0.5 }], { out: 1 }),
    idle: { breath: 1.2, rate: 1.4 / slow, sway: 1.2 }, flinch: bur ? 0.4 : 0.6, fidgets: { clips: [mk(2600, [still, { t: 0.25, chRy: 0.4, hdRy: 0.3, spRx: 0.06 }, { t: 0.45, chRy: 0.42, hdRy: 0.3, jaw: 0.2 }, { t: 0.7, chRy: -0.4, hdRy: -0.3 }, { ...still, t: 1 }], { out: 0.92 })], every: 6 },
  };
}
