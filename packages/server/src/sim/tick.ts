import { runEnemyCasts } from './ai/abilities.ts';
import { runAuras } from './combat/auras.ts';
import { runPlayerSwings } from './combat/autoAttack.ts';
import { runCorpses } from './combat/death.ts';
import { runImpacts } from './combat/effects.ts';
import { runPlayerCasts } from './combat/playerCasts.ts';
import { runUpkeep } from './combat/resources.ts';
import { runTelegraphs } from './combat/telegraphs.ts';
import { refreshWire } from './entities.ts';
import { runLivingWorld } from '../world/living.ts';
import { tellQuests } from '../world/questLog.ts';
import { runGuards } from '../world/townsfolk.ts';
import { runSpawner } from './spawner.ts';
import { runEnemyAi } from './systems/enemyAi.ts';
import { runEnemyMotion } from './systems/enemyMotion.ts';
import { runPace, runPlayerCommands } from './systems/playerCommands.ts';
import { isAsleep, wakeNeighbourhoods } from './systems/sleep.ts';
import type { Zone } from './zone.ts';

export type System = (zone: Zone) => void;

/**
 * Fixed order. Players act before enemies, so a dodge or an interrupt that arrived in time always
 * wins the tick; telegraphs are judged right after movement, by where everyone actually is.
 */
const SYSTEMS: readonly System[] = [
  runPlayerCommands, runPlayerCasts, runPlayerSwings, runGuards, runImpacts, runAuras,
  runEnemyCasts, runTelegraphs,
  runSpawner, wakeNeighbourhoods, runEnemyAi, runEnemyMotion,
  runUpkeep, runCorpses,
  // Last: the map changes when everyone has acted, and before anyone is told where things are.
  runLivingWorld, tellQuests, runPace, publish,
];

/** Advance one zone by exactly one 50 ms tick. */
export function tickZone(zone: Zone, now: number): void {
  zone.tick++;
  zone.now = now;
  for (const system of SYSTEMS) system(zone);
}

/** Re-file moved entities and refresh their public view for snapshots. */
function publish(zone: Zone): void {
  for (const e of zone.entities.values()) {
    if (e.kind === 'enemy' && isAsleep(zone, e)) continue;
    zone.grid.update(e);
    refreshWire(e, zone.collision, zone.tick);
  }
}
