import type { AnimSet } from '../animator.ts';
import type { Rig, SkeletonInstance } from '../rig.ts';
import { blobMotor } from './blob.ts';
import type { Motor } from './motor.ts';
import { riderMotor } from './rider.ts';
import { serpentMotor } from './serpent.ts';

/** Motors for the plans of plansMore.ts; null when the body is somebody else's business. */
export function motorMore(rig: Rig, inst: SkeletonInstance, set: AnimSet, seed: number): Motor | null {
  switch (rig.spec.plan?.k) {
    case 'blob': return blobMotor(rig, inst, set, seed);
    case 'rider': return riderMotor(rig, inst, set, seed);
    case 'serpent': return serpentMotor(rig, inst, set, seed);
    default: return null;
  }
}
