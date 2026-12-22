import { BOSS_CAMP, LIBERATE_NODE_XP, NODES, RAZE_NODE_XP, STRONGHOLD_NAMES, neighbors, razeStronghold, type NodeId } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../sim/entities.ts';
import type { SpawnSlot, Zone } from '../sim/zone.ts';
import { giveNodeXp } from './growth.ts';
import { cry, mutateNodes, proclaim, type LivingWorld } from './living.ts';

/** Share of the garrison that has to be down for the walls to fall with the commander. */
const GARRISON_BROKEN = 0.7;
/** After the commander dies, this long to finish off the rest. */
const RAZE_WINDOW_MS = 120_000;
/** Reinforcements wait outside while players are in the stronghold, but not forever. */
const PATIENCE_MS = 150_000;
/** Nobody appears closer to a player than this. */
const ELBOW_ROOM = 14;

/** Part of a garrison went down (or its commander): does the stronghold fall? */
export function onGarrisonLoss(w: LivingWorld, e: EnemyEntity, slot: SpawnSlot): void {
  const { node: id, role } = slot.spawn;
  if (!id || (role !== 'garrison' && role !== 'commander') || slot.retired) return;
  const { zone } = w;
  if (role === 'commander') {
    if (NODES[id].kind === 'heartland') return proclaim(w, `${e.def.name} of ${NODES[id].name} has been slain! The fires burn on, but the Heartland has felt it.`);
    w.commanderDownUntil[id] = zone.now + RAZE_WINDOW_MS;
  }
  if (zone.now > (w.commanderDownUntil[id] ?? 0)) return;
  const garrison = zone.slots.filter((s) => s.spawn.node === id && s.spawn.role === 'garrison');
  const down = garrison.filter((s) => s.entityId === null).length;
  if (down >= garrison.length * GARRISON_BROKEN) return raze(w, id);
  if (role === 'commander') {
    const left = Math.ceil(garrison.length * GARRISON_BROKEN) - down;
    tellInside(w, id, `The commander has fallen! Bring down ${left} more of the garrison before they rally.`);
  }
}

function raze(w: LivingWorld, id: NodeId): void {
  delete w.commanderDownUntil[id];
  const r = mutateNodes(w, (states) => razeStronghold(states, id));
  if (!r.ok) return;
  w.store.count('razes', id);
  const { name } = NODES[id];
  cry(w, r.liberated ? `${name} has been liberated! Its ruins are free for settlers.` : `The ${STRONGHOLD_NAMES[r.from]} at ${name} has been broken down to an ${STRONGHOLD_NAMES[r.to]}!`.replace('an Keep', 'a Keep'));
  for (const nb of neighbors(id)) if (w.states[nb].owner === 'player') giveNodeXp(w, nb, RAZE_NODE_XP);
  if (r.liberated) giveNodeXp(w, id, LIBERATE_NODE_XP);
}

function tellInside(w: LivingWorld, id: NodeId, text: string): void {
  for (const p of w.zone.players.values()) if (isInside(p, id)) p.outbox.push({ t: 'notice', text, kind: 'zone' });
}

const isInside = (p: PlayerEntity, id: NodeId): boolean => Math.hypot(p.move.x - NODES[id].x, p.move.z - NODES[id].z) < NODES[id].radius + 6;

/** May this enemy appear now? Asked when its respawn time has come. */
export function mayAppear(zone: Zone, slot: SpawnSlot): boolean {
  const { spawn } = slot;
  // Nobody holds Morghul back by standing in his place. They have been warned.
  if (spawn.camp === BOSS_CAMP) return true;
  for (const p of zone.players.values()) {
    if (p.state !== 'dead' && Math.hypot(p.move.x - spawn.x, p.move.z - spawn.z) < ELBOW_ROOM) return false;
  }
  if (!spawn.node || spawn.role === 'raider' || spawn.role === 'siege' || zone.now > slot.respawnAt + PATIENCE_MS) return true;
  for (const p of zone.players.values()) if (p.state !== 'dead' && isInside(p, spawn.node)) return false;
  return true;
}
