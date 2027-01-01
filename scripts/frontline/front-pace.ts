import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import * as F from '@frontier/shared/frontline';
import { PLACE_SIZE, FRONT_PLAN as plan, advance, deed, homeOf, isOurs, landOf, linksOf, newWar, nodeOf, placeOf, type Deed, type NodeId, type OutpostId, type War } from '@frontier/shared/frontline';

/**
 * How long a zone takes, by numbers alone: weeks of the war's clock with so many people, who do not play perfectly. The rules are the real ones, those of the places included; what people do is
 * taken for granted and stands in GUESS, so that everybody can see what the days that come out of it rest on.
 *   WORLD=frontline FRONT=1 N=60 DAYS=40 SEED=1 npx tsx scripts/frontline/front-pace.ts        (PACE_OUT=file: a line of JSON for each day; LOG=1: what falls; HASH=1: whether two versions of the rules come to the same)
 * TURN='{"MESH":{"siege":{"fills":20}}}' tries other numbers of PACE, MESH, PRESS or TAKE (outposts/tuning.ts) without writing them down.
 * N: so many are on at the peak of a weekday evening. It begins on a Friday at six in the evening. EVENING=1: two groups for two hours and twenty minutes from the first minute on, nobody else.
 */
const N = Number(process.env.N ?? 60), DAYS = Number(process.env.DAYS ?? 40), SEED = Number(process.env.SEED ?? 1), MIN = 60_000, HOUR = 60 * MIN, ONLY = process.env.EVENING === '1';
/** SKILLED=1: people who are clearly better than the bots these numbers come from (the owner, 1 January: "players will likely be more capable than the bots"). */
const GUESS = {
  /** Of those who are on at the peak, by the hour of the day; at weekends, and how many more then. */
  week: [0.3, 0.18, 0.1, 0.06, 0.04, 0.04, 0.05, 0.07, 0.09, 0.11, 0.13, 0.15, 0.18, 0.2, 0.22, 0.26, 0.34, 0.48, 0.68, 0.88, 1, 1, 0.8, 0.5], weekend: [0.5, 0.32, 0.18, 0.1, 0.06, 0.05, 0.06, 0.1, 0.16, 0.24, 0.34, 0.44, 0.52, 0.6, 0.66, 0.7, 0.74, 0.8, 0.88, 0.96, 1, 1, 0.86, 0.66], more: 1.3,
  /** A group: one to five, and how long it stays, in minutes. */ sizes: [0.34, 0.25, 0.18, 0.1, 0.13], stays: [35, 160],
  /** Metres a second on the way, standing about included; between two things so many seconds. */ walk: 4.2, idle: [60, 420],
  /** Seconds one of us needs for a man of theirs; more for every step of how they are armed, and by what stands there. */ kill: 24, armed: 0.18, dug: [1, 1, 1.15, 1.4, 1.8],
  /** A fight is even against so many for each of us; how long it takes to come back from a lost one. */ even: 3.6, back: 6 * MIN,
  /** They leave before ours are there. Somebody is attacked within reach: they go there. They go for one out of reach of our men. */ walksOff: 0.18, helps: 0.35, strays: 0.06,
  /** Ground round the place whose ring is nearly closed is worth a longer way to them: so much shorter does it seem. */ rings: 0.5,
  /** Against a camp, which fights as one, a fight is even against fewer for each of us. */ camp: 2.6,
  /** Of all who are on so many come along when a place is to be taken; how long it takes to get ready and to fight, in minutes (bots on the real land, 1 January: a post of theirs 8 to 13, a village 13 to 25, if it goes well). */
  joins: 0.45, /** And so many when hardly an outpost is left to take. */ idlers: 0.85, ready: { post: 12, works: 30, village: 30, warcamp: 45, town: 60 },
  /** Of those who are on so many go to a place of ours that is attacked. */ saves: 0.25, /** Goods in an hour for each place, from each of those who are on. */ brings: 0.5,
  /**
   * How a storm ends goes by how many have to fall before it is over, against how many a group gets down in the better part of an hour: so many for each of us (bots on the real land, 1 January, seven storms: 25 to 31), fewer for
   * each if they are far fewer than it is made for. Who has to fall: whoever stands in the streets, a few who come back to them whatever one does (`rest`, a share of what the place is made for), those who lie ready inside a town
   * that is shut in, and whoever comes to help one that is open, so many for each of us. Longbridge open: 24 took it in 41 minutes after 617 of them, twelve did not after 356; starved: eight and twelve 6 of 7, five 1 of 3.
   * Eastgate starved: twenty 2 of 2, twelve no. Twice as many as they can: never; `sure`: between always and never lies so much.
   */
  fells: 27, rest: 0.3, helped: 26, tough: { post: 1, works: 1, village: 1, warcamp: 1.3, town: 1.6 }, sure: 0.5, even_: 1.25, /** No more than so many times as many as it is made for go at once; they try it from such a chance on, and when it cannot get any better from there. */ swarm: 2.4, tries: [0.45, 0.2], /** So many of them fall in a minute for each of us: that is how long it takes. */ pace: 0.6, /** A storm that fails leaves so many fewer in the streets for each of us, no more than such a share. */ costs: 6, costsMost: 0.6,
};
type Kind = keyof typeof GUESS.ready; if (process.env.SKILLED === '1') { GUESS.kill *= 0.7; GUESS.even *= 1.4; GUESS.camp *= 1.5; GUESS.walk *= 1.1; GUESS.idle = GUESS.idle.map((v) => v * 0.7); GUESS.walksOff = 0.08; GUESS.helps = 0.5; GUESS.fells *= 1.4; GUESS.pace *= 1.4; }

let x = (SEED * 2_654_435_761) >>> 0 || 1; const rnd = (): number => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4_294_967_296; }, between = (a: number, b: number): number => a + (b - a) * rnd(), clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const turn = (to: Record<string, unknown>, by: Record<string, unknown>): void => { for (const [k, v] of Object.entries(by)) if (v !== null && typeof v === 'object' && !Array.isArray(v)) turn(to[k] as Record<string, unknown>, v as Record<string, unknown>); else to[k] = v; }; turn({ PACE: F.FRONT_PACE, MESH: F.MESH, PRESS: F.PRESS, TAKE: F.TAKE, OURS: F.OURS, PUSH: F.PUSH, MEN: F.MEN }, JSON.parse(process.env.TURN ?? '{}') as Record<string, unknown>);
installRealLand(); F.settleFrontline(); const net = F.outpostNet(plan); let w: War = newWar(plan, 0, SEED); w = { ...w, front: F.openFront(plan, w, null) };
interface Group { n: number; x: number; z: number; until: number; do: 'think' | 'fight' | 'raise' | 'hold' | 'raid'; at: OutpostId | null; busy: number; met: boolean }
interface Raid { place: NodeId; groups: Group[]; until: number }
const tried = new Map<NodeId, number>(); let groups: Group[] = [], raids: Raid[] = [], day = { won: 0, lost: 0, took: 0, gone: 0 }, had = 0, worst = 0; const falls: string[] = [];
const war = (id: OutpostId): F.OutpostWar => w.front!.posts[id]!, days = (): string => (w.now / 24 / HOUR).toFixed(1);
let before: War | null = null; let layOf: unknown = null, kept: F.Lay | null = null; const lay = (): F.Lay => { if (layOf !== w.front) { layOf = w.front; kept = F.layNow(F.frontOf(plan, w)!); } return kept!; }, answers = () => F.answersFor(net, lay().side, w.front!.crowd ?? 0, w.front!), tierOf = (land: string): number => answers()[land]?.tier ?? 0;
const tell = (s: string): void => { falls.push(`${days()} ${s}`); if (process.env.LOG) console.log(`  ${days()} ${s}`); }, act = (d: Deed): void => { const r = deed(plan, w, d); w = r.war; hear(r.news); };
/** What of ours has been lost: how long we had it, who came for it and with how many, and what stood there. `ring`: in the ground of a place of theirs. `dug`: the whole of it stood, and was manned. */
interface Loss { day: number; h: number; why: string; men: number; foes: number; dug: boolean; line: number; built: number; ring: boolean; on: number; near: number; spear: boolean }
let came: Record<string, number> = {}; const losses: Loss[] = [], sent = new Map<string, { why: string; men: number }>(), since = new Map<string, number>(), stood = new Map<string, { men: number; line: number; built: number; near: number }>(), fellAt = new Map<string, number>(); let again = 0, joined = 0, soon = 0;
/** As it was when they came at it. */
function note(near: Partial<Record<OutpostId, number>>): void { const o = w.front!; for (const s of net.sites) { const q = s.post && o.posts[s.post.id]; if (!q) continue; if (q.by === 'ours' && !q.fight) stood.set(s.id, { men: q.men, line: F.lineAt(net, o, s.id), built: q.built, near: near[s.post!.id] ?? 0 }); if (q.by === 'ours' && !since.has(s.id)) since.set(s.id, w.now); } }
function fell(id: string, why: string): void {
  const at = since.get(id); if (at === undefined) return; since.delete(id); const q = stood.get(id) ?? { men: 0, line: 0, built: 0, near: 0 }, b = sent.get(id), i = F.siteNo(net, id), of = net.sites[i]!.post!.of, h = (w.now - at) / HOUR, l = lay(); sent.delete(id); fellAt.set(id, w.now); if (h < 24) soon++;
  losses.push({ day: w.now / 24 / HOUR, h, why: why === 'taken' ? b?.why ?? 'passing' : why, men: q.men, foes: b?.men ?? 0, dug: q.line >= 0.95 && q.built >= 2.9, line: q.line, built: q.built, ring: of !== null && w.nodes[of].phase === 'enemy', on: groups.reduce((m, g) => m + g.n, 0), near: q.near, spear: net.near[i]!.filter((j) => l.side[j] === 'ours' && l.fed[j]).length <= 1 });
}
const sum = (q: readonly Loss[], of: (l: Loss) => string): string => Object.entries(q.reduce((m: Record<string, number>, l) => ({ ...m, [of(l)]: (m[of(l)] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '), mean = (q: readonly Loss[], of: (l: Loss) => number): string => (q.reduce((m, l) => m + of(l), 0) / Math.max(1, q.length)).toFixed(1);
/** What holds and what does not, over the whole run. */
function held(): void {
  const age = (h: number): string => (h < 0.25 ? '<15min' : h < 1 ? '<1h' : h < 6 ? '<6h' : h < 24 ? '<1day' : '>1day'), old = losses.filter((l) => l.h > 6), dug = losses.filter((l) => l.dug); console.log(`worst day: ${(worst * 100).toFixed(0)} of 100 of our ground less than the day before. joined ${joined}, lost ${losses.length}: within a day ${soon} (${(soon / Math.max(1, joined)).toFixed(2)} of those joined), older than six hours ${old.length}, of these not in the ring of a place ${old.filter((l) => !l.ring).length}; won again within six hours ${again}`);
  console.log(`  by age: ${sum(losses, (l) => age(l.h))}\n  by whom: ${sum(losses, (l) => l.why)}\n  older ones by whom: ${sum(old, (l) => l.why)}\n  dug in ${dug.length}: ${sum(dug, (l) => l.why)}; ours there ${mean(dug, (l) => l.men)}, theirs ${mean(dug, (l) => l.foes)}\n  not dug in: ours there ${mean(losses.filter((l) => !l.dug), (l) => l.men)}, line ${mean(losses.filter((l) => !l.dug), (l) => l.line)}, built ${mean(losses.filter((l) => !l.dug), (l) => l.built)}, theirs ${mean(losses.filter((l) => !l.dug), (l) => l.foes)}\n  hanging on one of ours at most ${losses.filter((l) => l.spear).length}; with us beside it ${losses.filter((l) => l.near > 0).length}; with under five on ${losses.filter((l) => l.on < 5).length}`);
}
function hear(news: readonly F.News[]): void {
  for (const n of news) { if (n.t === 'bandOut' && n.side === 'theirs' && n.job === 'take') { sent.set(n.to, { why: n.why ?? '?', men: n.men }); came[n.why ?? '?'] = (came[n.why ?? '?'] ?? 0) + 1; } else if (n.t === 'outpost' && n.by === 'ours') { joined++; if (!since.has(n.id)) since.set(n.id, w.now); const t = fellAt.get(n.id); if (t !== undefined && w.now - t < 6 * HOUR) again++; fellAt.delete(n.id); } else if (n.t === 'outpost' && n.by !== 'ours') fell(n.id, n.why); else if (n.t === 'outpostTaken' && n.by === 'theirs') fell(n.id, 'taken'); }
  for (const n of news) if (n.t === 'outpost') { if (n.by === 'ours' && n.why === 'joined') day.won++; else if (n.was === 'ours' && n.by !== 'ours' && n.why !== 'joined') day.lost++; } else if (n.t === 'outpostTaken' && n.by === 'theirs' && n.was === 'ours') day.lost++; else if (n.t === 'lost') { day.gone++; const q = before?.nodes[n.node], c = q?.contest; tell(`LOST ${nodeOf(plan, n.node).name} at ${hourOf(w.now)} o'clock, ${groups.reduce((m, g) => m + g.n, 0)} on, ours for ${q ? ((w.now - q.ownSince) / HOUR).toFixed(1) : '?'} h, ${q?.phase}${c ? ` ${c.why}, ${Math.round(c.left)} of theirs, wave ${c.wave} of ${c.of}` : ''}, ${Math.round(q?.garrison ?? 0)} soldiers, ring ${ring(n.node).toFixed(2)}`); }
}
const loses = (foes: number, n: number, tier: number, even: number = GUESS.even): boolean => rnd() < clamp(0.04 + 0.42 * ((foes * (1 + 0.15 * tier)) / (n * even) - 0.55), 0.03, 0.9);
/** A way leads into it: nobody has closed a ring round it, or it has been broken open. */
const isOpen = (id: NodeId): boolean => { const t = w.front!.towns?.[id]; return t?.cut === undefined || t.open !== undefined; };
const ring = (id: NodeId): number => F.ringOf(net, lay(), id), food = (id: NodeId): number => w.front!.food?.[id] ?? 1;
const walkTo = (g: Group, id: OutpostId): void => { const d = F.outpostOf(net, id)!; g.do = 'fight'; g.met = false; g.at = id; g.busy = w.now + (Math.hypot(d.x - g.x, d.z - g.z) / GUESS.walk) * 1000; g.x = d.x; g.z = d.z; };
const rest = (g: Group, ms = between(GUESS.idle[0]!, GUESS.idle[1]!) * 1000): void => { g.do = 'think'; g.at = null; g.busy = w.now + ms; }, beaten = (g: Group): void => { rest(g, GUESS.back * between(0.7, 1.5)); };

function think(g: Group): void {
  const l = lay(), far = (s: { x: number; z: number }): number => Math.hypot(s.x - g.x, s.z - g.z);
  if (rnd() < GUESS.helps) { const hurt = net.sites.flatMap((s) => { const q = s.post && war(s.post.id); return q?.fight && (q.by === 'ours' || q.held?.by === 'ours') && far(s) < 1300 ? [s] : []; }).sort((a, b) => far(a) - far(b))[0]; if (hurt) { walkTo(g, hurt.post!.id); return; } }
  // Most of them close the ring round the place that is next.
  const reach = F.reachOf(plan, (q) => (isOurs(w.nodes[q]) ? 'ours' : 'theirs')), focus = plan.nodes.filter((n) => w.nodes[n.id].phase === 'enemy' && reach.has(n.id) && isOpen(n.id)).map((n) => ({ id: n.id, r: ring(n.id) })).sort((a, b) => b.r - a.r)[0]?.id;
  const strays = rnd() < GUESS.strays, best = net.sites.flatMap((s, i) => { if (!s.post || l.side[i] === 'ours' || war(s.post.id).held?.by === 'ours' || (!strays && !(l.reach[i] && net.near[i]!.some((j) => l.side[j] === 'ours')))) return []; return war(s.post.id).men / (g.n * GUESS.even) > 1.25 ? [] : [{ id: s.post.id, d: far(s) * between(0.7, 1.6) * (s.post.of === focus ? GUESS.rings : 1) }]; }).sort((a, b) => a.d - b.d)[0];
  if (best) walkTo(g, best.id); else rest(g, 5 * MIN);
}
function step(g: Group, ms: number): void {
  if (g.do === 'raid' || w.now < g.busy) return; if (g.do === 'think') { think(g); return; }
  const id = g.at!, q = war(id), of = F.outpostOf(net, id)!.of, tier = tierOf(of ? landOf(of) : 'shore'), dug = GUESS.dug[Math.min(4, Math.floor(q.built))]!, speed = (ms / 1000 / (GUESS.kill * (1 + GUESS.armed * tier))) * g.n, ours = q.by === 'ours' || q.held?.by === 'ours';
  if (q.fight && ours) { if (!g.met) { g.met = true; if (loses(Math.max(0, q.fight.left - q.men), g.n, tier)) { beaten(g); return; } } act({ t: 'front', d: { t: 'foe', id, n: speed * 1.2 } }); return; }
  if (q.by === 'ours') { rest(g); return; } if (q.held?.by === 'ours') { g.met = false; if (g.do !== 'hold') { g.do = 'hold'; if (rnd() < GUESS.walksOff || !lay().reach[F.siteNo(net, id)]) { g.busy = w.now + 3 * MIN; g.do = 'raise'; } return; } return; }
  if (g.do === 'hold') { rest(g); return; }
  if (q.men >= 0.5) { if (!g.met) { g.met = true; if (loses(q.men * dug, g.n, tier, lay().camp[F.siteNo(net, id)] ? GUESS.camp : GUESS.even)) { act({ t: 'front', d: { t: 'fell', id, n: Math.floor(q.men * rnd() * 0.7) } }); beaten(g); return; } } act({ t: 'front', d: { t: 'fell', id, n: Math.min(q.men, speed / dug) } }); return; }
  if (g.do === 'fight') { g.do = 'raise'; g.busy = w.now + Math.max(F.TAKE.least, F.TAKE.ms / (1 + 0.5 * (g.n - 1))) + 15_000; return; }
  act({ t: 'front', d: { t: 'raise', id } }); g.met = false; if (rnd() < GUESS.walksOff) rest(g); else { g.do = 'hold'; if (!lay().reach[F.siteNo(net, id)]) { g.do = 'raise'; rest(g, 3 * MIN); } }
}
/** How many have to fall before so many of us have it. */
function foesAt(id: NodeId, n: number): number {
  const d = nodeOf(plan, id), k = placeOf(d), z = PLACE_SIZE[k], own = F.fieldAt(plan, w, id), open = isOpen(id), next = linksOf(plan, id).reduce((m, l) => m + (w.nodes[l.to].phase === 'enemy' ? F.freeAt(plan, w, l.to) : 0), 0);
  return Math.min(z.stands, w.budget[id] ?? 0) + GUESS.rest * z.stands * F.fedShare(w.front, id) + (open ? Math.min(own + next, n * GUESS.helped * (k === 'post' && d.ring === 1 ? F.MESH.help.first : 1)) : own);
}
/** Whoever has come to help is missing where he came from; and whoever lay ready in a town that is shut in has gone into its streets. */
function drain(id: NodeId, n: number): void {
  const open = isOpen(id), from = [id, ...(open ? linksOf(plan, id).map((l) => l.to).filter((q) => w.nodes[q].phase === 'enemy') : [])].map((q, i) => ({ q, has: i ? F.freeAt(plan, w, q) : F.fieldAt(plan, w, q) })), all = from.reduce((m, q) => m + q.has, 0), came = Math.min(all, n * (open ? GUESS.helped * (placeOf(nodeOf(plan, id)) === 'post' && nodeOf(plan, id).ring === 1 ? F.MESH.help.first : 1) : GUESS.fells)); if (all > 0) for (const { q, has } of from) F.sendFrom(plan, w, q, (came * has) / all);
}
const chance = (id: NodeId, n: number): number => { const k = placeOf(nodeOf(plan, id)), us = n * Math.min(1, n / (0.8 * PLACE_SIZE[k].people)); return clamp((GUESS.even_ - (foesAt(id, n) * GUESS.tough[k]) / (us * GUESS.fells)) / GUESS.sure, 0.02, 0.92); };
/** Pioneers can get there from a place of ours: none of theirs sits beside the road. */
const openRoad = (id: NodeId): boolean => linksOf(plan, id).some((l) => isOurs(w.nodes[l.to]) && !F.roadHeldBy(plan, w.front!, l.way, 'theirs'));
/** Several groups go for a place together, when enough of them are on. */
function raid(online: number): void {
  const idle = net.sites.filter((s, i) => s.post && lay().side[i] !== 'ours').length < all * 0.1, free = (online <= 8 ? online : online * (idle ? GUESS.idlers : GUESS.joins)) - raids.reduce((m, r) => m + r.groups.reduce((a, g) => a + g.n, 0), 0), reach = F.reachOf(plan, (q) => (isOurs(w.nodes[q]) ? 'ours' : 'theirs'));
  const aim = plan.nodes.filter((n) => w.nodes[n.id].phase === 'enemy' && reach.has(n.id) && !raids.some((r) => r.place === n.id) && openRoad(n.id) && w.now >= (tried.get(n.id) ?? 0)).map((n) => { const size = PLACE_SIZE[placeOf(n)].people, want = Math.min(Math.floor(free), Math.round(size * GUESS.swarm)); return { n, want, p: chance(n.id, want) }; }).filter((q) => q.want >= 4 && q.p >= GUESS.tries[food(q.n.id) < 0.05 ? 1 : 0]! && rnd() < 1 / 6).sort((a, b) => b.p - a.p)[0];
  if (!aim) return; const come: Group[] = []; let men = 0; for (const g of groups) if (g.do !== 'raid' && men < aim.want) { come.push(g); men += g.n; } if (men < aim.want * 0.8) return;
  const k = placeOf(aim.n) as Kind; for (const g of come) { g.do = 'raid'; g.at = null; g.x = aim.n.x; g.z = aim.n.z; } raids.push({ place: aim.n.id, groups: come, until: w.now + (GUESS.ready[k] * between(0.8, 1.5) + clamp((foesAt(aim.n.id, men) * GUESS.tough[k]) / (men * GUESS.pace), 10, 75)) * MIN });
}
function decide(r: Raid): void {
  const n = nodeOf(plan, r.place), men = r.groups.reduce((m, g) => m + g.n, 0), p = chance(r.place, men), left = Math.round(w.budget[r.place] ?? 0), say = `${n.name} (${placeOf(n)}), ${men} of us against ${left} and ${Math.round(F.fieldAt(plan, w, r.place))} who lie ready, ${Math.round(foesAt(r.place, men))} to fell, stores ${food(r.place).toFixed(2)}, ring ${ring(r.place).toFixed(2)}, chance ${p.toFixed(2)}`;
  if (w.nodes[r.place].phase === 'enemy') { drain(r.place, men); if (rnd() < p) { act({ t: 'phase', node: r.place, to: 'front' }); day.took++; tell(`took ${say}`); } else { act({ t: 'less', node: r.place, men: Math.min(left * GUESS.costsMost, men * GUESS.costs) }); if (process.env.LOG) console.log(`  ${days()} failed at ${say}`); } } /* Nobody runs at the same place again at once. */ tried.set(r.place, w.now + between(1.5, 5) * HOUR); for (const g of r.groups) rest(g); raids = raids.filter((q) => q !== r);
}

const hourOf = (t: number): number => Math.floor((18 + t / HOUR) % 24), dayOf = (t: number): number => Math.floor((18 + t / HOUR) / 24) % 7, weekend = (t: number): boolean => dayOf(t) === 1 || dayOf(t) === 2 || (dayOf(t) === 0 && hourOf(t) >= 18);
const all = net.sites.filter((s) => s.post).length, places = plan.nodes.length - 1, LINE = ONLY ? 10 * MIN : 24 * HOUR, end = ONLY ? 140 * MIN : DAYS * 24 * HOUR, t0 = performance.now(); let nextCrowd = 0, nextGift = HOUR, nextLine = LINE, done = -1, played = 0;
/** So many of ours would stand out there if there were enough of them. */
const wantedOurs = (l: F.Lay): number => Math.round(net.sites.reduce((m, s, i) => m + (s.post && l.side[i] === 'ours' && !F.isHomely(plan, net, i) ? F.wantOf(net, w.front!, l, i, 0, w.now).men : 0), 0));
function line(): void {
  const l = lay(), own = net.sites.filter((s, i) => s.post && l.side[i] === 'ours').length, held = plan.nodes.filter((n) => n.ring > 0 && isOurs(w.nodes[n.id])).length, men = (side: string): number => Math.round(net.sites.reduce((m, s, i) => m + (s.post && l.side[i] === side ? war(s.post.id).men : 0), 0)), a = Object.values(answers())[0]!;
  if (had) worst = Math.max(worst, (had - own) / had); had = own;
  if (process.env.PACE_OUT) appendFileSync(process.env.PACE_OUT, `${JSON.stringify({ n: N, seed: SEED, day: w.now / 24 / HOUR, own, all, held, places, ...day })}\n`);
  console.log(`${ONLY ? `${w.now / MIN} min` : `day ${days()}`}: ${own}/${all} outposts (+${day.won} -${day.lost}), ${held}/${places} places (+${day.took} -${day.gone}), men ${men('ours')} (wanted ${wantedOurs(l)}, waiting ${Math.round(w.front!.reserve ?? 0)}, fallen ${Math.round(w.front!.fell ?? 0)}) : ${men('theirs')}, in their places ${Math.round(Object.values(w.budget).reduce<number>((s, b) => s + (b ?? 0), 0))}, they came ${Object.entries(came).map(([k, n]) => `${k} ${n}`).join(' ') || 'never'}, answer ${[a.men, a.come, a.rate].map((v) => v.toFixed(1)).join(' ')} tier ${a.tier}, shut in ${plan.nodes.filter((n) => w.nodes[n.id].phase === 'enemy' && w.front!.towns?.[n.id]?.cut !== undefined).map((n) => `${n.name} ${food(n.id).toFixed(2)} ${Math.round(w.budget[n.id] ?? 0)}/${PLACE_SIZE[placeOf(n)].stands}`).join(' ') || 'none'}, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
if (ONLY) for (const n of [5, 3]) groups.push({ n, x: plan.portal.x, z: plan.portal.z, until: Infinity, do: 'think', at: null, busy: 2 * MIN, met: false });
while (w.now < end) {
  if (!ONLY && w.now >= nextCrowd) {
    nextCrowd = w.now + 5 * MIN; const h = hourOf(w.now), want = Math.round(N * (weekend(w.now) ? GUESS.weekend[h]! * GUESS.more : GUESS.week[h]!) * between(0.85, 1.15)); let on = groups.reduce((m, g) => m + g.n, 0);
    groups = groups.filter((g) => { if (g.do === 'raid' || w.now < g.until || on <= want * 0.6) return true; on -= g.n; return false; });
    const own = net.sites.filter((s, i) => s.post && lay().front[i] && lay().side[i] === 'ours' && lay().fed[i]);
    while (on < want) { let r = rnd(), n = 1; for (const q of GUESS.sizes) { if (r < q) break; r -= q; n++; } n = Math.min(5, n, want - on); const at = rnd() < 0.3 || !own.length ? plan.portal : own[Math.floor(rnd() * own.length)]!; groups.push({ n, x: at.x, z: at.z, until: w.now + between(GUESS.stays[0]!, GUESS.stays[1]!) * MIN, do: 'think', at: null, busy: w.now + between(1, 6) * MIN, met: false }); on += n; }
    raid(on);
  }
  const online = groups.reduce((m, g) => m + g.n, 0), ms = online ? 30_000 : 60_000, near: Partial<Record<NodeId, number>> = {}, posts = { near: {} as Partial<Record<OutpostId, number>>, seen: new Set<string>() };
  for (const g of groups) if (g.at && w.now >= g.busy) { posts.near[g.at] = (posts.near[g.at] ?? 0) + g.n; if (war(g.at).fight) posts.seen.add(g.at); } for (const r of raids) near[r.place] = r.groups.reduce((m, g) => m + g.n, 0);
  // A place of ours is attacked: some of those who are on go there, and stand as well as others do. And now and then somebody brings a place what it needs, or lends a hand with its walls.
  const acted: Partial<Record<NodeId, { foes: number; friends: number }>> = {}; for (const n of plan.nodes) { const c = w.nodes[n.id].contest; if (c?.why === 'keeping' && c.left > 0 && online >= 6) { const go = Math.min(online * GUESS.saves, 12); act({ t: 'foe', node: n.id, worth: (ms / 1000 / (GUESS.kill * 1.3)) * go }); near[n.id] = Math.round(go); acted[n.id] = { foes: Math.max(0, Math.min(10, c.left) - go * 0.8), friends: go }; } }
  if (w.now >= nextGift && online) { nextGift = w.now + HOUR; for (const n of plan.nodes) if (n.ring > 0 && isOurs(w.nodes[n.id])) { const much = Math.min(12, online * GUESS.brings); act({ t: 'give', node: n.id, good: 'timber', n: much }); act({ t: 'give', node: n.id, good: 'grain', n: much }); act({ t: 'build', node: n.id, ms: much * MIN }); } }
  played += (online * ms) / HOUR; if (Math.floor(w.now / MIN) !== Math.floor((w.now - ms) / MIN)) note(posts.near); const r = advance(plan, w, { now: w.now + ms, online, near, acted, posts }); before = w; w = r.war; hear(r.news); for (const g of groups) step(g, ms); for (const q of [...raids]) if (w.now >= q.until) decide(q);
  if (w.now >= nextLine) { line(); nextLine += LINE; day = { won: 0, lost: 0, took: 0, gone: 0 }; came = {}; if (plan.nodes.every((n) => n.ring === 0 || isOurs(w.nodes[n.id]))) { done = w.now / 24 / HOUR; break; } }
}
held(); console.log(`N ${N} seed ${SEED}: ${done >= 0 ? `the coast is ours after ${done.toFixed(0)} days` : `not ours after ${DAYS} days`}. ${Math.round(played)} hours played. ${falls.join('; ')}`); if (process.env.HASH) console.log(createHash('sha1').update(JSON.stringify(w)).digest('hex')); process.exit(0);
