import { resolveCollisions } from '@frontier/shared';
import { WAR, campNeeds, linkBetween, nodeOf, oursBeside, pointOn, whyNotCamp, type NodeId } from '@frontier/shared/frontline';
import { createNpc, type NpcEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { giveRole, nearestTo, type FrontWar } from './state.ts';

/** Our siege camp before a place of theirs while somebody can see it (shared/src/frontline/war/before.ts): the spot where it is marked out, and what stands there. */
const SEEN_M = 200;
const shown = new WeakMap<FrontWar, Map<NodeId, { key: string; ids: number[] }>>();
/** Beside the road from the nearest of ours, just out of their reach. */
export function campSpot(f: FrontWar, id: NodeId): { x: number; z: number; yaw: number } | null {
  const { plan, war } = f, d = nodeOf(plan, id), from = war.nodes[id].before?.from ?? oursBeside(plan, war, id)[0]?.to, l = from ? linkBetween(plan, from, id) : null; if (!from || !l) return null;
  const p = pointOn(plan, l.way, from, Math.max(l.length * 0.5, l.length - d.r - WAR.siege.outM)), side = { x: Math.cos(p.yaw) * 11, z: -Math.sin(p.yaw) * 11 }, off = (q: { x: number; z: number }): number => { const c = resolveCollisions(f.zone.collision, q.x, q.z, 3); return Math.hypot(c.x - q.x, c.z - q.z); };
  const at = [1, -1].map((k) => ({ x: p.x + side.x * k, z: p.z + side.z * k })).sort((a, b) => off(a) - off(b))[0]!; return { ...at, yaw: p.yaw };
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
