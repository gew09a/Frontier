import { groundFor } from '@frontier/shared';
import type { Zone } from '../../sim/zone.ts';
import { runBosses } from './bosses.ts';
import { catchUp } from './foes.ts';
import { runFalls } from './falls.ts';
import { runHazards } from './hazards.ts';
import { tellDungeon } from './life.ts';
import { happen, runPending, runWeighing } from './script.ts';
import { runWaters } from './waters.ts';

/** Zone system: one dungeon, one tick. After everybody has moved and struck, before anybody is told. */
export function runDungeon(zone: Zone): void {
  const life = zone.dungeon;
  if (!life) return;
  runBosses(life);
  runPending(life);
  runWeighing(life);
  runHazards(life);
  runWaters(life);
  runFalls(life);
  if (zone.tick % 10 === 0) {
    const ground = groundFor(life.def);
    for (const p of zone.players.values()) { const room = ground.roomAt(p.move.x, p.move.z); if (room && !life.rooms.has(room.id)) { life.rooms.add(room.id); happen(life, `enter:${room.id}`); } }
  }
  if (zone.tick % 40 === 0) catchUp(life);
  tellDungeon(life);
}
