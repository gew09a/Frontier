import { pow } from '../exact.ts';
import { hasGift } from './halls/gifts.ts';
import { deepOf, powerAt, powerOf, strengthFor } from './gear/power.ts';
import { linksOf } from './paths.ts';
import { placeOf } from './places/types.ts';
import { alertIn, isOurs, type War } from './state.ts';
import { isSeat, landAt, nodeOf } from './theatre.ts';
import { WAR } from './tuning.ts';
import { landOf, type FrontPlan, type LandDef, type NodeId } from './types.ts';

/** How much the enemy has understood. Deeds raise it, quiet hours lower it, and it decides who comes: never the same ones with more health. */
export type Tier = 0 | 1 | 2 | 3;
export const TIER_WORDS = ['Border scouts', 'Clan militia', 'Warbands', 'The siege army'] as const;
export const tierOf = (alert: number): Tier => (alert >= WAR.alert.tiers[3] ? 3 : alert >= WAR.alert.tiers[2] ? 2 : alert >= WAR.alert.tiers[1] ? 1 : 0);
/** At one node: what is known there, or in the whole land. Whoever holds the deep country is never only a scout, and whoever has a forge at his back is better armed than he would be. */
export function tierAt(plan: FrontPlan, w: Pick<War, 'nodes' | 'lands' | 'gifts'>, id: NodeId): Tier { const own = tierOf(Math.max(alertIn(w, id), w.nodes[id].alert)), d = nodeOf(plan, id), ring = d.ring; return Math.min(3, Math.max(own, landAt(plan, id).least ?? 0, isSeat(d) ? 2 : ring >= 3 ? 1 : 0) + (hasGift(w, 'arms', id) ? 1 : 0)) as Tier; }
/** How strong theirs are at a node, as the engine has it: by what they hold there and how deep in the land it lies (gear/power.ts). `as`: whoever is out on the roads round it, or who commands there. The portal has none of them; whoever stands there anyway is a scout. */
export const levelOf = (plan: FrontPlan, id: NodeId, tier: Tier, as?: 'scout' | 'lord'): number => { const d = nodeOf(plan, id), l = landAt(plan, id), out = as === 'scout' || d.ring === 0; return strengthFor(powerAt(out ? 'picket' : placeOf(d), deepOf(d.ring), { list: l.power, own: out ? undefined : d.power ?? (l.power || !l.levels ? undefined : powerOf(l.levels[Math.max(1, d.ring)]!)), awake: tier === 3, lord: as === 'lord' })); };

const cap = (v: number): number => Math.max(0, Math.min(100, v));
/** Writes to `w`. */
export function stirUp(plan: FrontPlan, w: War, id: NodeId, much: number, now: number): void {
  const land = w.lands[landOf(id)]!;
  land.alert = cap(land.alert + much * 0.6);
  w.nodes[id].alert = cap(w.nodes[id].alert + much * 2); w.nodes[id].stirredAt = now;
  for (const l of linksOf(plan, id)) {
    w.nodes[l.to].alert = cap(w.nodes[l.to].alert + much * WAR.alert.hears);
    // Word goes through a gate as well, and wakes the land behind it.
    const other = landOf(l.to); if (other !== landOf(id)) { const o = w.lands[other]!; o.alert = cap(o.alert + much * 0.6 * WAR.alert.hears); }
  }
}
/** Writes to `w`. A land never quite forgets what it has lost, as long as there is anybody of them in it. */
export function forget(l: LandDef, w: War, dt: number): void {
  const s = w.lands[l.id]!, land = pow(0.5, dt / WAR.alert.halfLand), node = pow(0.5, dt / WAR.alert.halfNode); let floor = 0;
  if (s.wonAt === null) for (const n of l.nodes) if (n.ring > 0 && isOurs(w.nodes[n.id])) floor += WAR.alert.perNode;
  if (s.alert > floor) s.alert = floor + (s.alert - floor) * land;
  for (const n of l.nodes) w.nodes[n.id].alert *= node;
}

/** What each of them is, for whoever has to find a body for it: foot, bows, hounds, somebody who casts, a heavy one, a leader. */
export type Kind = 'foot' | 'shot' | 'hound' | 'fire' | 'heavy' | 'lead';
const RANKS: Readonly<Record<Tier, readonly Kind[]>> = {
  0: ['foot', 'hound', 'shot'], 1: ['foot', 'foot', 'shot', 'hound', 'foot', 'fire'], 2: ['foot', 'shot', 'foot', 'heavy', 'foot', 'fire', 'hound'], 3: ['foot', 'heavy', 'shot', 'foot', 'fire', 'foot', 'heavy', 'shot'],
};
/**
 * The same for a camp that is only as large as for one or two people. They stand there in twos, and one takes them pair by pair: a heavy one and
 * somebody who shoots are never such a pair. Whoever hits the one is shot by the other for as long as it takes, and alone that is no fight but a sum.
 */
const FEW: Readonly<Record<Tier, readonly Kind[]>> = { ...RANKS, 2: ['foot', 'shot', 'foot', 'heavy', 'foot', 'fire', 'hound', 'foot'], 3: ['foot', 'heavy', 'shot', 'foot', 'fire', 'foot', 'foot', 'heavy', 'hound', 'shot'] };
/** A party of `n`. From militia on somebody leads it, if it is worth it. */
export function muster(tier: Tier, n: number, led = tier > 0, few = false): Kind[] { const l = (few ? FEW : RANKS)[tier]; return Array.from({ length: n }, (_, i) => (led && i === n - 1 && n >= 4 ? 'lead' : l[i % l.length]!)); }
