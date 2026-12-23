import type { AnimSet } from '../../animator.ts';
import { CH, poseOf, type Channel, type PoseSpec } from '../../channels.ts';
import { clip, CONTACT as C, type Clip, type Key } from '../../clip.ts';

/**
 * Many legs and two claws, and for some a tail with an opinion. `r*`/`l*` move the wrists from where
 * they are held, `jaw` opens both pincers, `draw` brings the sting over. Written for a body whose
 * legs reach a metre out; `k` scales every length.
 */
const LENGTH = new Set<Channel>(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz']);
export interface PincerStyle { slow?: number; sting?: boolean; /** Its big claw: 1 right, -1 left, 0 both alike. */ big?: 1 | -1 | 0; /** How far the body sinks when its legs give way. */ down: number; /** Where the wrists come to lie then, from where they are held: big claws need room under them. */ claws?: number; small?: boolean }

export function pincerAnims(k: number, o: PincerStyle): AnimSet {
  const slow = o.slow ?? 1, fit = <T extends PoseSpec>(p: T): T => { const q: Record<string, unknown> = { ...p }; for (const c in p) if (LENGTH.has(c as Channel) && c in CH) q[c] = (p[c as Channel] as number) * k; return q as T; };
  const mk = (dur: number, keys: readonly Key[], c?: Parameters<typeof clip>[2]): Clip => clip(dur, keys.map(fit), c);
  const hands = { rx: 0, ry: 0, rz: 0, rh: 0, rp: 0, rr: 0, lx: 0, ly: 0, lz: 0, lh: 0, lp: 0, lr: 0 }, still = { t: 0, hipX: 0, hipY: 0, hipZ: 0, hipRx: 0, hipRy: 0, hipRz: 0, spRx: 0, hdRx: 0, jaw: 0, draw: 0, limp: 0 };
  const grab = (d: 1 | -1): Clip => {
    const h = (x: number, y: number, z: number, hd = 0, p = 0): PoseSpec => (d > 0 ? { rx: -x, ry: y, rz: z, rh: -hd, rp: p, rr: 0 } : { lx: x, ly: y, lz: z, lh: hd, lp: p, lr: 0 });
    const g = (x: number, y: number, z: number): PoseSpec => (d > 0 ? { lx: x, ly: y, lz: z, lh: 0, lp: 0, lr: 0 } : { rx: -x, ry: y, rz: z, rh: 0, rp: 0, rr: 0 });
    return mk(720 * slow, [{ ...still, ...hands },
      { t: 0.17, e: 'out', hipZ: -0.12, hipRy: -0.26 * d, hipRx: -0.06, jaw: 0.9, ...h(0.24, 0.24, -0.24, 0.5, -0.3), ...g(0, 0.05, 0.06) },
      { t: C, e: 'in3', hipZ: 0.22, hipRy: 0.2 * d, hipRx: 0.06, jaw: 0.75, ...h(-0.24, 0.04, 0.5, -0.3, 0.05), ...g(0.12, 0.04, -0.14) },
      { t: C + 0.05, e: 'in', jaw: -0.1 }, { t: 0.5, e: 'out', hipZ: 0.18, hipRy: 0.26 * d, jaw: -0.1, ...h(-0.28, 0.12, 0.38, -0.3, -0.1), ...g(0.12, 0.04, -0.12) },
      { t: 0.64, hipZ: 0.1, hipRy: 0.1 * d, jaw: 0.1, ...h(-0.1, 0.06, 0.14, 0, 0), ...g(0.04, 0, -0.04) },
    ], { out: 0.66 });
  };
  const sting = mk(820 * slow, [{ ...still, ...hands },
    { t: 0.18, e: 'out', hipY: 0.05, hipZ: -0.16, hipRx: 0.12, draw: -0.5, jaw: 0.5, rx: -0.2, ry: 0.12, lx: 0.2, ly: 0.12 },
    { t: C, e: 'in3', hipY: 0.1, hipZ: 0.1, hipRx: 0.26, draw: 1, jaw: 0.2, rx: -0.3, ry: -0.05, rz: 0.1, lx: 0.3, ly: -0.05, lz: 0.1 },
    { t: 0.44, draw: 0.94 }, { t: 0.56, e: 'out', hipY: 0.03, hipZ: 0.02, hipRx: 0.08, draw: 0.2, rx: -0.1, ry: 0, lx: 0.1, ly: 0 },
  ], { out: 0.62, entry: C - 0.12 });
  const wide = { hipY: 0.16, hipZ: -0.1, hipRx: -0.3, hdRx: 0.1, jaw: 1, draw: o.sting ? -0.4 : 0, rx: -0.4, ry: 0.72, rz: -0.12, rh: -0.3, rp: -1.1, rr: 0, lx: 0.4, ly: 0.72, lz: -0.12, lh: 0.3, lp: -1.1, lr: 0 };
  const down = { hipY: -0.24, hipZ: 0.2, hipRx: 0.16, hdRx: -0.1, jaw: 0, draw: o.sting ? 0.5 : 0, rx: 0.22, ry: -0.3, rz: 0.36, rh: 0.2, rp: 0.3, rr: 0, lx: -0.22, ly: -0.3, lz: 0.36, lh: -0.2, lp: 0.3, lr: 0 };
  const slam = mk(980 * slow, [{ ...still, ...hands }, { t: 0.18, e: 'out', ...wide }, { t: C, e: 'in3', ...down }, { t: 0.62, ...down, hipY: -0.2 }], { out: 0.66, entry: C - 0.1 });
  const threat = mk(1500, [{ ...still, ...hands }, { t: 0.3, e: 'out', ...wide, hipY: 0.1, ry: 0.5, ly: 0.5 }, { t: 0.45, jaw: 0.2 }, { t: 0.55, jaw: 1 }, { t: 0.65, jaw: 0.2 }, { t: 0.75, jaw: 1 }, { t: 0.94, ...wide }, { t: 1, e: 'in', ...wide, hipRx: -0.2, ry: 0.6, ly: 0.6 }]);
  const open = { hipY: 0.12, hipRx: -0.24, jaw: 0.9, rx: 0.3, ry: 0.3, rz: 0.2, rh: 0.5, rp: -0.5, rr: 0, lx: -0.3, ly: 0.3, lz: 0.2, lh: -0.5, lp: -0.5, lr: 0 };
  const spitCast = mk(1500, [{ ...still, ...hands }, { t: 0.3, e: 'out', ...open }, { t: 0.9, ...open, hipRx: -0.32, jaw: 0.4 }, { t: 1, e: 'in', ...open }]);
  const spit = mk(700, [{ ...still, ...hands }, { t: 0.15, e: 'out', ...open }, { t: C, e: 'in', hipZ: 0.16, hipRx: 0.1, jaw: 0.9, rx: -0.36, ry: 0.05, rz: 0.1, rh: -0.6, rp: 0, lx: 0.36, ly: 0.05, lz: 0.1, lh: 0.6, lp: 0 }, { t: 0.6, hipZ: 0.1, hipRx: 0.06, jaw: 0.4, rx: -0.3, ry: 0, rz: 0.06, lx: 0.3, ly: 0, lz: 0.06 }], { entry: C - 0.12 });
  // Both arms shut like a gate.
  const shut = mk(900 * slow, [{ ...still, ...hands }, { t: 0.17, e: 'out', hipZ: -0.08, jaw: 0.9, rx: -0.5, ry: 0.2, rz: 0.0, rh: -0.6, lx: 0.5, ly: 0.2, lz: 0, lh: 0.6 }, { t: C, e: 'in3', hipZ: 0.2, hipRx: 0.05, jaw: 0, rx: 0.36, ry: 0.0, rz: 0.4, rh: 0.4, lx: -0.36, ly: 0.0, lz: 0.4, lh: -0.4 }, { t: 0.6, hipZ: 0.16, rx: 0.3, rz: 0.34, rh: 0.3, lx: -0.3, lz: 0.34, lh: -0.3 }], { out: 0.62, entry: C - 0.13 });
  const eat = (d: 1 | -1): Clip => mk(2600, [{ ...still, ...hands }, ...[0.12, 0.26, 0.4, 0.54, 0.68].map((t, i): Key => { const up = i % 2 === 0, h = up ? { x: 0.4, y: 0.1, z: -0.1 } : { x: 0.1, y: -0.26, z: 0.1 }; return { t, jaw: up ? 0.05 : 0.5, hipRx: up ? 0 : 0.06, ...(d > 0 ? { rx: h.x, ry: h.y, rz: h.z, rh: up ? 0.9 : 0 } : { lx: -h.x, ly: h.y, lz: h.z, lh: up ? -0.9 : 0 }) }; }), { ...still, ...hands, t: 1 }], { out: 0.9 });
  const small = (o.big ?? 0) === 1 ? -1 : 1;
  return {
    relax: poseOf(fit({ plant: 1, ry: -0.04, ly: -0.04 })),
    ready: poseOf(fit({ plant: 1, hipY: 0.05, hipRx: -0.05, jaw: 0.35, rx: -0.06, ry: 0.12, rz: 0.06, lx: 0.06, ly: 0.12, lz: 0.06 })),
    run: {},
    gait: { stride: o.small ? 0.9 : 1.05, lift: 1, bob: 0.8, lean: 0.06, twist: 0, sway: 1.1, swingR: 0, swingL: 0, swingUp: 0 },
    clips: { attack: o.sting ? [grab(1), sting] : [grab(1), grab(-1)], swing: [shut], slam: [slam], nova: [slam], bash: [grab(-1)], dash: [grab(1)], throw: [o.sting ? sting : spit], shoot: [o.sting ? sting : spit], shout: [slam], bless: [spit] },
    casts: { slam: threat, nova: threat, swing: threat, shout: threat, dash: threat, throw: spitCast, shoot: spitCast, channel: spitCast, bless: spitCast },
    // The legs let go in turn; the claws are the last to hear about it.
    death: mk(1200, [{ ...still, ...hands, rootRz: 0 }, { t: 0.14, e: 'out', hipY: 0.14, hipRx: -0.3, jaw: 1, draw: -0.4, rx: -0.3, ry: 0.5, lx: 0.3, ly: 0.6 }, { t: 0.42, e: 'in3', hipY: -o.down * 0.9, hipRx: 0.1, hipRz: 0.12, limp: 0.12, jaw: 0.5, rx: -0.3, ry: 0.1, rz: 0.1, lx: 0.34, ly: 0.2, lz: 0.1 }, { t: 0.5, e: 'out', hipY: -o.down * 0.82, hipRz: 0.06 }, { t: 0.66, e: 'in', hipY: -o.down, hipRx: 0.04, hipRz: 0.1, limp: 0.18, rx: -0.24, ry: o.claws ?? -o.down * 0.9, rz: 0.16, rp: 0.3, lx: 0.3, ly: o.claws ?? -o.down * 0.8, lz: 0.2, lp: 0.3 }, { t: 0.8, jaw: 0.05 }, { t: 1, hipY: -o.down, hipRx: 0.04, hipRz: 0.1, limp: 0.2, jaw: 0.2, draw: 0, rx: -0.24, ry: o.claws ?? -o.down * 0.95, rz: 0.16, rp: 0.3, lx: 0.3, ly: o.claws ?? -o.down * 0.9, lz: 0.2, lp: 0.3 }], { out: 1 }),
    idle: { breath: 0.8, rate: o.small ? 3 : 1.7, sway: 1 }, flinch: o.small ? 1.2 : 0.55,
    fidgets: { clips: [eat(small), eat(-small as 1 | -1)], every: 5 },
  };
}
