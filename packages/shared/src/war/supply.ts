import { fedBy, holdDef } from './defs.ts';
import { HOLD_RULES, startOf, type OwnerOf } from './rules.ts';
import type { HoldDef, HoldId, HoldStrength } from './types.ts';

/**
 * The chain of supply: the Kiln feeds the strongholds, they feed the forts, and those feed everything else. Whoever
 * cuts it has time. Whoever leaves it alone gets the place back full of soldiers.
 */
const MINUTE = 60_000;

/** The next hold up the chain that still answers, and how many on the way to it do not. Null: not even the Kiln. */
export function backing(id: HoldId, owner: OwnerOf): { from: HoldDef; cut: number } | null {
  let cut = 0;
  for (let up = fedBy(id); up; up = fedBy(up.id)) { if (owner(up.id) === 'host') return { from: up, cut }; cut++; }
  return null;
}
/** Bread and boots arrive: the hold that feeds it is the Host's. The Kiln feeds itself. */
export const isFed = (id: HoldId, owner: OwnerOf): boolean => { const up = fedBy(id); return up === null || owner(up.id) === 'host'; };
/** From a hold up to the one its party sets out from, both included. */
export function chainUp(id: HoldId, to: HoldId): HoldId[] {
  const out: HoldId[] = [id];
  for (let up = fedBy(id); up && out.at(-1) !== to; up = fedBy(up.id)) out.push(up.id);
  return out;
}

export interface Comeback { from: HoldId; /** World clock until they set out. The walk comes on top. */ ms: number; strength: HoldStrength }
/** When and with what the Host comes back to a place it has just lost. `luck`, 0 to 1: so that nobody can set a watch by it. `tries`: how often it has failed since. */
export function comeback(id: HoldId, owner: OwnerOf, strengthOf: (id: HoldId) => number, luck: number, tries = 0): Comeback | null {
  const b = backing(id, owner), def = holdDef(id);
  if (!b || !def) return null;
  const late = 1 + 2 * b.cut + 0.5 * Math.min(4, tries), weak = b.cut + (strengthOf(b.from.id) < 2 ? 1 : 0);
  return { from: b.from.id, ms: HOLD_RULES[def.kind].back * MINUTE * late * (0.75 + 0.5 * luck), strength: Math.max(1, 3 - weak) as HoldStrength };
}

/** How many walk in a party: enough that one hears them coming. */
export function partySize(target: HoldDef, strength: number): number {
  const base = { watch: 3, toll: 4, camp: 5, works: 5, fort: 7, stronghold: 11, kiln: 14 }[target.kind];
  return Math.round(base * (0.6 + 0.2 * strength));
}
/** How hard the locals of a hold hit back, all of them together: 1 is a town guard who only buys time (server/src/world/townsfolk.ts). More of them share it, or a crowd would never lose. */
export const defenceOf = (def: HoldDef, strength: number): number => (0.3 + 0.24 * strength) * (partySize(def, 2) / 4);
/** What happens when they arrive and nobody is there to see it: 0 to 1, how likely the place is lost. */
export function oddsOfLosing(partyLeft: number, target: HoldDef, defence: HoldStrength): number {
  const full = partySize(target, 3), force = (partyLeft / full) * 1.5;
  return Math.max(0.05, Math.min(0.97, force / (force + 0.18 + defence * 0.34)));
}

/** Where strength goes when nobody disturbs it: up while there is bread, down when there is none. */
export const strengthGoal = (def: HoldDef, owner: OwnerOf): HoldStrength => (owner(def.id) === 'free' ? (isFed(def.id, owner) ? 2 : 3) : isFed(def.id, owner) ? startOf(def) : 1);
/** World clock for one step of it. */
export const RECOVER_MS = 30 * MINUTE;
/** People come faster to a place that is free than soldiers to one that is not: they live round the corner. */
export const GATHER_MS = 12 * MINUTE;
