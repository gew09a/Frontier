import { DEEP, deepOn, setDeep } from '@frontier/shared/frontline';
import type { ServerMsg } from '@frontier/shared';
import { NOTICES } from '../../../sim/ai/runner.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { FrontPart } from '../settle.ts';
import { warIn, type FrontWar } from '../war/state.ts';
import { allHome, behind } from './front.ts';
import { callHome, gatesOpen, tendHunts, wireHunts } from './hunts.ts';
import { endRuns, notices, tendRuns, walkRuns } from './runner.ts';
import { allRise, crouch, tendLow } from './sneak.ts';
import { deepIn, type Deep } from './state.ts';
import { tendTrips } from './trip.ts';

/** "Behind the lines" on the server (docs/FRONTLINE.md): one part of the second world, and nothing of it does anything while the switch is off. */
const STEP_MS = 1000;
const words = (d: Deep): ServerMsg => ({ t: 'deep', on: deepOn(), runs: d.runs.flatMap((r) => (r.id === null ? [] : [{ id: r.id, x: Math.round(r.to.x), z: Math.round(r.to.z), to: r.to.name }])), hunts: wireHunts(d) });
function tell(zone: Zone, d: Deep): void { const m = words(d), text = JSON.stringify(m); if (text === d.told) return; d.told = text; for (const p of zone.players.values()) p.outbox.push(m); }
/** On or off, at any moment: whoever runs stops where he is. */
export function switchDeep(zone: Zone, on: boolean): void { setDeep(on); const d = deepIn(zone); if (!on) { endRuns(zone, d); allRise(zone, d); d.trips.clear(); d.alarms = []; const f = warIn(zone); if (f) callHome(f, d); } tell(zone, d); }

/** Where everybody over there has been: so many seconds back is where a hound's nose is. */
const LAG_S = 14;
function follow(f: FrontWar, d: Deep): void {
  for (const p of f.zone.players.values()) { if (p.state === 'dead' || !behind(f, p.move.x, p.move.z)) { d.trails.delete(p.id); continue; } let l = d.trails.get(p.id); if (!l) d.trails.set(p.id, l = []); l.push({ x: p.move.x, z: p.move.z }); if (l.length > LAG_S) l.shift(); }
  if (d.trails.size > f.zone.players.size) for (const id of d.trails.keys()) if (!f.zone.players.has(id)) d.trails.delete(id);
}

export const behindTheLines: FrontPart = {
  id: 'behind the lines',
  settle(zone) { if (!NOTICES.includes(notices)) { NOTICES.push(notices); gatesOpen(); } const said = process.env.DEEP; setDeep(said === undefined || said === '' ? DEEP.byDefault : said !== '0'); deepIn(zone); const f = warIn(zone); if (f) allHome(f); },
  run(zone) {
    const f = warIn(zone), d = deepIn(zone); if (!f) return; if (!deepOn()) { if (zone.tick % 20 === 0) tell(zone, d); return; }
    if (d.runs.length) tendRuns(f, d);
    tendLow(zone, d);
    if (zone.now >= d.stepAt) { d.stepAt = zone.now + STEP_MS; follow(f, d); tendTrips(f, d); if (d.runs.length) walkRuns(f, d); if (d.hunts.length) tendHunts(f, d); if (d.minds.size > 200) for (const [k, t] of d.minds) if (t < zone.now) d.minds.delete(k); }
    if (zone.tick % 4 === 0) tell(zone, d);
  },
  ask(zone, p, msg) { if (msg.do !== 'crouch') return false; crouch(zone, deepIn(zone), p, msg.on); return true; },
  // Whoever is out is back where he belongs when the server comes again.
  leave(zone) { const f = warIn(zone); if (f) callHome(f, deepIn(zone)); },
  arrived(zone, p) { p.outbox.push(words(deepIn(zone))); },
};
