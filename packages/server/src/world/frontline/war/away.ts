import { AWAY, frontRuns, whileAway } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { FrontPart } from '../settle.ts';
import { warIn } from './state.ts';

/** Whoever comes back after hours or days reads what has become of the places meanwhile. False: nothing has happened. */
export function tellReturned(zone: Zone, p: PlayerEntity, ms: number): boolean {
  const f = warIn(zone), lines = f ? whileAway(f.plan, f.book, ms, Date.now(), f.war) : [];
  if (!f || !lines.length) return false;
  p.outbox.push({ t: 'away', ms: Math.round(ms), lines, front: frontRuns(f.plan, f.war) });
  return true;
}
export const newsForTheReturned: FrontPart = {
  id: 'away',
  // Once: whoever comes out of a hall has not been away.
  arrived(zone, p) { const ms = p.awayMs ?? 0; delete p.awayMs; if (ms >= AWAY.after) tellReturned(zone, p, ms); },
};
