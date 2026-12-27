import { groundOf } from '@frontier/shared';
import type { Zone } from '../../sim/zone.ts';
import { runBosses } from './bosses.ts';
import { catchUp } from './foes.ts';
import { runHazards } from './hazards.ts';
import { tellDungeon } from './life.ts';
import { happen, runPending, runWeighing } from './script.ts';
import { runLifts } from './lifts.ts';
import { runStill } from './still.ts';
import { runWaters } from './waters.ts';

/** Zone system: one dungeon, one tick. After everybody has moved and struck, before anybody is told. */
export function runDungeon(zone: Zone): void {
  const life = zone.dungeon;
  if (!life) return;
  runLifts(life);
  runBosses(life);
  runPending(life);
  runWeighing(life);
  runStill(life);
  runHazards(life);
  runWaters(life);
  if (zone.tick % 10 === 0) {
    const ground = groundOf(life.def.id);
    for (const p of zone.players.values()) { const room = ground.roomAt(p.move.x, p.move.z); if (room && !life.rooms.has(room.id)) { life.rooms.add(room.id); happen(life, `enter:${room.id}`); } }
  }
  if (zone.tick % 40 === 0) catchUp(life);
  tellDungeon(life);
}
