import { refreshWire } from './entities.ts';
import { runSpawner } from './spawner.ts';
import { runEnemyAi } from './systems/enemyAi.ts';
import { runEnemyMotion } from './systems/enemyMotion.ts';
import { runPlayerCommands } from './systems/playerCommands.ts';
import type { Zone } from './zone.ts';

export type System = (zone: Zone) => void;

/**
 * Fixed order; combat (M2) slots in where marked:
 *   player commands (movement, casts on their exact step)
 *   → [casts, projectile impacts, auras, regen] → spawner → enemy AI → enemy motion
 *   → [deaths, threat upkeep] → publish
 * Players act before enemies, so a dodge or an interrupt that arrived in time always wins the tick.
 */
const SYSTEMS: readonly System[] = [runPlayerCommands, runSpawner, runEnemyAi, runEnemyMotion, publish];

/** Advance one zone by exactly one 50 ms tick. */
export function tickZone(zone: Zone, now: number): void {
  zone.tick++;
  zone.now = now;
  for (const system of SYSTEMS) system(zone);
}

/** Re-file moved entities and refresh their public view for snapshots. */
function publish(zone: Zone): void {
  for (const e of zone.entities.values()) {
    zone.grid.update(e);
    refreshWire(e, zone.collision);
  }
}
