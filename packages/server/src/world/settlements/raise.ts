import { performance } from 'node:perf_hooks';
import { fitBuildings, layoutKey, layoutWithin, planWithin, townBuilt, type TownLayout } from '@frontier/shared/settlements';
import { buildOn } from '../../sim/building.ts';
import { setSafe, type SafeCircle } from '../../sim/safe.ts';
import { touch } from './towns.ts';
import type { Town, Towns } from './types.ts';

/**
 * Walls that follow the state of a settlement. Laying out a city takes a good part of a second, so it is done
 * in slices of a tick, first for the places somebody is near. What nobody is near waits: it is not there yet,
 * and nobody can tell.
 */
const SLICE_MS = 5;
/** Begin when somebody comes this near, and do not let them get closer than that before it stands. */
const SEEN_M = 900, AT_ONCE_M = 210;

export function raiseTowns(w: Towns): void {
  const { zone } = w;
  let next: Town | null = null, best = SEEN_M, at = Infinity;
  for (const t of w.all.values()) {
    if (t.builtKey === layoutKey(t.s) || (t.s.stage === 0 && t.layout === null)) continue;
    for (const p of zone.players.values()) { const d = Math.hypot(p.move.x - t.s.x, p.move.z - t.s.z); if (d < best) { best = d; next = t; } }
  }
  const stop = performance.now() + SLICE_MS;
  if (!next) {
    // Time on one's hands: think about what may be needed next.
    for (const t of w.all.values()) if (t.s.stage >= 1 && t.layout === null) { for (const p of zone.players.values()) at = Math.min(at, Math.hypot(p.move.x - t.s.x, p.move.z - t.s.z)); if (at < 2500) { planWithin(t.s, () => performance.now() < stop); return; } }
    return;
  }
  const near = best < AT_ONCE_M + (next.layout?.radius ?? 0) && next.layout === null, layout = layoutWithin(next.s, near ? () => true : () => performance.now() < stop);
  if (layout) raise(w, next, layout);
}
/** Now, whatever it takes: for tests and dev commands. */
export function raiseNow(w: Towns, t: Town): void { if (t.builtKey !== layoutKey(t.s)) raise(w, t, layoutWithin(t.s, () => true)!); }

function raise(w: Towns, t: Town, layout: TownLayout): void {
  const { zone } = w, { s } = t;
  // The plan may be a newer one than the one it was built by: what has lost its ground closes. Told with the next news.
  const shut = s.built.filter((b) => b.shut).length;
  if (t.layout === null && s.stage >= 3) fitBuildings(s);
  if (s.built.filter((b) => b.shut).length !== shut) { touch(w, t); return; }
  t.layout = layout.stage > 0 ? layout : null;
  t.builtKey = layoutKey(s);
  const old = t.safe, r = s.stage < 2 ? 9 : Math.max(16, layout.radius + 6), safe: SafeCircle | null = s.stage < 1 ? null : { node: null, x: layout.plan.centre.x, z: layout.plan.centre.z, r, town: s.stage >= 3 };
  if (old?.r !== safe?.r || old?.town !== safe?.town) { setSafe(zone, old, safe); t.safe = safe; }
  // Walls and people in one go; whoever stood in the way steps aside.
  if (zone.land) buildOn(zone, `town:${s.id}`, t.layout ? townBuilt(layout) : null);
}
