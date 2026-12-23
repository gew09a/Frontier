import type { AnimSet } from '../../animator.ts';
import { CH, poseOf, type Channel, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../../clip.ts';

/** Six legs and a horn: beetles. The whole insect is the lever. */
const LENGTH = new Set<Channel>(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz']);
export function gougeAnims(k: number, o: { slow?: number; down: number }): AnimSet {
  const fit = <T extends PoseSpec>(p: T): T => { const q: Record<string, unknown> = { ...p }; for (const c in p) if (LENGTH.has(c as Channel) && c in CH) q[c] = (p[c as Channel] as number) * k; return q as T; };
  const slow = o.slow ?? 1, mk = (dur: number, keys: readonly Key[], c?: Parameters<typeof clip>[2]): Clip => clip(dur, keys.map(fit), c), feet = { rx: 0, ry: 0, rz: 0, lx: 0, ly: 0, lz: 0 }, still = { t: 0, hipX: 0, hipY: 0, hipZ: 0, hipRx: 0, hipRy: 0, hipRz: 0, spRx: 0, hdRx: 0, hdRy: 0, jaw: 0, limp: 0, plant: 1, ...feet };
  // Under, and up.
  const heave = (d: 1 | -1): Clip => mk(760 * slow, [still, { t: 0.18, e: 'out', hipZ: -0.14, hipRx: 0.2, hipY: -0.08, hipRy: -0.16 * d, hdRx: 0.24, jaw: 0.5 }, { t: 0.28, e: 'in', hipZ: 0.2, hipRx: 0.22, hipY: -0.1, hdRx: 0.26 }, { t: C, e: 'in', hipZ: 0.36, hipRx: 0.02, hipY: 0.02, hipRy: 0.06 * d, hdRx: -0.05, jaw: 0.2 }, { t: 0.46, e: 'out', hipZ: 0.24, hipRx: -0.42, hipY: 0.16, hipRy: 0.2 * d, hipRz: 0.12 * d, hdRx: -0.4, ry: 0.1, ly: 0.1 }, { t: 0.62, hipZ: 0.1, hipRx: -0.06, hipY: 0.02, hdRx: -0.05, hipRz: 0 }], { out: 0.66 });
  const up = { hipRx: -0.7, hipY: 0.24, hipZ: -0.12, hdRx: 0.2, spRx: 0.24, plant: 0, ry: 0.3, rz: 0.1, ly: 0.36, lz: 0.16, jaw: 0.8 };
  const slam = mk(980 * slow, [still, { t: 0.18, e: 'out', ...up }, { t: C, e: 'in3', hipRx: 0.14, hipY: -0.22, hipZ: 0.18, hdRx: 0.1, spRx: -0.1, plant: 1, ...feet }, { t: 0.62, hipRx: 0.1, hipY: -0.16, hipZ: 0.12 }], { out: 0.66, entry: C - 0.1 });
  const cast = mk(1500, [still, { t: 0.3, e: 'out', ...up, hipRx: -0.4 }, { t: 0.55, ...up, spRx: 0.5 }, { t: 0.7, spRx: 0.2 }, { t: 0.85, spRx: 0.55 }, { t: 1, ...up }]);
  const spray = mk(780, [still, { t: 0.15, e: 'out', hipRx: -0.2, spRx: 0.3, jaw: 0.6 }, { t: C, e: 'in', hipRx: 0.24, hipZ: 0.14, hdRx: 0.05, spRx: -0.2, jaw: 1 }, { t: 0.6, hipRx: 0.2, hipZ: 0.1, spRx: -0.1, jaw: 0.6 }], { entry: C - 0.12 });
  const groom = mk(2400, [still, ...[0.14, 0.28, 0.42, 0.56, 0.7].map((t, i): Key => ({ t, hipRx: 0.05, hdRx: 0.2, hdRy: i % 2 ? 0.2 : 0.05, rx: 0.1, ry: 0.22 + (i % 2) * 0.1, rz: 0.1 + (i % 2) * 0.12 })), { ...still, t: 1 }], { out: 0.9 });
  return {
    relax: poseOf(fit({ plant: 1 })), ready: poseOf(fit({ plant: 1, hipY: 0.05, hipRx: 0.1, hdRx: 0.06, jaw: 0.3 })), run: {},
    gait: { stride: 1, lift: 1, bob: 0.8, lean: 0.05, twist: 0, sway: 1.1, swingR: 0, swingL: 0, swingUp: 0 },
    clips: { attack: [heave(1), heave(-1)], swing: [heave(1)], slam: [slam], nova: [slam], bash: [heave(-1)], dash: [heave(1)], throw: [spray], shoot: [spray], shout: [slam], bless: [spray] }, casts: { slam: cast, nova: cast, swing: cast, dash: cast, throw: cast, shoot: cast, channel: cast, shout: cast },
    // On its back, and that settles it.
    death: mk(1200, [{ ...still, rootRz: 0, rootY: 0 }, { t: 0.14, e: 'out', hipRx: -0.4, hipY: 0.2, plant: 0.4 }, { t: 0.42, e: 'in', rootRz: 1.6, rootY: o.down * 0.7 / k, hipRx: 0, limp: 0.4, plant: 1 }, { t: 0.62, e: 'in', rootRz: 2.9, rootY: o.down / k, limp: 0.7, plant: 1 }, { t: 0.7, e: 'out', rootRz: 2.76, rootY: (o.down + 0.05) / k }, { t: 1, rootRz: 2.95, rootY: o.down / k, limp: 1, hipRx: 0, plant: 1 }], { out: 1 }),
    idle: { breath: 0.7, rate: 1.8, sway: 1 }, flinch: 0.5, fidgets: { clips: [groom], every: 6 },
  };
}
