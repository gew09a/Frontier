import * as THREE from 'three';
import { BOOKS, planOf, takeTown, townIsLaid, type HubPlan } from '@frontier/shared';
import type { Labour } from './labour.ts';

/**
 * Has the towns laid out long before anybody comes there: what stands in the plan is there at once, but streets, gardens and everything small
 * are worked out from a few lines, and that takes half a second for each. The helper does it and sends the finished town over; so nobody on this
 * side ever has to ask for one that is not there. Those round the player first, the others when there is nothing more urgent to fetch.
 */
export interface Surveyor {
  look(eye: THREE.Vector3): void;
  /** Order what is missing. True while something is under way. */
  order(): boolean;
  /** Told whenever another town is there. */
  onLaid: ((hub: HubPlan) => void) | null;
}
const AHEAD_M = 2300, ROUND_M = 700;

export function createSurveyor(labour: Labour, ahead = AHEAD_M): Surveyor {
  const open = new Map<string, HubPlan>(), eye = new THREE.Vector3(1e9, 0, 0), far = (h: HubPlan): number => Math.sqrt((h.square.x - eye.x) ** 2 + (h.square.z - eye.z) ** 2) - (h.far ?? h.r);
  for (const b of BOOKS) for (const [id, p] of planOf(b.id)?.places ?? []) if (p.hub?.town && !townIsLaid(p.hub)) open.set(id, p.hub);
  let away: string | null = null;
  const self: Surveyor = {
    onLaid: null,
    look(at) { eye.copy(at); },
    order() {
      if (away !== null) return true;
      let id: string | null = null, d = ahead; for (const [k, h] of open) { const q = far(h); if (q < d) { d = q; id = k; } }
      if (id === null || (d > ROUND_M && labour.under('near') > 0)) return false;
      const hub = open.get(id)!; open.delete(id);
      // Somebody else has asked for it meanwhile, as whoever arrives does for the town he comes to.
      if (townIsLaid(hub)) { self.onLaid?.(hub); return true; }
      away = id; labour.ask({ k: 'town', id }, (t) => { away = null; takeTown(hub, t); self.onLaid?.(hub); });
      return true;
    },
  };
  return self;
}
