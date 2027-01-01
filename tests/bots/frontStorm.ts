import { type ClassId } from '@frontier/shared';
import { fedShare, fieldAt, outpostNet, siteNo, strengthFor, wayOfBand, metresAlong, placeOnWay, metresLeft, wholeAt, type Band, type NodeId } from '@frontier/shared/frontline';
import { spread } from '../../packages/shared/src/frontline/outposts/mesh/spread.ts';
import { frontIn, warOf } from '../../packages/server/src/world/frontline/outposts/state.ts';
import { frontSpawn } from '../../packages/server/src/world/frontline/war/people.ts';
import { act } from '../../packages/server/src/world/frontline/war/run.ts';
import type { FrontWar } from '../../packages/server/src/world/frontline/war/state.ts';
import type { Arena } from './arena.ts';
import { takeNode } from './front.ts';
import { groupOf } from './frontPower.ts';
import { createGroup, far, live, type Group } from './frontGroup.ts';
import { isShut, layFor, ringFor, roundIt, stand, towards } from './frontStand.ts';

/**
 * A place of theirs stormed (frontCampaign.ts, `storm:` and the end of `siege:`): our siege camp stands before it with its rams, until the last wave before our banner is beaten. What happens meanwhile is
 * written down minute by minute (MINUTES=1): who falls, how many are on us, where men are counted who do not stand there, and how long nobody has anything to do. ROADS=8: so many more go for whoever is on
 * his way to help the town.
 */
export interface StormOf { readonly power: number; readonly rank: number; readonly most: number; readonly trace: boolean; readonly what: string; readonly left: FrontWar['war'] | null }
/** Nobody holds a ring that does not hang together with our line: what lies between, outside of the ring, is ours too. */
function joinUp(f: FrontWar, id: NodeId, give: (i: number) => void): void {
  const net = outpostNet(f.plan); for (let k = 0; k < 60; k++) { const l = layFor(f), inside = new Set([siteNo(net, id)]); for (const i of inside) for (const j of net.near[i]!) if (l.side[j] === 'theirs') inside.add(j); const loose = roundIt(f, id).filter((i) => !l.fed[i]); if (!loose.length) return; const way = spread(net, net.sites.flatMap((_, i) => (l.side[i] === 'ours' && l.fed[i] ? [i] : [])), (i) => !inside.has(i), 1e6), i = loose.sort((a, b) => way.far[a]! - way.far[b]!)[0]!; let j = way.next[i]!; if (j < 0) return; for (; j >= 0; j = way.next[j]!) if (net.sites[j]!.post && l.side[j] !== 'ours') give(j); }
}
/** The smallest ring round it is ours, with men and works, and hangs together with our line. */
export function shutIn(f: FrontWar, id: NodeId): void { const net = outpostNet(f.plan), give = (i: number): void => act(f, { t: 'front', d: { t: 'give', id: net.sites[i]!.post!.id, by: 'ours', men: 5, built: 3 } }) as never; for (const i of ringFor(f, id)) give(i); joinUp(f, id, give); }
/** As a ring leaves it that has held until the stores were empty: the smallest one is ours, and of its men so many are there as are still fed. */
function starve(f: FrontWar, id: NodeId): void {
  shutIn(f, id); const o = f.war.front!, n = f.war.nodes[id]; o.food = { ...(o.food ?? {}), [id]: 0 }; const share = fedShare(o, id), thin = (c: { men: number }): void => { c.men = Math.round(c.men * share); };
  f.war.budget[id] = wholeAt(f.plan, id) * share; n.camps.forEach(thin); n.quarters.forEach(thin); n.siege?.stages.forEach(thin);
}
interface Minute { kills: number; falls: number; most: number; on: number; n: number; up: number; idle: number; camps: string; counted: number; standing: number; help: number; /** Of theirs who stood there all at once, within 25 m of one of us. */ sudden: number; /** Still lying ready round the town. */ ready: number }

export function playStorm(part: NodeId, crew: number | ClassId[], seed: number, o_: StormOf): void {
  const roads = Number(process.env.ROADS ?? 0), lines: string[] = [], minutes: Minute[] = [], gone = new Set<number>(), dead = new Set<number>(), seen = new Set<number>(), down = new Set<number>(), by = new Map<string, number>(), helpers = new Map<number, { men: number; left: number; met: boolean; end: string }>(); let begun = false, was = false, held: number[] = [], t0 = 0, team = 0, first = { men: 0, stand: 0 }, quietAt = 0, parties: Group[] = [], lulls = 0; const spots = new Map<Group, { band: number; to: { x: number; z: number }; at: number }>();
  const inside = (f: FrontWar): { men: number; stand: number } => { const n = f.war.nodes[part]; return { men: Math.round(f.war.budget[part] ?? 0), stand: Math.round([...n.camps, ...n.quarters, ...(n.siege?.stages ?? [])].reduce((m, c) => m + c.men, 0)) }; };
  const t = takeNode(part, { classes: typeof crew === 'number' ? groupOf(crew) : crew, strength: strengthFor(o_.power), rank: o_.rank, horns: 0, near: true, tries: 6 }, seed, { trace: o_.trace, every: 20_000, until: 'staging', longestMin: o_.most, onTick: (a, f) => { if (!begun) start(a, f); else look(a, f); } }), left = inside(t.f);

  function start(a: Arena, f: FrontWar): void {
    begun = true; const n = f.plan.nodes.find((q) => q.id === part)!, { before } = f.war.nodes[n.id]; if (o_.left) f.war = o_.left; else if (part !== 'shore.1') stand(f, towards(f, n.id), { days: n.ring, alert: 8 * n.ring }); if (process.env.STARVED) starve(f, n.id);
    f.war.nodes[n.id].before = before!; first = inside(f); t0 = a.now; team = a.players.length; const at = a.players[0]!.p.move;
    for (let k = 0; k < roads; k += 4) parties.push(createGroup(a, Math.min(4, roads - k), { power: o_.power, rank: o_.rank, seed: seed * 7 + k, at: { x: at.x + 6, z: at.z + 6 }, say: () => {} }));
  }
  function look(a: Arena, f: FrontWar): void {
    const o = warOf(f), net = outpostNet(f.plan), d = f.plan.nodes.find((q) => q.id === part)!, n = f.war.nodes[part], now = Math.round((a.now - t0) / 6000) / 10, k = Math.floor((a.now - t0) / 60_000), us = a.players.slice(0, team).map((s) => s.p), ids = new Set(us.map((p) => p.id)), c = inside(f);
    const m = minutes[k] ??= { kills: 0, falls: 0, most: 0, on: 0, n: 0, up: 0, idle: 0, camps: '', counted: 0, standing: 0, help: 0, sudden: 0, ready: 0 }, on = [...a.zone.enemies.values()].filter((e) => live(e) && !e.friend && us.some((p) => e.threat.entries.has(p.id))).length;
    for (const e of a.zone.enemies.values()) if (e.state === 'dead' && !dead.has(e.id)) { dead.add(e.id); if ([...ids].some((id) => e.credit.has(id))) m.kills++; }
    for (const e of a.zone.enemies.values()) { if (seen.has(e.id)) continue; seen.add(e.id); const q = frontSpawn(e.slot?.spawn); if (k > 0 && q?.front === part && live(e) && far(e.move, q) < 3 && us.some((p) => p.state !== 'dead' && far(p.move, e.move) < 25)) m.sudden++; }
    for (const p of us) if (p.state !== 'dead') down.delete(p.id); else if (!down.has(p.id)) { down.add(p.id); m.falls++; for (let i = a.log.length - 1; i >= 0; i--) { const e = a.log[i]!; if (e.e !== 'dmg' || e.dst !== p.id || e.amt <= 0) continue; const q = a.zone.enemies.get(e.src), key = `${e.abil ?? 'a blow'} of ${q?.def.id.replace('front:', '') ?? 'somebody'}`; by.set(key, (by.get(key) ?? 0) + 1); break; } }
    m.most = Math.max(m.most, on); m.on += on; m.n++; m.up += us.filter((p) => p.state !== 'dead').length; if (!on) { m.idle += 0.05; quietAt ||= a.now; } else { if (quietAt && a.now - quietAt > 45_000) lulls += (a.now - quietAt) / 60_000; quietAt = 0; }
    m.camps = `${n.phase === 'enemy' ? '' : `${n.phase}${n.contest ? ` wave ${n.contest.wave} of ${n.contest.of}, ${n.contest.left.toFixed(0)} left, banner ${Math.round(100 * n.contest.hold)}%` : ''} `}${n.camps.map((q) => Math.ceil(q.men)).join('/')} ${n.siege ? `streets ${n.siege.won}: ${n.siege.stages.map((q) => Math.ceil(q.men)).join('/')}` : n.quarters.map((q) => `${Math.ceil(q.men)}${q.officer ? '*' : ''}`).join('/')}${n.captain === 'out' ? ' captain' : ''}`; m.ready = Math.round(fieldAt(f.plan, f.war, part)); m.counted = c.men; m.standing = c.stand;
    for (const b of o.bands) if (b.why === 'help' && b.via.at(-1) === part) { const q = helpers.get(b.id); if (!q) { helpers.set(b.id, { men: Math.round(b.men), left: metresLeft(f.plan, b), met: false, end: 'on the road' }); m.help += Math.round(b.men); } else { q.left = metresLeft(f.plan, b); } }
    for (const [id, q] of helpers) if (q.end === 'on the road' && !o.bands.some((b) => b.id === id)) q.end = q.left < 15 ? 'got in' : 'stopped';
    const broke = held.filter((i) => o.posts[net.sites[i]!.post!.id]!.by !== 'ours'); for (const i of broke) if (!gone.has(i)) { gone.add(i); const q = o.posts[net.sites[i]!.post!.id]!; lines.push(`${now} ${net.sites[i]!.id} of the ring is ${q.by ?? 'nobody\'s'}, ${q.men.toFixed(1)} men`); }
    const shut = isShut(f, part); if (shut !== was) { was = shut; if (shut) held = roundIt(f, part); lines.push(`${now} the ring is ${shut ? 'shut' : `open (${held.map((i) => { const q = o.posts[net.sites[i]!.post!.id]!; return `${net.sites[i]!.id} ${q.by} ${q.men.toFixed(1)}`; }).join(', ')})`}`); }
    for (const g of parties) onRoads(g, a, f, d);
  }
  /** Whoever comes to help the town, on foot: they go for the nearest party that is not in it yet, to a spot on its way; with nobody on his way they wait where the last of them came from. */
  function onRoads(g: Group, a: Arena, f: FrontWar, d: { x: number; z: number; r: number }): void {
    const head = g.lead(); if (g.busy() || !head) return; const o = warOf(f), q = frontIn(a.zone)!; let s = spots.get(g); if (!s) spots.set(g, s = { band: -1, to: { x: head.p.move.x, z: head.p.move.z }, at: 0 });
    if (a.now >= s.at) {
      s.at = a.now + 2000; const taken = new Set(parties.filter((p) => p !== g).map((p) => spots.get(p)?.band)), all = o.bands.filter((b) => b.why === 'help' && b.via.at(-1) === part && metresLeft(f.plan, b) > 50).map((b) => { const way = wayOfBand(f.plan, b), at = metresAlong(f.plan, b); return { b, now: placeOnWay(way, at, { x: 0, z: 0, yaw: 0 }), ahead: placeOnWay(way, at + Math.min(40, metresLeft(f.plan, b) * 0.5), { x: 0, z: 0, yaw: 0 }) }; }).sort((x, y) => far(x.now, head.p.move) - far(y.now, head.p.move)), next = all.find(({ b }) => !taken.has(b.id)) ?? all[0];
      if (next) { if (next.b.id !== s.band || far(s.to, next.now) > 60) s.to = next.ahead; s.band = next.b.id; } else if (s.band >= 0) { s.band = -1; const l = Math.max(1, far(s.to, d)), r = Math.max(l, d.r * 0.75); s.to = { x: d.x + ((s.to.x - d.x) / l) * r, z: d.z + ((s.to.z - d.z) / l) * r }; }
    }
    const men = s.band < 0 ? [] : [...(q.columns.get(s.band)?.men.keys() ?? [])].map((id) => a.zone.enemies.get(id)).filter(live).filter((e) => far(e.move, head.p.move) < 45); if (men.length) { g.doing = 'at those who come to help'; const h = helpers.get(s.band); if (h) h.met = true; g.hunt(men); return; }
    g.doing = s.band < 0 ? 'waiting on the road' : 'on the way to those who come to help'; g.to(s.to, 6);
  }

  const sum = [...helpers.values()], say = (end: string): string => { const l = sum.filter((q) => q.end === end); return `${l.length} parties with ${l.reduce((m, q) => m + q.men, 0)} men ${end}`; };
  console.log(`${o_.what}${o_.left || process.env.STARVED ? ' after a ring' : ' at once'}, power ${o_.power}, seed ${seed}: ${t.ours ? 'TAKEN' : 'NOT TAKEN'} after ${t.minutes.toFixed(1)} min, ${t.deaths} falls, ${t.wipes} times nobody left, ${t.kills} fell; at first ${first.men} men counted, ${first.stand} standing, at the end ${left.men} and ${left.stand}; ${lulls.toFixed(1)} min with nobody to fight, in lulls of 45 s and more`);
  console.log(`   ${t.marks.filter((m) => !/falls$/.test(m)).join(' | ')}${lines.length ? `\n   ${lines.slice(0, 20).join(' | ')}` : ''}`); if (sum.length) console.log(`   help: ${say('got in')}, ${say('stopped')}, ${say('on the road')}; ${sum.filter((q) => q.met).length} of them met by those on the roads`);
  console.log(`   stood there all at once within 25 m of somebody: ${minutes.reduce((v, q) => v + q.sudden, 0)}`); console.log(`   struck down by: ${[...by].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([w, n]) => `${n} ${w}`).join(', ')}`);
  for (const [i, g] of parties.entries()) { g.end(); console.log(`   roads ${i + 1}: fight ${(g.spent.fight / 60_000).toFixed(0)}, breath ${(g.spent.rest / 60_000).toFixed(0)}, walk ${(g.spent.walk / 60_000).toFixed(0)}, wait ${(g.spent.wait / 60_000).toFixed(0)} min; ${g.falls} falls, ${g.wipes} times nobody left, ${g.kills} killed, at most ${g.most} on them`); }
  if (process.env.MINUTES) { console.log('   min killed falls  on them (most)  up  nobody on them  help sent  counted/standing  ready  camps, quarters'); minutes.forEach((m, i) => console.log(`   ${String(i).padStart(3)} ${String(m.kills).padStart(5)} ${String(m.falls).padStart(5)} ${(m.on / m.n).toFixed(1).padStart(7)} (${m.most}) ${(m.up / m.n).toFixed(1).padStart(6)} ${m.idle.toFixed(0).padStart(6)} s ${String(m.help).padStart(8)} ${String(m.counted).padStart(8)}/${m.standing} ${String(m.ready).padStart(6)}  ${m.camps}`)); }
}
