import { nodeOf } from '@frontier/shared/frontline';
import type { FrontWar } from '../war/state.ts';
import { wake } from './front.ts';
import type { Deep, Run } from './state.ts';

/** Somebody has got through: the place wakes up, and men are sent to where we were seen. */
const TOLD_M = 420, KEPT_MS = 20 * 60_000;
/** `many`: so many have been seen, whoever is there (dev). */
export function raise(f: FrontWar, d: Deep, r: Run, many?: number): void {
  const { zone } = f, now = zone.now, at = r.where, here = [...zone.players.values()].filter((p) => p.state !== 'dead' && (r.saw.has(p.id) || Math.hypot(p.move.x - at.x, p.move.z - at.z) < 90));
  d.alarms = [...d.alarms.filter((a) => now - a.since < KEPT_MS), { n: r.n, at, place: r.to.place, people: many ?? Math.max(here.length, r.saw.size), since: now }];
  wake(f, r.to.place);
  for (const p of zone.players.values()) if (r.saw.has(p.id) || Math.hypot(p.move.x - at.x, p.move.z - at.z) < TOLD_M) p.outbox.push({ t: 'notice', kind: 'siege', text: `The alarm has been raised at ${nodeOf(f.plan, r.to.place).name}. Vhar are coming to where you were seen.` });
}
