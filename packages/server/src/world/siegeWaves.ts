import { ENEMIES, NODES, marchRoute, type EnemyId, type SiegeStage } from '@frontier/shared';
import { isActive } from '../sim/activity.ts';
import { requestState } from '../sim/ai/types.ts';
import { createEnemy, type EnemyEntity } from '../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../sim/zone.ts';
import type { LivingWorld } from './living.ts';
import type { Siege } from './siegeState.ts';

/**
 * Reinforcements. They gather at the far end of the last road, march to the gate and make a stand
 * there. More people around means more and larger waves; without anyone to meet them none come,
 * and there is a limit to how many are on their feet, so a town is pressed but never flooded.
 */

/** Active players this far outside the node's influence still count as being there. */
const NEARBY_M = 45;
/** After this long without anyone around, the road empties. */
const GO_HOME_MS = 20_000;
/** Nobody appears closer to a player than this. */
const UNSEEN_M = 34;
const RETRY_MS = 3000;
const FILE_GAP_M = 1.5;
const ROW_GAP_M = 2.2;

const PACE: Partial<Record<SiegeStage, number>> = { skirmish: 1.3, assault: 1, climax: 0.8 };
export const waveEveryMs = (stage: SiegeStage, players: number): number => Math.max(30, 95 - 3 * players) * 1000 * (PACE[stage] ?? 1);
export const waveSize = (intensity: number, players: number): number => Math.min(8, 2 + intensity + Math.floor(players / 5));
/** Most that may be alive at a time. */
export const waveCap = (intensity: number, players: number): number => Math.min(30, 5 + 2 * intensity + players);

const isCalm = (e: EnemyEntity): boolean => e.threat.entries.size === 0;

export function runWaves(w: LivingWorld, s: Siege): void {
  const { zone } = w, { id, nodeId, stage, intensity } = s.record, node = NODES[nodeId];
  const around = [...zone.players.values()].filter((p) => isActive(zone, p) && Math.hypot(p.move.x - node.x, p.move.z - node.z) < node.influence + NEARBY_M);
  if (around.length > 0) s.attendedAt = zone.now;
  else {
    if (zone.now - s.attendedAt > GO_HOME_MS) sendHome(zone, id);
    return;
  }
  if (!PACE[stage] || zone.now < s.nextWaveAt) return;
  let marching = 0;
  for (const e of zone.enemies.values()) if (e.march?.siege === id && e.state !== 'dead') marching++;
  const size = Math.min(waveSize(intensity, around.length), waveCap(intensity, around.length) - marching);
  const route = marchRoute(nodeId, s.record.fromNodeId, w.states[nodeId].tier), start = route[0]!;
  if (size <= 0 || around.some((p) => Math.hypot(p.move.x - start.x, p.move.z - start.z) < UNSEEN_M)) { s.nextWaveAt = zone.now + RETRY_MS; return; }
  s.nextWaveAt = zone.now + waveEveryMs(stage, around.length);
  muster(zone, s, route, size);
}

function muster(zone: Zone, s: Siege, route: readonly { x: number; z: number }[], size: number): void {
  const [a, b] = [route[0]!, route[1]!], yaw = Math.atan2(b.x - a.x, b.z - a.z), sin = Math.sin(yaw), cos = Math.cos(yaw);
  const { mobLevel: [lo, hi] } = NODES[s.record.nodeId], heavy = s.record.stage !== 'skirmish' && s.record.intensity > 1;
  for (let i = 0; i < size; i++) {
    const kind: EnemyId = heavy && i === 4 ? 'brute' : 'skirmisher', def = ENEMIES[kind];
    const aside = ((i % 2) - 0.5) * 2 * FILE_GAP_M, ahead = Math.floor((size - 1 - i) / 2) * ROW_GAP_M;
    const e = createEnemy(zone.nextId(), def, Math.round((lo + hi) / 2), a.x + sin * ahead + cos * aside, a.z + cos * ahead - sin * aside, yaw, 0, null, zone.collision);
    e.march = { path: route, next: 1, aside, arrived: false, siege: s.record.id, patrol: false };
    // They have somewhere to be, whether anyone watches or not.
    e.awakeUntil = Infinity;
    requestState(e, 'march');
    addEntity(zone, e);
  }
}

/** The siege is over, or nobody is there to fight: the calm ones leave at once, the others when their fight ends. */
export function sendHome(zone: Zone, siegeId: string): void {
  for (const e of [...zone.enemies.values()]) {
    if (e.march?.siege !== siegeId || e.state === 'dead') continue;
    if (isCalm(e)) removeEntity(zone, e.id); else e.march.siege = null;
  }
}
