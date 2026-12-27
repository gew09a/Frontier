import { performance } from 'node:perf_hooks';
import { fitBuildings, isFromBefore, isLaidOut, isPlanned, layOf, layoutKey, layoutWithin, moveAlong, moveIn, planWithin, townBuilt, type TownLayout } from '@frontier/shared/settlements';
import { holdOfSite } from '@frontier/shared';
import { AFTER, putUp, type Round } from '../../sim/building.ts';
import type { Zone } from '../../sim/zone.ts';
import { stir } from '../../sim/regions.ts';
import { setSafe, type SafeCircle } from '../../sim/safe.ts';
import { lotsOn, savedOn } from './landLots.ts';
import { oldLots } from './oldLots.ts';
import { folkKey } from './people.ts';
import { touch } from './towns.ts';
import type { Town, Towns } from './types.ts';

/**
 * Walls that follow the state of a settlement. Laying out a city takes a good part of a second, so it is done
 * in slices of a tick, first for the places somebody is near. What nobody is near waits: it is not there yet,
 * and nobody can tell.
 */
/** Milliseconds of a tick: with time on one's hands, when somebody can see where it will be, and when somebody stands there already. */
const IDLE_MS = 3, SLICE_MS = 5, HURRY_MS = 12;
/** Walls went up in the last tick: what has to follow comes in the next ones, a step in each. */
const crowded = new WeakMap<Zone, { at: Round; step: number }>();
function follow(zone: Zone, more: () => boolean): boolean { const c = crowded.get(zone); if (!c) return false; if (AFTER[c.step]!(zone, c.at, more) && ++c.step >= AFTER.length) crowded.delete(zone); return true; }
/** Begin when somebody comes this near; closer than that it is late. */
const SEEN_M = 900, LATE_M = 210;
/** Whoever comes from further away finds it thought out. */
const AHEAD_M = 2500;

export function raiseTowns(w: Towns): void {
  const { zone } = w; const till = performance.now() + SLICE_MS; if (follow(zone, () => performance.now() < till)) return;
  let next: Town | null = null, best = Infinity, ahead: Town | null = null, bestAhead = Infinity;
  for (const t of w.all.values()) {
    // Nobody puts up a post where the Host has a camp, or has just had one.
    if (t.s.stage === 0 && t.layout === null && holdOfSite(t.s.id)) continue;
    if (t.builtKey === layoutKey(t.s)) { if (t.layout && t.folkKey !== folkKey(t)) { t.folkKey = folkKey(t); stir(zone, t.layout.plan.centre.x, t.layout.plan.centre.z, t.layout.radius + 20); } continue; }
    let d = Infinity;
    for (const p of zone.players.values()) d = Math.min(d, Math.hypot(p.move.x - t.s.x, p.move.z - t.s.z));
    if (d < SEEN_M) { if (d < best) { best = d; next = t; } } else if (!next && !isPlanned(t.s) && (d < AHEAD_M || t.s.stage >= 3) && (d < bestAhead || !ahead)) { bestAhead = d; ahead = t; }
  }
  const stop = performance.now() + (next ? (next.layout === null && best < LATE_M ? HURRY_MS : SLICE_MS) : IDLE_MS), more = (): boolean => performance.now() < stop;
  if (next && !settled(w, next, more)) return;
  // Whose buildings have to look for their lots does not wait until somebody comes by.
  if (!next) for (const t of w.all.values()) if (!t.fitted) { if (!settled(w, t, more)) return; }
  // One tick thinks the last of it out, the next one builds: both at once would be felt.
  if (next) { const ready = isLaidOut(next.s), layout = layoutWithin(next.s, more); if (layout && ready) raise(w, next, layout); } else if (ahead) planWithin(ahead.s, more);
}
/** Now, whatever it takes: for tests and dev commands. */
export function raiseNow(w: Towns, t: Town): void { while (follow(w.zone, () => true)); settled(w, t, () => true); for (let i = 0; i < 3 && t.builtKey !== layoutKey(t.s); i++) raise(w, t, layoutWithin(t.s, () => true)!); while (follow(w.zone, () => true)); }

/**
 * Before anybody sees a town out of a save, its buildings find their lots. One from before the towns grew by rule moves into the new plan, by where its lots lay then.
 * Any other one stays, unless the land has been worked over: then the lots lie elsewhere under their names, and every building goes to the nearest one, as measured from
 * where it stood. Once: from then on the save says where they lie (`lay`), and on the same land nothing is any further than it was.
 */
function settled(w: Towns, t: Town, more: () => boolean): boolean {
  const { s } = t; if (t.fitted) return true; const before = JSON.stringify([s.built, s.works, s.lay ?? {}]);
  if (![...s.built, ...s.works].some((b) => b.lot !== 'green' && b.lot !== 'ring')) return t.fitted = true;
  if (!planWithin(s, more)) return false;
  if (isFromBefore(s)) { if (!moveIn(s, more, oldLots(s.id))) return false; w.log(`${s.name} (${s.id}): from a save of the first towns; every building stands on the lot next to where it was.`); }
  else {
    const land = s.lay ? null : savedOn(t.written), known = land && lotsOn(land, s.id), lay = s.lay, was = (lot: string): { x: number; z: number } | null => { const q = lay?.[lot]; return q ? { x: q[0], z: q[1] } : known?.get(lot) ?? null; };
    const moved = moveAlong(s, was), far = moved.reduce((m, q) => Math.max(m, q.m ?? 0), 0), none = moved.filter((q) => q.m === null).map((q) => q.kind);
    if (moved.length) w.log(`${s.name} (${s.id}): the land is another one than it was saved on${land ? ` (${land})` : ''}; ${moved.length} of its buildings stand elsewhere now, each on the free lot nearest to where it was, at most ${Math.round(far)} m from there${none.length ? `, and there is no ground left for ${none.join(', ')}` : ''}.`);
    else if (land) w.log(`${s.name} (${s.id}): ${known ? `saved on the land of ${land}, every building stands on its lot` : 'where its lots lay is written down nowhere, every building keeps the lot of its name'}.`);
  }
  t.fitted = true; s.lay = layOf(s); if (JSON.stringify([s.built, s.works, s.lay]) !== before) touch(w, t); return true;
}
/** With the town goes where its lots lie, for the day when the land is another one. */
function remember(w: Towns, t: Town): void { const lay = layOf(t.s); if (JSON.stringify(lay) !== JSON.stringify(t.s.lay ?? {})) { t.s.lay = lay; touch(w, t); } }
function raise(w: Towns, t: Town, layout: TownLayout): void {
  const { zone } = w, { s } = t;
  // The plan may be a newer one than the one it was built by: what has lost its ground closes. Told with the next news.
  if (t.layout === null && s.stage >= 3) {
    const before = JSON.stringify([s.built, s.works]), key = layoutKey(s);
    fitBuildings(s);
    if (JSON.stringify([s.built, s.works]) !== before) touch(w, t);
    // Something stands on another lot now: this layout is not the right one any more.
    if (layoutKey(s) !== key) return;
  }
  remember(w, t);
  t.layout = layout.structures.length > 0 ? layout : null;
  t.builtKey = layoutKey(s);
  t.folkKey = folkKey(t);
  const old = t.safe, r = s.stage < 2 ? 9 : Math.max(16, layout.radius + 6), safe: SafeCircle | null = s.stage < 1 ? null : { node: null, x: layout.plan.centre.x, z: layout.plan.centre.z, r, town: s.stage >= 3 };
  if (old?.r !== safe?.r || old?.town !== safe?.town) { setSafe(zone, old, safe); t.safe = safe; }
  // Walls now, and whoever stands in the way steps aside in the next tick.
  const round = zone.land ? putUp(zone, `town:${s.id}`, t.layout ? townBuilt(layout) : null) : null; if (round) crowded.set(zone, { at: round, step: 0 });
}
