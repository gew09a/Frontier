import { HOLDS, HOLD_RULES, holdBuilt, holdLayout, type HoldId, type HoldOwner, type HoldStrength, type WireHold } from '@frontier/shared';
import { landBuilt } from './landCollision.ts';

/**
 * The holds of the Host as something to walk about in. The server says who has which; the layout is worked out here
 * by the same rules. What is near is there before one gets there, one hold a frame; what changes while one stands in
 * it changes at once. One for the whole session, like the land it stands on; whoever draws holds watches it.
 */
export interface HoldLook { owner: HoldOwner; strength: HoldStrength }
type Watcher = (id: HoldId) => void;
const SIGHT_M = 420;

const now = new Map<HoldId, HoldLook | null>(HOLDS.map((h) => [h.id, { owner: 'host', strength: HOLD_RULES[h.kind].start }])), built = new Map<HoldId, string>(), watching = new Set<Watcher>();
const keyOf = (v: HoldLook | null): string => (v ? `${v.owner}${v.strength}` : 'town');
const bySite = new Map(HOLDS.flatMap((h) => (h.site ? [[h.site, h.id] as const] : [])));
function build(id: HoldId): void {
  const v = now.get(id) ?? null, def = HOLDS.find((h) => h.id === id)!;
  built.set(id, keyOf(v));
  landBuilt(`hold:${id}`, v ? holdBuilt(holdLayout(def, v.owner, v.strength)) : null);
}
let quiet = true;

export const holdGround = {
  /** Who has what, as the server says. `towns`: settlements that have grown over a hold; there is nothing left of it. */
  set(holds: Iterable<WireHold>, towns: Iterable<{ id: string; stage: number }>): void {
    const gone = new Set<HoldId>();
    for (const t of towns) { const id = t.stage > 0 ? bySite.get(t.id) : undefined; if (id) gone.add(id); }
    for (const h of holds) {
      const next = gone.has(h.id) ? null : { owner: h.owner, strength: h.strength }, was = now.get(h.id) ?? null;
      if (keyOf(was) === keyOf(next)) continue;
      now.set(h.id, next);
      quiet = false;
      // Somebody may be standing in it: feet and eyes together, and both with the server.
      if (built.has(h.id)) build(h.id);
      for (const w of watching) w(h.id);
    }
  },
  /** Once per frame on the continent. */
  work(x: number, z: number): void {
    let next: HoldId | null = null, best = SIGHT_M;
    for (const h of HOLDS) { const d = Math.hypot(h.x - x, h.z - z) - h.r; if (d < best && built.get(h.id) !== keyOf(now.get(h.id) ?? null)) { best = d; next = h.id; } }
    if (next) build(next);
  },
  /** Null: people have built a town there. */
  look: (id: HoldId): HoldLook | null => now.get(id) ?? null,
  watch(fn: Watcher): () => void { watching.add(fn); if (!quiet) for (const h of HOLDS) fn(h.id); return () => { watching.delete(fn); }; },
};
