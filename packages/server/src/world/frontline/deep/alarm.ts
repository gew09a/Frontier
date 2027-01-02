import { CROUCHED } from '../../../sim/ai/unseen.ts';
import type { FrontWar } from '../war/state.ts';
import { wake } from './front.ts';
import { send, tellOf } from './hunts.ts';
import type { Alarm, Deep, Run } from './state.ts';

/** Somebody has got through: the place wakes up, and men are sent to where we were seen. */
const TOLD_M = 420, KEPT_MS = 20 * 60_000;
/** `many`: so many have been seen, whoever is there (dev). */
export function raise(f: FrontWar, d: Deep, r: Run, many?: number): void {
  const { zone } = f, now = zone.now, at = r.where, here = [...zone.players.values()].filter((p) => p.state !== 'dead' && (r.saw.has(p.id) || (!CROUCHED.has(p) && Math.hypot(p.move.x - at.x, p.move.z - at.z) < 90)));
  const a: Alarm = { n: r.n, at, place: r.to.place, people: many ?? Math.max(here.length, r.saw.size), since: now }; d.alarms = [...d.alarms.filter((o) => now - o.since < KEPT_MS), a];
  wake(f, r.to.place); const sent = send(f, d, a);
  for (const p of zone.players.values()) if (r.saw.has(p.id) || Math.hypot(p.move.x - at.x, p.move.z - at.z) < TOLD_M) p.outbox.push({ t: 'notice', kind: 'siege', text: `The alarm has been raised at ${r.to.name}. ${sent.length ? 'They are coming to where you were seen.' : 'But they have nobody to send.'}` });
  tellOf(f, sent);
}
