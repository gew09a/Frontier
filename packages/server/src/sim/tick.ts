import { runEnemyCasts } from './ai/abilities.ts';
import { runHunts } from './ai/hunt.ts';
import { runAuras } from './combat/auras.ts';
import { runPlayerSwings } from './combat/autoAttack.ts';
import { runCorpses } from './combat/death.ts';
import { runCompanions } from './combat/companions.ts';
import { runImpacts } from './combat/effects.ts';
import { runFields } from './combat/fields.ts';
import { runPlayerCasts } from './combat/playerCasts.ts';
import { runUpkeep } from './combat/resources.ts';
import { runTelegraphs } from './combat/telegraphs.ts';
import { refreshWire, type Entity } from './entities.ts';
import { forEach, type Fault } from './faults.ts';
import { closeBanks } from '../world/bank.ts';
import { runDungeon } from '../world/instances/run.ts';
import { runLivingWorld } from '../world/living.ts';
import { tellQuests } from '../world/questLog.ts';
import { runGuards } from '../world/townsfolk.ts';
import { runWays } from '../world/aldermark/ways.ts';
import { runRiders } from '../world/riding.ts';
import { runScouts } from '../world/settlements/work.ts';
import { runTownsfolk } from '../world/settlements/people.ts';
import { runTowns } from '../world/settlements/run.ts';
import { runHoldFolk, runWar } from '../world/war/run.ts';
import { runRealm } from '../world/realm/settle.ts';
import { runFinds } from '../world/finds/settle.ts';
import { runVale } from '../world/vale/folk.ts';
import { closeCounters } from '../world/vale/talk.ts';
import { tellTales } from '../world/vale/tales.ts';
import { runLife } from './regions.ts';
import { runSpawner } from './spawner.ts';
import { runEnemyAi } from './systems/enemyAi.ts';
import { runEnemyMotion } from './systems/enemyMotion.ts';
import { runPace, runPlayerCommands } from './systems/playerCommands.ts';
import { isAsleep, wakeNeighbourhoods } from './systems/sleep.ts';
import { runWaters } from './systems/waters.ts';
import type { Zone } from './zone.ts';

export type System = (zone: Zone) => void;

/**
 * Fixed order. Players act before enemies, so a dodge or an interrupt that arrived in time always
 * wins the tick; telegraphs are judged right after movement, by where everyone actually is.
 */
const SYSTEMS: readonly System[] = [
  runPlayerCommands, runPlayerCasts, runPlayerSwings, runCompanions, runGuards, runImpacts, runFields, runAuras, runWaters,
  runEnemyCasts, runTelegraphs,
  runLife, runSpawner, wakeNeighbourhoods, runHunts, runEnemyAi, runEnemyMotion,
  runUpkeep, runCorpses,
  // Last: the map changes when everyone has acted, and before anyone is told where things are.
  runLivingWorld, runVale, runRealm, runFinds, runWays, runRiders, runTownsfolk, runScouts, runTowns, runHoldFolk, runWar, runDungeon, closeBanks, closeCounters, tellQuests, tellTales, runPace, publish,
];

/**
 * Advance one zone by exactly one 50 ms tick. A system that fails as a whole does not take the
 * others along; its error is thrown at the end, so that whoever runs the loop knows.
 */
export function tickZone(zone: Zone, now: number, lateMs = 0): void {
  zone.tick++;
  zone.now = now;
  zone.lateMs = lateMs;
  let failed: Fault | null = null;
  const w = watch(zone);
  for (const system of SYSTEMS) try { const a = performance.now(); system(zone); const d = performance.now() - a; w.all += d; w.by.set(system.name, (w.by.get(system.name) ?? 0) + d); } catch (err) { failed ??= { what: system.name, e: null, err }; }
  if (failed) throw new Error(`${failed.what} in ${zone.def.id}`, { cause: failed.err });
}

interface W { all: number; n: number; by: Map<string, number> }
const watches = new Map<string, W>(); let told = 0;
function watch(zone: Zone): W {
  let w = watches.get(zone.key); if (!w) watches.set(zone.key, w = { all: 0, n: 0, by: new Map() });
  if (++w.n > 200) {
    if (w.all / 200 > Number(process.env.LAG_MS ?? 6) && told++ < 60) console.log(`LAG ${zone.key} tick ${zone.tick}: ${(w.all / 200).toFixed(1)} ms a tick; ${[...w.by].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${(v / 200).toFixed(1)}`).join(', ')}; ${[...zone.players.values()].slice(0, 5).map((p) => `${p.state} ${p.move.x.toFixed(0)}/${p.move.y.toFixed(0)}/${p.move.z.toFixed(0)}`).join(' ')}; ${zone.enemies.size} enemies, ${zone.lively.size} awake`);
    w.all = 0; w.n = 1; w.by.clear();
  }
  return w;
}
/** Re-file moved entities and refresh their public view for snapshots. */
function publish(zone: Zone): void { forEach(zone, zone.lively, 'publishing', publishOne); }
function publishOne(zone: Zone, e: Entity): void {
  if (e.kind === 'enemy' && isAsleep(zone, e)) return;
  // Signs, sacks and people who only stand there: news of them can wait a fifth of a second.
  if (zone.vale && (e.kind === 'npc' || e.kind === 'object') && e.spd === 0 && e.wire.spd === 0 && e.wire.st === e.state && (zone.tick + e.id) % 4 !== 0) return;
  zone.grid.update(e);
  refreshWire(e, zone.collision, zone.tick);
}
