import type * as THREE from 'three';
import type { AnchorName } from '../../../contracts.ts';

/** Resolves an entity's anchor to a world position. Returns false when the entity is gone. */
export type ResolveAnchor = (id: number, anchor: AnchorName, out: THREE.Vector3) => boolean;

const SLOTS = 56;
/** Longer than any particle lives: a slot is only reused once nothing can still be riding on it. */
const KEEP_S = 2.4;

/**
 * Moving origins that effects can ride on. A handful of anchors are resolved once per frame, however
 * many particles follow them. Slot 0 is the world. If an entity vanishes, its slot stays put.
 */
export interface Frames {
  readonly data: Float32Array;
  /** Slot for an entity's anchor, valid for the next couple of seconds. 0 if none is free. */
  acquire(id: number, anchor: AnchorName): number;
  update(dt: number): void;
}

export function createFrames(resolve: ResolveAnchor, scratch: THREE.Vector3): Frames {
  const data = new Float32Array(SLOTS * 3), left = new Float32Array(SLOTS), ids = new Int32Array(SLOTS);
  const anchors: AnchorName[] = new Array<AnchorName>(SLOTS).fill('feet');
  const sample = (s: number) => {
    if (!resolve(ids[s]!, anchors[s]!, scratch)) return;
    data[s * 3] = scratch.x; data[s * 3 + 1] = scratch.y; data[s * 3 + 2] = scratch.z;
  };
  return {
    data,
    acquire(id, anchor) {
      let free = 0;
      for (let s = 1; s < SLOTS; s++) {
        if (left[s]! > 0) { if (ids[s] === id && anchors[s] === anchor) { left[s] = KEEP_S; return s; } } else if (free === 0) free = s;
      }
      if (free === 0) return 0;
      ids[free] = id; anchors[free] = anchor; left[free] = KEEP_S;
      sample(free);
      return free;
    },
    update(dt) {
      for (let s = 1; s < SLOTS; s++) {
        if (left[s]! <= 0) continue;
        left[s] = left[s]! - dt;
        sample(s);
      }
    },
  };
}
