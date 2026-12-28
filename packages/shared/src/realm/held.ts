import { hypot } from '../exact.ts';
import { BOOKS } from './books.ts';
import type { Spot } from './ground.ts';
import type { RegionPlan } from './plan.ts';

/**
 * What somebody has to hold against those who come for it (`defend`): a clamp, a banner, a table. It is left to them. Whoever stood there by chance came on top of
 * the first wave, and one was hurt before it began. As beside a road, whoever would attack stands further back, or lets one be.
 */
const holdsFor = new WeakMap<object, readonly Spot[]>();
/** Metres to the nearest of these; Infinity where there is none. */
export function toHold(plan: RegionPlan, x: number, z: number): number {
  let all = holdsFor.get(plan);
  if (!all) { const ids = new Set((BOOKS.find((b) => b.id === plan.region)?.tales ?? []).flatMap((t) => t.goals.flatMap((g) => (g.t === 'defend' ? [g.thing] : [])))); holdsFor.set(plan, all = plan.things.filter((t) => ids.has(t.id)).map((t) => ({ x: t.x, z: t.z }))); }
  let d = Infinity; for (const t of all) d = Math.min(d, hypot(t.x - x, t.z - z)); return d;
}
