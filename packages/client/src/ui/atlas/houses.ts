import { FOOTPRINTS, type Structure } from '@frontier/shared';
import { FRONT_PLAN, isLaid, layAhead, layout, layoutKey, seenOf, type NodeDef, type NodeId } from '@frontier/shared/frontline';
import type { FrontView, NodeNow } from '../../contracts.ts';
import { fromX, fromY, type Eye, type Hole } from './camera.ts';

/** The houses and walls of the places one looks at from near: as they stand now, from the same layouts one walks through. A place not laid out yet is laid out a piece at a time, while the map is open and only then. */
const WORK_MS = 3, LEAST_M2 = 9;
export interface Houses { /** True when there is something new to draw. */ step(f: FrontView, e: Eye, o: Hole): boolean; readonly all: readonly Path2D[] }
/** Roofs and walls: what has a floor of some size and is no field, heap or fence post. */
const LEFT_OUT = /^(field$|haystack|dung|sack|log_pile|ember|campfire|war_banner|vhar_(post|mast|hide|fence)|.*rack|.*stakes|bone|cage|cart|hand_cart|loot|rubble|trough)/;
export function outline(all: readonly Structure[]): Path2D {
  const p = new Path2D();
  for (const q of all) {
    const f = FOOTPRINTS[q.kind]; if (f.k === 'none' || LEFT_OUT.test(q.kind)) continue; const hx = (f.k === 'circle' ? f.r : f.hx) * q.s, hz = (f.k === 'circle' ? f.r : f.hz) * q.s; if (hx * hz * 4 < LEAST_M2) continue;
    if (f.k === 'circle') { p.moveTo(q.x + hx, q.z); p.arc(q.x, q.z, hx, 0, Math.PI * 2); continue; }
    const c = Math.cos(q.yaw), s = Math.sin(q.yaw); for (const [i, [a, b]] of ([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]] as const).entries()) { const x = q.x + c * a + s * b, z = q.z - s * a + c * b; if (i) p.lineTo(x, z); else p.moveTo(x, z); } p.closePath();
  }
  return p;
}
const drawn = new Map<NodeId, { key: string; p: Path2D }>();
/** Of one place as it stands; null: nobody has laid it out yet. */
export function housesOf(d: NodeDef, n: NodeNow): { readonly key: string; readonly p: Path2D } | null {
  if (!isLaid(d)) return null; const { state, more } = seenOf(n), key = layoutKey(d, state, more), had = drawn.get(d.id); if (had?.key === key) return had;
  const q = { key, p: outline(layout(d, state, more).structures) }; drawn.set(d.id, q); return q;
}
export function createHouses(): Houses {
  let all: readonly Path2D[] = [];
  return {
    get all() { return all; },
    step(f, e, o) {
      const until = performance.now() + WORK_MS, x0 = fromX(e, o, 0), x1 = fromX(e, o, o.w - o.pad), z0 = fromY(e, o, 0), z1 = fromY(e, o, o.h), now: Path2D[] = [];
      for (const d of FRONT_PLAN.nodes) {
        if (d.x + d.r < x0 || d.x - d.r > x1 || d.z + d.r < z0 || d.z - d.r > z1) continue; const n = f.nodes.get(d.id); if (!n) continue;
        while (!isLaid(d) && performance.now() < until) layAhead(d); const q = housesOf(d, n); if (q) now.push(q.p);
      }
      const anew = now.length !== all.length || now.some((p, i) => p !== all[i]); if (anew) all = now; return anew;
    },
  };
}
