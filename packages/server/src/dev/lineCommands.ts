import type { FrontDevCommand } from '@frontier/shared';
import { SQUADS, borderOf, burn, fallen, groundOf, nodeOf, ourWorks, oursAt, phasesOf, viewAt, worksOf, type BorderId, type Stretch } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { ourPartiesNear } from '../world/frontline/line/ours.ts';
import { partiesNear } from '../world/frontline/line/traffic.ts';
import { warIn } from '../world/frontline/war/state.ts';

/** `/line …`: before the line of the Vhar, and through it, without the fight. The caller has checked that dev commands are enabled. */
type Answer = { ok: boolean; text: string };
export function runLineCommand(world: World, p: PlayerEntity, cmd: Extract<FrontDevCommand, { k: 'line' }>): Answer {
  const zone = zoneOf(world, p), f = warIn(zone), l = f?.war.line; if (!f || !l) return { ok: false, text: 'There is no such line here. It is in the other world: The Crossing.' };
  const all: Stretch[] = (Object.keys(l.fronts) as BorderId[]).flatMap((id) => borderOf(f.plan, id)!.stretches.filter((s) => s.gate >= 0)), roads = all.filter((s) => s.road), far = (s: Stretch): number => Math.hypot(s.x - p.move.x, s.z - p.move.z), name = (s: Stretch): string => `${nodeOf(f.plan, s.a).name} and ${nodeOf(f.plan, s.b).name}`;
  if (cmd.do === 'list') return { ok: true, text: `${all.length} stretches. Roads: ${roads.map((s, i) => `${i} between ${name(s)} (${viewAt(l, s, f.war.now)!.look}, step ${viewAt(l, s, f.war.now)!.step})`).join('; ')}. You stand on the ground of ${groundOf(f.plan, p.move.x, p.move.z) ?? 'nobody'}.` };
  if (cmd.do === 'ours') {
    const list = oursAt(f.plan, phasesOf(f.war)).filter((w) => w.stretch.road), w = cmd.n !== undefined ? list[cmd.n] : [...list].sort((a, b) => far(a.stretch) - far(b.stretch))[0]; if (!w) return { ok: false, text: 'There is nothing of ours along any border.' };
    const o = ourWorks(w).posts[0]!, d = 22; setOut(zone, { player: p, to: zone.def.id, at: { x: o.x + Math.sin(o.yaw) * d, z: o.z + Math.cos(o.yaw) * d, yaw: o.yaw + Math.PI } }); return { ok: true, text: `Before our ${w.kind === 'post' ? 'post' : 'line'} between ${name(w.stretch)}, ${list.length} in all.` };
  }
  if (cmd.do === 'meet') {
    const { x, z } = p.move, all = [...partiesNear(f, x, z, 4000), ...ourPartiesNear(f, x, z, 4000)].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)), q = cmd.n !== undefined ? all[cmd.n] : all.find((o) => o.id.includes('/gang')) ?? all[0]; if (!q) return { ok: false, text: 'Nobody is about there. Whoever is far from everybody is not even counted.' };
    setOut(zone, { player: p, to: zone.def.id, at: { x: q.x + 26, z: q.z + 12, yaw: Math.atan2(-26, -12) } }); return { ok: true, text: `Beside ${q.id}, one of ${all.length}.` };
  }
  const s = cmd.do === 'goto' && cmd.n !== undefined ? roads[cmd.n] : [...(cmd.do === 'goto' ? roads : all)].sort((a, b) => far(a) - far(b))[0]; if (!s) return { ok: false, text: 'There is no such stretch.' };
  const held = l.fronts[s.border]!.held, g = worksOf(s, held).gate;
  if (cmd.do === 'goto') { setOut(zone, { player: p, to: zone.def.id, at: { x: g.x + Math.sin(g.yaw) * 62, z: g.z + Math.cos(g.yaw) * 62, yaw: g.yaw + Math.PI } }); return { ok: true, text: `Before the line between ${name(s)}.` }; }
  let next = l; if (cmd.do === 'shut') { const { [s.id]: _gone, ...rest } = l.stretches; next = { ...l, stretches: rest }; } else for (const m of [...SQUADS.gate, ...SQUADS.back]) next = fallen(f.plan, next, s.id, m, f.war.now).line;
  if (cmd.do === 'burn') next = burn(next, s.id, f.war.now);
  f.war = { ...f.war, line: next }; return { ok: true, text: `The stretch between ${name(s)}: ${viewAt(next, s, f.war.now)!.look}.` };
}
