import type { EnemyEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';

/**
 * Enemy brains are an explicit state machine: each state is `enter` + `tick`, and `tick` returns
 * the next state or null to stay. States only write `wish*` and `lookYaw`; enemyMotion turns
 * those into movement. M2 adds chase / attack / evade here, and the exhaustive table in
 * systems/enemyAi.ts then refuses to compile until each one has a handler.
 */
export type AiStateId = 'idle' | 'roam';

export interface EnemyAi {
  state: AiStateId;
  /** Server time the state was entered (-1 = just spawned), and when it wants to end (state-specific). */
  since: number;
  until: number;
  /** Where it is walking. */
  goalX: number; goalZ: number;
  /** Desired travel direction (unit or zero) and pace as a fraction of full move speed. */
  wishX: number; wishZ: number;
  wishPace: number;
  /** Current pace; eases toward wishPace so bodies have weight. */
  pace: number;
  lookYaw: number;
  nextLookAt: number;
  /** Side last used to get around an obstacle; keeps it from dithering left/right. */
  side: number;
  /** Stuck detection while walking: closest it has been to the goal, and when that improved. */
  bestDist: number;
  bestAt: number;
}

export interface AiState {
  enter(zone: Zone, e: EnemyEntity): void;
  tick(zone: Zone, e: EnemyEntity): AiStateId | null;
}

export function createEnemyAi(yaw: number): EnemyAi {
  return {
    state: 'idle', since: -1, until: 0, goalX: 0, goalZ: 0, wishX: 0, wishZ: 0, wishPace: 0, pace: 0,
    lookYaw: yaw, nextLookAt: 0, side: 1, bestDist: 0, bestAt: 0,
  };
}

export function stopMoving(ai: EnemyAi): void {
  ai.wishX = 0;
  ai.wishZ = 0;
  ai.wishPace = 0;
}
