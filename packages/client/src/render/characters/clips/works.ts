import { GATHER_BEATS, WORK_BEATS } from '@frontier/shared/crafts';
import { clip, type Clip, type Key } from '../clip.ts';
import type { PoseSpec } from '../channels.ts';
import { fitFor, fitKeys } from '../fit.ts';
import type { RigSpec } from '../rig.ts';

/**
 * Work with the hands: breaking rock, cutting wood, pulling nettles, taking a hide, forging, sewing. Three beats each, at the shares
 * of the work at which it is seen and heard to land (shared/crafts/nodes.ts). A cast's progress drives them, so they end when it ends.
 */
export type WorkKind = 'mine' | 'hew' | 'reap' | 'flay' | 'forge' | 'stitch';
export const WORK_KINDS: readonly WorkKind[] = ['mine', 'hew', 'reap', 'flay', 'forge', 'stitch'];
interface Beat { /** Drawn back, just before. */ up: PoseSpec; /** It lands. */ down: PoseSpec; /** What the blow leaves. */ after?: PoseSpec }

/** Up and down three times; each a little deeper than the one before. */
function threefold(base: PoseSpec, beats: readonly number[], b: Beat, more = 0.14): Key[] {
  const names = new Set([...Object.keys(base), ...Object.keys(b.up), ...Object.keys(b.down), ...Object.keys(b.after ?? {})]) as Set<keyof PoseSpec>, full = (p: PoseSpec, k = 1): PoseSpec => Object.fromEntries([...names].map((c) => { const z = base[c] ?? 0; return [c, z + ((p[c] ?? z) - z) * k]; }));
  const keys: Key[] = [{ t: 0, ...full(base) }];
  beats.forEach((t, i) => {
    const before = i === 0 ? 0 : beats[i - 1]!, k = 1 + more * i, wind = t - before;
    keys.push({ t: t - Math.min(0.07, wind * 0.3), e: 'out', ...full(b.up, k) }, { t, e: 'in3', ...full(b.down, k) }, { t: Math.min(0.995, t + 0.05), e: 'out', ...full(b.after ?? b.down, k * (b.after ? 1 : 0.9)) });
  });
  return keys;
}
const stoop: PoseSpec = { hipY: -0.16, hipZ: -0.05, spRx: 0.3, chRx: 0.12, hdRx: -0.16, fRz: -0.12, fLz: 0.2, fRx: -0.07, fLx: 0.07 };
const kneel: PoseSpec = { hipY: -0.44, hipZ: -0.08, spRx: 0.42, chRx: 0.18, hdRx: -0.24, fRz: -0.3, fLz: 0.24, fRx: -0.06, fLx: 0.06 };

function make(s: RigSpec): Readonly<Record<WorkKind, Clip>> {
  const f = fitFor(s), k = (keys: Key[]): Clip => clip(1700, fitKeys(f, keys), { out: 1 });
  return {
    // Over the shoulder, with all of the back in it.
    mine: k(threefold({ ...stoop, rx: -0.14, ry: 0.04, rz: 0.44, rh: 0.1, rp: 0, rr: 0, re: 0.4, two: 1, twoAt: 0.3, lx: 0.1, ly: 0, lz: 0.4, lh: 0, lp: 0, lr: 0, le: 0.4 }, GATHER_BEATS,
      { up: { hipY: -0.03, spRx: -0.16, chRx: -0.12, chRy: -0.34, hdRx: 0.02, rx: -0.3, ry: 0.62, rz: -0.02, rp: -2.0, hipZ: -0.1 }, down: { hipY: -0.27, hipZ: 0.05, spRx: 0.44, chRx: 0.24, chRy: 0.2, hdRx: -0.24, rx: -0.02, ry: -0.12, rz: 0.56, rp: 0.32 }, after: { hipY: -0.24, spRx: 0.4, chRx: 0.2, chRy: 0.16, rx: -0.04, ry: -0.06, rz: 0.52, rp: 0.12 } })),
    // From the side, so that the chips fly.
    hew: k(threefold({ ...stoop, rx: -0.2, ry: 0.0, rz: 0.42, rh: 0.2, rp: 0.1, rr: 0.4, re: 0.4, two: 1, twoAt: 0.28, lx: 0.1, ly: 0, lz: 0.4, lh: 0, lp: 0, lr: 0, le: 0.4 }, GATHER_BEATS,
      { up: { hipY: -0.05, spRx: -0.04, spRy: -0.2, chRy: -0.5, hdRy: 0.4, rx: -0.46, ry: 0.5, rz: 0.02, rh: -0.7, rp: -1.6 }, down: { hipY: -0.26, spRx: 0.46, chRx: 0.18, spRy: 0.12, chRy: 0.34, rx: 0.04, ry: -0.22, rz: 0.54, rh: 0.35, rp: 0.5 }, after: { hipY: -0.24, spRx: 0.42, chRy: 0.28, rx: 0.02, ry: -0.18, rz: 0.52, rh: 0.3, rp: 0.42 } })),
    // The left hand holds the bunch, the right one draws the hook towards one.
    reap: k(threefold({ ...kneel, hipY: -0.36, rx: -0.2, ry: -0.24, rz: 0.46, rh: 0.6, rp: 0.3, rr: 0, re: 0.3, lx: 0.16, ly: -0.2, lz: 0.5, lh: -0.5, lp: 0.2, lr: 0, le: 0.3 }, GATHER_BEATS,
      { up: { chRy: 0.12, rx: 0.02, ry: -0.3, rz: 0.62, rh: 0.9, lx: 0.14, ly: -0.18, lz: 0.56 }, down: { chRy: -0.36, spRx: 0.34, rx: -0.42, ry: -0.26, rz: 0.24, rh: 0.1, lx: 0.1, ly: 0.06, lz: 0.42, hdRy: 0.1 }, after: { chRy: -0.3, rx: -0.36, rz: 0.28, lx: 0.24, ly: 0.02, lz: 0.3 } })),
    // On one knee; short strokes, and the last one lifts it off.
    flay: k(threefold({ ...kneel, rx: -0.12, ry: -0.36, rz: 0.46, rh: 0.4, rp: 0.5, rr: 0, re: 0.25, lx: 0.14, ly: -0.36, lz: 0.44, lh: -0.4, lp: 0.4, lr: 0, le: 0.3 }, GATHER_BEATS,
      { up: { rx: -0.02, rz: 0.56, rh: 0.7, chRy: 0.1 }, down: { rx: -0.28, ry: -0.34, rz: 0.34, rh: 0.1, chRy: -0.18, lx: 0.18, ly: -0.22, lz: 0.4, spRx: 0.36 }, after: { rx: -0.26, rz: 0.36, lx: 0.2, ly: -0.16, lz: 0.36 } }, 0.3)),
    // Not strength but aim: up to the ear, down on the same spot.
    forge: k(threefold({ hipY: -0.08, spRx: 0.18, chRx: 0.08, hdRx: 0.02, fRz: -0.1, fLz: 0.12, fRx: -0.06, fLx: 0.06, rx: -0.2, ry: 0.04, rz: 0.44, rh: 0.12, rp: 0, rr: 0, re: 0.45, lx: 0.16, ly: -0.1, lz: 0.46, lh: -0.5, lp: 0, lr: 0, le: 0.3 }, WORK_BEATS,
      { up: { spRx: -0.04, chRx: -0.1, chRy: -0.24, rx: -0.32, ry: 0.58, rz: 0.06, rp: -1.75, hdRx: 0.12 }, down: { hipY: -0.13, spRx: 0.28, chRx: 0.12, chRy: 0.1, rx: -0.1, ry: -0.05, rz: 0.52, rp: 0.22 }, after: { spRx: 0.22, chRy: 0.04, rx: -0.13, ry: 0.06, rz: 0.5, rp: -0.1 } }, 0.1)),
    // The awl goes in, both hands draw the thread apart.
    stitch: k(threefold({ hipY: -0.1, spRx: 0.32, chRx: 0.16, hdRx: 0.1, fRz: -0.06, fLz: 0.1, rx: -0.1, ry: -0.06, rz: 0.42, rh: 0.5, rp: 0.6, rr: 0, re: 0.4, lx: 0.12, ly: -0.1, lz: 0.42, lh: -0.5, lp: 0, lr: 0, le: 0.4 }, WORK_BEATS,
      { up: { rx: -0.08, ry: 0.12, rz: 0.4, rp: 0.2, chRx: 0.1 }, down: { rx: -0.05, ry: -0.13, rz: 0.46, rp: 0.9, chRx: 0.22 }, after: { rx: -0.46, ry: 0.1, rz: 0.3, rp: 0.1, lx: 0.4, ly: 0.02, lz: 0.34, chRx: 0.06, spRx: 0.24 } })),
  };
}
const made = new WeakMap<RigSpec, Readonly<Record<WorkKind, Clip>>>();
/** One set per skeleton; only two-legged bodies have hands for it. */
export function workClip(s: RigSpec, kind: string): Clip | null {
  if (s.plan || !(WORK_KINDS as readonly string[]).includes(kind)) return null;
  let set = made.get(s);
  if (!set) made.set(s, set = make(s));
  return set[kind as WorkKind];
}
