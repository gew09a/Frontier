import { groundFor } from '@frontier/shared';
import type { Zone } from '../../sim/zone.ts';
import { runBosses } from './bosses.ts';
import { runCalls } from './calls.ts';
import { catchUp } from './foes.ts';
import { runFalls } from './falls.ts';
import { runBesides, runGuise } from './guise.ts';
import { runHazards } from './hazards.ts';
import { chooseBed, tellDungeon } from './life.ts';
import { runClocks, runHiding, runLines, runSenses } from './pulse.ts';
import { runLifts } from './lifts.ts';
import { runRides } from './rides.ts';
import { runRounds } from './rounds.ts';
import { happen, runPending, runWeighing } from './script.ts';
import { runWaters } from './waters.ts';

/** Zone system: one dungeon, one tick. After everybody has moved and struck, before anybody is told. */
export function runDungeon(zone: Zone): void {
  const life = zone.dungeon;
  if (!life) return;
  runClocks(life);
  runLines(life);
  runBosses(life);
  runPending(life);
  runWeighing(life);
  runHazards(life);
  runWaters(life);
  runLifts(life);
  runRides(life);
  runFalls(life);
  runSenses(life);
  runCalls(life);
  runRounds(life);
  runHiding(life);
  runGuise(life);
  runBesides(life);
  if (zone.tick % 10 === 0) {
    const ground = groundFor(life.def);
    for (const p of zone.players.values()) { const room = ground.roomAt(p.move.x, p.move.z); if (room && !life.rooms.has(room.id)) { life.rooms.add(room.id); happen(life, `enter:${room.id}`); } }
  }
  if (zone.tick % 20 === 0) chooseBed(life);
  if (zone.tick % 40 === 0) catchUp(life);
  tellDungeon(life);
}
