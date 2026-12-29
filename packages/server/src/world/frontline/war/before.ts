import { builtOf, campFrom, campNeeds, inLine, nodeOf, oursBeside, picketYard, siegeHands, siegeSpot, siegeYard, whyNotCamp, wireSiege, type NodeId, type WarYard } from '@frontier/shared/frontline';
import { buildOn } from '../../../sim/building.ts';
import { createNpc, type NpcEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { giveRole, nearestTo, type FrontWar } from './state.ts';

/** Our siege camp before a place of theirs while somebody can see it (shared/src/frontline/war/before.ts): the spot where it is marked out, and what stands there; and the yards of the pickets (war/yards.ts). */
const SEEN_M = 200;
const shown = new WeakMap<FrontWar, Map<NodeId, { key: string; ids: number[] }>>(), yards = new WeakMap<FrontWar, Map<string, string>>();
/** Where one has to stand to dig, to bring something, and to wake up: beside its fire, or where that would be. */
export function campSpot(f: FrontWar, id: NodeId): { x: number; z: number; yaw: number } | null {
  const from = f.war.nodes[id].before?.from ?? campFrom(f.plan, f.war, id) ?? oursBeside(f.plan, f.war, id)[0]?.to, at = from ? siegeSpot(f.plan, id, from) : null; return at && siegeHands(at);
}
/** Once a second: whatever looks different from the last time is built anew, wherever it is. The page does the same when it hears of it (client game/warYards.ts). */
export function tendYards(f: FrontWar): void {
  const { zone, plan, war } = f; if (!zone.land) return; let m = yards.get(f); if (!m) yards.set(f, m = new Map());
  const want = new Map<string, WarYard>(); for (const p of plan.pickets) { const y = picketYard(p, war.pickets[p.id]!.by === 'them' && inLine(plan, war, p.id) ? 'line' : war.pickets[p.id]!.by); want.set(y.id, y); }
  for (const d of plan.nodes) { const n = war.nodes[d.id], y = n.before && n.phase === 'enemy' ? siegeYard(plan, { id: d.id, phase: n.phase, siege: wireSiege(plan, d.id, n.before) }) : null; if (y) want.set(y.id, y); }
  for (const id of m.keys()) if (!want.has(id)) { m.delete(id); buildOn(zone, id, null); }
  for (const [id, y] of want) if (m.get(id) !== y.look) { m.set(id, y.look); buildOn(zone, id, builtOf(y.structures, y.clears)); }
}
/** Once a second. */
export function tendSiegeCamps(f: FrontWar): void {
  const { zone, plan, war } = f; let m = shown.get(f); if (!m) shown.set(f, m = new Map());
  for (const d of plan.nodes) {
    const n = war.nodes[d.id], had = m.get(d.id), wants = n.phase === 'enemy' && campNeeds(plan, d.id) > 0 && (n.before !== undefined || whyNotCamp(plan, war, d.id) === null), at = wants ? campSpot(f, d.id) : null;
    const near = at !== null && nearestTo(zone, at.x, at.z) < SEEN_M, key = near ? `${n.before ? (n.before.built >= 1 ? 'up' : 'dug') : 'none'}` : '';
    if ((had?.key ?? '') === key) continue;
    for (const id of had?.ids ?? []) removeEntity(zone, id);
    if (!near || !at) { m.delete(d.id); continue; }
    const e: NpcEntity = createNpc(zone.nextId(), 'thing', n.before ? `Siege Camp before ${d.name}` : `Ground for a Siege Camp before ${d.name}`, null, at.x, at.z, at.yaw, zone.collision, { body: n.before ? 'front_team_1' : 'find' });
    e.kind = 'object'; e.wire.k = 'object'; e.awakeUntil = Infinity; addEntity(zone, giveRole(e, { job: 'siege', node: d.id, key: 'camp' })); m.set(d.id, { key, ids: [e.id] });
  }
}
