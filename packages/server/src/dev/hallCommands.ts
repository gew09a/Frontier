import { DOORSTEP_M, type FrontDevCommand } from '@frontier/shared';
import { FRONT_PLAN, HALLS, hallBoard, hallById, lifeOf, newHalls, nodeOf, wireHalls, type HallDef } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { aboutIn, finishHall, takeHalls } from '../world/frontline/halls/part.ts';
import { hallsIn, type HallsHere } from '../world/frontline/halls/state.ts';
import { warIn } from '../world/frontline/war/state.ts';

/** `/hall …`: how it stands with the halls, and every step of it without the fight. The caller has checked that dev commands are enabled. */
type Answer = { ok: boolean; text: string };
const no = (text: string): Answer => ({ ok: false, text }), yes = (text: string): Answer => ({ ok: true, text });
function describe(h: HallsHere, d: HallDef): string { const now = warIn(h.zone)?.war.now ?? 0, w = wireHalls(h.q, aboutIn(h), now).find((o) => o.id === d.id)!; return `${d.name} (${d.id}), near ${nodeOf(FRONT_PLAN, d.near).name}: ${hallBoard(FRONT_PLAN, w).line}. Cleared ${h.q[d.id]!.ever} times, ${aboutIn(h)} about this week`; }

export function runHallCommand(world: World, p: PlayerEntity, cmd: Extract<FrontDevCommand, { k: 'hall' }>): Answer {
  const land = world.zones.get('continent'), h = land && hallsIn(land), zone = zoneOf(world, p);
  if (!land || !h) return no('There are no such halls here. They are in the other world: The Crossing.');
  const at = p.outside ?? p.move, far = (d: HallDef): number => Math.hypot(d.at.x - at.x, d.at.z - at.z), d = cmd.id ? hallById(cmd.id) : [...HALLS].sort((a, b) => far(a) - far(b))[0];
  if (cmd.do === 'list') return yes(HALLS.map((o) => describe(h, o)).join('. '));
  if (!d) return no(`Which one? ${HALLS.map((o) => o.id).join(', ')}`);
  const s = h.q[d.id]!, now = warIn(land)?.war.now ?? land.now;
  switch (cmd.do) {
    case 'goto': { if (zone !== land) return no('Leave this place first.'); const out = DOORSTEP_M + 9; setOut(zone, { player: p, to: zone.def.id, at: { x: d.at.x + Math.sin(d.at.yaw) * out, z: d.at.z + Math.cos(d.at.yaw) * out, yaw: d.at.yaw + Math.PI } }); break; }
    case 'in': if (zone !== land) return no('You are already inside one.'); setOut(zone, { player: p, to: d.lives[lifeOf(s)], at: null }); break;
    // By people nobody has seen before, one after the other.
    case 'clear': for (let i = 0; i < (cmd.n ?? 1); i++) finishHall(h, d, lifeOf(h.q[d.id]!), [`dev ${now} ${h.q[d.id]!.ever}`], []); break;
    case 'warm': takeHalls(h, { ...h.q, [d.id]: { ...s, coldUntil: Math.min(s.coldUntil, now) } }, []); break;
    case 'break': takeHalls(h, { ...h.q, [d.id]: { ...s, brokenAt: now, coldUntil: 0 } }, [{ t: 'broken', hall: d.id }]); break;
    case 'mend': takeHalls(h, { ...h.q, [d.id]: newHalls([d])[d.id]! }, []); break;
  }
  return yes(describe(h, d));
}
