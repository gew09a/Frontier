import { CONTINENT, TICK_MS, type ClassId, type ClientMsg, type ServerMsg } from '@frontier/shared';
import { queueAction, type ActionIntent } from '../src/sim/control.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import type { Hands } from './findPlay.ts';

/** Somebody on the continent whose hands and feet a test moves. */
export interface Walker extends Hands { heard: ServerMsg[]; notices: string[] }
export function walker(classId: ClassId = 'warrior', name = 'Una'): Walker {
  const world = createWorld([CONTINENT], 11, 0, { start: 'continent' }), zone = world.zones.get('continent')!, p = spawnPlayer(zone, name, classId), heard: ServerMsg[] = [], notices: string[] = [];
  let now = 0;
  p.god = true;
  const run = (ms: number): void => { for (let t = 0; t < ms; t += TICK_MS) { tickWorld(world, now += TICK_MS); for (const m of p.outbox) { heard.push(m); if (m.t === 'notice') notices.push(m.text); } p.outbox.length = 0; } };
  return {
    zone, p, heard, notices, run,
    go(x, z) { teleportPlayer(zone, p, x, z); run(300); },
    say(m: ClientMsg) { if (!queueAction(p.control, m as ActionIntent, now)) throw new Error(`the server did not take ${m.t}`); run(150); },
    last: (t) => heard.findLast((m) => m.t === t) as never,
  };
}
