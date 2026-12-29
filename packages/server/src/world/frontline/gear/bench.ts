import type { Station } from '@frontier/shared/crafts';
import { FRONT_PLAN, benchSpot, forgeSpot, isOurs } from '@frontier/shared/frontline';
import { createNpc } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { warIn } from '../war/state.ts';

/**
 * Where things are made: a bench under a tent cloth at the camp from the first hour, good for the plainer half; and in the
 * workshop of every place of ours that has built one, good for everything. One place does for all trades.
 */
interface Benches { at: number; /** Entity ids: the camp keeps its field bench when it has a workshop as well, for whoever is sent to it on his first evening. */ there: Map<string, number> }
const benches = new WeakMap<Zone, Benches>();
const LOOK_MS = 2000;
export function settleBenches(zone: Zone): void { benches.set(zone, { at: -Infinity, there: new Map() }); }
export function runBenches(zone: Zone): void {
  const b = benches.get(zone);
  if (!b || zone.now - b.at < LOOK_MS) return;
  b.at = zone.now;
  const all = b.there;
  const war = warIn(zone)?.war;
  for (const n of FRONT_PLAN.nodes) for (const full of [false, true]) {
    const s = war?.nodes[n.id], shop = n.plots.find((q) => q.kind === 'workshop'), key = `${n.id}:${full ? 'workshop' : 'bench'}`, at = !full ? benchSpot(n) : s && shop && isOurs(s) && (s.plots.workshop ?? 0) >= 1 ? forgeSpot(shop) : null, had = all.get(key);
    if (had !== undefined && !at) { removeEntity(zone, had); all.delete(key); }
    if (!at || all.has(key)) continue;
    const station: Station = { id: `front:${key}`, zone: 'continent', trade: 'smith', name: full ? 'Workshop' : 'Field Bench', verb: full ? 'Work in the workshop' : 'Work at the field bench', x: at.x, z: at.z, yaw: at.yaw, ...(full ? {} : { plain: true }) };
    const e = createNpc(zone.nextId(), 'station', station.name, null, at.x, at.z, at.yaw, zone.collision, { craft: { station } });
    addEntity(zone, e); all.set(key, e.id);
  }
}
