import * as THREE from 'three';
import { createAnimator, type AnimSet, type Animator } from '../characters/animator.ts';
import { B, createRig, instantiateRig, type Joint } from '../characters/rig.ts';
import type { ModelRig } from './bones.ts';
import { newStance, type Motion, type Stance } from './motion.ts';

/**
 * Our own people know far more than a first delivery does: how to walk, jump, swim, ride, sit by a fire, cast. Until there are clips for it a
 * modelled man does it their way: one of ours, with limbs as long as his and nothing on him to be seen, does it first, and every joint of his is
 * then turned as that one is. Only that ours stand with their arms hanging and he with his spread: the difference is known, and taken out.
 */
export interface Borrowed {
  readonly anim: Animator; on: boolean;
  read(out: Stance): void;
  /** Jumps and squats move the whole body, `k` of the way. */
  root(to: Joint, k: number): void;
}
/** Joint, the one that stands over it in our skeleton, and where its limb ends: that end hangs straight down with ours. */
const LIMBS: readonly (readonly [number, number | null])[] = [[B.hips, null], [B.spine, null], [B.chest, null], [B.head, null], [B.padR, B.foreR], [B.armR, B.foreR], [B.foreR, B.handR], [B.handR, null], [B.padL, B.foreL], [B.armL, B.foreL], [B.foreL, B.handL], [B.handL, null], [B.legR, B.shinR], [B.shinR, B.footR], [B.footR, null], [B.legL, B.shinL], [B.shinL, B.footL], [B.footL, null]];
const DOWN = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);

export function createBorrowed(to: ModelRig, idle: Motion, set: AnimSet, scale: number, seed: number): Borrowed {
  const { rig } = to, own = createRig(rig.spec), ghost = instantiateRig(own), anim = createAnimator(own, ghost, set, scale, seed), n = rig.names.length, still = newStance(n, { moved: [B.hips], swelled: [] }); idle.at(0, still);
  const world = Array.from({ length: Math.max(own.names.length, n) }, () => new THREE.Quaternion()), mine = Array.from({ length: n }, () => new THREE.Quaternion()), known = new Uint8Array(n), straight = new Map<number, THREE.Quaternion>();
  for (const [i, end] of LIMBS) {
    known[i] = 1; const s = new THREE.Quaternion(); straight.set(i, s); if (end === null) continue;
    const from = i === B.padR ? B.armR : i === B.padL ? B.armL : i; v.set(rig.rest[end * 3]! - rig.rest[from * 3]!, rig.rest[end * 3 + 1]! - rig.rest[from * 3 + 1]!, rig.rest[end * 3 + 2]! - rig.rest[from * 3 + 2]!).normalize(); s.setFromUnitVectors(v, DOWN);
    if (i === B.padR || i === B.padL) s.slerp(q.identity(), 0.58);
  }
  const skirt = (['F', 'B', 'L', 'R'] as const).map((f) => [f, rig.index[`skirt${f}`]] as const).filter((x): x is readonly [typeof x[0], number] => x[1] !== undefined);
  return {
    anim, on: false,
    read(out) {
      out.q.set(still.q);
      for (const i of own.order) { if (i === 0) continue; const j = ghost.bones[i]!, up = own.parent[i]!; if (i === B.root) world[i]!.identity(); else world[i]!.copy(j.quaternion).premultiply(up > 0 ? world[up]! : q.identity()); }
      for (const i of rig.order) {
        const up = rig.parent[i]!; q.copy(up > 0 && up !== B.root ? mine[up]! : p.identity());
        if (known[i]) { mine[i]!.copy(world[i]!).multiply(straight.get(i)!); q.invert().multiply(mine[i]!).toArray(out.q, i * 4); } else mine[i]!.copy(q).multiply(p.fromArray(out.q, i * 4));
      }
      const h = ghost.bones[B.hips]!.position; const o = B.hips * 3; out.t[o] = h.x - own.rest[o]!; out.t[o + 1] = h.y - own.rest[o + 1]!; out.t[o + 2] = h.z - own.rest[o + 2]!;
      // Flaps of cloth lie on the thighs, as our own do (characters/secondary.ts).
      const r = v.copy(DOWN).applyQuaternion(ghost.bones[B.legR]!.quaternion).z, l = v.copy(DOWN).applyQuaternion(ghost.bones[B.legL]!.quaternion).z;
      for (const [f, i] of skirt) q.setFromAxisAngle(v.set(1, 0, 0), f === 'F' ? -Math.max(0, r, l) * 0.8 : f === 'B' ? Math.max(0, -r, -l) * 0.8 : f === 'R' ? -r * 0.4 : -l * 0.4).toArray(out.q, i * 4);
    },
    root(j, k) {
      const g = ghost.root;
      if (k <= 0) { j.position.set(rig.rest[3]!, rig.rest[4]!, rig.rest[5]!); j.quaternion.identity(); j.scale.copy(ONE); return; }
      j.position.set(rig.rest[3]!, rig.rest[4]!, rig.rest[5]!).addScaledVector(g.position, k); j.quaternion.identity().slerp(g.quaternion, k); j.scale.copy(ONE).lerp(g.scale, k);
    },
  };
}
