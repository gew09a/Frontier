import { BOOKS, cellKey, cellOf, planOf, type RegionPlan, type Structure } from '@frontier/shared';
import { structureFeed } from './feed.ts';
import type { Yard } from './ways.ts';

/**
 * What the authors of the regions have built, for the picture: towns, camps, fences, graves. Where all
 * of it stands is known as soon as the land is there (net/land.ts brings the plans along).
 */
const none: readonly Structure[] = [];

/** Beaten ground: the square and before every door. The streets are the land's roads. */
export function* yardsOf(plan: RegionPlan): Iterable<Yard> {
  for (const p of plan.places.values()) {
    if (!p.hub) continue;
    const town = p.hub.r > 48;
    yield { ...p.hub.square, r: town ? 12 : 8, grade: town ? 0.7 : 0.34 };
    for (const l of p.hub.lanes) yield { ...l, grade: town ? 0.7 : 0.34 };
    for (const d of p.hub.doors.values()) yield { x: d.x, z: d.z, r: 3.4, grade: town ? 0.5 : 0.34 };
  }
  for (const w of plan.worn) yield { ...w, grade: 0.34 };
}

/** Shows it until the returned function is called. */
export function showRealm(): () => void {
  const cells = new Map<number, Structure[]>(), yards: Yard[] = [];
  for (const b of BOOKS) {
    const p = planOf(b.id);
    if (!p) continue;
    for (const s of p.structures) { const k = cellKey(cellOf(s.x), cellOf(s.z)), l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); }
    yards.push(...yardsOf(p));
  }
  structureFeed.add({ id: 'realm', structures: (cx, cz) => cells.get(cellKey(cx, cz)) ?? none, yards: () => yards });
  return () => { structureFeed.remove('realm'); };
}
