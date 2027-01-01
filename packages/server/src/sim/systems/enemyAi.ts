import { evadeState } from '../ai/evade.ts';
import { alertState, attackState, castState, chaseState } from '../ai/fight.ts';
import { fleeState, huntState } from '../ai/hunt.ts';
import { marchState } from '../ai/march.ts';
import { breakState } from '../ai/nerve.ts';
import { runsState } from '../ai/runner.ts';
import { scuffleState } from '../ai/scuffle.ts';
import { standState } from '../ai/stand.ts';
import { lookForPrey } from '../ai/senses.ts';
import { stopMoving, type AiState, type AiStateId } from '../ai/types.ts';
import { idleState, roamState } from '../ai/wander.ts';
import type { EnemyEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import type { Zone } from '../zone.ts';
import { isAsleep } from './sleep.ts';

const STATES: Readonly<Record<AiStateId, AiState>> = {
  idle: idleState, roam: roamState, march: marchState, alert: alertState, chase: chaseState, attack: attackState, cast: castState, evade: evadeState, hunt: huntState, flee: fleeState, break: breakState, scuffle: scuffleState, runs: runsState, stand: standState,
};

export function setAiState(zone: Zone, e: EnemyEntity, next: AiStateId): void {
  e.ai.state = next;
  if (next !== 'idle') e.ai.doing = null;
  e.ai.since = zone.now;
  STATES[next].enter(zone, e);
}

export const runEnemyAi = (zone: Zone): void => forEach(zone, zone.awake, 'thinking', think);

/** Left alone for a moment somebody stuffs the straw back in. */
const WHOLE_AGAIN_MS = 6000;
function stand(zone: Zone, e: EnemyEntity): void {
  if (e.hp >= e.stats.maxHp || zone.now - e.lastCombatAt < WHOLE_AGAIN_MS) return;
  e.hp = e.stats.maxHp;
  e.threat.entries.clear(); e.credit.clear();
}

function think(zone: Zone, e: EnemyEntity): void {
  if (e.state === 'dead' || isAsleep(zone, e)) return;
  if (e.def.still) return stand(zone, e);
  // Coming down with a crash: whoever stands there gets a moment to see what it is.
  if (zone.now < e.arrivedAt) { stopMoving(e.ai); e.ai.usefulAt = zone.now; return; }
  // Stunned: no thoughts, no steps, and the swing in progress is lost.
  if (e.mods.stunned) {
    stopMoving(e.ai);
    e.ai.pace = 0;
    e.ai.usefulAt = zone.now;
    e.nextSwingAt = Math.max(e.nextSwingAt, zone.now + 300);
    return;
  }
  // Newly spawned, or a state was requested from outside (pull, summon).
  if (e.ai.since < 0) setAiState(zone, e, e.ai.state);
  if (e.ai.state === 'idle' || e.ai.state === 'roam' || e.ai.state === 'march' || e.ai.state === 'hunt') lookForPrey(zone, e);
  if (e.ai.since < 0) setAiState(zone, e, e.ai.state);
  // A script may have other plans for it.
  if (e.post && zone.dungeon?.command(e)) return;
  const next = STATES[e.ai.state].tick(zone, e);
  if (next) setAiState(zone, e, next);
}
