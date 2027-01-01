import type { Doing, EvadeWhy } from '@frontier/shared';
import type { EnemyEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';

/**
 * Enemy brains are an explicit state machine: each state is `enter` + `tick`, and `tick` returns
 * the next state or null to stay. States only write `wish*` and `lookYaw`; enemyMotion turns
 * those into movement. The table in systems/enemyAi.ts is exhaustive over these ids.
 *
 *   idle ⇄ roam → alert → chase ⇄ attack ⇄ cast
 *   idle ⇄ march → alert
 *                    any of these → evade → idle
 */
export type AiStateId = 'idle' | 'roam' | 'march' | 'alert' | 'chase' | 'attack' | 'cast' | 'evade' | /** After another animal, or away from one (see hunt.ts). */ 'hunt' | 'flee' | /** Has had enough, for the moment (see nerve.ts). */ 'break' | /** Somebody who is no player holds him up (see scuffle.ts). */ 'scuffle' | /** For help, the second world (see runner.ts). */ 'runs' | /** To his place behind the works, and there he waits for somebody (see stand.ts). */ 'stand';

export interface EnemyAi {
  state: AiStateId;
  /** Server time the state was entered; -1 = requested, its `enter` has not run yet. */
  since: number;
  /** When the state wants to end (state-specific). */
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
  /** 0 = its usual run, 1 = `chaseSpeed`. Worked up to while the prey runs, lost again when there is nothing to run after. */
  rush: number;
  /** Last time the prey was within reach, or stood still. */
  reachedAt: number;
  /** Side it is getting around an obstacle on, 0 = none (see steering.ts). */
  side: number;
  /** Stuck detection while walking: closest it has been to the goal, and when that improved. */
  bestDist: number;
  bestAt: number;
  /** Pulled: when the reaction delay is over. */
  reactAt: number;
  /** Last time it could attack or was getting somewhere. Standing helpless too long means evade. */
  usefulAt: number;
  /** Shuffling around while attacking: sideways drift on the ring around the target, and until when. */
  drift: number;
  nextDriftAt: number;
  /** Last time somebody hurt it, or made it angry. */
  provokedAt: number;
  /** Ranged only: no stepping back before this time, so melee players are not kited forever. */
  nextRetreatAt: number;
  /** What it is busy with while nobody disturbs it (see pastime.ts), and how many such things it has begun. */
  doing: Doing | null;
  pastimes: number;
  /** What it does as soon as it stands still, whatever the dice say. */
  errand: { doing: Doing; until: number; yaw: number } | null;
  /** Which row it stands in while there are too many of them round one person, 0 the first (fight.ts). */
  row: number;
  /** Why it is about to give up (senses.ts), for whoever sees it turn round. */
  quits: EvadeWhy | null;
}

/** A place somebody keeps to. He fights whoever comes within `r` of it; behind works, whoever is beyond them only within `over`, the length of an arm. Whoever shoots does so as far as he always does. */
export interface Stand { readonly x: number; readonly z: number; readonly r: number; /** Which way is out. */ readonly out?: number; readonly over?: number; /** Up on a platform: so high above the ground. */ readonly up?: number }

/** He stands on the other side of the works: one strikes over them, and does not go round. */
export const isBeyond = (s: Stand, p: { x: number; z: number }): boolean => s.out !== undefined && (p.x - s.x) * Math.sin(s.out) + (p.z - s.z) * Math.cos(s.out) > 0;

/** The part of a damaged town that is not safe any more: a ring around the centre. */
export interface Yard { x: number; z: number; from: number; to: number }

/** Orders of someone on a road. Reinforcements walk it once and make trouble at the gate, or in the streets behind it; patrols go back and forth. */
export interface March {
  path: readonly { x: number; z: number }[];
  next: number;
  /** Place in the formation, metres to the side of the road. */
  aside: number;
  /** Stands at the gate. */
  arrived: boolean;
  /** Which siege (or patrol) it belongs to; null once that is over, and then it leaves. */
  siege: string | null;
  patrol: boolean;
  /** m/s, for whoever is in a hurry and looks neither left nor right (see world/vale/pieces). */
  run?: number;
  /** Radius of the safe ground this road ends at; 0 for patrols. */
  gate: number;
  /** Where to prowl after arriving, and when to move on to the next corner. */
  yard: Yard | null;
  prowlAt: number;
}

export interface AiState {
  enter(zone: Zone, e: EnemyEntity): void;
  tick(zone: Zone, e: EnemyEntity): AiStateId | null;
}

export function createEnemyAi(yaw: number): EnemyAi {
  return {
    state: 'idle', since: -1, until: 0, goalX: 0, goalZ: 0, wishX: 0, wishZ: 0, wishPace: 0, pace: 0,
    lookYaw: yaw, nextLookAt: 0, rush: 0, reachedAt: 0, side: 0, bestDist: 0, bestAt: 0,
    reactAt: 0, usefulAt: 0, provokedAt: 0, drift: 0, nextDriftAt: 0, nextRetreatAt: 0, doing: null, pastimes: 0, errand: null, row: 0, quits: null,
  };
}

/** Change state from outside the AI (a pull, a hit). The AI system runs `enter` on its next turn. */
export function requestState(e: EnemyEntity, state: AiStateId): void {
  e.ai.state = state;
  e.ai.since = -1;
}

export function stopMoving(ai: EnemyAi): void {
  ai.wishX = 0;
  ai.wishZ = 0;
  ai.wishPace = 0;
}
