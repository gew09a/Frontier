import { pow } from '../exact.ts';
import { linksOf } from './paths.ts';
import { alertIn, isOurs, type War } from './state.ts';
import { isSeat, nodeOf } from './theatre.ts';
import { WAR } from './tuning.ts';
import { landOf, type FrontPlan, type NodeId } from './types.ts';

/** How much the enemy has understood. Deeds raise it, quiet hours lower it, and it decides who comes: never the same ones with more health. */
export type Tier = 0 | 1 | 2 | 3;
export const TIER_WORDS = ['Border scouts', 'Clan militia', 'Warbands', 'The siege army'] as const;
export const tierOf = (alert: number): Tier => (alert >= WAR.alert.tiers[3] ? 3 : alert >= WAR.alert.tiers[2] ? 2 : alert >= WAR.alert.tiers[1] ? 1 : 0);
/** At one node: what is known there, or in the whole land. Whoever holds the deep country is never only a scout. */
export function tierAt(plan: FrontPlan, w: Pick<War, 'nodes' | 'lands'>, id: NodeId): Tier { const own = tierOf(Math.max(alertIn(w, id), w.nodes[id].alert)), d = nodeOf(plan, id), ring = d.ring; return Math.max(own, isSeat(d) ? 2 : ring >= 3 ? 1 : 0) as Tier; }
export const levelAt = (ring: number, tier: Tier): number => WAR.level[ring]! + (tier === 3 ? 1 : 0);

const cap = (v: number): number => Math.max(0, Math.min(100, v));
/** Writes to `w`. */
export function stirUp(plan: FrontPlan, w: War, id: NodeId, much: number, now: number): void {
  const land = w.lands[landOf(id)]!;
  land.alert = cap(land.alert + much * 0.6);
  w.nodes[id].alert = cap(w.nodes[id].alert + much * 2); w.nodes[id].stirredAt = now;
  for (const l of linksOf(plan, id)) w.nodes[l.to].alert = cap(w.nodes[l.to].alert + much * WAR.alert.hears);
}
/** Writes to `w`. A land never quite forgets what it has lost. */
export function forget(plan: FrontPlan, w: War, dt: number): void {
  const land = pow(0.5, dt / WAR.alert.halfLand), node = pow(0.5, dt / WAR.alert.halfNode);
  for (const l of plan.lands) {
    const s = w.lands[l.id]!; let floor = 0;
    for (const n of l.nodes) if (n.ring > 0 && isOurs(w.nodes[n.id])) floor += WAR.alert.perNode;
    if (s.alert > floor) s.alert = floor + (s.alert - floor) * land;
    for (const n of l.nodes) w.nodes[n.id].alert *= node;
  }
}

/** What each of them is, for whoever has to find a body for it: foot, bows, hounds, somebody who casts, a heavy one, a leader. */
export type Kind = 'foot' | 'shot' | 'hound' | 'fire' | 'heavy' | 'lead';
const RANKS: Readonly<Record<Tier, readonly Kind[]>> = {
  0: ['foot', 'hound', 'shot'], 1: ['foot', 'foot', 'shot', 'hound', 'foot', 'fire'], 2: ['foot', 'shot', 'foot', 'heavy', 'foot', 'fire', 'hound'], 3: ['foot', 'heavy', 'shot', 'foot', 'fire', 'foot', 'heavy', 'shot'],
};
/** A party of `n`. From militia on somebody leads it, if it is worth it. */
export function muster(tier: Tier, n: number, led = tier > 0): Kind[] { const l = RANKS[tier]; return Array.from({ length: n }, (_, i) => (led && i === n - 1 && n >= 4 ? 'lead' : l[i % l.length]!)); }
