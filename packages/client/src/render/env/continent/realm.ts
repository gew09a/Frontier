import { BOOKS, cellKey, cellOf, homeOf, planOf, type RegionPlan, type Room, type Structure } from '@frontier/shared';
import { structureFeed } from './feed.ts';
import type { Yard } from './ways.ts';

/**
 * What the authors of the regions have built, for the picture: towns, camps, fences, graves. Where all
 * of it stands is known as soon as the land is there (net/land.ts brings the plans along).
 */
const none: readonly Structure[] = [];

/** Under a floor nothing grows, and round a house that people live in not much. */
export function* underRoof(s: Structure, room: Room): Iterable<Yard> {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  for (const [x0, x1, z0, z1] of room.floor) {
    const w = x1 - x0, l = z1 - z0, long = Math.max(w, l), short = Math.min(w, l), k = Math.max(1, Math.round(long / short));
    for (let i = 0; i < k; i++) { const t = ((i + 0.5) / k - 0.5) * long, u = ((x0 + x1) / 2 + (w >= l ? t : 0)) * s.s, v = (z0 + z1) / 2 + (w >= l ? 0 : t); yield { x: s.x + u * c + v * n, z: s.z - u * n + v * c, r: Math.hypot(short, long / k) / 2 + 2.6, grade: 0.34 }; }
  }
}
/** Beaten ground: the square and before every door. The streets are the land's roads. */
export function* yardsOf(plan: RegionPlan): Iterable<Yard> {
  for (const p of plan.places.values()) {
    if (!p.hub) continue;
    const town = p.hub.r > 48;
    yield { ...p.hub.square, r: town ? 12 : 8, grade: town ? 0.7 : 0.34 };
    for (const l of p.hub.lanes) yield { ...l, grade: town ? 0.7 : 0.34 };
    for (const s of p.hub.structures) { const h = homeOf(s); if (h) yield* underRoof(s, h.room); }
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
