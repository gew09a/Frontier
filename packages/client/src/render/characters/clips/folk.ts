import type { AnimSet } from '../animator.ts';
import { poseOf, type PoseSpec } from '../channels.ts';
import { fitFor, fitPose } from '../fit.ts';
import { clip } from '../clip.ts';
import type { RigSpec } from '../rig.ts';
import { staffAnims } from './staff.ts';

/** Townsfolk borrow the staff set (tool in the right hand) with their own posture on top. */
export function folkAnims(s: RigSpec, relax: PoseSpec, ready: PoseSpec = {}, gait: Partial<AnimSet['gait']> = {}): AnimSet {
  const f = fitFor(s), base = staffAnims(s);
  const over = (p: Float32Array, o: PoseSpec) => { const q = p.slice(), k = fitPose(f, o), v = poseOf(k), mask = poseOf(Object.fromEntries(Object.keys(k).map((c) => [c, 1]))); for (let i = 0; i < q.length; i++) if (mask[i]) q[i] = v[i]!; return q; };
  return { ...base, relax: over(base.relax, relax), ready: over(base.ready, { ...relax, ...ready }), gait: { ...base.gait, ...gait }, run: { ...base.run, ...(relax.spRx ? { spRx: 0 } : {}) } };
}

/** Things that only stand there. */
export function stillAnims(s: RigSpec, deathMs = 900): AnimSet {
  const base = staffAnims(s);
  return { ...base, relax: poseOf({ rx: -0.4, ry: -0.2, lx: 0.4, ly: -0.2 }), ready: poseOf({ rx: -0.4, ry: -0.2, lx: 0.4, ly: -0.2 }), idle: { breath: 0, rate: 1, sway: 0 }, flinch: 0.15, clips: {}, casts: {},
    // Nothing to act out with a body: what breaks is told by 'topple', 'fire' and 'smoke' bones.
    death: clip(deathMs, []) };
}
