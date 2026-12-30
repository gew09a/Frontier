import { DEEP, deepOn, setDeep } from '@frontier/shared/frontline';
import type { ServerMsg } from '@frontier/shared';
import { NOTICES } from '../../../sim/ai/runner.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { FrontPart } from '../settle.ts';
import { warIn } from '../war/state.ts';
import { notices, tendRuns, walkRuns } from './runner.ts';
import { deepIn, type Deep } from './state.ts';

/** "Behind the lines" on the server (docs/FRONTLINE.md): one part of the second world, and nothing of it does anything while the switch is off. */
const STEP_MS = 1000;
const words = (d: Deep): ServerMsg => ({ t: 'deep', on: deepOn(), runs: d.runs.flatMap((r) => (r.id === null ? [] : [{ id: r.id, x: Math.round(r.to.x), z: Math.round(r.to.z), to: r.to.name }])) });
function tell(zone: Zone, d: Deep): void { const m = words(d), text = JSON.stringify(m); if (text === d.told) return; d.told = text; for (const p of zone.players.values()) p.outbox.push(m); }
/** On or off, at any moment: whoever runs stops where he is. */
export function switchDeep(zone: Zone, on: boolean): void { setDeep(on); const d = deepIn(zone); if (!on) { for (const r of d.runs) if (r.order) r.order.ended = 'caught'; d.runs = []; d.alarms = []; } tell(zone, d); }

export const behindTheLines: FrontPart = {
  id: 'behind the lines',
  settle(zone) { if (!NOTICES.includes(notices)) NOTICES.push(notices); const said = process.env.DEEP; setDeep(said === undefined || said === '' ? DEEP.byDefault : said !== '0'); deepIn(zone); },
  run(zone) {
    const f = warIn(zone), d = deepIn(zone); if (!f) return; if (!deepOn()) { tell(zone, d); return; }
    if (d.runs.length) tendRuns(f, d);
    if (zone.now >= d.stepAt) { d.stepAt = zone.now + STEP_MS; if (d.runs.length) walkRuns(f, d); if (d.minds.size > 200) for (const [k, t] of d.minds) if (t < zone.now) d.minds.delete(k); }
    tell(zone, d);
  },
  arrived(zone, p) { p.outbox.push(words(deepIn(zone))); },
};
