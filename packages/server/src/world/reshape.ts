import {
  NODES, copyMoveState, createMoveState, isRefuge, neighbors, nodeLayout, nodePoints, nodeSpawns, resolveCollisions, structureColliders,
  type Collider, type NodeId, type NodeSpawn, type NodeState,
} from '@frontier/shared';
import type { SafeCircle } from '../sim/safe.ts';
import { teleportPlayer } from '../sim/teleport.ts';
import { createSlot, removeEntity, type SpawnSlot } from '../sim/zone.ts';
import type { LivingWorld } from './living.ts';
import { findFreeSpot } from './reach.ts';
import { guestsOf } from './guests.ts';
import { refugeWanted } from './refuge.ts';
import { armyOf, makeWay } from './siegeArmy.ts';
import { populateNode } from './townsfolk.ts';

/** Everything about a node that is built, guarded or lived in follows from these four. */
export const shapeKey = (s: NodeState): string => `${s.owner}:${s.tier}:${s.stronghold}:${s.ruined}`;

const structures = new Map<string, readonly Collider[]>();

/** Laying out a city takes milliseconds, and the result never changes: do it once per process. */
function collidersOf(id: NodeId, s: NodeState): readonly Collider[] {
  const key = `${id}:${shapeKey(s)}`;
  let list = structures.get(key);
  if (!list) structures.set(key, list = structureColliders(nodeLayout(id, s)));
  return list;
}

/** A new army takes a while to arrive when players were the reason for the change. */
const GARRISON_ARRIVES_MS = 90_000;
const RAIDERS_ARRIVE_MS = 8000;
/** Small circle around a waystone that no enemy enters, so nobody dies while loading in. */
const WAYSTONE_SAFE = 7;

/** Rebuild one node to match its state. Called by `settle` and at boot, by nobody else. */
export function reshapeNode(w: LivingWorld, id: NodeId, boot = false): void {
  const { zone, states } = w;
  const next = collidersOf(id, states[id]);
  zone.collision.swap(w.colliders[id] ?? [], next);
  w.colliders[id] = next;
  w.shapes[id] = shapeKey(states[id]);
  updateSafeZones(w);
  refreshSpawns(w, id, boot);
  // Camps around a node thicken with every enemy neighbour.
  if (!boot) for (const nb of neighbors(id)) refreshSpawns(w, nb, false);
  populateNode(w, id);
  if (!boot) clearTheWay(w, id);
}

function updateSafeZones(w: LivingWorld): void {
  w.zone.safe = Object.values(w.states).filter((s) => s.owner !== 'ai').map((s): SafeCircle => {
    const { x, z } = NODES[s.id], town = isRefuge(s), want = refugeWanted(w, s.id), old = w.zone.safe.find((c) => c.node === s.id && c.town);
    // Growing over somebody's head is not how it is won back: that is up to `tendRefuges`.
    return { node: s.id, x, z, r: town ? Math.min(want, old?.r ?? want) : WAYSTONE_SAFE, town };
  });
}

const spawnKey = (s: SpawnSlot['spawn']): string => `${s.role}:${s.camp}:${s.enemy}:${s.level}:${s.x.toFixed(2)}:${s.z.toFixed(2)}`;

/**
 * Swap a node's spawn list. What exists in both stays untouched, so a neighbour's change does not
 * blink away the camp someone is fighting. Leftovers vanish at once when calm, otherwise when
 * their fight is over.
 */
export function refreshSpawns(w: LivingWorld, id: NodeId, boot: boolean): void {
  const { zone } = w;
  const wanted = new Map([...makeWay(w, id, nodeSpawns(id, w.states)), ...armyOf(w, id), ...guestsOf(w, id)].map((s) => [spawnKey(s), s]));
  zone.slots = zone.slots.filter((slot) => {
    if (slot.spawn.node !== id || wanted.delete(spawnKey(slot.spawn))) return true;
    slot.retired = true;
    const e = slot.entityId === null ? undefined : zone.enemies.get(slot.entityId);
    if (e && e.state === 'idle') removeEntity(zone, e.id);
    return false;
  });
  // A boss is never late: the moment he is announced, he is there.
  const arrival = (s: NodeSpawn): number => (boot || s.enemy === 'worldboss' ? 0 : zone.now + (s.role === 'garrison' || s.role === 'commander' ? GARRISON_ARRIVES_MS : RAIDERS_ARRIVE_MS));
  for (const s of wanted.values()) zone.slots.push(createSlot(s, arrival(s)));
}

/** Farther than this and a move has to look like one. */
const NUDGE_M = 3;

/** Nobody ends up inside a new wall, or in a courtyard without an exit. */
function clearTheWay(w: LivingWorld, id: NodeId): void {
  const { zone } = w, node = NODES[id];
  for (const p of zone.players.values()) {
    if (Math.hypot(p.move.x - node.x, p.move.z - node.z) > node.radius + 8) continue;
    const spot = findFreeSpot(zone.collision, id, p.move.x, p.move.z, p.radius, NUDGE_M);
    if (!spot) {
      const home = nodePoints(id).respawn;
      teleportPlayer(zone, p, home.x, home.z);
    } else if (spot.x !== p.move.x || spot.z !== p.move.z) {
      // Close enough for the client to ease into it; its commands and casts stay valid.
      copyMoveState(createMoveState(spot.x, spot.z, p.move.yaw, zone.collision), p.move);
    }
  }
  for (const e of zone.enemies.values()) {
    if (Math.hypot(e.move.x - node.x, e.move.z - node.z) > node.radius + 8) continue;
    const free = resolveCollisions(zone.collision, e.move.x, e.move.z, e.radius);
    e.move.x = free.x;
    e.move.z = free.z;
  }
}
