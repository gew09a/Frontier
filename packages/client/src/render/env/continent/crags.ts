import type * as THREE from 'three';
import type { CragStand } from '@frontier/shared/frontline';
import { grown } from '../kit/grown/on.ts';
import { rowOf, theirs } from '../kit/grown/table.ts';
import type { Models, Thing } from './models.ts';

/** Draws the pieces of cliff (shared/frontline/cragsBuilt.ts). There are some hundreds in the whole land, seen from much further off than a tree, so they are kept here and not with the squares of the wood. */
const SEEN_M = 900, GONE_M = 1000, EVERY_M = 30;
/** Up to where it is drawn in full, by its height. */
const FULL: Readonly<Record<CragStand['kind'], number>> = { cliff_low: 60, cliff_mid: 95, cliff_high: 140, sea_stack: 140 };
export interface Crags { look(eye: THREE.Vector3): void; dispose(): void }
export function createCrags(models: Pick<Models, 'add' | 'remove'>, all: () => readonly CragStand[]): Crags {
  const up = new Map<CragStand, Thing>(); let x = Infinity, z = Infinity;
  return {
    look(e) {
      if ((e.x - x) ** 2 + (e.z - z) ** 2 < EVERY_M ** 2) return; x = e.x; z = e.z;
      for (const c of all()) {
        const d = Math.hypot(c.x - x, c.z - z), t = up.get(c);
        if (t && d > GONE_M) { models.remove(t); up.delete(c); } else if (!t && d < SEEN_M) up.set(c, models.add(c.kind, grown.on && rowOf(c.kind) ? theirs(c.look) : c.look, c.x, c.y, c.z, c.yaw, c.s, c.s, c.s, FULL[c.kind], SEEN_M, 0.92 + (c.seed % 40) / 250));
      }
    },
    dispose() { for (const t of up.values()) models.remove(t); up.clear(); },
  };
}
