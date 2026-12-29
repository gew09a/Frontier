import type { EnemyId } from '@frontier/shared';
import { HUNT, cutOff, foeFor, groundOf, nodeOf, tierAt, type NodeId } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import { removeEntity, type Zone } from '../../../sim/zone.ts';
import { searchWay } from '../../realm/path.ts';
import { nearestTo, type FrontWar } from '../war/state.ts';
import { isWalkable } from './feet.ts';
import { manOf } from './traffic.ts';

/**
 * Whoever has been noticed behind the line is looked for: a party of three to six with dogs, sent out of the place whose ground it is. They run to where
 * he was seen last, look about there, and give up after a while. Others follow, for as long as he goes on making himself known.
 */
interface Trail { /** Since when they know of him, and when he last gave them reason to. */ since: number; heard: number; sentAt: number; parties: number }
interface Party { men: Set<number>; prey: number; of: NodeId; since: number; /** Where he was when they last knew. */ at: { x: number; z: number }; seenAt: number; askAt: number; home: boolean }
interface Hunt { trails: Map<number, Trail>; parties: Party[] }
const hunts = new WeakMap<Zone, Hunt>(), huntOf = (zone: Zone): Hunt => { let h = hunts.get(zone); if (!h) hunts.set(zone, h = { trails: new Map(), parties: [] }); return h; };
/** Dogs find somebody at this distance wherever he hides; men have to see him. */
const NOSE_M = 60, ASK_MS = 2500;

/** Somebody has struck one of theirs, or is being struck, on ground from which nobody would hear him. */
function noticed(f: FrontWar, p: PlayerEntity): boolean { return p.state !== 'dead' && f.zone.now - p.lastCombatAt < 3000 && cutOff(f.plan, f.war, p.move.x, p.move.z); }

/** Once a second. */
export function tendHunt(f: FrontWar): void {
  const { zone } = f, h = huntOf(zone), { now } = zone;
  for (const p of zone.players.values()) {
    let t = h.trails.get(p.id); if (noticed(f, p)) { if (!t) h.trails.set(p.id, t = { since: now, heard: now, sentAt: -Infinity, parties: 0 }); t.heard = now; }
    if (!t) continue;
    if (now - t.heard > HUNT.forgets || p.state === 'dead' || !cutOff(f.plan, f.war, p.move.x, p.move.z)) { h.trails.delete(p.id); continue; }
    // One party for all who are together.
    if (now - t.since < HUNT.after || now - t.sentAt < HUNT.next || h.parties.some((q) => !q.home && Math.hypot(q.at.x - p.move.x, q.at.z - p.move.z) < 120)) continue;
    if (send(f, h, p, t)) { t.sentAt = now; t.parties++; for (const o of zone.players.values()) if (Math.hypot(o.move.x - p.move.x, o.move.z - p.move.z) < 60) o.outbox.push({ t: 'notice', kind: 'siege', text: t.parties > 1 ? 'Dogs again. They have not given up.' : 'Dogs, a good way off. They have your trail.' }); }
  }
  for (const id of h.trails.keys()) if (!zone.players.has(id)) h.trails.delete(id);
  h.parties = h.parties.filter((q) => tend(f, q));
}
/** From somewhere out of sight, on the side on which their place lies. */
function send(f: FrontWar, h: Hunt, p: PlayerEntity, t: Trail): boolean {
  const { zone } = f, of = groundOf(f.plan, p.move.x, p.move.z); if (!of) return false; const d = nodeOf(f.plan, of), a = Math.atan2(d.x - p.move.x, d.z - p.move.z);
  for (let i = 0; i < 14; i++) {
    const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4, x = p.move.x + Math.sin(b) * HUNT.from, z = p.move.z + Math.cos(b) * HUNT.from; if (!isWalkable(zone, x, z) || nearestTo(zone, x, z) < HUNT.from * 0.8) continue;
    const near = [...zone.players.values()].filter((o) => o.state !== 'dead' && Math.hypot(o.move.x - p.move.x, o.move.z - p.move.z) < 60).length, n = Math.max(HUNT.men[0], Math.min(HUNT.men[1], near + 2 + Math.min(1, t.parties))), tier = tierAt(f.plan, f.war, of), q: Party = { men: new Set(), prey: p.id, of, since: zone.now, at: { x: p.move.x, z: p.move.z }, seenAt: zone.now, askAt: 0, home: false }, camp = 6_000_000 + p.id * 16 + (t.parties % 16);
    for (let k = 0; k < n; k++) { const role = k < HUNT.dogs && k < n - 1 ? 'beast' : k === n - 1 ? 'shot' : 'foot', e = manOf(f, of, foeFor(role, 12, (k * 0.37) % 1) as EnemyId, tier, x + Math.cos(b) * ((k % 3) - 1) * 1.8, z - Math.sin(b) * ((k % 3) - 1) * 1.8, b + Math.PI, { party: `hunt:${p.id}`, camp }); e.awakeUntil = Infinity; q.men.add(e.id); }
    h.parties.push(q); return true;
  }
  return false;
}
/** False: there is nothing left of it. */
function tend(f: FrontWar, q: Party): boolean {
  const { zone } = f, { now } = zone, men: EnemyEntity[] = []; for (const id of q.men) { const e = zone.enemies.get(id); if (!e) q.men.delete(id); else if (e.state !== 'dead') men.push(e); } if (!men.length) return false;
  const free = men.filter((e) => e.threat.entries.size === 0); if (free.length < men.length) { q.seenAt = now; const e = men.find((o) => o.threat.entries.size > 0)!; q.at = { x: e.move.x, z: e.move.z }; }
  const p = zone.players.get(q.prey), lead = men[0]!, away = p ? Math.hypot(p.move.x - lead.move.x, p.move.z - lead.move.z) : Infinity, cut = p !== undefined && p.state !== 'dead' && cutOff(f.plan, f.war, p.move.x, p.move.z);
  // As long as he runs they are behind him; whoever gets far enough ahead, sits in the water or has crossed the line is lost to them.
  if (!q.home && cut && (away < NOSE_M || (now - q.since < 40_000 && away < HUNT.loses))) { q.at = { x: p.move.x, z: p.move.z }; q.seenAt = now; }
  if (!q.home && (now - q.seenAt > HUNT.tires || away > HUNT.loses || !cut) && free.length === men.length) { q.home = true; q.askAt = 0; }
  if (q.home) { let near = Infinity; for (const e of men) near = Math.min(near, nearestTo(zone, e.move.x, e.move.z)); if (near > 110) { for (const e of men) removeEntity(zone, e.id); return false; } }
  if (now < q.askAt || !free.length) return true; q.askAt = now + ASK_MS;
  const d = nodeOf(f.plan, q.of), to = q.home ? { x: d.x, z: d.z } : q.at, from = free[0]!.move, l = Math.hypot(to.x - from.x, to.z - from.z), k = Math.min(1, 90 / Math.max(1, l)), goal = { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k };
  if (l < 6) return true;
  const way = searchWay(zone.collision, { x: from.x, z: from.z }, goal).advance(3), path = way && way.length > 1 ? way.slice(1).map((o) => ({ x: o.x, z: o.z })) : [goal];
  free.forEach((e, i) => { e.march = { path: [{ x: e.move.x, z: e.move.z }, ...path.map((o) => ({ ...o }))], next: 1, aside: ((i % 3) - 1) * 1.6, arrived: false, siege: 'hunt', patrol: false, run: q.home ? 2.6 : HUNT.mps - (i % 3) * 0.2, gate: 0, yard: null, prowlAt: 0 }; e.ai.doing = null; requestState(e, 'march'); });
  return true;
}
/** For tests: who is out after whom. */
export const huntsNow = (zone: Zone): readonly { prey: number; men: number; home: boolean }[] => huntOf(zone).parties.map((q) => ({ prey: q.prey, men: q.men.size, home: q.home }));
