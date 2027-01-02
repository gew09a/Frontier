import { CONTINENT, type ClassId } from '@frontier/shared';
import { fedShare, homeOf, linksOf, outpostNet, siteNo, wholeAt, type NodeId, type OutpostDef, type OutpostId } from '@frontier/shared/frontline';
import { blowsOf } from '../../packages/shared/src/frontline/outposts/mesh/ring.ts';
import { partyOf } from '../../packages/shared/src/frontline/outposts/push/back.ts';
import { spread } from '../../packages/shared/src/frontline/outposts/mesh/spread.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { isBarred } from '../../packages/server/src/world/frontline/outposts/defend.ts';
import { troubleIn } from '../../packages/server/src/world/frontline/incidents/state.ts';
import { frontIn, outpostSpawn, warOf } from '../../packages/server/src/world/frontline/outposts/state.ts';
import { warIn, type FrontWar } from '../../packages/server/src/world/frontline/war/state.ts';
import { createArena, type Arena } from './arena.ts';
import { createGroup, far, live, type Group } from './frontGroup.ts';
import { isShut, layFor, nextOfRing, ringFor, stand, touchesUs, towards } from './frontStand.ts';
import { shutIn } from './frontStorm.ts';
import { createWatch, type Watch } from './frontWatch.ts';

/**
 * A ring round a place of theirs, played by one party or two (frontCampaign.ts, `ring:` and `siege:`): post by post from our line until it is shut in, what has been cut off first; then it is held, and
 * whoever comes is met. Between two attacks the war's clock runs fast, never while anybody is on his way or fighting.
 *   HOLD=60:1,40:0.5,40:0.1   after the ring has closed: so many minutes of play with so much left in the stores, one after the other. 75 hours of hunger are more than any run plays.
 *   HOLD=600:1 NIGHT=18       one phase ends as soon as the stores are as good as empty; after the first of them everybody but two goes home for so many hours of the war, and comes back then
 *   GIVEN=1                   the ring is closed already and dug in, with five men at each post
 *   BEFORE=0                  our siege camp does not stand before it yet; otherwise it does from the beginning, and whoever falls wakes up there
 *   CAMPS=0                   nobody goes for the camp that keeps sending men; otherwise they do as soon as it has few left
 */
export interface Run { a: Arena; f: FrontWar; g: Group; w: Watch }
export const menOf = (a: Arena, id: OutpostId): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => live(e) && outpostSpawn(e.slot?.spawn)?.outpost === id);
/** Whoever has come for a post, or stands at it, and is near it. */
export const foesAt = ({ a, f }: Pick<Run, 'a' | 'f'>, d: { x: number; z: number }, m = 45): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => live(e) && f.foes.has(e.id) && far(e.move, d) < m);
/** The gate of a fort is shut. */
export const barred = ({ a, f }: Pick<Run, 'a' | 'f'>, d: OutpostDef): boolean => { const c = frontIn(a.zone)?.camps.get(d.id); return c !== undefined && isBarred(f, c); };
/** One step towards having a post: its men first, then the fire. True: it is ours, and joined. */
export function take(r: Run, d: OutpostDef): boolean {
  const { f, g, a } = r, p = warOf(f).posts[d.id]!; if (p.by === 'ours') return true; const head = g.lead(); if (!head) return false; /* Whoever of them has run after somebody and is far away is missing there: nobody looks for him. */ const men = [...menOf(a, d.id).filter((e) => far(e.move, d) < 62), ...foesAt(r, d)];
  if (far(head.p.move, d) > 75) { g.doing = `on the way to ${d.id}`; g.to(d, 60); return false; }
  if (men.length) { g.doing = `looking for the men of ${d.id}`; if (barred(r, d)) { g.doing = `before the gate of ${d.id}`; g.to(d, 34); return false; } if (g.hunt(men)) return false; }
  g.doing = p.held?.by === 'ours' ? `waiting for our men at ${d.id}` : `raising the banner at ${d.id}`; g.to(d, 6); return false;
}
/** The one of ours next to a post of theirs, from which one would go for it. */
export const nextOurs = (f: FrontWar, i: number): OutpostDef | null => { const net = outpostNet(f.plan), l = layFor(f), { far: m } = spread(net, [i], () => true, 2000); let best: OutpostDef | null = null, least = Infinity; net.sites.forEach((s, j) => { if (s.post && l.side[j] === 'ours' && m[j]! < least) { least = m[j]!; best = s.post; } }); return best; };
export const attacks = (w: Watch): string => `${w.came.length} against it${w.came.length ? `: ${w.came.map((c) => `${c.men} ${c.why} (${c.end})`).join(', ')}` : ''}`;

const HOUR = 3_600_000, MIN = 60_000, FAST = 30, /** So near to a place a post has to do with its ring. */ ROUND_M = 700, /** A camp that has sent so many within so long is gone for, if it has no more men left than so many for each of us in the party. */ SENDS = 2, LATELY = 25 * MIN, EACH = 1.7;
interface Party { readonly g: Group; readonly mark: string; readonly size: number; aim: number; link: number; began: number; askAt: number; /** Since when his men stand there and it hangs on nothing. */ looseAt: number }
interface Phase { readonly food: number; readonly min: number; from: number; war: number; came: number; lost: number; falls: number; kills: number; spent: number; fight: number; open: number }
export interface RingOf { readonly power: number; readonly rank: number; readonly most: number; readonly trace: boolean; readonly what: string }

export function playRing(part: NodeId, crew: number | ClassId[], seed: number, o_: RingOf): FrontWar['war'] | null {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), f = warIn(a.zone)!, net = outpostNet(f.plan), n = f.plan.nodes.find((q) => q.id === part)!; a.run(1000);
  // The places behind them are ours, and so is the ground round those: nobody goes on to the next one with the last one still open at the side.
  const behind = f.plan.nodes.filter((q) => q.ring > 0 && q.ring < n.ring && far(q, n) < 1800).map((q) => q.id); if (part !== 'shore.1') { const own = towards(f, n.id); net.sites.forEach((v, i) => { if (v.post?.of && behind.includes(v.post.of) && far(v, n) > 560) own.add(i); }); stand(f, own, { days: n.ring, alert: 8 * n.ring, places: behind }); }
  if (process.env.GIVEN) shutIn(f, n.id);
  const by = linksOf(f.plan, n.id).filter((l) => f.war.nodes[l.to].phase !== 'enemy').sort((x, y) => x.length - y.length)[0]; if (process.env.BEFORE !== '0' && by && part !== 'shore.1') f.war.nodes[n.id].before = { from: by.to, given: 99, need: 99, built: 1, engines: 9, rolling: 0, making: 0, wagonAt: 1e15 };
  // A war gate behind us is for those who have stayed at home.
  const h = troubleIn(a.zone); if (h && process.env.GATES !== '1') h.q = { ...h.q, nextAt: 1e15 };
  const post = (id: string): OutpostDef => net.sites[siteNo(net, id)]!.post!, first = ringFor(f, n.id), start = process.env.GIVEN ? siteNo(net, n.id) : nextOfRing(f, first, homeOf(f.plan)), at = nextOurs(f, start)!, say = { t: (_: string): void => {} };
  // Ten and more go round it in two parties, one each way.
  const people = typeof crew === 'number' ? crew : crew.length, sizes = people >= 10 ? [Math.ceil(people / 2), Math.floor(people / 2)] : [people];
  const parties = sizes.map((k, i): Party => { const mark = sizes.length > 1 ? `${'AB'[i]}: ` : ''; return { g: createGroup(a, typeof crew === 'number' ? k : crew, { power: o_.power, rank: o_.rank, seed: seed * 3 + i, at, say: (t) => say.t(mark + t) }), mark, size: k, aim: -1, link: -2, began: a.now, askAt: 0, looseAt: 0 }; });
  const w = createWatch(a, f, parties.map((q) => q.g), (id) => far(post(id), n) < 620, o_.trace); say.t = w.say; a.run(4000); for (const q of parties) q.g.place(at); a.run(1000);
  w.say(`${n.name}: ${Math.round(f.war.budget[n.id] ?? 0)} men; the smallest ring is ${first.length} posts (${first.map((i) => net.sites[i]!.id).join(' ')}), nearest to ours ${net.sites[start]!.id}`);
  const sum = (k: 'falls' | 'kills'): number => parties.reduce((m, { g }) => m + g[k], 0), spent = (k: 'fight' | 'all'): number => parties.reduce((m, { g, size }) => m + size * (k === 'fight' ? g.spent.fight : g.spent.fight + g.spent.rest + g.spent.walk + g.spent.wait), 0) / people, mine = new Set<string>(), sent = new Map<number, number[]>(), known = new Set<number>(), told = new Set<string>();
  const plan = (process.env.HOLD ?? '60:1,40:0.5,40:0.1').split(',').map((t) => t.split(':').map(Number)), phases: Phase[] = []; let armyAt = 0; const sides = new Map<string, string>(); let closed = 0, taken = 0, lost = 0, opened = 0, was = false, done = false, lookAt = 0;
  const near_ = (id: string): boolean => siteNo(net, id) >= 0 && net.sites[siteNo(net, id)]!.post !== null && far(post(id), n) < ROUND_M;
  for (const { g } of parties) g.also = () => { const h = g.lead(); return h ? foesAt({ a, f }, h.p.move, 40) : []; };
  // The night: two stay at the portal, the others are not on. Our soldiers hold what there is.
  let night = 0, slept = false, shutAt = 0; const night_ = (shut: boolean): boolean => {
    const hours = Number(process.env.NIGHT ?? 0); if (!hours || !closed || slept) return false; const after = Number(process.env.EVENING ?? 60) * MIN;
    if (!shut) shutAt = 0; else shutAt ||= a.now; /* They do not leave a ring that has closed a moment ago; but at twice the evening they leave it however it stands. */ if (!night) { const long = a.now - phases[0]!.from; if (long < after || (long < after * 2 && (!shut || a.now - shutAt < 10 * MIN)) || parties.some(({ g }) => g.on().length)) return false; night = f.war.now; w.say(`NIGHT: they go home; stores ${Math.round(100 * (warOf(f).food?.[n.id] ?? 1))}%, ${men(f, n.id)}`); for (const q of parties) { q.aim = -1; q.g.place(f.plan.portal); } }
    if (f.war.now - night > hours * HOUR) { slept = true; night = 0; f.fast = 1; w.say(`MORNING: the ring is ${shut ? 'closed' : 'OPEN'}, ${warOf(f).towns?.[n.id]?.ring?.filter((id) => warOf(f).posts[id]!.by !== 'ours').length ?? '?'} of its posts lost; stores ${Math.round(100 * (warOf(f).food?.[n.id] ?? 1))}%, ${men(f, n.id)}`); for (const q of parties) q.g.place(f.war.nodes[n.id].before && at ? at : f.plan.portal); return false; }
    f.fast = 40; for (const q of parties) { for (const s of q.g.team) s.halt(); } for (const s of a.players.slice(0, 2)) s.p.lastInputAt = a.now; return true;
  };
  const begin = (): void => { const q = plan[phases.length]; if (!q) { done = true; return; } phases.push({ min: q[0]!, food: q[1]!, from: a.now, war: f.war.now, came: w.came.length, lost, falls: sum('falls'), kills: sum('kills'), spent: spent('all'), fight: spent('fight'), open: 0 }); const o = warOf(f); if (q[1]! < 0.999) (o.food ??= {})[n.id] = q[1]!; w.say(`from now on ${Math.round(100 * q[1]!)}% in the stores; ${men(f, n.id)}`); };
  const close = (): void => { const p = phases.at(-1); if (!p) return; const min = (a.now - p.from) / MIN, hours = (f.war.now - p.war) / HOUR, came = w.came.slice(p.came); w.say(`PHASE stores ${Math.round(100 * p.food)}% -> ${Math.round(100 * (warOf(f).food?.[n.id] ?? 1))}%: ${min.toFixed(0)} min of play, ${hours.toFixed(1)} h of war; ${came.length} attacks with ${came.reduce((m, c) => m + c.men, 0)} men (${Object.entries(came.reduce<Record<string, number>>((m, c) => ({ ...m, [c.why]: (m[c.why] ?? 0) + 1 }), {})).map(([k, v]) => `${v} ${k}`).join(', ')}), ${lost - p.lost} posts lost, ring open ${(p.open / MIN).toFixed(1)} min, ${sum('falls') - p.falls} falls, ${sum('kills') - p.kills} killed, ${Math.round((100 * (spent('fight') - p.fight)) / Math.max(1, spent('all') - p.spent))}% of the time fighting; ${men(f, n.id)}`); };
  a.run(o_.most * MIN, () => {
    const o = warOf(f); w.look(); if (done || parties.some(({ g }) => g.wipes >= 60)) return true;
    if (a.now >= lookAt) {
      lookAt = a.now + 1000; if (a.log.length > 20_000) a.log.splice(0, a.log.length - 7000);
      if (a.now >= armyAt) { armyAt = a.now + 30 * MIN; w.say(`our army: ${army(f)}`); } for (const d of f.plan.nodes) { const is = f.war.nodes[d.id].phase, had = sides.get(d.id); if (had !== undefined && had !== is) w.say(`PLACE ${d.name}: ${had} -> ${is}`); sides.set(d.id, is); }
      // What the first of them is told, once each.
      a.players.forEach((s, i) => { for (const m of s.messages.splice(0)) if (i === 0 && m.t === 'notice' && !told.has(m.text)) { told.add(m.text); if (process.env.TOLD) w.say(`TOLD ${m.text}`); } });
      for (const b of o.bands) if (b.side === 'theirs' && b.job === 'take' && !known.has(b.id)) { known.add(b.id); const i = siteNo(net, b.home); sent.set(i, [...(sent.get(i) ?? []), a.now]); }
    }
    const shut = isShut(f, n.id); if (shut && !closed) { closed = w.min(); w.say(`the ring is closed after ${closed.toFixed(1)} min, ${taken} posts taken, ${lost} lost again, ${sum('falls')} falls; ${men(f, n.id)}`); close(); begin(); } if (was && !shut) opened++; was = shut; const phase = phases.at(-1); if (phase) { if (!shut) phase.open += 50; if ((a.now - phase.from > phase.min * MIN || (phase.food > 0.999 && (o.food?.[n.id] ?? 1) < 0.03)) && shut && !night) { close(); begin(); if (done) return true; } }
    for (const id of mine) if (o.posts[id as OutpostId]!.by !== 'ours' && !o.posts[id as OutpostId]!.held) { mine.delete(id); lost++; }
    // Somebody is on his way to one of ours here, or at it already: whoever is near goes there; once the ring is closed, whoever is nearest.
    const asked = [...new Set([...Object.entries(o.posts).filter(([id, p]) => p.fight && (p.by === 'ours' || p.held?.by === 'ours') && near_(id)).map(([id]) => id), ...o.bands.filter((b) => b.side === 'theirs' && b.job === 'take' && near_(b.via.at(-1)!)).map((b) => b.via.at(-1)! as string)])].map(post), gathers = [...(o.pushes ?? []).flatMap((p) => (p.party ? [p.party] : [])), ...blowsOf(o)].filter((p) => near_(p.aim)).reduce((m, p) => Math.min(m, p.until - f.war.now), Infinity);
    f.fast = closed && shut && !asked.length && !parties.some(({ g }) => g.on().length || g.up().length < g.team.length) ? (gathers < 2.7 * MIN ? 1 : gathers < 20 * MIN ? 8 : FAST) : 1; if (f.fast > 1 && phase && phase.food < 0.999) o.food![n.id] = phase.food;
    if (night_(shut)) return false;
    for (const q of parties) lead(q, { shut, asked });
    return false;
  });
  function lead(q: Party, { shut, asked }: { shut: boolean; asked: readonly OutpostDef[] }): void {
    const { g } = q, o = warOf(f), r: Run = { a, f, g, w }, head = g.lead(); if (g.busy() || !head) return; const rest = parties.filter((p) => p !== q), off = (p: Party, d: { x: number; z: number }): number => { const h = p.g.lead(); return h ? far(h.p.move, d) : Infinity; };
    // They are at the banner of a place of ours: if that falls no soldier of ours comes here any more. The party that is nearer goes, if it is not at blows over something here.
    const lostTo = f.plan.nodes.filter((v) => f.war.nodes[v.id].contest?.why === 'keeping' && !(closed && !shut)).sort((x, y) => off(q, x) - off(q, y))[0]; if (lostTo && !rest.some((p) => off(p, lostTo) < off(q, lostTo))) { const all = foesAt(r, lostTo.banner, 90); if (off(q, lostTo.banner) < 70 && all.length) { g.doing = `for the banner of ${lostTo.name}`; g.hunt(all); } else { g.doing = `on the way to ${lostTo.name}, which is attacked`; g.to(lostTo.banner, 8); } return; }
    // As one body they are more than a party can take: both go there as soon as one hears of it, and whoever finds them there already waits for the others first.
    const blows = blowsOf(o), soon = (v: { until: number }): boolean => v.until - f.war.now < 2.5 * MIN, count = (d: OutpostDef): number => o.bands.reduce((m, b) => (b.side === 'theirs' && b.job === 'take' && b.via.at(-1) === d.id ? m + b.men : m), 0) + (o.posts[d.id]!.fight?.left ?? 0) + (o.pushes ?? []).reduce((m, v) => m + (v.party?.aim === d.id && soon(v.party) ? partyOf(o, v.party) : 0), 0) + blows.reduce((m, v) => m + (v.aim === d.id && soon(v) ? v.men : 0), 0) + (o.posts[d.id]!.by !== 'ours' ? menOf(a, d.id).length : 0);
    const told_ = [...new Set([...asked, ...(o.pushes ?? []).flatMap((v) => (v.party && soon(v.party) && near_(v.party.aim) ? [post(v.party.aim)] : [])), ...blows.filter((v) => soon(v) && near_(v.aim)).map((v) => post(v.aim))])], big = rest.length ? told_.filter((d) => count(d) > q.size * 1.4).sort((x, y) => count(y) - count(x))[0] : undefined;
    if (big) {
      const there = foesAt(r, big, 60).length + (o.posts[big.id]!.by === 'theirs' || o.posts[big.id]!.held?.by === 'theirs' ? menOf(a, big.id).length : 0), all = parties.every((p) => p.g.up().length >= p.g.team.length * 0.6 && off(p, big) < 170); g.doing = `both parties for ${big.id}`;
      if (!there || all || off(q, big) < 45) { if (there && off(q, big) < 70) { g.hunt([...foesAt(r, big, 70), ...menOf(a, big.id)]); return; } g.to(big, 6); return; }
      const camp = f.war.nodes[n.id].before ? g.team[0]! && { x: big.x + ((homeOf(f.plan).x - big.x) / far(homeOf(f.plan), big)) * 140, z: big.z + ((homeOf(f.plan).z - big.z) / far(homeOf(f.plan), big)) * 140 } : big; g.to(camp, 12); return;
    }
    const danger = asked.filter((d) => off(q, d) < (shut ? 1e6 : 130) && !rest.some((p) => off(p, d) < off(q, d))).sort((x, y) => off(q, x) - off(q, y))[0];
    if (danger) { g.doing = `meeting whoever comes for ${danger.id}`; if (o.posts[danger.id]!.by !== 'ours') { take(r, danger); return; } const all = foesAt(r, danger, 60); if (all.length && off(q, danger) < 60) { g.hunt(all); return; } g.to(danger, 6); return; }
    const l = layFor(f), aimed = q.aim >= 0 ? net.sites[q.aim]!.post! : null, p = aimed && o.posts[aimed.id]!;
    if (aimed && p!.by === 'ours') { taken++; mine.add(aimed.id); w.say(`${q.mark}${aimed.id} joined, ${((a.now - q.began) / MIN).toFixed(1)} min for it`); q.aim = -1; }
    // Our men are there, and it hangs on nothing: what lies between it and our ground comes first.
    else if (aimed && p!.held?.by === 'ours' && !touchesUs(f, q.aim)) { q.looseAt ||= a.now; if (a.now - q.looseAt > 20_000) { q.looseAt = 0; const i = nextOfRing(f, [q.aim], head.p.move, rest.map((v) => v.aim)); if (i >= 0 && i !== q.aim) { w.say(`${q.mark}${aimed.id} hangs on nothing; ${net.sites[i]!.id} first`); q.aim = i; q.began = a.now; } else q.aim = -1; } } else q.looseAt = 0;
    // A camp that sends one party after the other has few left at home.
    if (process.env.CAMPS !== '0' && q.aim < 0 && !rest.some((v) => v.aim >= 0 && l.camp[v.aim] && shut)) { const i = [...sent].filter(([k, t]) => t.filter((v) => a.now - v < LATELY).length >= SENDS && l.camp[k] && l.side[k] === 'theirs' && l.reach[k] && net.near[k]!.some((j) => l.side[j] === 'ours' && l.fed[j]) && far(net.sites[k]!, head.p.move) < 600 && (o.posts[net.sites[k]!.id as OutpostId]?.men ?? 99) <= q.size * EACH).map(([k]) => k).sort((x, y) => far(net.sites[x]!, head.p.move) - far(net.sites[y]!, head.p.move))[0]; if (i !== undefined) { q.aim = i; q.began = a.now; w.say(`${q.mark}going for the camp ${net.sites[i]!.id}, which keeps sending men and has ${o.posts[net.sites[i]!.id as OutpostId]!.men.toFixed(0)} left`); } }
    if (shut && (q.aim < 0 || !l.camp[q.aim])) { q.aim = -1; g.doing = 'holding the ring'; /* At the weakest spot of it, the second party at the next weakest. */ const ring = net.sites.flatMap((v, i) => (v.post && l.side[i] === 'ours' && far(v, n) < 620 && net.near[i]!.some((j) => l.side[j] === 'theirs') ? [v.post] : [])).sort((x, y) => o.posts[x.id]!.men - o.posts[y.id]!.men), d = ring[Math.min(ring.length - 1, parties.indexOf(q) * 2)]; if (d && off(q, d) > 90 && a.now > q.askAt) { q.askAt = a.now + 60_000; } if (d && off(q, d) > 90 && f.fast === 1) { g.to(d, 6); return; } g.wait(); return; }
    // What of ours has been cut off comes first: the one post that would join it again. They hold out for ten minutes.
    const loose = net.sites.flatMap((v, i) => (v.post && l.side[i] === 'ours' && !l.fed[i] && far(v, n) < ROUND_M ? [i] : [])), link = loose.length && (q.aim < 0 || !l.camp[q.aim]) ? nextOfRing(f, loose, head.p.move, rest.map((v) => v.aim)) : -1;
    if (link >= 0 && link !== q.aim && !rest.some((v) => v.link === v.aim && v.aim >= 0)) { q.aim = q.link = link; q.began = a.now; w.say(`${q.mark}${loose.length} of ours are cut off; ${net.sites[link]!.id} would join them again`); }
    if (q.aim < 0) { if (a.now < q.askAt) return; q.askAt = a.now + 4000; q.began = a.now; q.aim = nextOfRing(f, ringFor(f, n.id), head.p.move, rest.map((v) => v.aim)); /* Nothing but what the others are at: with them, then. */ if (q.aim < 0) q.aim = rest.find((v) => v.aim >= 0)?.aim ?? -1; if (q.aim < 0) { g.doing = 'nothing left to take'; g.wait(); return; } }
    take(r, net.sites[q.aim]!.post!);
  }
  if (!done) close(); const o = warOf(f), m = (v: number): string => (v / MIN).toFixed(0);
  console.log(`${o_.what}: ${closed ? `closed after ${closed.toFixed(1)} min` : 'NOT CLOSED'}, ${taken} posts taken, ${lost} lost, open again ${opened} times; ${w.min().toFixed(0)} min in all; stores ${Math.round(100 * (o.food?.[n.id] ?? 1))}%, fed for ${Math.round(100 * fedShare(o, n.id))}%, ${men(f, n.id)}; our army: ${army(f)}; ${attacks(w)}`);
  for (const { g, mark } of parties) { g.end(); const all = g.spent.fight + g.spent.rest + g.spent.walk + g.spent.wait, far_ = g.back.filter((b) => !b.fell); console.log(`   ${mark}fight ${m(g.spent.fight)}, breath ${m(g.spent.rest)}, walk ${m(g.spent.walk)}, wait ${m(g.spent.wait)} of ${m(all)} min; ${g.falls} falls, ${g.wipes} times nobody left, ${g.kills} fell; back after a fall: ${far_.length ? `${Math.round(far_.reduce((s, b) => s + b.m, 0) / far_.length)} m and ${(far_.reduce((s, b) => s + b.min, 0) / far_.length).toFixed(1)} min on average` : '-'}, ${g.back.length - far_.length} fell on the way; quiet: ${g.quiet.map((v) => `${v.min.toFixed(1)} ${v.what}`).join('; ')}`); }
  if (!o_.trace) for (const t of w.lines) console.log(`   ${t}`); f.fast = 1; return closed ? f.war : null;
}
/** Men on our posts, how many of those have nobody, who waits to be sent, and who is missing. */
function army(f: FrontWar): string { const o = warOf(f), own = Object.values(o.posts).filter((p) => p.by === 'ours'); return `${Math.round(own.reduce((m, p) => m + p.men, 0))} men on ${own.length} posts (${own.filter((p) => p.men < 1).length} empty), ${Math.round(o.reserve ?? 0)} waiting, ${Math.round(o.bands.filter((b) => b.side === 'ours').reduce((m, b) => m + b.men, 0))} on the road, ${Math.round(o.fell ?? 0)} fallen and not replaced`; }
/** Who is in it, by the rules. */
function men(f: FrontWar, id: NodeId): string { const q = f.war.nodes[id], r = (v: { men: number }): number => Math.round(v.men); return `${Math.round(f.war.budget[id] ?? 0)} of ${wholeAt(f.plan, id)} men inside (before it ${q.camps.map(r).join('/')}, within ${q.quarters.map(r).join('/')}${q.siege ? `, streets ${q.siege.stages.map(r).join('/')}` : ''}), ready ${Math.round(f.war.front?.field?.[id] ?? -1)}`; }
