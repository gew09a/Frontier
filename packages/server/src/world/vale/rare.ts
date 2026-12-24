import { RARE_TRACES, isValeRare } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';

/** Nobody finds a rare one by a mark on the map. But whoever passes within this of one that he has not seen yet notices something. */
const FROM_M = 26, TO_M = 72;
const noticed = new WeakMap<PlayerEntity, Set<number>>();

/** Called now and then. Once for each of them and each player, until the next one of its kind is about. */
export function leaveTraces(zone: Zone): void {
  for (const slot of zone.slots) {
    if (slot.entityId === null || !isValeRare(slot.spawn.enemy)) continue;
    const e = zone.enemies.get(slot.entityId);
    if (!e || e.state !== 'idle') continue;
    for (const p of zone.players.values()) {
      const d = Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z);
      if (d > TO_M || p.state === 'dead' || p.self.combat) continue;
      let seen = noticed.get(p); if (!seen) noticed.set(p, seen = new Set());
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      // Who comes round a corner and stands before it needs no hint.
      if (d > FROM_M) p.outbox.push({ t: 'notice', text: RARE_TRACES[slot.spawn.enemy], kind: 'info' });
    }
  }
}
