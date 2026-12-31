import type { FrontDevCommand } from '@frontier/shared';
import { WAR, endsOf, freshPicket, picketName, type PicketDef } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { act } from '../world/frontline/war/run.ts';
import { runPostCommand } from './postCommands.ts';
import { warIn } from '../world/frontline/war/state.ts';

/** `/picket …`: whose the nearest one is, without the fight for it. The caller has checked that dev commands are enabled. */
export function runPicketCommand(world: World, p: PlayerEntity, cmd: Extract<FrontDevCommand, { k: 'picket' }>): { ok: boolean; text: string } {
  const zone = zoneOf(world, p), f = warIn(zone), no = (text: string) => ({ ok: false, text }), yes = (text: string) => ({ ok: true, text });
  if (!f) return no('There is no such war here. It is in the other world: The Crossing.');
  // Where the front moves there are outposts instead.
  if (f.war.front) return runPostCommand(world, p, { k: 'post', do: cmd.do });
  const far = (q: PicketDef): number => Math.hypot(q.x - p.move.x, q.z - p.move.z), d = cmd.id ? f.plan.pickets.find((q) => q.id === cmd.id) : [...f.plan.pickets].sort((a, b) => far(a) - far(b))[0];
  if (!d) return no(`There is no such checkpoint. ${f.plan.pickets.map((q) => q.id).join(', ')}`);
  const w = f.war.pickets[d.id]!, what = (): string => `${picketName(f.plan, d.id)} (${d.id}): ${f.war.pickets[d.id]!.by}, ${Math.ceil(f.war.pickets[d.id]!.men)} of theirs, ${Math.ceil(f.war.pickets[d.id]!.guard)} of ours`;
  switch (cmd.do) {
    case 'goto': setOut(zone, { player: p, to: zone.def.id, at: { x: d.x + Math.sin(d.yaw) * 60, z: d.z + Math.cos(d.yaw) * 60, yaw: d.yaw + Math.PI } }); break;
    case 'them': delete w.fight; Object.assign(w, freshPicket(f.war.now)); break;
    case 'none': if (w.by === 'them') act(f, { t: 'picket', picket: d.id, worth: 999 }); else { delete w.fight; Object.assign(w, freshPicket(f.war.now), { by: 'none', men: 0 }); } break;
    case 'ours': delete w.fight; Object.assign(w, freshPicket(f.war.now), { by: 'ours', men: 0, guard: WAR.picket.guard }); break;
    case 'attack': {
      const from = endsOf(f.plan, d.id).find((o) => f.war.nodes[o].phase === 'enemy'); if (w.by !== 'ours') return no('We don\'t hold it: use /picket ours first.'); if (!from) return no('There are no Vhar at either end of this road.');
      w.fight = { left: WAR.press.picket, came: WAR.press.picket, hold: 1, from }; break;
    }
  }
  return yes(what());
}
