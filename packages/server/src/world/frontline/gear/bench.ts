import type { Station } from '@frontier/shared/crafts';
import { FRONT_PLAN, benchSpot, isOurs, type NodeId } from '@frontier/shared/frontline';
import { createNpc } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { warIn } from '../war/state.ts';

/**
 * Where things are made: a bench under a tent cloth at the camp from the first hour, good for the plainer half; and in the
 * workshop of every place of ours that has built one, good for everything. One place does for all trades.
 */
interface Benches { at: number; there: Map<NodeId, { id: number; full: boolean }> }
const benches = new WeakMap<Zone, Benches>();
const LOOK_MS = 2000;
export function settleBenches(zone: Zone): void { benches.set(zone, { at: -Infinity, there: new Map() }); }
export function runBenches(zone: Zone): void {
  const b = benches.get(zone);
  if (!b || zone.now - b.at < LOOK_MS) return;
  b.at = zone.now;
  const all = b.there;
  const war = warIn(zone)?.war;
  for (const n of FRONT_PLAN.nodes) {
    const s = war?.nodes[n.id], full = !!s && isOurs(s) && (s.plots.workshop ?? 0) >= 1, want = full || n.ring === 0, had = all.get(n.id);
    if (had && (!want || had.full !== full)) { removeEntity(zone, had.id); all.delete(n.id); }
    if (!want || all.has(n.id)) continue;
    const at = full ? n.plots.find((p) => p.kind === 'workshop')! : benchSpot(), station: Station = { id: `front:${n.id}:${full ? 'workshop' : 'bench'}`, zone: 'continent', trade: 'smith', name: full ? 'Workshop' : 'Field Bench', verb: full ? 'Work in the workshop' : 'Work at the field bench', x: at.x, z: at.z, yaw: at.yaw, ...(full ? {} : { plain: true }) };
    const e = createNpc(zone.nextId(), 'station', station.name, null, at.x, at.z, at.yaw, zone.collision, { craft: { station } });
    addEntity(zone, e); all.set(n.id, { id: e.id, full });
  }
}
