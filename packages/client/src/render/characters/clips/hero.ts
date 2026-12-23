import type { AnimSet } from '../animator.ts';
import { poseOf, type PoseSpec } from '../channels.ts';
import { clip, CONTACT as C, type Clip } from '../clip.ts';
import { fitFor, fitKeys, fitPose } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { dualBladeAnims } from './dual.ts';
import { greatswordAnims } from './greatsword.ts';
import { cleaveCast } from './sabre.ts';
import { deathClip, lootClip } from './shared.ts';
import { swordShieldAnims } from './swordshield.ts';

/**
 * How players hold what they have found. The body does much the same whatever is in the hands;
 * what changes is the hands: where they rest, how far the weapon has to travel, what the other
 * arm does meanwhile. Contact sits where it does in every clip, so blows land when the server says.
 */
type Keys = Parameters<typeof fitKeys>[1];
const maker = (s: RigSpec) => { const f = fitFor(s); return { f, k: (dur: number, keys: Keys, o?: Parameters<typeof clip>[2]): Clip => clip(dur, fitKeys(f, keys), o) }; };
const zero = { t: 0, spRx: 0, chRx: 0, spRy: 0, chRy: 0, hdRx: 0, hdRy: 0, hipY: 0, hipZ: 0, fLz: 0, fRz: 0, hipRy: 0, chRz: 0 };
/** The same blow at another pace. */
const paced = (c: Clip | undefined, dur: number): Clip => ({ ...c!, dur });

/** What anybody with a weapon does while something builds up: the weapon out of the way, the free hand doing it. */
function warriorCasts(s: RigSpec, two: boolean): AnimSet['casts'] {
  const { f } = maker(s), t = two ? { two: 0, twoAt: -0.24 } : {};
  const channel = clip(1500, fitKeys(f, [
    { t: 0, spRx: 0.05, chRy: 0, spRy: 0, hdRy: 0, hipY: 0, ...t, rx: -0.44, ry: -0.08, rz: 0.2, rh: -0.4, rp: 0.3, rr: 0, re: 0.3, lx: 0.3, ly: 0.02, lz: 0.42, lh: 0, lp: -0.6, lr: 0, le: 0.3 },
    { t: 0.25, e: 'out', spRx: -0.04, chRy: -0.22, spRy: -0.08, hdRy: 0.28, hipY: -0.05, ...t, rx: -0.54, ry: 0.0, rz: 0.02, rh: -0.7, rp: 0.3, rr: 0, re: 0.5, lx: 0.2, ly: 0.26, lz: 0.5, lh: 0, lp: -1.1, lr: 0, le: 0.5 },
    { t: 1, spRx: -0.12, chRy: -0.32, spRy: -0.1, hdRy: 0.4, hipY: -0.09, ...t, rx: -0.56, ry: 0.02, rz: -0.02, rh: -0.8, rp: 0.3, rr: 0, re: 0.5, lx: 0.16, ly: 0.36, lz: 0.48, lh: 0, lp: -1.4, lr: 0, le: 0.6 },
  ]));
  const raised = { spRx: -0.14, chRx: -0.16, hdRx: -0.28, chRy: -0.12, hdRy: 0.1, hipY: 0.03, ...t, rx: -0.36, ry: 0.66, rz: 0.16, rh: 0.05, rp: -1.6, rr: 0, re: 0.6, lx: 0.5, ly: 0.02, lz: 0.24, lh: 0.4, lp: -0.6, lr: 0, le: 0.4 };
  const call = clip(1200, fitKeys(f, [{ ...zero, ...t, rx: -0.36, ry: 0.02, rz: 0.34, rh: 0, rp: -1.1, rr: 0, re: 0.4, lx: 0.36, ly: -0.02, lz: 0.34, lh: 0.2, lp: -0.3, lr: 0, le: 0.3 }, { t: 0.35, e: 'out', ...raised }, { t: 1, ...raised, ry: 0.71, spRx: -0.18 }]));
  const heave = cleaveCast(s, 1500);
  return { channel, throw: channel, shoot: channel, nova: call, shout: call, bless: call, slam: heave, cut: heave, swing: heave, dash: heave, bash: heave };
}

/** One weapon, the other hand empty. */
export function oneHandAnims(s: RigSpec): AnimSet {
  const { f, k } = maker(s), base = swordShieldAnims(s, 'free');
  // Shoulder first, the pommel after it.
  const ram = k(300, [zero,
    { t: 0.1, e: 'out', chRy: 0.3, spRy: 0.1, hipZ: -0.05, hipY: -0.05, hdRy: -0.25, rx: -0.4, ry: 0.16, rz: 0.06, rh: 0.6, rp: -1.7, rr: 0, re: 0.7, lx: 0.4, ly: 0.05, lz: 0.3, lh: 0.4, lp: 0, lr: 0 },
    { t: C, e: 'in', chRy: 0.42, spRy: 0.16, spRx: 0.22, hipZ: 0.28, hipY: -0.12, fRz: 0.34, hdRy: -0.42, rx: -0.02, ry: 0.12, rz: 0.52, rh: 1.4, rp: -1.9, rr: 0, re: 0.6, lx: 0.5, ly: 0.0, lz: -0.08, lh: 0.8, lp: 0.2, lr: 0 },
    { t: 0.55, e: 'out', chRy: 0.46, spRy: 0.17, spRx: 0.22, hipZ: 0.28, hipY: -0.12, fRz: 0.34, hdRy: -0.46, rx: 0.0, ry: 0.1, rz: 0.5, rh: 1.45, rp: -1.9, rr: 0, re: 0.6, lx: 0.5, ly: 0.0, lz: -0.1, lh: 0.8, lp: 0.2, lr: 0 },
  ], { out: 0.58 });
  const hack = base.clips.cut![0]!;
  return {
    ...base,
    relax: poseOf(fitPose(f, { hipRy: -0.08, chRy: 0.04, hipX: -0.015, fRx: -0.035, fLx: 0.045, fLz: 0.05, fRh: -0.22, fLh: 0.24, hdRx: 0.03, rx: -0.43, ry: -0.22, rz: 0.13, rh: -0.3, rp: 0.78, rr: 0, re: 0.12, lx: 0.42, ly: -0.27, lz: 0.05, lh: 0.1, lp: 0.35, lr: 0, le: 0.1 })),
    ready: poseOf(fitPose(f, { hipY: -0.09, hipRy: 0.34, spRx: 0.1, chRy: -0.1, chRx: 0.04, hdRy: -0.2, hdRx: -0.08, fRx: -0.05, fRz: 0.18, fRh: -0.05, fLx: 0.06, fLz: -0.2, fLh: 0.6, rx: -0.38, ry: 0.02, rz: 0.36, rh: 0.12, rp: -0.75, rr: 0.05, re: 0.4, lx: 0.4, ly: 0.0, lz: 0.2, lh: 0.3, lp: -0.2, lr: 0, le: 0.45 })),
    run: fitPose(f, { rx: -0.46, ry: -0.06, rz: 0.1, rh: -0.35, rp: -0.12, rr: 0, re: 0.4, lx: 0.36, ly: -0.06, lz: 0.16, lh: 0, lp: 0, le: 0.35 }),
    gait: { ...base.gait, swingL: 0.28, swingUp: 0.45 },
    clips: { ...base.clips, bash: [ram], slam: [hack], dash: [ram] },
    casts: warriorCasts(s, false),
  };
}

export const shieldAnims = (s: RigSpec): AnimSet => ({ ...swordShieldAnims(s, 'shield'), casts: warriorCasts(s, false) });

/** A blade in each hand. The left one is not decoration. */
export function pairAnims(s: RigSpec): AnimSet {
  const { f, k } = maker(s), wild = dualBladeAnims(s, { sp: 0, ch: 0, hd: 0, crouch: 0 }), base = swordShieldAnims(s, 'free'), [r, l] = wild.clips.attack!, cross = wild.clips.swing![0]!;
  // Both from above, one a hair after the other.
  const fangs = k(480, [zero,
    { t: 0.17, e: 'out', spRx: -0.26, chRx: -0.16, hipY: 0.05, hipZ: -0.08, hdRx: 0.18, rx: -0.3, ry: 0.6, rz: -0.08, rh: -0.1, rp: -2.5, rr: 0, re: 0.8, lx: 0.3, ly: 0.56, lz: -0.04, lh: 0.1, lp: -2.3, lr: 0, le: 0.8 },
    { t: C, e: 'in', spRx: 0.38, chRx: 0.2, hipZ: 0.24, hipY: -0.2, fRz: 0.32, hdRx: -0.34, rx: -0.12, ry: -0.04, rz: 0.6, rh: 0.12, rp: 0.15, rr: 0, re: 0.4, lx: 0.14, ly: 0.14, lz: 0.56, lh: -0.1, lp: -0.35, lr: 0, le: 0.5 },
    { t: 0.5, e: 'out', spRx: 0.42, chRx: 0.24, hipZ: 0.25, hipY: -0.22, fRz: 0.32, hdRx: -0.38, rx: -0.04, ry: -0.3, rz: 0.46, rh: 0.3, rp: 0.75, rr: 0, re: 0.3, lx: 0.06, ly: -0.24, lz: 0.5, lh: -0.3, lp: 0.6, lr: 0, le: 0.3 },
  ], { out: 0.66 });
  return {
    ...wild,
    relax: poseOf(fitPose(f, { hipRy: 0.06, chRy: -0.04, fRx: -0.04, fLx: 0.05, fLz: 0.04, fRh: -0.24, fLh: 0.26, hdRx: 0.03, rx: -0.43, ry: -0.22, rz: 0.13, rh: -0.3, rp: 0.72, rr: 0, re: 0.12, lx: 0.44, ly: -0.22, lz: 0.1, lh: 0.35, lp: 0.7, lr: 0, le: 0.12 })),
    ready: poseOf(fitPose(f, { hipY: -0.11, hipRy: 0.36, spRx: 0.12, chRy: -0.14, chRx: 0.04, hdRy: -0.2, hdRx: -0.1, fRx: -0.06, fRz: 0.2, fRh: 0, fLx: 0.07, fLz: -0.2, fLh: 0.6, rx: -0.36, ry: 0.0, rz: 0.4, rh: 0.15, rp: -0.55, rr: 0, re: 0.45, lx: 0.44, ly: 0.12, lz: 0.26, lh: 0.3, lp: -0.8, lr: 0, le: 0.6 })),
    run: fitPose(f, { rx: -0.46, ry: -0.04, rz: 0.0, rh: -0.45, rp: 0.15, re: 0.55, lx: 0.46, ly: -0.04, lz: 0.0, lh: 0.45, lp: 0.15, le: 0.55, spRx: 0.05 }),
    gait: { ...base.gait, swingR: 0.24, swingL: 0.24, swingUp: 0.4 },
    clips: { ...wild.clips, attack: [paced(r, 440), paced(l, 440)], cut: [fangs], swing: [paced(cross, 440)], slam: [fangs], bash: [paced(l, 320)], dash: [paced(wild.clips.dash![0], 460)], shout: base.clips.shout!, bless: base.clips.shout!, nova: base.clips.shout!, throw: [paced(r, 440)], shoot: [paced(r, 440)] },
    casts: warriorCasts(s, false), death: deathClip(f, { dir: 'back', thick: 0.2 }), idle: { breath: 1.05, rate: 2, sway: 1.1 }, flinch: 1,
  };
}

/** Both hands on one long thing. At rest it lies on the shoulder; nobody holds four stone of iron out in front of him all day. */
export function twoHandAnims(s: RigSpec): AnimSet {
  const { f } = maker(s), great = greatswordAnims(s), base = swordShieldAnims(s, 'free'), c = great.clips, [chop, back] = c.attack!;
  const shouldered: PoseSpec = { rx: -0.36, ry: 0.0, rz: 0.24, rh: 0.3, rp: -2.12, rr: 0.1, re: 0.35, two: 0, twoAt: -0.24 };
  return {
    ...great,
    relax: poseOf(fitPose(f, { hipRy: -0.06, chRy: 0.06, hipX: 0.015, fRx: -0.05, fLx: 0.06, fRh: -0.26, fLh: 0.28, fLz: 0.05, hdRx: 0.03, hdRy: 0.04, ...shouldered, lx: 0.42, ly: -0.27, lz: 0.06, lh: 0.1, lp: 0.35, lr: 0, le: 0.12 })),
    // Leaning out to the right: seen from behind, it must not stand in line with the head.
    ready: poseOf(fitPose(f, { hipY: -0.1, hipRy: -0.34, spRx: 0.1, chRy: 0.1, hdRy: 0.22, hdRx: -0.06, fRx: -0.08, fLx: 0.06, fRz: -0.2, fLz: 0.2, fRh: -0.55, rx: -0.27, ry: -0.02, rz: 0.4, rh: -0.62, rp: -0.88, rr: 0.1, re: 0.5, lx: 0.2, ly: -0.05, lz: 0.34, lh: 0.2, lp: -0.3, lr: 0, le: 0.4, two: 1, twoAt: -0.24 })),
    run: fitPose(f, { ...shouldered, ry: 0.02, rz: 0.2, lx: 0.4, ly: -0.06, lz: 0.14, lh: 0, lp: 0, le: 0.4 }),
    gait: { ...base.gait, swingR: 0.05, swingL: 0.28, swingUp: 0.4, stride: 1.02, sway: 1.1 },
    clips: { ...c, attack: [paced(chop, 520), paced(back, 520)], cut: [paced(c.slam![0], 560)], swing: [paced(c.swing![0], 540)], slam: [paced(c.slam![0], 560)], bash: [paced(back, 360)], dash: [paced(chop, 460)], shout: [paced(c.shout![0], 620)], bless: [paced(c.shout![0], 620)], nova: [paced(c.slam![0], 580)], throw: [paced(c.throw![0], 460)], shoot: [paced(c.throw![0], 460)], loot: [lootClip(f)] },
    casts: { ...warriorCasts(s, true), slam: great.casts.slam!, cut: great.casts.slam!, swing: great.casts.swing!, shout: great.casts.shout!, bless: great.casts.shout! },
    death: deathClip(f, { dir: 'back', thick: 0.2, twist: 0.2 }), idle: { breath: 1.05, rate: 1.8, sway: 0.9 }, flinch: 0.95,
  };
}

/** A wand to point with, and in the other hand the thing that knows how: a sphere, a book. */
export function wandAnims(s: RigSpec): AnimSet {
  const { f, k } = maker(s);
  const hold = { lx: 0.26, ly: 0.06, lz: 0.4, lh: 0.25, lp: 0, lr: 0, le: 0.2 }, lifted = { lx: 0.24, ly: 0.24, lz: 0.44, lh: 0.2, lp: -0.1, lr: 0, le: 0.4 };
  const flick = k(400, [zero,
    { t: 0.13, e: 'out', chRy: -0.36, spRy: -0.1, spRx: -0.07, hdRy: 0.36, rx: -0.46, ry: 0.36, rz: 0.06, rh: -0.1, rp: -2.0, rr: 0, re: 0.8, ...hold },
    { t: C, e: 'in', chRy: 0.26, spRy: 0.1, spRx: 0.15, hipZ: 0.1, fRz: 0.14, hdRy: -0.28, rx: -0.12, ry: 0.2, rz: 0.6, rh: -0.05, rp: 0.02, rr: 0, re: 0.5, ...hold, lz: 0.3, lx: 0.32 },
    { t: 0.52, e: 'out', chRy: 0.3, spRy: 0.12, spRx: 0.16, hipZ: 0.1, fRz: 0.14, hdRy: -0.32, rx: -0.06, ry: 0.12, rz: 0.57, rh: 0.1, rp: 0.3, rr: 0, re: 0.4, ...hold, lz: 0.28, lx: 0.33 },
  ]);
  const backhand = k(400, [zero,
    { t: 0.13, e: 'out', chRy: 0.36, spRy: 0.1, hdRy: -0.36, rx: 0.12, ry: 0.22, rz: 0.36, rh: 1.7, rp: -0.7, rr: 0, re: 0.6, ...hold, lx: 0.4 },
    { t: C, e: 'in', chRy: -0.16, spRy: -0.06, spRx: 0.12, hipZ: 0.1, fLz: 0.14, hdRy: 0.18, rx: -0.2, ry: 0.22, rz: 0.6, rh: 0.05, rp: -0.02, rr: 0, re: 0.5, ...hold },
    { t: 0.52, e: 'out', chRy: -0.34, spRy: -0.12, spRx: 0.1, hipZ: 0.1, fLz: 0.14, hdRy: 0.38, rx: -0.54, ry: 0.28, rz: 0.3, rh: -0.8, rp: -0.4, rr: 0, re: 0.6, ...hold },
  ]);
  // All of it at once: the held thing thrust forward, the wand swept down past it.
  const hurl = k(480, [zero,
    { t: 0.15, e: 'out', chRy: -0.4, spRy: -0.14, spRx: -0.2, chRx: -0.08, hipZ: -0.08, hipY: -0.03, hdRy: 0.42, rx: -0.44, ry: 0.54, rz: -0.02, rh: -0.1, rp: -2.2, rr: 0, re: 0.9, ...lifted, ly: 0.34 },
    { t: C, e: 'in', chRy: 0.2, spRy: 0.1, spRx: 0.3, chRx: 0.08, hipZ: 0.22, hipY: -0.13, fLz: 0.3, hdRy: -0.2, hdRx: -0.24, rx: -0.14, ry: 0.16, rz: 0.6, rh: 0.05, rp: 0.05, rr: 0, re: 0.4, lx: 0.2, ly: 0.2, lz: 0.55, lh: 0.1, lp: -0.2, lr: 0, le: 0.4 },
    { t: 0.56, e: 'out', chRy: 0.28, spRy: 0.12, spRx: 0.28, chRx: 0.06, hipZ: 0.22, hipY: -0.13, fLz: 0.3, hdRy: -0.3, hdRx: -0.22, rx: -0.02, ry: -0.06, rz: 0.52, rh: 0.3, rp: 0.6, rr: 0, re: 0.3, lx: 0.24, ly: 0.22, lz: 0.5, lh: 0.1, lp: -0.2, lr: 0, le: 0.4 },
  ], { out: 0.62 });
  const nova = k(560, [zero,
    { t: 0.14, e: 'out', hipY: 0.05, spRx: -0.14, chRx: -0.1, hdRx: -0.12, rx: -0.3, ry: 0.56, rz: 0.22, rh: 0, rp: -1.7, rr: 0, re: 0.7, lx: 0.28, ly: 0.5, lz: 0.3, lh: 0, lp: 0, lr: 0, le: 0.6 },
    { t: C, e: 'in', hipY: -0.16, spRx: 0.3, chRx: 0.12, hdRx: 0.06, fLz: 0.1, rx: -0.58, ry: 0.0, rz: 0.14, rh: -0.9, rp: 0.5, rr: 0, re: 0.6, lx: 0.56, ly: 0.12, lz: 0.16, lh: 0.8, lp: 0, lr: 0, le: 0.6 },
    { t: 0.6, e: 'out', hipY: -0.13, spRx: 0.22, chRx: 0.06, hdRx: -0.06, fLz: 0.1, rx: -0.64, ry: 0.06, rz: 0.08, rh: -1.0, rp: 0.3, rr: 0, re: 0.6, lx: 0.6, ly: 0.18, lz: 0.12, lh: 0.9, lp: 0, lr: 0, le: 0.6 },
  ], { out: 0.66 });
  const bless = k(620, [zero,
    { t: 0.12, e: 'out', hipY: -0.06, spRx: 0.14, hdRx: 0.18, rx: -0.2, ry: 0.0, rz: 0.4, rh: 0.1, rp: -0.8, rr: 0, ...hold },
    { t: C, e: 'back', hipY: 0.03, spRx: -0.12, chRx: -0.16, hdRx: -0.3, rx: -0.42, ry: 0.56, rz: 0.24, rh: -0.1, rp: -1.45, rr: 0, re: 0.6, lx: 0.36, ly: 0.46, lz: 0.32, lh: 0.3, lp: 0, lr: 0, le: 0.6 },
    { t: 0.66, hipY: 0.02, spRx: -0.1, chRx: -0.13, hdRx: -0.25, rx: -0.42, ry: 0.52, rz: 0.25, rh: -0.1, rp: -1.42, rr: 0, re: 0.6, lx: 0.36, ly: 0.42, lz: 0.32, lh: 0.3, lp: 0, lr: 0, le: 0.6 },
  ], { out: 0.68 });
  const dash = k(420, [zero, { t: 0.2, e: 'out', spRx: 0.4, hipY: -0.1, hdRx: -0.3, rx: -0.5, ry: -0.05, rz: -0.1, rh: -0.4, rp: 0.6, ...hold, lz: 0.2 }, { t: 0.6, spRx: 0.3, hipY: -0.06, hdRx: -0.25, rx: -0.5, ry: -0.05, rz: -0.08, rh: -0.4, rp: 0.6, ...hold, lz: 0.22 }]);
  // The wand stirs the air over the held thing, tighter and tighter.
  const channel = clip(1500, fitKeys(f, [
    { t: 0, hipY: -0.02, spRx: 0.03, chRx: 0, chRy: 0, hdRy: 0, hdRx: 0.05, hipZ: 0, fLz: 0.04, rx: -0.3, ry: 0.1, rz: 0.4, rh: 0.4, rp: -0.6, rr: 0, re: 0.4, ...hold },
    { t: 0.22, hipY: -0.04, spRx: 0, chRx: -0.02, chRy: -0.12, hdRy: 0.12, hdRx: 0.02, hipZ: -0.01, fLz: 0.07, rx: -0.36, ry: 0.3, rz: 0.34, rh: 0.6, rp: -0.9, rr: 0, re: 0.6, ...lifted, ly: 0.14 },
    { t: 0.48, hipY: -0.06, spRx: -0.05, chRx: -0.04, chRy: -0.24, hdRy: 0.26, hdRx: 0, hipZ: -0.03, fLz: 0.1, rx: -0.22, ry: 0.4, rz: 0.4, rh: 1.0, rp: -0.7, rr: 0, re: 0.7, ...lifted, ly: 0.2 },
    { t: 0.9, hipY: -0.09, spRx: -0.1, chRx: -0.06, chRy: -0.38, hdRy: 0.4, hdRx: 0, hipZ: -0.06, fLz: 0.12, rx: -0.42, ry: 0.48, rz: 0.14, rh: 0.2, rp: -1.5, rr: 0, re: 0.9, ...lifted, ly: 0.28 },
    { t: 1, e: 'in', hipY: -0.1, spRx: -0.06, chRx: -0.04, chRy: -0.3, hdRy: 0.32, hdRx: 0, hipZ: -0.02, fLz: 0.14, rx: -0.42, ry: 0.5, rz: 0.1, rh: 0.05, rp: -1.8, rr: 0, re: 0.9, ...lifted, ly: 0.3 },
  ]));
  const prayer = clip(1500, fitKeys(f, [
    { t: 0, hipY: -0.03, spRx: 0.1, chRx: 0, hdRx: 0.2, rx: -0.2, ry: 0.06, rz: 0.4, rh: 0.5, rp: -0.6, rr: 0, re: 0.3, ...hold }, { t: 0.4, hipY: -0.02, spRx: 0, chRx: -0.05, hdRx: 0.02, rx: -0.32, ry: 0.28, rz: 0.36, rh: 0.1, rp: -1.2, rr: 0, re: 0.5, ...lifted },
    { t: 1, hipY: 0.02, spRx: -0.1, chRx: -0.12, hdRx: -0.22, rx: -0.38, ry: 0.5, rz: 0.28, rh: -0.05, rp: -1.45, rr: 0, re: 0.6, ...lifted, ly: 0.4, lx: 0.32 },
  ]));
  return {
    relax: poseOf(fitPose(f, { hipX: 0.015, hipRy: -0.05, fRx: -0.02, fLx: 0.03, fLz: 0.04, fRh: -0.2, fLh: 0.2, hdRx: 0.03, rx: -0.38, ry: -0.24, rz: 0.12, rh: 0, rp: 0.55, rr: 0, re: 0.12, ...hold, lx: 0.3, ly: -0.02, lz: 0.36 })),
    ready: poseOf(fitPose(f, { hipY: -0.05, hipRy: -0.28, spRx: 0.06, chRy: 0.08, hdRy: 0.2, hdRx: -0.05, fRx: -0.05, fRz: -0.14, fRh: -0.45, fLx: 0.04, fLz: 0.14, rx: -0.36, ry: 0.08, rz: 0.36, rh: 0.12, rp: -0.75, rr: 0, re: 0.45, ...hold, ly: 0.1 })),
    run: fitPose(f, { rx: -0.42, ry: -0.06, rz: 0.12, rh: -0.1, rp: 0.0, rr: 0, re: 0.4, lx: 0.3, ly: 0.0, lz: 0.3, lh: 0.25, lp: 0, le: 0.35 }),
    gait: { stride: 0.98, lift: 0.9, bob: 0.055, lean: 0.24, twist: 0.32, sway: 0.9, swingR: 0.24, swingL: 0.05, swingUp: 0.4 },
    clips: { attack: [flick, backhand], cut: [flick], swing: [backhand], throw: [hurl], shoot: [flick], nova: [nova], slam: [nova], bless: [bless], shout: [bless], bash: [flick], dash: [dash], loot: [lootClip(f)] },
    casts: { channel, throw: channel, shoot: channel, bless: prayer, nova: prayer, shout: prayer, slam: prayer, swing: channel, cut: channel, dash: channel, bash: channel },
    death: deathClip(f, { dir: 'front', thick: 0.17, twist: -0.3 }), idle: { breath: 1.05, rate: 1.7, sway: 1 }, flinch: 1.1,
  };
}

/** Nothing in the hands but the hands. */
export function fistAnims(s: RigSpec): AnimSet {
  const { f, k } = maker(s), base = swordShieldAnims(s, 'free'), guardL = { lx: 0.2, ly: 0.16, lz: 0.34, lh: 0.2, lp: -0.9, lr: 0, le: 0.5 }, guardR = { rx: -0.22, ry: 0.14, rz: 0.28, rh: -0.2, rp: -0.9, rr: 0, re: 0.5 };
  const straight = k(360, [zero,
    { t: 0.12, e: 'out', chRy: -0.42, spRy: -0.14, hipRy: -0.12, hipZ: -0.05, hdRy: 0.5, rx: -0.38, ry: 0.06, rz: 0.0, rh: 0.1, rp: -0.1, rr: 0, re: 0.6, ...guardL },
    { t: C, e: 'in3', chRy: 0.36, spRy: 0.16, hipRy: 0.12, spRx: 0.18, hipZ: 0.18, hipY: -0.07, fRz: 0.24, hdRy: -0.4, rx: -0.04, ry: 0.22, rz: 0.62, rh: 0, rp: 0, rr: 0, re: 0.5, ...guardL, lz: 0.2, lx: 0.3 },
    { t: 0.5, e: 'out', chRy: 0.38, spRy: 0.17, hipRy: 0.12, spRx: 0.18, hipZ: 0.18, hipY: -0.07, fRz: 0.24, hdRy: -0.42, rx: -0.04, ry: 0.2, rz: 0.58, rh: 0, rp: 0.05, rr: 0, re: 0.5, ...guardL, lz: 0.2, lx: 0.3 },
  ]);
  const hook = k(360, [zero,
    { t: 0.12, e: 'out', chRy: 0.4, spRy: 0.14, hipZ: -0.04, hdRy: -0.45, lx: 0.56, ly: 0.1, lz: 0.08, lh: 0.2, lp: 0, lr: 0, le: 0.9, ...guardR },
    { t: C, e: 'in3', chRy: -0.34, spRy: -0.16, spRx: 0.14, hipZ: 0.16, hipY: -0.06, fLz: 0.24, hdRy: 0.4, lx: 0.0, ly: 0.24, lz: 0.54, lh: -1.2, lp: 0, lr: 0, le: 1, ...guardR },
    { t: 0.5, e: 'out', chRy: -0.44, spRy: -0.2, spRx: 0.14, hipZ: 0.16, hipY: -0.06, fLz: 0.24, hdRy: 0.5, lx: -0.16, ly: 0.2, lz: 0.46, lh: -1.5, lp: 0, lr: 0, le: 0.9, ...guardR },
  ]);
  return {
    ...base,
    relax: poseOf(fitPose(f, { hipRy: -0.04, fRx: -0.03, fLx: 0.04, fLz: 0.04, fRh: -0.22, fLh: 0.22, hdRx: 0.03, rx: -0.4, ry: -0.28, rz: 0.07, rh: -0.1, rp: 0.35, rr: 0, re: 0.1, lx: 0.4, ly: -0.28, lz: 0.05, lh: 0.1, lp: 0.35, lr: 0, le: 0.1 })),
    ready: poseOf(fitPose(f, { hipY: -0.1, hipRy: -0.4, spRx: 0.12, chRy: 0.14, chRx: 0.06, hdRy: 0.24, hdRx: -0.08, fRx: -0.06, fRz: -0.2, fRh: -0.6, fLx: 0.05, fLz: 0.18, ...guardR, ...guardL })),
    run: fitPose(f, { rx: -0.36, ry: -0.04, rz: 0.12, rh: 0, rp: -0.4, rr: 0, re: 0.4, lx: 0.36, ly: -0.04, lz: 0.12, lh: 0, lp: -0.4, le: 0.4 }),
    gait: { ...base.gait, swingR: 0.3, swingL: 0.3, swingUp: 0.5 },
    clips: { ...base.clips, attack: [straight, hook], cut: [hook], swing: [hook], bash: [straight], slam: [hook], throw: [straight], shoot: [straight], dash: [straight] },
    casts: warriorCasts(s, false),
  };
}
