import { BOOKS, adoptPlan, cellKey, cellOf, planOf, settleRealm, surveyOf, theLand, type Land, type RegionId, type RegionPlan, type Structure } from '@frontier/shared';
import { structureFeed } from './feed.ts';
import type { Labour } from './labour.ts';
import type { Yard } from './ways.ts';

/**
 * What the authors of the regions have built, for the picture. Working out where a region's towns and
 * camps stand takes most of a second, so the worker does it, the nearest region first, and this side
 * takes the finished plan over: for drawing, and for the walls that prediction runs into.
 */
export interface Realm {
  /** Order the plans of whatever is near. Call when the eye has moved on a good bit. */
  look(x: number, z: number): void;
  /** True while the plan of a place one could see from here is still missing. */
  readonly missing: boolean;
  dispose(): void;
}
/** Seen as a town from this far. */
const NEAR_M = 1900;
const none: readonly Structure[] = [];

/** Beaten ground: the square, before every door, and round the walls. The streets are the land's roads. */
export function* yardsOf(plan: RegionPlan): Iterable<Yard> {
  for (const p of plan.places.values()) {
    if (!p.hub) continue;
    const town = p.hub.r > 48;
    yield { ...p.hub.square, r: town ? 12 : 8, grade: town ? 0.7 : 0.34 };
    for (const d of p.hub.doors.values()) yield { x: d.x, z: d.z, r: 3.4, grade: town ? 0.5 : 0.34 };
  }
}

export function createRealm(labour: Labour, land: Land): Realm {
  // A practice land has no regions anybody has written for.
  const wanted = new Set<RegionId>(land === theLand() ? BOOKS.map((b) => b.id).filter((id) => surveyOf(id)) : []), cells = new Map<number, Structure[]>(), yards: Yard[] = [];
  const here = { x: 0, z: 0 };
  let asked: RegionId | null = null, askedSoon = false;
  const far = (id: RegionId): number => { const s = surveyOf(id); return s ? Math.hypot(Math.max(s.minX - here.x, 0, here.x - s.maxX), Math.max(s.minZ - here.z, 0, here.z - s.maxZ)) : Infinity; };

  const take = (p: RegionPlan): void => {
    wanted.delete(p.region);
    for (const s of p.structures) { const k = cellKey(cellOf(s.x), cellOf(s.z)), l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); }
    yards.push(...yardsOf(p));
    if (wanted.size === 0) settleRealm();
    structureFeed.invalidate();
  };
  /** One region at a time, the worker has a land to build meanwhile; only somebody at the border cannot wait. */
  const next = (): void => {
    let best: RegionId | null = null, d = Infinity;
    for (const id of wanted) { const f = far(id); if (f < d || best === null) { d = f; best = id; } }
    if (best === null || (asked && !(d < NEAR_M && !askedSoon))) return;
    const id = best;
    asked = id; askedSoon = d < NEAR_M;
    labour.ask({ k: 'plan', region: id, soon: askedSoon }, ({ plan }) => {
      if (asked === id) asked = null;
      if (plan) adoptPlan(plan);
      const p = planOf(id);
      if (p && wanted.has(id)) take(p); else wanted.delete(id);
      next();
    });
  };
  structureFeed.add({ id: 'realm', structures: (cx, cz) => cells.get(cellKey(cx, cz)) ?? none, yards: () => yards });
  return {
    look(x, z) { if (wanted.size === 0) return; here.x = x; here.z = z; next(); },
    get missing() { for (const id of wanted) if (far(id) < NEAR_M) return true; return false; },
    dispose() { wanted.clear(); structureFeed.remove('realm'); },
  };
}
