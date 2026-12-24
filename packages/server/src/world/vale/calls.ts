import type { PersonId } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';

/**
 * What people call after somebody who is already on their way. The window holds what one has to know; this is the
 * rest of it, and it costs nobody a second of standing still.
 */
interface Call { who: PersonId; text: string; due: number }
const calls = new WeakMap<PlayerEntity, Call[]>(), quiet = new WeakMap<PlayerEntity, number>();
/** So far from them the talking is over; so long they wait for that; and so long one breath takes to read. */
const LEAVES_M = 3.6, WAITS_MS = 9000, BREATH_MS = 4200, EARSHOT_M = 60, MOST = 3;

export function callAfter(zone: Zone, p: PlayerEntity, who: PersonId, text: string | undefined): void {
  if (!text) return;
  const list = calls.get(p) ?? [];
  // An empty line is a breath.
  for (const breath of text.split('\n\n')) {
    // What one has just been sent to do matters more than what was said about the last thing.
    if (list.length >= MOST) list.splice(Math.max(0, list.findIndex((c) => c.who === who)), 1);
    list.push({ who, text: breath, due: zone.now + WAITS_MS });
  }
  calls.set(p, list);
}

/** Zone system. */
export function runCalls(zone: Zone): void {
  if (zone.tick % 5 !== 0) return;
  for (const p of zone.players.values()) {
    const list = calls.get(p), c = list?.[0];
    if (!c || !list || zone.now < (quiet.get(p) ?? 0)) continue;
    const e = [...zone.npcs.values()].find((o) => o.person?.id === c.who), d = e ? Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) : Infinity;
    if (d > EARSHOT_M || p.state === 'dead') { list.shift(); continue; }
    if (d < LEAVES_M && zone.now < c.due) continue;
    list.shift();
    quiet.set(p, zone.now + BREATH_MS);
    emitAt(zone, { e: 'say', id: e!.id, text: c.text, after: true }, e!.move.x, e!.move.z, p.id);
  }
}
