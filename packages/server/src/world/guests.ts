import { GUEST_BOSS_CAMP, NODES, NODE_IDS, guestBossSpawn, patrolRoute, patrolSpawns, type NodeId, type NodeSpawn } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../sim/entities.ts';
import type { SpawnSlot, Zone } from '../sim/zone.ts';
import { cry, type LivingWorld } from './living.ts';
import { removeModifier } from './modifiers.ts';
import { refreshSpawns } from './reshape.ts';
import { arriveBoss } from './siegeBoss.ts';
import type { ModifierRecord } from './types.ts';

/**
 * Enemies the dungeon master sends outside of sieges: a boss in the open, patrols on a road. They
 * are modifiers with an end, and like everything else that stands around a node they are part of
 * its spawn list. When the modifier goes, so do they.
 */
const isGuest = (m: ModifierRecord): boolean => m.kind === 'boss' || m.kind === 'patrol';

export function guestsOf(w: LivingWorld, id: NodeId): NodeSpawn[] {
  return w.war.modifiers.flatMap((m) => (m.node !== id || !isGuest(m) ? [] : m.kind === 'boss' ? [guestBossSpawn(id)] : m.payload.from ? patrolSpawns(m.payload.from, id, m.payload.strength ?? 1) : []));
}

/** Bring the spawn lists in line with the modifiers. Cheap when nothing has changed. */
export function settleGuests(w: LivingWorld, boot = false): void {
  const { war } = w;
  if (war.guests.of === war.modifiers) return;
  war.guests.of = war.modifiers;
  for (const id of NODE_IDS) {
    const key = war.modifiers.filter((m) => m.node === id && isGuest(m)).map((m) => `${m.id}:${m.payload.strength ?? ''}`).join();
    if (key === (war.guests.keys[id] ?? '')) continue;
    war.guests.keys[id] = key;
    refreshSpawns(w, id, boot);
  }
}

export const guestBoss = (w: LivingWorld): ModifierRecord | undefined => w.war.modifiers.find((m) => m.kind === 'boss');

/** Someone from a spawn list has just appeared. Some of them need more than a place to stand. */
export function onAppear(zone: Zone, e: EnemyEntity, { spawn }: SpawnSlot): void {
  if (spawn.role === 'patrol' && spawn.node) return walkTheRoad(zone, e, spawn.node);
  if (e.def.rank !== 'boss' || !zone.living) return;
  if (spawn.camp === GUEST_BOSS_CAMP) e.name = guestBoss(zone.living)?.payload.label ?? e.name;
  arriveBoss(zone, e);
}

function walkTheRoad(zone: Zone, e: EnemyEntity, node: NodeId): void {
  const m = zone.living?.war.modifiers.find((o) => o.kind === 'patrol' && o.node === node && patrolSpawns(o.payload.from!, node, o.payload.strength ?? 1).some((s) => s.camp === e.slot?.spawn.camp));
  if (!m?.payload.from) return;
  const path = patrolRoute(m.payload.from, node);
  let next = 1;
  for (let i = 1; i < path.length; i++) if (Math.hypot(path[i]!.x - e.move.x, path[i]!.z - e.move.z) < Math.hypot(path[next]!.x - e.move.x, path[next]!.z - e.move.z)) next = i;
  e.march = { path, next, aside: e.id % 2 ? 1.3 : -1.3, arrived: false, siege: m.id, patrol: true, gate: 0, yard: null, prowlAt: 0 };
}

const NAMES_IN_THE_SONG = 3;

export function onGuestDied(w: LivingWorld, e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]): void {
  if (slot?.spawn.camp !== GUEST_BOSS_CAMP || !slot.spawn.node) return;
  const heroes = earners.slice(0, NAMES_IN_THE_SONG).map((p) => p.name), others = earners.length - heroes.length;
  cry(w, `${e.name} has been slain near ${NODES[slot.spawn.node].name}${heroes.length === 0 ? '' : ` by ${heroes.join(', ')}${others > 0 ? ` and ${others} more` : ''}`}!`);
  removeModifier(w, 'boss');
}
