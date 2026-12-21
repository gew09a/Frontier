import type { AiState, AiStateId } from '../ai/types.ts';
import { idleState, roamState } from '../ai/wander.ts';
import type { EnemyEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';

const STATES: Readonly<Record<AiStateId, AiState>> = { idle: idleState, roam: roamState };

/** Every transition goes through here, including ones forced from outside (aggro, death, leash). */
export function setAiState(zone: Zone, e: EnemyEntity, next: AiStateId): void {
  e.ai.state = next;
  e.ai.since = zone.now;
  STATES[next].enter(zone, e);
}

export function runEnemyAi(zone: Zone): void {
  for (const e of zone.enemies.values()) {
    if (e.state === 'dead') continue;
    // Just spawned: run the enter hook once so the first pause is randomised too.
    if (e.ai.since < 0) setAiState(zone, e, e.ai.state);
    const next = STATES[e.ai.state].tick(zone, e);
    if (next) setAiState(zone, e, next);
  }
}
