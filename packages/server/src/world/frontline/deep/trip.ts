import { GOODS } from '@frontier/shared';
import { materialOf } from '@frontier/shared/crafts';
import { TRIP_WORDS, deepOn, gathered, listed, lostOn, newTrip, tripGoesOn } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { spendOn } from '../../purse.ts';
import { openGoals } from '../../vale/tales.ts';
import { selfOf, warIn, type FrontWar } from '../war/state.ts';
import { beyond, onOurs } from './front.ts';
import { deepIn, type Deep } from './state.ts';

/**
 * Trips behind their line, and what one loses who falls on one (shared frontline/deep/trip.ts). By the character, not by who is here: whoever goes and comes back is
 * still on the same trip. A server that starts again has forgotten them, and then nothing is lost.
 */
const nameOf = (id: string): string => materialOf(id)?.name ?? GOODS[id]?.name ?? id;
/** Once a second: who has crossed over, and who is back. */
export function tendTrips(f: FrontWar, d: Deep): void {
  for (const p of f.zone.players.values()) {
    if (p.state === 'dead') continue; const who = selfOf(p), { x, z } = p.move, t = d.trips.get(who), over = beyond(f, x, z);
    if (!t) { if (over) { d.trips.set(who, newTrip(f.zone.now)); p.outbox.push({ t: 'trip' }); } continue; }
    const next = tripGoesOn(t, f.zone.now, over, !over && onOurs(f, x, z)); if (next) { if (next !== t) d.trips.set(who, next); } else d.trips.delete(who);
  }
}
/** Somebody has dug, cut or skinned something; `had`: so many of it he had before. */
export function noteGathered(zone: Zone, p: PlayerEntity, id: string, n: number, had: number): void {
  const f = deepOn() ? warIn(zone) : undefined; if (!f || !materialOf(id) || !beyond(f, p.move.x, p.move.z)) return;
  const { trips } = deepIn(zone), who = selfOf(p); trips.set(who, gathered(trips.get(who) ?? newTrip(zone.now), id, n, had));
}
/** What would be lost if he fell now. */
export function atStake(zone: Zone, p: PlayerEntity): Record<string, number> {
  const t = deepIn(zone).trips.get(selfOf(p)), asked = new Set(openGoals(p, 'gather').flatMap((g) => [...g.goal.of])); return t ? lostOn(t, p.inv.goods, (id) => asked.has(id)) : {};
}
/** He has fallen. Only behind their line is anything lost; told at once, and what it was. */
export function fellOutThere(zone: Zone, p: PlayerEntity): void {
  const f = deepOn() ? warIn(zone) : undefined, d = f && deepIn(zone), who = selfOf(p); if (!f || !d?.trips.has(who) || !beyond(f, p.move.x, p.move.z)) return;
  const lost = atStake(zone, p), what = listed(lost, nameOf); d.trips.delete(who); if (!what) return;
  p.inv = spendOn(p.inv, 0, lost); sendInventory(p); p.saveNow = true; p.outbox.push({ t: 'lost', text: TRIP_WORDS.lost(what) });
}
