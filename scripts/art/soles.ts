import { Vector3 } from 'three';
import { instantiateRig } from '../../packages/client/src/render/characters/rig.ts';
import { modelRig } from '../../packages/client/src/render/models/bones.ts';
import type { ArtClip, ArtSkeleton, Corners, Track } from '../../packages/client/src/render/models/format.ts';
import { motionOf, newStance, wear } from '../../packages/client/src/render/models/motion.ts';

/** A corner is part of a sole if it lies this low at rest, and stands on the ground as long as it is this low in a clip. Metres. */
const SOLE_M = 0.03, STANDS_M = 0.012, LOOKS = 240;

/** How fast the ground goes by under the soles that stand on it: at that speed nobody slides. 0 if nothing ever stands. */
export function groundSpeed(s: ArtSkeleton, clip: ArtClip, track: Track, bodies: readonly Corners[]): number {
  const R = modelRig(s), inst = instantiateRig(R.rig), pose = newStance(R.rig.names.length), m = motionOf(clip, track, R), hips = R.rig.index.hips!, soles: { bone: number; x: number; y: number; z: number }[] = [], v = new Vector3(), dt = clip.secs / LOOKS, seen: number[] = [];
  // What hangs on one bone alone: a corner between two bones is moved by both.
  for (const c of bodies) for (let i = 0; i < c.uv.length / 2; i++) if (c.weight[i * 4]! > 200 && c.position[i * 3 + 1]! < SOLE_M) soles.push({ bone: R.to[c.bone[i * 4]!]!, x: c.position[i * 3]!, y: c.position[i * 3 + 1]!, z: c.position[i * 3 + 2]! });
  let was: Float64Array | null = null;
  for (let k = 0; k <= LOOKS; k++) {
    m.at(k * dt * 0.99999, pose); wear(pose, inst.bones, R.rig.rest, hips); inst.commit();
    const now = new Float64Array(soles.length * 2); soles.forEach((o, i) => { inst.carry(o.bone, o.x, o.y, o.z, v); now[i * 2] = v.y; now[i * 2 + 1] = v.z; });
    if (was) for (let i = 0; i < soles.length; i++) if (now[i * 2]! < STANDS_M && was[i * 2]! < STANDS_M) seen.push((was[i * 2 + 1]! - now[i * 2 + 1]!) / dt);
    was = now;
  }
  seen.sort((a, b) => a - b);
  return seen.length ? seen[seen.length >> 1]! : 0;
}
