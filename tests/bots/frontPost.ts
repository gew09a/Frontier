import { CONTINENT, resolveCollisions, type ClassId } from '@frontier/shared';
import { frontOf, layNow, homeOf, outpostNet, type OutpostId } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { outpostSpawn, warOf } from '../../packages/server/src/world/frontline/outposts/state.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { partyCommand } from '../../packages/server/src/world/party/parties.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';
import { firstFor } from './alone.ts';
import { createArena, type SimPlayer } from './arena.ts';
import { NEWCOMER } from './front.ts';
import { dress } from './frontPower.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';
import { lone, wakeful, wouldWake } from './lone.ts';
import { CARELESS, GOOD, INTERRUPT, answers, dodge, gap, mine, ready, type Skill } from './rotations.ts';

/**
 * One to three people and a small post of their ring, on the real land: they come from our side, take on whoever sits there, get their breath back, stand at the fire until our banner is up,
 * and stay until our men have joined it. Whoever falls gets up 90 m away and comes back. Says what it took, who else came running, and how many of them were on them at once.
 *   WORLD=frontline FRONT=1 DEEP=1 npx tsx tests/bots/frontPost.ts [classes warrior, or warrior+mage+ranger] [post o711, or any: another one beside our own line for every seed] [seeds 5] [power 100]     TRACE=1 step by step
 * Of three seeds one plays well, one is on his first evenings, one never steps out of anything.
 */
const [who = 'warrior', which = 'any', seeds = '5', power = '100'] = process.argv.slice(2), FALLS = 6, PEOPLE_ARE: readonly Skill[] = [GOOD, NEWCOMER, CARELESS];
interface P { x: number; z: number }
const far = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
installRealLand();
for (let seed = 1; seed <= Number(seeds); seed++) {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), { zone } = a, f = warIn(zone)!, net = outpostNet(f.plan), home = homeOf(f.plan), skill = PEOPLE_ARE[seed % 3]!; a.run(3000);
  const l = layNow(frontOf(f.plan, f.war)!), small = net.sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && l.front[i] && !l.camp[i] && net.near[i]!.some((j) => l.side[j] === 'ours') && warOf(f).posts[s.post.id]!.men >= 1 ? [s.post] : [])), d = which === 'any' ? small[(seed * 7) % small.length]! : net.sites.find((s) => s.id === which)!.post!, war = () => warOf(f).posts[d.id]!;
  const to = Math.atan2(home.x - d.x, home.z - d.z), from = [90, 65, 50].flatMap((r) => [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3.1].map((t) => ({ x: d.x + Math.sin(to + t) * r, z: d.z + Math.cos(to + t) * r }))).find((p) => { const c = resolveCollisions(zone.collision, p.x, p.z, 0.5), w = searchWay(zone.collision, c, d).advance(20_000); return w !== null && w.length > 1 && w.slice(1).reduce((m, q, i) => m + far(q, w[i]!), 0) < 170 && !(zone.collision.water?.(p.x, p.z)); }) ?? null; if (!from) { console.log(`POST ${who} ${d.id} ${d.lie} seed ${seed}: nobody gets up there from our side`); continue; } const put = (s: SimPlayer, i: number): void => { const at = resolveCollisions(zone.collision, from.x + i * 2, from.z, 0.5); teleportPlayer(zone, s.p, at.x, at.z, 0); };
  const team = (who.split('+') as ClassId[]).map((c, i) => { const s = a.join(c); dress(s, { power: Number(power), rank: 1 }, seed * 10 + i); put(s, i); return s; });
  for (const s of team.slice(1)) { partyCommand(a.world, team[0]!.p, { k: 'invite', id: s.p.id }); partyCommand(a.world, s.p, { k: 'accept' }); }
  const ofPost = (e: EnemyEntity): OutpostId | null => outpostSpawn(e.slot?.spawn)?.outpost ?? null, men = (): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && ofPost(e) === d.id), ways = new Map<SimPlayer, { way: P[]; to: P; at: number }>(), down = new Map<SimPlayer, number>(), back = new Map<SimPlayer, number>(), others = new Set<string>();
  const go = (s: SimPlayer, to: P): void => { let q = ways.get(s); if (!q || far(q.to, to) > 3 || a.now - q.at > 5000) { const c = resolveCollisions(zone.collision, to.x, to.z, 0.5); ways.set(s, q = { way: (searchWay(zone.collision, { x: s.p.move.x, z: s.p.move.z }, c).advance(60_000) ?? []).slice(1).map((p) => ({ x: p.x, z: p.z })), to: { ...to }, at: a.now }); } while (q.way.length > 1 && far(q.way[0]!, s.p.move) < 1.2) q.way.shift(); const w = q.way[0] ?? to; s.walkTo(w.x, w.z); };
  a.run(4000); const t0 = a.now, first = men().length; let falls = 0, most = 0, resting = false, since = 0, clearAt = 0, upAt = 0, said = 0, back1 = 0; const min = (t: number): string => (t ? ((t - t0) / 60_000).toFixed(1) : '-');
  a.run(20 * 60_000, () => {
    const on = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && team.some((s) => e.threat.entries.has(s.p.id)));
    if (process.env.TRACE && a.now - said > 5000) { said = a.now; console.log(`  ${min(a.now)} ${team.map((s) => `${s.p.classId[0]}${Math.round((100 * s.p.hp) / s.p.stats.maxHp)} ${s.p.state} ${Math.round(far(s.p.move, d))} m`).join(' ')}, there ${men().length}, war ${war().by ?? `held ${war().held?.by}`} men ${war().men.toFixed(1)}${war().fight ? ` fight ${war().fight!.left}` : ''}; sent ${[...f.foes].flatMap(([id, r]) => { const e = r.t === 'outpost' && r.id === d.id ? zone.enemies.get(id) : undefined; return e ? [`${e.def.id.slice(6)} ${e.state} ${Math.round(far(e.move, d))} m${e.march ? ` march ${e.march.next}/${e.march.path.length}${e.march.arrived ? ' there' : ''}` : ''}`] : []; }).join(', ') || '-'}; on us ${on.map((e) => `${e.def.id} ${Math.round((100 * e.hp) / e.stats.maxHp)} ${ofPost(e) ?? (f.foes.has(e.id) ? 'sent' : 'wild')}`).join(', ')}`); }
    if (war().held?.by === 'ours' && !upAt) upAt = a.now; if (!clearAt && men().length === 0) clearAt = a.now; if (war().by === 'ours') return true; if (upAt && war().by === 'theirs') { back1++; upAt = 0; } if (falls >= FALLS || (most === 0 && a.now - t0 > 240_000)) return true;
    for (const s of team) if (s.p.state === 'dead') { const at = down.get(s); if (at === undefined) { down.set(s, a.now); falls++; } else if (a.now - at > 15_000) { down.delete(s); s.do({ t: 'respawn' }); back.set(s, a.now + 400); } }
    for (const [s, when] of back) if (a.now >= when) { back.delete(s); put(s, 0); ways.delete(s); }
    const up = team.filter((s) => s.p.state !== 'dead'); if (!up.length) return false; for (const s of up) s.halt(); const lead = up[0]!; most = Math.max(most, on.length);
    for (const e of on) { const o = ofPost(e); if (o !== d.id) others.add(o ? `men of ${o}` : f.foes.has(e.id) ? 'men sent for it' : 'party' in (e.slot?.spawn ?? {}) ? 'a patrol' : e.def.id.slice(6)); }
    if (!on.length) {
      if (up.some((s) => s.p.hp < s.p.stats.maxHp * (resting ? 0.92 : 0.7) || (s.p.classId === 'mage' && s.p.self.res < s.p.self.mres * (resting ? 0.85 : 0.6)))) { resting = true; return false; } resting = false;
      const prey = men().sort((x, y) => far(x.move, lead.p.move) - far(y.move, lead.p.move))[0]; if (!prey) { for (const s of up) if (far(s.p.move, d) > 6) go(s, d); return false; }
      since ||= a.now; if (far(prey.move, lead.p.move) > (lead.p.classId === 'warrior' ? 3 : Math.max(4, 22 - Math.max(0, a.now - since - 9000) / 800))) go(lead, prey.move); else { lead.face(prey.id); if (up.length > 1 || lone(a, lead, prey, [prey], skill) !== true) playGreedy(a, lead, prey, 1, EVERYDAY); }
      for (const s of up.slice(1)) if (far(s.p.move, lead.p.move) > 5) go(s, lead.p.move); return false;
    }
    since = 0;
    for (const s of up) {
      const near = on.filter((e) => far(e.move, s.p.move) < 50); if (!near.length) continue; if (s.p.hp < s.p.stats.maxHp * 0.4 && (s.p.inv.goods.potion ?? 0) > 0) s.do({ t: 'useGood', id: 'potion' });
      const e = [...wakeful(near)].sort((x, y) => firstFor(x, up.length === 1 ? s : lead) - firstFor(y, up.length === 1 ? s : lead))[0]!, stop = INTERRUPT[s.p.classId], c = e.casting; s.face(e.id); if (dodge(a, s, skill)) continue;
      if (c?.def.interruptible && a.now - c.start >= answers(skill, c.start) && mine(s, stop) && ready(a, s, stop) && gap(s, e) < (s.p.classId === 'warrior' ? 3.5 : 24)) { if (s.p.casting) s.do({ t: 'stopCast' }); s.cast(stop, e.id); continue; }
      const alone = up.length > 1 ? false : lone(a, s, e, near, skill); if (alone === true) continue; if (alone !== 'steps' && gap(s, e) > (s.p.classId === 'warrior' ? 2.4 : 22) && !s.p.casting) { go(s, e.move); s.face(e.id); }
      playGreedy(a, s, e, near.filter((o) => far(o.move, e.move) < 5).length, up.length > 1 ? EVERYDAY : { ...EVERYDAY, spendMs: near.length > 1 ? 120_000 : EVERYDAY.spendMs, leaves: wouldWake(a, s, e, near), enough: true });
    }
    return false;
  });
  console.log(`POST ${who} ${d.id} ${d.lie} seed ${seed}: ${war().by === 'ours' ? 'OURS' : war().held?.by === 'ours' ? 'held, nobody came' : clearAt ? 'cleared, not held' : 'not cleared'}; empty after ${min(clearAt)}, banner ${min(upAt)}, end ${min(a.now)} min; ${falls} falls, ${first} sat there, at most ${most} at once${back1 ? `, lost again ${back1}` : ''}${others.size ? `; also came: ${[...others].join(', ')}` : ''}`);
}
process.exit(0);
