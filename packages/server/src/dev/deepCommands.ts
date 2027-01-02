import type { FrontDevCommand } from '@frontier/shared';
import { aggroReach, dayShare, nightAt } from '@frontier/shared';
import { deepOn, idsOf, listed, nodeOf, roundsOf, sightOf } from '@frontier/shared/frontline';
import type { EnemyEntity, PlayerEntity } from '../sim/entities.ts';
import { requestState } from '../sim/ai/types.ts';
import { addThreatTo } from '../sim/combat/threat.ts';
import { CROUCHED } from '../sim/ai/unseen.ts';
import { die } from '../sim/combat/death.ts';
import { canSee } from '../sim/combat/rules.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { raise } from '../world/frontline/deep/alarm.ts';
import { atPlace, behind, menOf, placesNear, postsNear } from '../world/frontline/deep/front.ts';
import { huntAt } from '../world/frontline/deep/hunts.ts';
import { switchDeep } from '../world/frontline/deep/part.ts';
import { begin, canRun } from '../world/frontline/deep/runner.ts';
import { coverHere } from '../world/frontline/deep/sneak.ts';
import { deepIn } from '../world/frontline/deep/state.ts';
import { atStake } from '../world/frontline/deep/trip.ts';
import { selfOf, warIn } from '../world/frontline/war/state.ts';
import { wallClock } from '../world/vale/night.ts';

/** `/deep …`: "behind the lines", on and off, and at once what takes a while. The caller has checked that dev commands are enabled. */
type Answer = { ok: boolean; text: string };
export function runDeepCommand(world: World, p: PlayerEntity, cmd: Extract<FrontDevCommand, { k: 'deep' }>): Answer {
  const zone = zoneOf(world, p), f = warIn(zone); if (!f) return { ok: false, text: 'That is in the other world: The Crossing.' };
  const d = deepIn(zone), { x, z } = p.move, m = (q: { x: number; z: number }): number => Math.round(Math.hypot(q.x - x, q.z - z));
  if (cmd.do === 'on' || cmd.do === 'off') { switchDeep(zone, cmd.do === 'on'); return { ok: true, text: cmd.do === 'on' ? 'Behind the lines is on, for everybody on this server.' : 'Behind the lines is off: the game is as it was.' }; }
  if (!deepOn()) return { ok: false, text: 'Behind the lines is off. /deep on' };
  if (cmd.do === 'list') return { ok: true, text: `You are ${behind(f, x, z) ? 'behind their line' : 'not behind their line'}. Posts near you: ${postsNear(f, x, z, 900).slice(0, 4).map((q) => `${q.name} ${m(q)} m`).join(', ') || 'none'}. Running for help: ${d.runs.map((r) => `to ${r.to.name}${r.id === null ? ', out of sight' : ''}`).join('; ') || 'nobody'}. Alarms: ${d.alarms.map((a) => `${a.people} seen, told to ${nodeOf(f.plan, a.place).name}`).join('; ') || 'none'}. Out for us: ${d.hunts.map((h) => `${h.men} of ${nodeOf(f.plan, h.of).name} (${h.kind}, ${h.phase}, ${m(huntAt(h))} m)`).join('; ') || 'nobody'}. Could be sent: ${placesNear(f, x, z).slice(0, 4).map((id) => `${nodeOf(f.plan, id).name} ${menOf(f, id).spare}`).join(', ')}.` };
  if (cmd.do === 'goto') {
    // Where the front moves the old watches are not there: a small post of theirs further in, with somebody at its fire.
    const posts = f.war.front ? postsNear(f, x, z, 1e5).filter((o) => !o.id.includes('.') && behind(f, o.x, o.z)) : [], post = posts[cmd.n ?? 0];
    if (post) { const a = Math.atan2(x - post.x, z - post.z); setOut(zone, { player: p, to: zone.def.id, at: { x: post.x + Math.sin(a) * 40, z: post.z + Math.cos(a) * 40, yaw: a + Math.PI } }); return { ok: true, text: `Behind the line, 40 m from ${post.name}, one of ${posts.length} posts.` }; }
    const all = idsOf(f.plan).flatMap((id) => roundsOf(f.plan, id).filter((r) => r.kind === 'watch')).map((r) => ({ r, at: r.path[0]! })).filter((q) => behind(f, q.at.x, q.at.z) && !atPlace(f, q.at.x, q.at.z)).sort((a, b) => m(a.at) - m(b.at)), q = all[cmd.n ?? 0]; if (!q) return { ok: false, text: 'There is nothing of theirs behind a line.' };
    const next = q.r.path[1] ?? q.at, a = Math.atan2(next.x - q.at.x, next.z - q.at.z) + Math.PI / 2; setOut(zone, { player: p, to: zone.def.id, at: { x: q.at.x + Math.sin(a) * 40, z: q.at.z + Math.cos(a) * 40, yaw: a + Math.PI } }); return { ok: true, text: `Behind the line, 40 m from a watch of ${nodeOf(f.plan, q.r.of).name}, one of ${all.length}.` };
  }
  if (cmd.do === 'run') {
    const e = [...zone.enemies.values()].filter((o): o is EnemyEntity => canRun(o) && o.state !== 'dead' && m(o.move) < 90).sort((a, b) => m(a.move) - m(b.move))[0]; if (!e) return { ok: false, text: 'None of them is within 90 m.' };
    addThreatTo(zone, e, p.id, 1); if (!begin(f, d, e, p)) return { ok: false, text: 'He has nowhere to run to.' }; requestState(e, 'runs'); return { ok: true, text: `${e.def.name} runs to ${d.runs.at(-1)!.to.name}, ${m(d.runs.at(-1)!.to)} m from you.` };
  }
  if (cmd.do === 'hide') {
    const c = CROUCHED.get(p), cover = coverHere(zone, x, z), dark = nightAt(dayShare(wallClock.now())), by = [...zone.enemies.values()].filter((o) => o.state !== 'dead' && !o.mild && m(o.move) < 60).sort((a, b) => m(a.move) - m(b.move)).slice(0, 4);
    return { ok: true, text: `Cover ${Math.round(cover * 100)}%, darkness ${Math.round(dark * 100)}%, ${c ? `crouching, seen ${Math.round(c.seen * 100)}%` : 'upright'}. ${by.map((e) => { const turn = Math.atan2(x - e.move.x, z - e.move.z) - e.move.yaw, reach = aggroReach(e.def, e.level, p.level), off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))); return `${e.def.name} at ${m(e.move)} m notices you upright from ${Math.round(reach)} m, crouching from ${sightOf(reach, { cover, dark, moves: p.spd > 0.3 }, { off, alert: false, asleep: e.ai.doing === 'sleep' }).toFixed(1)} m${canSee(zone, e, p) ? '' : ', but can\'t see you'}`; }).join('; ') || 'Nobody of theirs within 60 m'}.` };
  }
  if (cmd.do === 'trip' || cmd.do === 'die') {
    const t = d.trips.get(selfOf(p)), lost = listed(atStake(zone, p), (id) => id); if (cmd.do === 'die') { die(zone, p, null); return { ok: true, text: lost ? `You fall with this at stake: ${lost}.` : 'You fall, with nothing at stake.' }; }
    return { ok: true, text: t ? `On a trip behind their line since ${Math.round((zone.now - t.since) / 60_000)} min. Gathered: ${listed(t.got, (id) => id) || 'nothing'}. If you die now you lose: ${lost || 'nothing'}.` : 'You are on no trip behind their line.' };
  }
  const to = postsNear(f, x, z, 5000)[0]; if (!to) return { ok: false, text: 'There is no post of theirs.' };
  raise(f, d, { n: ++d.count, to, way: [], order: null, id: null, at: 0, movedAt: zone.now, who: { enemy: 'front:spear', of: to.place, tier: 0, hp: 1 }, saw: new Set([p.id]), where: { x, z }, since: zone.now, tries: 0, search: null }, cmd.n);
  return { ok: true, text: `As if somebody had told them of ${cmd.n ?? 1} here.` };
}
