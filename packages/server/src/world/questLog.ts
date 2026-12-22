import { NODE_IDS, nodeAt, nodePoints, nodeQuests, type NodeId, type QuestDef, type WireQuest } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../sim/entities.ts';
import { forEach } from '../sim/faults.ts';
import type { Zone } from '../sim/zone.ts';
import type { LivingWorld } from './living.ts';
import { siegeQuestsFor } from './siegeQuests.ts';
import type { QuestEntry, QuestLogState } from './types.ts';

/** A player's quest log: pure state changes, and what the client is told about them. */

export const findQuest = (p: PlayerEntity, id: string): QuestEntry | undefined => p.quests.active.find((q) => q.def.id === id);

/** What a node has to offer this player now: its standing quests, and what a siege makes necessary. */
export const questsAt = (w: LivingWorld, id: NodeId, p: PlayerEntity): QuestDef[] => [...siegeQuestsFor(w, id, p), ...standing(id, w.states[id])];

const made = new Map<string, readonly QuestDef[]>();
/** The same few quests, asked for all the time: made once per node and situation. */
function standing(id: NodeId, s: { ruined: boolean; owner: string }): readonly QuestDef[] {
  const key = `${id}:${s.owner}:${s.ruined}`;
  let list = made.get(key);
  if (!list) made.set(key, list = nodeQuests(id, s));
  return list;
}

/** Any standing quest by id, whether or not its node offers it at the moment. */
export function standingQuest(id: string): QuestDef | null {
  for (const node of NODE_IDS) {
    if (!id.endsWith(`:${node}`)) continue;
    for (const ruined of [false, true]) {
      const def = nodeQuests(node, { ruined, owner: 'player' }).find((q) => q.id === id);
      if (def) return def;
    }
  }
  return null;
}

export function replaceActive(p: PlayerEntity, active: QuestLogState['active']): void {
  p.quests = { ...p.quests, active };
}

export function addProgress(p: PlayerEntity, id: string, n: number): QuestEntry | null {
  const q = findQuest(p, id);
  if (!q || q.status === 'ready') return null;
  const progress = Math.max(0, Math.min(q.def.objective.count, q.progress + n));
  const next: QuestEntry = { ...q, progress, status: progress >= q.def.objective.count ? 'ready' : 'active' };
  replaceActive(p, p.quests.active.map((x) => (x === q ? next : x)));
  return next;
}

/** Credit a kill to every quest it counts for. */
export function creditKill(p: PlayerEntity, e: EnemyEntity): void {
  const where = nodeAt(e.move.x, e.move.z);
  for (const q of p.quests.active) {
    const o = q.def.objective;
    if (q.status === 'ready' || o.t !== 'kill' || q.def.node !== where || (o.enemy !== null && o.enemy !== e.def.id)) continue;
    addProgress(p, q.def.id, 1);
  }
}

/** Put the crate down, or have it knocked out of your hands. The quest goes on. */
export function dropCrate(p: PlayerEntity): void {
  p.carrying = null;
}

/** Where the map arrow points right now. */
function goalOf(zone: Zone, p: PlayerEntity, q: QuestEntry, engine: number | null): WireQuest['goal'] {
  if (q.status === 'ready') { const { x, z } = nodePoints(q.def.giver).giver; return { x, z, r: 4 }; }
  const o = q.def.objective;
  if (o.t === 'interact') { const e = zone.npcs.get(engine ?? -1); return e ? { x: e.move.x, z: e.move.z, r: 4 } : null; }
  if (o.t !== 'deliver') return null;
  const role = p.carrying === q.def.id ? 'storehouse_chest' : 'supply_crate';
  const at = p.carrying === q.def.id ? o.to : o.from;
  // The object itself, not its nominal place: buildings may have pushed it aside.
  for (const id of zone.living?.people[at] ?? []) {
    const e = zone.npcs.get(id);
    if (e?.role === role) return { x: e.move.x, z: e.move.z, r: 3 };
  }
  const { x, z } = nodePoints(at).storehouse;
  return { x, z, r: 4 };
}

/** What was last sent, so that the log goes out exactly when something in it changed. */
const told = new WeakMap<PlayerEntity, { quests: QuestLogState; carrying: string | null; version: number; engine: number | null }>();

/** Looking for the nearest engine is for once in a while; the arrow can be a second behind. */
const AIM_EVERY_TICKS = 20;

/** The siege engine a saboteur is sent to: the nearest that stands, and then that one until it burns. */
function aimAt(zone: Zone, p: PlayerEntity, now: number | null): number | null {
  const q = p.quests.active.find((o) => o.status === 'active' && o.def.objective.t === 'interact');
  if (!q || !zone.living) return null;
  const old = now === null ? undefined : zone.npcs.get(now);
  if (old?.node === q.def.node && old.state !== 'dead') return now;
  if (now === null && (zone.tick + p.id) % AIM_EVERY_TICKS !== 0) return null;
  let best: number | null = null, bestD = Infinity;
  for (const e of zone.npcs.values()) {
    if (e.role !== 'siege_engine' || e.state === 'dead' || e.node !== q.def.node) continue;
    const d = Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z);
    if (d < bestD) { best = e.id; bestD = d; }
  }
  return best;
}

/** The client starts from nothing (joined, came back): send the log again. */
export const forgetTold = (p: PlayerEntity): void => { told.delete(p); };

/** Zone system: one `quests` message per player whose log, crate or goals changed this tick. */
export const tellQuests = (zone: Zone): void => forEach(zone, zone.players, 'telling quests', tellOne);

function tellOne(zone: Zone, p: PlayerEntity): void {
  // The log travels along to the training ground, where nothing on it can progress.
  const version = zone.living?.version ?? 0;
  const last = told.get(p), engine = aimAt(zone, p, last?.engine ?? null);
  if (last && last.quests === p.quests && last.carrying === p.carrying && last.version === version && last.engine === engine) return;
  told.set(p, { quests: p.quests, carrying: p.carrying, version, engine });
  // Someone who has never had a quest needs no empty log.
  if (!last && p.quests.active.length === 0) return;
  p.outbox.push({ t: 'quests', log: p.quests.active.map((q) => ({ def: q.def, progress: q.progress, status: q.status, goal: goalOf(zone, p, q, engine) })), carrying: p.carrying });
}
