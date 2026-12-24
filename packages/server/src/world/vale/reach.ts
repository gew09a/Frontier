import type { NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { inReach } from '../questGiver.ts';
import { isThereFor } from './tales.ts';

/** The person this player is standing next to: `id` if given, else the nearest. */
export function personInReach(zone: Zone, p: PlayerEntity, id?: number): NpcEntity | null {
  if (id !== undefined) { const e = zone.npcs.get(id); return e?.person && inReach(p, e) && isThereFor(p, e.person) ? e : null; }
  let best: NpcEntity | null = null, bestD = Infinity;
  for (const e of zone.npcs.values()) if (e.person && inReach(p, e) && isThereFor(p, e.person)) { const d = Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z); if (d < bestD) { best = e; bestD = d; } }
  return best;
}
