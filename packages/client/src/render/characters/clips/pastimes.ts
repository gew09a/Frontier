import type { Doing } from '@frontier/shared';
import { clip, type Clip, type Key } from '../clip.ts';
import type { Channel, PoseSpec } from '../channels.ts';
import { fitFor, fitKeys } from '../fit.ts';
import type { RigSpec } from '../rig.ts';
import { legTop } from '../plans.ts';
import { maker, type BeastFit } from './fourlegs.ts';
import { strangerPastimes } from './pastimesMore.ts';

/**
 * What bodies do while nobody disturbs them, by their build: four legs, eight legs, two. Each clip is a loop:
 * it ends where it begins, and the animator blends into and out of it. Seen from thirty metres it has to be
 * plain what is going on, so the shapes are large: nose on the ground, belly on the ground, an arm in the air.
 */
type Set = Partial<Record<Doing, Clip>>;

/** `base` is the pose it keeps; the beats add to it, each naming only what it changes. */
function round(base: PoseSpec, beats: readonly (PoseSpec & { t: number; e?: Key['e'] })[]): Key[] {
  const named = new Set<string>(Object.keys(base)); for (const b of beats) for (const c in b) if (c !== 't' && c !== 'e') named.add(c);
  const rest = Object.fromEntries([...named].map((c) => [c, base[c as Channel] ?? 0])) as PoseSpec;
  return [{ t: 0, ...rest }, ...beats.map((b) => ({ ...b })), { t: 1, ...rest }];
}
const LOOP = { out: 1 } as const;
/** The loud moments of a loop, as shares of it: what is heard of it is heard then (audio/doings.ts). */
export const BEATS: Readonly<Partial<Record<Doing, readonly number[]>>> = { hammer: [0.58], chop: [0.56], sweep: [0.3, 0.8], drill: [0.19, 0.51], dig: [0.3], howl: [0.12], feed: [0.4], fish: [0.54], squabble: [0.24], play: [0.24] };

// ── Four legs ──
function fourLegs(s: RigSpec): Set {
  if (s.plan?.k !== 'beast') return {};
  const { hind, fore } = s.plan, long = (legTop(hind) + legTop(fore)) / 2, f: BeastFit = { k: long / 0.8, crouch: 0.13, thick: 0.17, tall: 0.72 }, k = (dur: number, base: PoseSpec, beats: Parameters<typeof round>[1]): Clip => maker(f)(dur, round(base, beats), LOOP);
  const nose: PoseSpec = { hipRx: 0.07, spRx: 0.1, chRx: 0.98, hdRx: -0.24 }, down: PoseSpec = { hipY: -0.47, hipZ: 0.02, hipRx: 0.02, spRx: 0.02, chRx: 0.34, hdRx: 0.12, hdRz: 0.12, rz: 0.3, lz: 0.24, fRz: 0.2, fLz: 0.24, fRx: -0.06, fLx: 0.06 };
  return {
    // Two tugs, a step of the front leg, chewing with the head half up.
    graze: k(5200, nose, [{ t: 0.08, hdRx: -0.4, jaw: 0.25 }, { t: 0.13, hdRx: -0.16, jaw: 0, chRx: 0.86, e: 'in' }, { t: 0.2, hdRx: -0.4, chRx: 1, jaw: 0.25 }, { t: 0.25, hdRx: -0.16, chRx: 0.86, chRy: 0.12, jaw: 0, e: 'in' },
      { t: 0.36, chRx: 0.98, chRy: 0.24, hdRx: -0.26 }, { t: 0.5, chRx: 0.5, chRy: 0.1, hdRx: -0.1, jaw: 0 }, { t: 0.55, jaw: 0.16 }, { t: 0.6, jaw: 0 }, { t: 0.65, jaw: 0.16, chRy: -0.1 }, { t: 0.7, jaw: 0 }, { t: 0.75, jaw: 0.14 }, { t: 0.8, jaw: 0, chRx: 0.55, chRy: -0.12 }]),
    drink: k(2400, { ...nose, chRx: 1.12, hdRx: -0.3, hipY: -0.04, fRz: -0.05 }, [0.1, 0.22, 0.34, 0.46, 0.58].flatMap((t) => [{ t, jaw: 0.22, hdRx: -0.24 }, { t: t + 0.06, jaw: 0, hdRx: -0.32 }])),
    // Hind legs braced, front ones flinging dirt.
    dig: k(1100, { hipRx: 0.12, hipY: -0.05, spRx: 0.1, chRx: 0.74, hdRx: -0.1, fRx: -0.05, fLx: 0.05 }, [
      { t: 0.12, ry: 0.13, rz: 0.2, rp: -0.5, lz: -0.2, chRy: 0.08 }, { t: 0.3, ry: 0, rz: 0.22, rp: 0, lz: -0.26 }, { t: 0.5, rz: -0.26, ly: 0.02, lz: -0.1, chRy: 0, hdRx: 0.04 }, { t: 0.62, ly: 0.13, lz: 0.2, lp: -0.5, chRy: -0.08 }, { t: 0.8, ly: 0, lz: 0.22, lp: 0, rz: -0.2, hdRx: -0.16 }]),
    // Down on its belly with the chin on its paws; the flanks go up and down.
    sleep: k(4600, down, [{ t: 0.45, hipY: -0.445, spRx: -0.03, chRx: 0.37 }, { t: 0.62, hipY: -0.445, spRx: -0.03 }]),
    howl: k(5300, { hipRx: 0, chRx: 0.1 }, [{ t: 0.07, chRx: 0.34, hdRx: 0.2, spRx: 0.05, hipY: -0.05 }, { t: 0.17, e: 'out', hipRx: -0.1, hipZ: -0.06, hipY: -0.04, spRx: -0.12, chRx: -0.62, hdRx: -0.5, jaw: 0.6 }, { t: 0.3, chRx: -0.72, hdRx: -0.55, jaw: 0.7 }, { t: 0.48, hipRx: -0.1, hipZ: -0.06, hipY: -0.04, spRx: -0.12, chRx: -0.68, hdRx: -0.52, jaw: 0.55 }, { t: 0.58, hipRx: 0, hipZ: 0, hipY: 0, spRx: 0, chRx: 0.05, hdRx: 0, jaw: 0 }, { t: 0.74, chRy: 0.35, hdRy: 0.2 }, { t: 0.88, chRy: -0.2, hdRy: -0.1 }]),
    // Teeth in, and tear.
    feed: k(1900, { ...nose, chRx: 1.02, hipY: -0.09, hdRx: -0.14, fRz: -0.1, fLz: -0.04 }, [{ t: 0.12, jaw: 0.7, hdRx: -0.3 }, { t: 0.2, jaw: 0, e: 'in' }, { t: 0.32, hipZ: -0.12, hdRz: 0.5, chRx: 0.86 }, { t: 0.42, hdRz: -0.5 }, { t: 0.52, hdRz: 0.45, hipZ: -0.14 }, { t: 0.66, hdRz: 0, hipZ: 0, chRx: 0.7, jaw: 0.3 }, { t: 0.74, jaw: 0 }, { t: 0.82, jaw: 0.25 }]),
    // Head high: somebody has to keep watch.
    watch: k(5600, { chRx: -0.24, hdRx: 0.16, hipRx: -0.03 }, [{ t: 0.15, chRy: 0.55, hdRy: 0.28 }, { t: 0.38, chRy: 0.6, hdRy: 0.3, hdRz: 0.16 }, { t: 0.52, chRy: -0.5, hdRy: -0.3, hdRz: 0 }, { t: 0.82, chRy: -0.55, hdRy: -0.26, hdRz: -0.14 }]),
  };
}

// ── Eight legs ──
const eightLegs: Set = {
  // Front feet knead, the abdomen paints: a thread more.
  weave: clip(2200, round({ spRx: 0.24, hipY: 0.03 }, [{ t: 0.15, ry: 0.2, rz: 0.1, ly: 0, spRy: 0.3, spRx: 0.44 }, { t: 0.35, ry: 0, rz: 0, ly: 0.2, lz: 0.1, spRx: 0.16 }, { t: 0.55, ry: 0.2, rz: 0.1, ly: 0, lz: 0, spRy: -0.3, spRx: 0.46 }, { t: 0.78, ry: 0, rz: 0, ly: 0.18, lz: 0.08, spRx: 0.18 }]), LOOP),
  sleep: clip(5200, round({ hipY: -0.17, limp: 0.24, spRx: -0.08, hdRx: 0.12 }, [{ t: 0.5, spRx: -0.03, hipY: -0.16 }]), LOOP),
};

// ── Two legs ──
function twoLegs(s: RigSpec): Set {
  const f = fitFor(s), k = (dur: number, base: PoseSpec, beats: Parameters<typeof round>[1]): Clip => clip(dur, fitKeys(f, round(base, beats)), LOOP);
  // Seat on the ground, knees up, the thing one carries across the lap.
  const seat: PoseSpec = { hipY: -0.6, hipZ: -0.12, hipRx: -0.1, spRx: 0.26, chRx: 0.12, hdRx: -0.14, fRz: 0.34, fLz: 0.38, fRx: -0.07, fLx: 0.08, rx: -0.3, ry: -0.18, rz: 0.4, rh: 1.25, rp: 0, rr: 0, re: 0.25, lx: 0.3, ly: -0.16, lz: 0.4, lh: -0.5, lp: 0, lr: 0, le: 0.25 };
  const guard: PoseSpec = { hipY: -0.09, fRz: -0.16, fLz: 0.18, fRx: -0.05, fLx: 0.05, spRx: 0.08, chRy: -0.25, hdRy: 0.2 };
  const stoop: PoseSpec = { hipY: -0.2, hipZ: -0.05, spRx: 0.36, chRx: 0.14, hdRx: -0.2, fRz: -0.06, fLz: 0.14, fRx: -0.06, fLx: 0.06 };
  return {
    sit: k(9000, seat, [{ t: 0.12, spRx: 0.3, hdRx: 0.02 }, { t: 0.3, hdRy: 0.4, hdRx: -0.1 }, { t: 0.42, hdRy: 0.42, spRx: 0.24 }, { t: 0.55, hdRy: 0, lx: 0.12, ly: 0.02, lz: 0.5 }, { t: 0.63, lx: 0.08, ly: 0.32, lz: 0.3, hdRx: -0.22 }, { t: 0.72, lx: 0.3, ly: -0.16, lz: 0.4, hdRx: 0 }, { t: 0.86, hdRy: -0.4 }]),
    // On a stool, whatever he works with upright beside him, as nobody leaves a good fork outside; the other hand on the table: a word, a look round, and now and then the mug.
    seated: k(11000, { hipY: -0.36, hipZ: -0.04, hipRx: 0.02, spRx: 0.16, chRx: 0.08, hdRx: -0.08, fRz: 0.34, fLz: 0.4, fRx: -0.05, fLx: 0.06, rx: -0.3, ry: -0.04, rz: 0.26, rh: 0, rp: -1.5, rr: 0, re: 0.5, lx: 0.2, ly: -0.1, lz: 0.44, lh: -0.6, lp: 0, lr: 0, le: 0.35 }, [{ t: 0.1, hdRy: 0.35, chRy: 0.12 }, { t: 0.22, hdRy: 0.38, hdRx: 0.02, lx: 0.3, ly: 0.04, lz: 0.42 }, { t: 0.32, hdRy: 0, chRy: 0, lx: 0.2, ly: -0.1 }, { t: 0.42, lx: 0.05, ly: 0.38, lz: 0.26, spRx: 0.06, hdRx: -0.28 }, { t: 0.5, lx: 0.05, ly: 0.4, lz: 0.25, hdRx: -0.32 }, { t: 0.58, lx: 0.2, ly: -0.1, lz: 0.44, spRx: 0.16, hdRx: -0.08 }, { t: 0.72, hdRy: -0.4, chRy: -0.1, hdRz: 0.08 }, { t: 0.86, hdRx: 0.16, hdRy: 0, chRy: 0, hdRz: 0, spRx: 0.24 }]),
    // Down on the heels with both hands held out, rubbed now and then.
    warm: k(4200, { ...stoop, hipY: -0.42, hipZ: -0.16, spRx: 0.3, fLz: 0.2, rx: -0.12, ry: 0.0, rz: 0.52, rh: 0.4, rp: -0.9, rr: 0, re: 0.3, lx: 0.14, ly: 0.02, lz: 0.54, lh: -0.3, lp: -0.5, lr: 0, le: 0.3 }, [{ t: 0.3, ly: 0.06, lz: 0.5 }, { t: 0.5, lx: 0.02, ly: 0.02, lz: 0.42 }, { t: 0.56, lz: 0.48, hdRy: 0.2 }, { t: 0.62, lz: 0.42 }, { t: 0.68, lz: 0.48 }, { t: 0.74, lz: 0.42 }, { t: 0.84, lx: 0.14, lz: 0.54, hdRy: 0 }]),
    // Up over the head, and down into the wood.
    chop: k(1700, { ...stoop, hipY: -0.1, spRx: 0.12, rx: -0.12, ry: 0.0, rz: 0.46, rh: 0.1, rp: 0.3, rr: 0, re: 0.4, lx: 0.12, ly: -0.04, lz: 0.44, lh: -0.2, lp: 0, lr: 0, le: 0.4 }, [
      { t: 0.32, e: 'out', hipY: -0.02, spRx: -0.2, chRx: -0.1, hdRx: 0, rx: -0.14, ry: 0.66, rz: 0.06, rp: -1.9, lx: 0.1, ly: 0.58, lz: 0.1 }, { t: 0.44, ry: 0.7, rp: -2.1 },
      { t: 0.56, e: 'in3', hipY: -0.24, spRx: 0.5, chRx: 0.2, hdRx: -0.2, rx: -0.08, ry: -0.24, rz: 0.52, rp: 0.55, lx: 0.1, ly: -0.24, lz: 0.5 }, { t: 0.74, hipY: -0.22, spRx: 0.46, ry: -0.22, rp: 0.5, lx: 0.1, ly: -0.22, lz: 0.5 }]),
    // Thrust, back, thrust, back, and a breath.
    drill: k(3000, { ...guard, rx: -0.36, ry: 0.08, rz: 0.16, rh: 0.1, rp: -0.1, rr: 0, re: 0.6, lx: 0.26, ly: 0.12, lz: 0.4, lh: -0.2, lp: 0, lr: 0, le: 0.4 }, [0.1, 0.42].flatMap((t) => [
      { t, e: 'out' as const, chRy: -0.4, hipZ: -0.06, rz: 0.02 }, { t: t + 0.09, e: 'in3' as const, chRy: 0.34, hipZ: 0.2, hipY: -0.16, fLz: 0.36, spRx: 0.2, rx: -0.12, ry: 0.2, rz: 0.66 }, { t: t + 0.16, chRy: 0.3, hipZ: 0.18, rz: 0.62 }, { t: t + 0.28, chRy: -0.25, hipZ: 0, hipY: -0.09, fLz: 0.18, spRx: 0.08, rx: -0.36, ry: 0.08, rz: 0.16 }])),
    // Bent over the water without a move, then the stab, then a look at what is on the point.
    fish: k(7200, { ...stoop, rx: -0.2, ry: 0.34, rz: 0.34, rh: 0, rp: 1.0, rr: 0, re: 0.7, lx: 0.24, ly: -0.1, lz: 0.3, lh: -0.4, lp: 0, lr: 0, le: 0.3 }, [{ t: 0.3, hdRy: 0.2, spRx: 0.4 }, { t: 0.5, hdRy: -0.12, ry: 0.42 }, { t: 0.54, e: 'in3', ry: -0.12, rz: 0.5, spRx: 0.66, hipY: -0.28, rp: 1.1 }, { t: 0.62, ry: -0.12, rz: 0.5, spRx: 0.66, hipY: -0.28 }, { t: 0.74, e: 'out', ry: 0.24, rz: 0.42, rp: -0.6, spRx: 0.06, hipY: -0.06, hdRx: -0.1 }, { t: 0.86, ry: 0.26, rp: -0.62, spRx: 0.05, hdRz: 0.2 }]),
    // Nose to nose: a shove, a finger, a hop on the spot.
    squabble: k(2100, { hipY: -0.08, spRx: 0.16, hdRx: -0.16, rx: -0.42, ry: -0.06, rz: 0.2, re: 0.7, lx: 0.4, ly: 0.0, lz: 0.24, le: 0.7 }, [{ t: 0.12, e: 'out', rootY: 0.12, spRx: -0.06, ly: 0.4, lz: 0.36 }, { t: 0.24, e: 'in', rootY: 0, hipY: -0.16, ly: 0.18, lz: 0.6, hipZ: 0.14 }, { t: 0.36, ly: 0.36, lz: 0.4, hipZ: 0 }, { t: 0.46, e: 'in', ly: 0.14, lz: 0.62, hipZ: 0.16, chRy: -0.3, jaw: 0.6 }, { t: 0.62, chRy: 0.3, hdRy: -0.4, lz: 0.24, ly: 0, hipZ: 0, jaw: 0 }, { t: 0.72, rootY: 0.16, ry: 0.4 }, { t: 0.82, rootY: 0, ry: -0.06, hipY: -0.18, hdRy: 0 }]),
    talk: k(5200, { hipX: 0.02 }, [{ t: 0.1, lx: 0.24, ly: 0.12, lz: 0.42, lh: 0.5, le: 0.4, hdRx: -0.06 }, { t: 0.2, lx: 0.4, ly: 0.16, lz: 0.4, chRy: 0.16 }, { t: 0.32, lx: 0.2, ly: 0.06, lz: 0.44, chRy: 0 }, { t: 0.42, lx: 0.36, ly: 0.2, lz: 0.36, hdRz: 0.16 }, { t: 0.56, hdRz: 0, hdRx: 0.14 }, { t: 0.62, hdRx: -0.06 }, { t: 0.68, hdRx: 0.14 }, { t: 0.8, hdRy: 0.3, chRy: -0.12 }].map((b) => ('lx' in b ? { lp: 0, lr: 0, ...b } : b))),
    // Nothing holds them upright but habit.
    sway: k(4800, { spRx: 0.24, hdRx: 0.42, hdRz: 0.2 }, [{ t: 0.25, hipX: 0.06, spRz: 0.12, hdRz: 0.36 }, { t: 0.5, hipX: 0, spRx: 0.3 }, { t: 0.7, hipX: -0.07, spRz: -0.13, hdRz: -0.2 }, { t: 0.82, hdRx: -0.1, hdRz: 0 }, { t: 0.88, hdRx: 0.4 }]),
    watch: k(6000, { hdRx: -0.04 }, [{ t: 0.16, chRy: 0.3, hdRy: 0.5 }, { t: 0.4, chRy: 0.32, hdRy: 0.54 }, { t: 0.56, chRy: -0.3, hdRy: -0.5 }, { t: 0.84, chRy: -0.3, hdRy: -0.5 }]),
    // Six feet of earth on top. Coming out is the blend back.
    buried: k(4000, { rootY: -2.7, hipY: -0.3, spRx: 0.5, hdRx: 0.4 }, []),
    // At war with something nobody else can see: a cut, a cut, a jump.
    play: k(1500, { ...guard, rx: -0.3, ry: 0.1, rz: 0.3, rh: 0.1, rp: -0.4, rr: 0, re: 0.6, lx: 0.28, ly: 0.1, lz: 0.34, lh: -0.2, lp: 0, lr: 0, le: 0.4 }, [{ t: 0.14, e: 'out', ry: 0.5, rp: -1.6, chRy: -0.4 }, { t: 0.26, e: 'in3', ry: -0.1, rz: 0.56, rp: 0.5, chRy: 0.45 }, { t: 0.42, e: 'out', rx: 0.1, ry: 0.4, rp: -1.2, chRy: 0.5 }, { t: 0.54, e: 'in3', rx: -0.42, ry: 0, rz: 0.5, rp: 0.4, chRy: -0.35 }, { t: 0.66, hipY: -0.2, rootY: 0 }, { t: 0.78, e: 'out', rootY: 0.24, hipY: 0, ry: 0.5, ly: 0.4 }, { t: 0.92, e: 'in', rootY: 0, hipY: -0.16 }]),
    sweep: k(1800, { ...stoop, hipY: -0.05, spRx: 0.24, rx: -0.2, ry: 0.06, rz: 0.36, rh: 0.5, rp: 0.9, rr: 0, re: 0.4, lx: 0.12, ly: -0.12, lz: 0.42, lh: -0.4, lp: 0, lr: 0, le: 0.3 }, [{ t: 0.35, e: 'in', chRy: 0.4, rh: 0.9, rx: -0.06, lx: 0.26 }, { t: 0.5, chRy: 0.42 }, { t: 0.85, chRy: -0.25, rh: 0.2, rx: -0.3, lx: 0.06 }]),
// One end of a long saw: pull, and let the other one pull.
    saw: k(1500, { ...stoop, hipY: -0.13, spRx: 0.3, fRz: -0.2, fLz: 0.24, rx: -0.14, ry: -0.08, rz: 0.5, rh: 0.1, rp: -0.4, rr: 0, re: 0.4, lx: 0.12, ly: -0.06, lz: 0.5, lh: -0.1, lp: -0.4, lr: 0, le: 0.4 }, [
      { t: 0.45, e: 'io', hipZ: -0.2, spRx: 0.1, chRx: 0.02, hdRx: -0.06, rz: 0.24, lz: 0.24, ry: -0.02, ly: 0.0 }, { t: 0.55, hipZ: -0.2, spRx: 0.1, rz: 0.24, lz: 0.24, ry: -0.02, ly: 0.0 }]),
    // On a rope, leaning back, one hand over the other.
    haul: k(2400, { hipY: -0.15, hipZ: -0.2, spRx: -0.12, chRx: -0.04, hdRx: 0.04, fRz: 0.34, fLz: -0.08, fRx: -0.06, fLx: 0.08, rx: -0.08, ry: -0.04, rz: 0.56, rh: 0.1, rp: -0.6, rr: 0, re: 0.3, lx: 0.06, ly: -0.1, lz: 0.3, lh: -0.1, lp: -0.6, lr: 0, le: 0.4 }, [
      { t: 0.24, e: 'io', rz: 0.24, ry: -0.1, lz: 0.58, ly: 0.0, hipZ: -0.28, spRx: -0.2, chRy: 0.12 }, { t: 0.5, rz: 0.58, ry: 0.0, lz: 0.26, ly: -0.1, hipZ: -0.18, spRx: -0.1, chRy: -0.12 }, { t: 0.74, rz: 0.24, ry: -0.1, lz: 0.58, ly: 0.0, hipZ: -0.28, spRx: -0.2, chRy: 0.1 }]),
    // Over here: the arm up, and down again towards where they are to go.
    beckon: k(2600, { spRx: 0.04, hdRx: -0.04, lx: 0.3, ly: -0.2, lz: 0.2, lh: 0, lp: 0, lr: 0, le: 0.3 }, [{ t: 0.14, e: 'out', lx: 0.34, ly: 0.62, lz: 0.16, chRy: 0.12, le: 0.5 }, { t: 0.26, lx: 0.1, ly: 0.58, lz: 0.36, chRy: 0 }, { t: 0.38, lx: 0.36, ly: 0.62, lz: 0.14, chRy: 0.12 }, { t: 0.5, lx: 0.1, ly: 0.56, lz: 0.38 }, { t: 0.68, e: 'out', lx: 0.56, ly: 0.12, lz: 0.4, chRy: 0.34, hdRy: 0.24 }, { t: 0.84, lx: 0.54, ly: 0.08, lz: 0.36, chRy: 0.3 }]),
        hammer: k(1100, { spRx: 0.16, hdRx: 0.08, rx: -0.22, ry: 0.0, rz: 0.44, rh: 0.15, rp: 0.1, rr: 0, re: 0.4, lx: 0.16, ly: -0.12, lz: 0.44, lh: -0.5, lp: 0, lr: 0, le: 0.3 }, [{ t: 0.4, e: 'out', spRx: 0.02, chRx: -0.05, ry: 0.42, rz: 0.24, rp: -1.3 }, { t: 0.58, e: 'in3', spRx: 0.24, ry: -0.08, rz: 0.48, rp: 0.18 }, { t: 0.68, ry: 0.02, rp: 0 }]),
  };
}

const made = new WeakMap<RigSpec, Set>();
/** One set per skeleton, made when somebody first has nothing to do. */
export function pastimeClips(s: RigSpec): Set {
  let set = made.get(s);
  if (!set) made.set(s, set = strangerPastimes(s) ?? (s.plan?.k === 'beast' ? fourLegs(s) : s.plan?.k === 'crawler' ? eightLegs : twoLegs(s)));
  return set;
}

