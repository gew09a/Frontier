import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { CONTINENT, type ClassId } from '@frontier/shared';
import { fedShare, homeOf, outpostNet, siteNo, strengthFor, wholeAt, type Band, type OutpostDef, type OutpostId } from '@frontier/shared/frontline';
import { chainTo, spread } from '../../packages/shared/src/frontline/outposts/mesh/spread.ts';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { frontIn, outpostSpawn, warOf } from '../../packages/server/src/world/frontline/outposts/state.ts';
import { fightAt, isBarred } from '../../packages/server/src/world/frontline/outposts/defend.ts';
import { act } from '../../packages/server/src/world/frontline/war/run.ts';
import { warIn, type FrontWar } from '../../packages/server/src/world/frontline/war/state.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createArena, type Arena } from './arena.ts';
import { takeNode } from './front.ts';
import { groupOf } from './frontPower.ts';
import { createGroup, far, live, type Group } from './frontGroup.ts';
import { isShut, layFor, nextOfRing, ringFor, roundIt, stand, touchesUs, towards } from './frontStand.ts';
import { createWatch, type Watch } from './frontWatch.ts';
import { canSee } from '../../packages/server/src/sim/combat/rules.ts';

/**
 * The larger fights of the front, played by a group of bots on the real land with real enemies (docs/FRONTLINE.md, "Bots at the front").
 *   WORLD=frontline FRONT=1 DEEP=1 npx tsx tests/bots/frontCampaign.ts <what> [people 5, or ranger, warrior+mage] [seeds 1]
 *   camp:2 camp:3 camp:4     a camp of theirs of that stage in the ring round us, from our line until it is ours; of those our ground touches, or the one named: camp:2:o449
 *   hold                     a small post is taken and held for 30 minutes, whatever they send
 *   push:8 push:20           so many come on foot for a post of ours, where the group stands
 *   ring:shore.1             from our line round a place until it is shut in, then until its stores are down. SAVE=file writes the war down for a storm
 *   storm:shore.1           the same place stormed at once; WAR=file: as the ring has left it
 *                           STARVED=1: as if a ring had held until its stores were empty
 * MEN=20 in a camp, otherwise as many as there would be. POWER=120 and RANK=4 dress them otherwise than people are by then, TRACE=1 tells it as it goes, WHERE=2 where everybody is every two seconds, STEP=1 what a step of the server costs, MOST=60 minutes at most, SEED=3 only that one.
 */
const [what = 'camp:2', who = '5', seeds = '1'] = process.argv.slice(2), [kind, part = '', only = ''] = what.split(':') as [string, string?, string?], TRACE = !!process.env.TRACE, MOST = Number(process.env.MOST ?? (kind === 'ring' ? 240 : kind === 'storm' ? 90 : 40)), HOUR = 3_600_000;
const crew: number | ClassId[] = /^\d+$/.test(who) ? Number(who) : (who.split('+') as ClassId[]);
/** What people wear by then, and what they have learned (gear/reckon.ts, `powerAfter`): the first evening; the second day; the fourth. */
const BY_THEN = { 2: [108, 2], 3: [118, 3], 4: [128, 5] } as const;
const dressed = (stage: 2 | 3 | 4): { power: number; rank: number } => ({ power: Number(process.env.POWER ?? BY_THEN[stage][0]), rank: Number(process.env.RANK ?? BY_THEN[stage][1]) });
installRealLand();

/** What a step of the server costs while they fight, without what the bots think. */
const steps: number[] = []; let thought = 0; const timed = (each: () => boolean | void, g: () => boolean) => (): boolean | void => { const now = performance.now(); if (thought && g()) steps.push(now - thought); const r = each(); thought = performance.now(); return r; };
interface Run { a: Arena; f: FrontWar; g: Group; w: Watch }
const begin = (a: Arena, f: FrontWar, seed: number, at: OutpostDef, stage: 2 | 3 | 4, about: (id: OutpostId) => boolean): Run => { const say = { t: (_: string): void => {} }, g = createGroup(a, crew, { ...dressed(stage), seed, at, say: (t) => say.t(t) }), w = createWatch(a, f, [g], about, TRACE); say.t = w.say; a.run(4000); /* By now tents and fences stand there: not in the middle of one. */ g.place(at); a.run(1000); return { a, f, g, w }; };
const menOf = (a: Arena, id: OutpostId): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => live(e) && outpostSpawn(e.slot?.spawn)?.outpost === id);
/** Whoever has come for a post, or stands at it, and is near it. */
const foesAt = ({ a, f }: Pick<Run, 'a' | 'f'>, d: { x: number; z: number }, m = 45): EnemyEntity[] => [...a.zone.enemies.values()].filter((e) => live(e) && f.foes.has(e.id) && far(e.move, d) < m);
/** The gate of a fort is shut. */
const barred = ({ a, f }: Pick<Run, 'a' | 'f'>, d: OutpostDef): boolean => { const c = frontIn(a.zone)?.camps.get(d.id); return c !== undefined && isBarred(f, c); };
/** One step towards having a post: its men first, then the fire. True: it is ours, and joined. */
function take(r: Run, d: OutpostDef): boolean {
  const { f, g, a } = r, p = warOf(f).posts[d.id]!; if (p.by === 'ours') return true; const head = g.lead(); if (!head) return false; const men = [...menOf(a, d.id), ...foesAt(r, d)];
  if (far(head.p.move, d) > 75) { g.doing = `on the way to ${d.id}`; g.to(d, 60); return false; } if (men.length) { g.doing = `looking for the men of ${d.id}`; if (barred(r, d)) { g.doing = `before the gate of ${d.id}`; g.to(d, 34); return false; } if (g.hunt(men)) return false; }
  g.doing = p.held?.by === 'ours' ? `waiting for our men at ${d.id}` : `raising the banner at ${d.id}`; g.to(d, 6); return false;
}
/** With WHERE=1 (or so many seconds) where everybody is, and what whoever belongs there is at: on his feet, in his place, up on something, outside; and what is left of them. */
let toldAt = 0; const tell = ({ g, a, f }: Run, d: OutpostDef): void => {
  const every = Number(process.env.WHERE ?? 0) === 1 ? 10 : Number(process.env.WHERE); if (!every || a.now - toldAt < every * 1000) return; toldAt = a.now; const all = menOf(a, d.id), c = frontIn(a.zone)?.camps.get(d.id), q = c && fightAt(c);
  console.log(`     ${((a.now) / 1000).toFixed(0)} s ${g.doing}: ${g.team.map((s) => `${s.p.classId[0]}${Math.round((100 * s.p.hp) / s.p.stats.maxHp)} ${Math.round(s.p.move.x - d.x)},${Math.round(s.p.move.z - d.z)}`).join(' ')}; ${warOf(f).posts[d.id]!.men.toFixed(0)} men${q ? `, ${q.out} out${q.open ? ', gate open' : ''}` : ''}: ${all.map((e) => `${e.def.id.slice(6, 9)}${Math.round((100 * e.hp) / e.stats.maxHp)}${e.perch !== undefined ? '^' : ''}${e.ai.state.slice(0, 3)}${Math.round(far(e.move, d))}`).join(' ')}`);
};
const attacks = (w: Watch): string => `${w.came.length} against it${w.came.length ? `: ${w.came.map((c) => `${c.men} ${c.why} (${c.end})`).join(', ')}` : ''}`;
const line = (r: Run, text: string, last = true): void => {
  const { g, w } = r, m = (v: number): string => (v / 60_000).toFixed(1), all = g.spent.fight + g.spent.rest + g.spent.walk + g.spent.wait;
  console.log(`${what} by ${who}, power ${dressed(stageOf()).power}, seed ${seedNow}: ${text}; ${w.min().toFixed(1)} min (fight ${m(g.spent.fight)}, breath ${m(g.spent.rest)}, walk ${m(g.spent.walk)}, wait ${m(g.spent.wait)} of ${m(all)}), ${g.falls} falls, ${g.wipes} times nobody left, ${g.kills} fell, at most ${g.most} on them, ${w.idle.most} stood by (${w.idle.seconds} s)${g.quiet.length ? `\n   quiet: ${g.quiet.map((q) => `${q.min.toFixed(1)} min ${q.what}`).join('; ')}` : ''}`);
  if (!TRACE && last) for (const l of w.lines) console.log(`   ${l}`);
};
let seedNow = 1; const stageOf = (): 2 | 3 | 4 => (kind === 'camp' ? (Number(part) as 2 | 3 | 4) : part === 'shore.8' ? 4 : part.startsWith('shore.') && part !== 'shore.1' ? 3 : 2);

/** The one of ours next to a post of theirs, from which one would go for it. */
const nextOurs = (f: FrontWar, i: number): OutpostDef | null => { const net = outpostNet(f.plan), l = layFor(f), { far: m } = spread(net, [i], () => true, 2000); let best: OutpostDef | null = null, least = Infinity; net.sites.forEach((s, j) => { if (s.post && l.side[j] === 'ours' && m[j]! < least) { least = m[j]!; best = s.post; } }); return best; };

function camp(seed: number, stage: 2 | 3 | 4): void {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), f = warIn(a.zone)!, net = outpostNet(f.plan); a.run(1000); const days = [0, 0, 0.1, 1.2, 4][stage]!; stand(f, new Set(layFor(f).side.flatMap((v, i) => (v === 'ours' && net.sites[i]!.post ? [i] : []))), { days, alert: [0, 0, 5, 25, 45][stage] });
  const l = layFor(f), all = net.sites.flatMap((s, i) => (s.post && l.camp[i] && l.front[i] && (only ? s.id === only : net.near[i]!.some((j) => l.side[j] === 'ours' && l.fed[j])) ? [i] : [])), i = all[seed % all.length]!, d = net.sites[i]!.post!, p = warOf(f).posts[d.id]!; p.built = stage; p.men = Number(process.env.MEN ?? Math.max(p.men, [0, 0, 9, 12, 16][stage]!)); const first = Math.round(p.men), at = nextOurs(f, i)!;
  const r = begin(a, f, seed, at, stage, (id) => id === d.id), { g, w } = r; w.say(`${d.id} (${d.lie}), stage ${stage}, ${first} men, ${Math.round(far(at, d))} m from ${at.id} of ours`); let clear = 0, banner = 0, mine = 0; g.also = () => (banner ? foesAt(r, d) : []); g.can = (s, e) => outpostSpawn(e.slot?.spawn)?.outpost !== d.id || !barred(r, d) || (s.p.classId !== 'warrior' && far(s.p.move, e.move) < 26 && canSee(a.zone, s.p, e));
  steps.length = 0; thought = 0; a.run(MOST * 60_000, timed(() => { const q = warOf(f).posts[d.id]!; w.look(); tell(r, d); if (!clear && q.men < 0.5) { clear = w.min(); w.say('nobody of theirs is left'); } if (!banner && q.held?.by === 'ours') { banner = w.min(); w.say('our banner is up'); } if (q.by === 'ours') mine ||= w.min(); if (g.wipes >= 4 || (mine && w.min() - mine > 1 && ((!q.fight && !w.onTheWay()) || w.min() - mine > 20))) return true; if (g.busy()) return false; if (take(r, d)) { g.doing = `standing at ${d.id}, which is ours`; g.to(d, 6); } return false; }, () => g.on().length > 0));
  if (process.env.STEP) { const l = [...steps].sort((x, y) => x - y); console.log(`   a step of the server in the fight: ${(l.reduce((x, y) => x + y, 0) / l.length).toFixed(2)} ms, 95 of 100 below ${l[Math.floor(l.length * 0.95)]!.toFixed(2)}, the longest ${l.at(-1)!.toFixed(1)}`); }
  g.end(); line(r, `${warOf(f).posts[d.id]!.by === 'ours' ? 'OURS' : 'NOT TAKEN'}, ${d.lie}, ${first} men; empty after ${clear ? clear.toFixed(1) : '-'}, banner ${banner ? banner.toFixed(1) : '-'}, joined ${mine ? mine.toFixed(1) : '-'}; ${attacks(w)}`);
}

/** A small post beside our line is taken; then they stay. */
function hold(seed: number): void {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), f = warIn(a.zone)!, net = outpostNet(f.plan); a.run(1000); const l = layFor(f), small = net.sites.flatMap((s, i) => (s.post && l.side[i] === 'theirs' && l.front[i] && !l.camp[i] && warOf(f).posts[s.post.id]!.men >= 1 && net.near[i]!.some((j) => l.side[j] === 'ours') ? [i] : [])), i = small[(seed * 7) % small.length]!, d = net.sites[i]!.post!;
  const r = begin(a, f, seed, nextOurs(f, i)!, 2, (id) => id === d.id), { g, w } = r; w.say(`${d.id} (${d.lie})`); g.also = () => foesAt(r, d); let joined = 0, lost = 0, had = false;
  a.run(MOST * 60_000, () => { const q = warOf(f).posts[d.id]!, own = q.by === 'ours'; w.look(); if (own && !joined) joined = w.min(); if (had && !own && q.held?.by !== 'ours') lost++; had = own || q.held?.by === 'ours'; if (joined && w.min() - joined > 30) return true; if (g.wipes >= 4) return true; if (g.busy()) return false; if (!take(r, d)) return false; g.doing = `standing at ${d.id}, which is ours`; g.to(d, 6); return false; });
  g.end(); line(r, `${warOf(f).posts[d.id]!.by === 'ours' ? 'HELD' : 'LOST'}, joined after ${joined ? joined.toFixed(1) : '-'}, lost ${lost} times, ${attacks(w)}`);
}

/** So many of theirs on foot from whoever would send them, against a post of ours where a group stands. */
function push(seed: number, men: number): void {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), f = warIn(a.zone)!, net = outpostNet(f.plan); a.run(1000); const l = layFor(f);
  // One that has been ours for an hour, a little before our line, and a camp that would want it back: there they may take it.
  const pairs = net.sites.flatMap((s, from) => { if (!s.post || !l.camp[from] || l.side[from] !== 'theirs') return []; const q = spread(net, [from], (i) => l.side[i] === 'theirs', 1500); return net.sites.flatMap((t, aim) => (t.post && l.front[aim] && l.side[aim] === 'theirs' && !l.camp[aim] && q.far[aim]! > 90 && q.far[aim]! < 700 && net.near[aim]!.some((j) => l.side[j] === 'ours') ? [{ from, aim }] : [])); }); if (!pairs.length) { console.log(`push seed ${seed}: no such post`); return; } const { from, aim } = pairs[(seed * 7) % pairs.length]!;
  const own = new Set(l.side.flatMap((v, i) => (v === 'ours' && net.sites[i]!.post ? [i] : []))); own.add(aim); stand(f, own, { days: men > 12 ? 1 : 0.1, alert: men > 12 ? 25 : 5 });
  const d = net.sites[aim]!.post!, r = begin(a, f, seed, d, men > 12 ? 3 : 2, (id) => id === d.id), { g, w } = r, l2 = layFor(f), way = spread(net, [from], (i) => i === aim || l2.side[i] === 'theirs', 3000), chain = chainTo(way, aim); if (chain.length < 2) { console.log(`push seed ${seed}: no way from ${net.sites[from]!.id}`); return; }
  w.say(`${d.id} (${d.lie}), ${Math.ceil(warOf(f).posts[d.id]!.men)} of ours there; ${men} from ${net.sites[from]!.id}, over ${chain.length - 1} links`); g.also = () => foesAt(r, d);
  const ids = chain.map((i) => net.sites[i]!.id), o = warOf(f); const band = o.ids++; o.bands.push({ id: band, side: 'theirs', job: 'take', why: 'retake', load: 0, men, came: men, home: ids[0]!, from: ids[0]!, via: ids.slice(1), at: 0 } as Band); let fought = 0, over = 0, soldiers = 0; const t1 = g.spent.fight;
  a.run(MOST * 60_000, () => { const p = warOf(f).posts[d.id]!; w.look(); if (p.fight && !fought) { fought = w.min(); soldiers = Math.ceil(p.men); } if (fought && !p.fight && !foesAt(r, d, 90).length) { over ||= w.min(); if (w.min() - over > 0.5) return true; } if (!fought && !warOf(f).bands.some((b) => b.id === band) && !g.on().length) { over ||= w.min(); if (w.min() - over > 0.5) return true; } if (g.wipes >= 3) return true; if (g.busy()) return false; g.doing = `standing at ${d.id}`; if (p.by !== 'ours') { take(r, d); return false; } g.to(d, 6); return false; });
  g.end(); const p = warOf(f).posts[d.id]!; line(r, `${p.by === 'ours' ? 'HELD' : 'LOST'}; ${fought ? `at the barricade after ${fought.toFixed(1)} min` : 'met on the road'}, over after ${over ? over.toFixed(1) : '-'} min, ${((g.spent.fight - t1) / 60_000).toFixed(1)} of it fighting; soldiers ${soldiers} -> ${Math.ceil(p.men)}`);
}

/** Round a place, post by post, what has been cut off first, until it is shut in; then whoever comes is met, and for the rest the clock runs fast until its stores are down. */
function ring(seed: number): void {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), f = warIn(a.zone)!, net = outpostNet(f.plan), n = f.plan.nodes.find((q) => q.id === part)!; a.run(1000); const first = part === 'shore.1'; if (!first) stand(f, towards(f, n.id), { days: n.ring, alert: 8 * n.ring, places: f.plan.nodes.filter((q) => q.ring > 0 && q.ring < n.ring && far(q, n) < 1800).map((q) => q.id) });
  const sites = (ids: readonly number[]): OutpostId[] => ids.map((i) => net.sites[i]!.post!.id), post = (id: string): OutpostDef => net.sites[siteNo(net, id)]!.post!, begun = ringFor(f, n.id), start = nextOfRing(f, begun, homeOf(f.plan)), at = nextOurs(f, start)!, say = { t: (_: string): void => {} };
  // Ten and more go round it in two parties, one each way.
  const people = typeof crew === 'number' ? crew : crew.length, sizes = people >= 10 ? [Math.ceil(people / 2), Math.floor(people / 2)] : [people], parties = sizes.map((k, i) => ({ g: createGroup(a, typeof crew === 'number' ? k : crew, { ...dressed(stageOf()), seed: seed * 3 + i, at, say: (t) => say.t(sizes.length > 1 ? `${'AB'[i]}: ${t}` : t) }), aim: -1, link: -2, askAt: 0, began: a.now, mark: sizes.length > 1 ? `${'AB'[i]}: ` : '' }));
  const w = createWatch(a, f, parties.map((q) => q.g), (id) => far(post(id), n) < 620, TRACE); say.t = w.say; a.run(4000); for (const q of parties) q.g.place(at); a.run(1000); w.say(`${n.name}: ${Math.round(f.war.budget[n.id] ?? 0)} men; the smallest ring is ${begun.length} posts (${sites(begun).join(' ')}), nearest to ours ${net.sites[start]!.id}`);
  let closed = 0, taken = 0, lost = 0, war0 = 0, opened = 0, was = false; const mine = new Set<string>(); for (const { g } of parties) g.also = () => { const h = g.lead(); return h ? foesAt({ a, f }, h.p.move, 40) : []; };
  a.run(MOST * 60_000, () => {
    const o = warOf(f); w.look(); if (parties.some(({ g }) => g.wipes >= 8)) return true; const shut = isShut(f, n.id), food = o.food?.[n.id] ?? 1;
    if (shut && !closed) { closed = w.min(); war0 = f.war.now; w.say(`the ring is closed after ${closed.toFixed(1)} min, ${taken} posts taken, ${lost} lost again; ${Math.round(f.war.budget[n.id] ?? 0)} men inside`); } if (was && !shut) opened++; was = shut; if (closed && food <= 0.02) return true;
    for (const id of mine) if (o.posts[id as OutpostId]!.by !== 'ours' && !o.posts[id as OutpostId]!.held) { mine.delete(id); lost++; }
    // Somebody is on his way to one of ours here, or at it already: whoever is near goes there; once the ring is closed, whoever is nearest.
    const asked = [...Object.entries(o.posts).filter(([id, p]) => p.fight && (p.by === 'ours' || p.held?.by === 'ours') && far(post(id), n) < 700).map(([id]) => post(id)), ...o.bands.filter((b) => b.side === 'theirs' && b.job === 'take' && siteNo(net, b.via.at(-1)!) >= 0 && net.sites[siteNo(net, b.via.at(-1)!)]!.post && far(post(b.via.at(-1)!), n) < 700).map((b) => post(b.via.at(-1)!))];
    f.fast = closed && shut && !asked.length && !parties.some(({ g }) => g.on().length) ? 30 : 1;
    for (const q of parties) {
      const { g } = q, r: Run = { a, f, g, w }, head = g.lead(); if (g.busy() || !head) continue; const rest = parties.filter((p) => p !== q), danger = asked.filter((d) => far(d, head.p.move) < (closed ? 1e6 : 130) && !rest.some((p) => { const h = p.g.lead(); return h && far(h.p.move, d) < far(head.p.move, d); })).sort((x, y) => far(x, head.p.move) - far(y, head.p.move))[0];
      if (danger) { g.doing = `meeting whoever comes for ${danger.id}`; if (o.posts[danger.id]!.by !== 'ours') { take(r, danger); continue; } const men = foesAt(r, danger, 60); if (men.length && far(head.p.move, danger) < 60) { g.hunt(men); continue; } g.to(danger, 6); continue; }
      if (shut) { q.aim = -1; g.doing = 'holding the ring'; g.wait(); continue; }
      // What of ours has been cut off comes first: the one post that would join it again. They hold out for ten minutes.
      const l = layFor(f), loose = net.sites.flatMap((v, i) => (v.post && l.side[i] === 'ours' && !l.fed[i] && far(v, n) < 700 ? [i] : [])), link = loose.length ? nextOfRing(f, loose, head.p.move, rest.map((p) => p.aim)) : -1; if (link >= 0 && link !== q.aim && !rest.some((p) => loose.length && p.link === p.aim && p.aim >= 0)) { q.aim = q.link = link; q.began = a.now; w.say(`${q.mark}${loose.length} of ours are cut off; ${net.sites[link]!.id} would join them again`); }
      const d = q.aim < 0 ? null : net.sites[q.aim]!.post!, p = d && o.posts[d.id]!; if (d && p!.by === 'ours') { taken++; mine.add(d.id); w.say(`${q.mark}${d.id} joined, ${((a.now - q.began) / 60_000).toFixed(1)} min for it`); q.aim = -1; } else if (d && p!.held?.by === 'ours' && a.now - p!.held.at > 20_000 && !touchesUs(f, q.aim)) { w.say(`${q.mark}${d.id}: our ground behind it is gone, back`); q.aim = -1; }
      if (q.aim < 0) { if (a.now < q.askAt) continue; q.askAt = a.now + 4000; q.began = a.now; q.aim = nextOfRing(f, ringFor(f, n.id), head.p.move, rest.map((p) => p.aim)); if (q.aim < 0) { g.doing = 'nothing left to take'; g.wait(); continue; } } take(r, net.sites[q.aim]!.post!);
    }
    return false;
  });
  const o = warOf(f), q = f.war.nodes[n.id], out = `${closed ? `closed after ${closed.toFixed(1)} min` : 'NOT CLOSED'}, ${taken} posts taken, ${lost} lost; then ${closed ? `${((f.war.now - war0) / HOUR).toFixed(1)} h of war, stores ${Math.round(100 * (o.food?.[n.id] ?? 1))}%, open again ${opened} times` : '-'}; ${Math.round(f.war.budget[n.id] ?? 0)} of ${wholeAt(f.plan, n.id)} men inside (fed for ${Math.round(100 * fedShare(o, n.id))}%), before it ${q.camps.map((c) => Math.round(c.men)).join('/')}, quarters ${q.quarters.map((c) => Math.round(c.men)).join('/')}; ${attacks(w)}`;
  parties.forEach(({ g, mark }, i) => { g.end(); line({ a, f, g, w }, i ? `${mark}the other party` : `${mark}${out}`, i === parties.length - 1); });
  if (process.env.SAVE) writeFileSync(process.env.SAVE.replace('%', String(seed)), JSON.stringify(f.war));
}
/** Nobody holds a ring that does not hang together with our line: what lies between, outside of the ring, is ours too. */
function joinUp(f: FrontWar, id: (typeof f.plan.nodes)[number]['id'], give: (i: number) => void): void {
  const net = outpostNet(f.plan); for (let k = 0; k < 60; k++) { const l = layFor(f), inside = new Set([siteNo(net, id)]); for (const i of inside) for (const j of net.near[i]!) if (l.side[j] === 'theirs') inside.add(j); const loose = roundIt(f, id).filter((i) => !l.fed[i]); if (!loose.length) return; const way = spread(net, net.sites.flatMap((_, i) => (l.side[i] === 'ours' && l.fed[i] ? [i] : [])), (i) => !inside.has(i), 1e6), i = loose.sort((a, b) => way.far[a]! - way.far[b]!)[0]!; let j = way.next[i]!; if (j < 0) return; for (; j >= 0; j = way.next[j]!) if (net.sites[j]!.post && l.side[j] !== 'ours') give(j); }
}
/** As a ring leaves it that has held until the stores were empty: the smallest one is ours, and of its men so many are there as are still fed. */
function starve(f: FrontWar, id: (typeof f.plan.nodes)[number]['id']): void {
  const net = outpostNet(f.plan), give = (i: number): void => act(f, { t: 'front', d: { t: 'give', id: net.sites[i]!.post!.id, by: 'ours', men: 5, built: 2 } }) as never; for (const i of ringFor(f, id)) give(i); joinUp(f, id, give); const o = f.war.front!, n = f.war.nodes[id]; o.food = { ...(o.food ?? {}), [id]: 0 }; const share = fedShare(o, id), thin = (c: { men: number }): void => { c.men = Math.round(c.men * share); };
  f.war.budget[id] = wholeAt(f.plan, id) * share; n.camps.forEach(thin); n.quarters.forEach(thin); n.siege?.stages.forEach(thin);
}
/** The same place stormed: at once, or as a ring has left it (WAR=file, what SAVE has written; % is the seed). Our siege camp stands before it with its rams; until the last wave before our banner is beaten. */
function storm(seed: number): void {
  const file = process.env.WAR?.replace('%', String(seed)); if (file && !existsSync(file)) { console.log(`${what} seed ${seed}: no ${file}`); return; } const { power, rank } = dressed(stageOf()); let begun = false, was = false, from = 0, held: number[] = []; const gone = new Set<number>(), lines: string[] = []; let first = { men: 0, stand: 0 }; const inside = (f: FrontWar): { men: number; stand: number } => { const n = f.war.nodes[part as 'shore.1']; return { men: Math.round(f.war.budget[part as 'shore.1'] ?? 0), stand: Math.round([...n.camps, ...n.quarters, ...(n.siege?.stages ?? [])].reduce((m, c) => m + c.men, 0)) }; };
  const t = takeNode(part, { classes: typeof crew === 'number' ? groupOf(crew) : crew, strength: strengthFor(power), rank, horns: 0, near: true, tries: 6 }, seed, { trace: TRACE, every: 20_000, until: 'staging', longestMin: MOST, onTick: (_, f) => { if (begun) { const o = warOf(f), net = outpostNet(f.plan), t0 = Math.round((f.war.now - from) / 6000) / 10, broke = held.filter((i) => o.posts[net.sites[i]!.post!.id]!.by !== 'ours'); for (const i of broke) if (!gone.has(i)) { gone.add(i); const q = o.posts[net.sites[i]!.post!.id]!; lines.push(`${t0} ${net.sites[i]!.id} of the ring is ${q.by ?? 'nobody\'s'}, ${q.men.toFixed(1)} men`); } const shut = isShut(f, part as 'shore.1'); if (shut !== was) { was = shut; if (shut) held = roundIt(f, part as 'shore.1'); lines.push(`${t0} the ring is ${shut ? 'shut' : `open (${held.map((i) => { const q = o.posts[net.sites[i]!.post!.id]!; return `${net.sites[i]!.id} ${q.by} ${q.men.toFixed(1)}`; }).join(', ')}; towns next to it ${net.near[siteNo(net, part as 'shore.1')]!.length})`}`); } return; } begun = true; const n = f.plan.nodes.find((q) => q.id === part)!, { before } = f.war.nodes[n.id]; if (file) { f.war = JSON.parse(readFileSync(file, 'utf8')) as FrontWar['war']; } else if (part !== 'shore.1') stand(f, towards(f, n.id), { days: n.ring, alert: 8 * n.ring }); if (process.env.STARVED) starve(f, n.id); from = f.war.now; f.war.nodes[n.id].before = before!; first = inside(f); } }), left = inside(t.f);
  console.log(`${what}${file || process.env.STARVED ? ' after a ring' : ' at once'} by ${who}, power ${power}, seed ${seed}: ${t.ours ? 'TAKEN' : 'NOT TAKEN'} after ${t.minutes.toFixed(1)} min, ${t.deaths} falls, ${t.wipes} times nobody left, ${t.kills} fell; at first ${first.men} men counted, ${first.stand} standing, at the end ${left.men} and ${left.stand}\n   ${t.marks.filter((m) => !/falls$/.test(m)).join(' | ')}${lines.length ? `\n   ${lines.slice(0, 14).join(' | ')}` : ''}`);
}
for (let s = Number(process.env.SEED ?? 1), last = process.env.SEED ? s : Number(seeds); s <= last; s++) { seedNow = s; if (kind === 'camp') camp(s, Number(part) as 2 | 3 | 4); else if (kind === 'hold') hold(s); else if (kind === 'push') push(s, Number(part)); else if (kind === 'ring') ring(s); else if (kind === 'storm') storm(s); else throw new Error(`no ${kind}`); }
process.exit(0);
