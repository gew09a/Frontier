import { appendFileSync } from 'node:fs';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import * as F from '@frontier/shared/frontline';
import { PLACE_SIZE, FRONT_PLAN as plan, advance, deed, homeOf, isOurs, landOf, linksOf, newWar, nodeOf, placeOf, type Deed, type NodeId, type OutpostId, type War } from '@frontier/shared/frontline';

/**
 * How long a zone takes, by numbers alone: weeks of the war's clock with so many people, who do not play perfectly. The rules are the real ones, those of the places included; what people do is
 * taken for granted and stands in GUESS, so that everybody can see what the days that come out of it rest on.
 *   WORLD=frontline FRONT=1 N=60 DAYS=40 SEED=1 npx tsx scripts/frontline/front-pace.ts        (OUT=file: a line of JSON for each day; LOG=1: what falls)
 * TURN='{"MESH":{"siege":{"fills":20}}}' tries other numbers of PACE, MESH, PRESS or TAKE (outposts/tuning.ts) without writing them down.
 * N: so many are on at the peak of a weekday evening. It begins on a Friday at six in the evening. EVENING=1: two groups for two hours and twenty minutes from the first minute on, nobody else.
 */
const N = Number(process.env.N ?? 60), DAYS = Number(process.env.DAYS ?? 40), SEED = Number(process.env.SEED ?? 1), MIN = 60_000, HOUR = 60 * MIN, ONLY = process.env.EVENING === '1';
const GUESS = {
  /** Of those who are on at the peak, by the hour of the day; at weekends, and how many more then. */
  week: [0.3, 0.18, 0.1, 0.06, 0.04, 0.04, 0.05, 0.07, 0.09, 0.11, 0.13, 0.15, 0.18, 0.2, 0.22, 0.26, 0.34, 0.48, 0.68, 0.88, 1, 1, 0.8, 0.5], weekend: [0.5, 0.32, 0.18, 0.1, 0.06, 0.05, 0.06, 0.1, 0.16, 0.24, 0.34, 0.44, 0.52, 0.6, 0.66, 0.7, 0.74, 0.8, 0.88, 0.96, 1, 1, 0.86, 0.66], more: 1.3,
  /** A group: one to five, and how long it stays, in minutes. */ sizes: [0.34, 0.25, 0.18, 0.1, 0.13], stays: [35, 160],
  /** Metres a second on the way, standing about included; between two things so many seconds. */ walk: 4.2, idle: [60, 420],
  /** Seconds one of us needs for a man of theirs; more for every step of how they are armed, and by what stands there. */ kill: 24, armed: 0.18, dug: [1, 1, 1.15, 1.4, 1.8],
  /** A fight is even against so many for each of us; how long it takes to come back from a lost one. */ even: 3.6, back: 6 * MIN,
  /** They leave before ours are there. Somebody is attacked within reach: they go there. They go for one out of reach of our men. */ walksOff: 0.18, helps: 0.35, strays: 0.06,
  /** Ground round the place whose ring is nearly closed is worth a longer way to them: so much shorter does it seem. */ rings: 0.5,
  /** Of all who are on so many come along when a place is to be taken; how long it takes to get ready and to fight, in minutes. */
  joins: 0.45, /** And so many when hardly an outpost is left to take. */ idlers: 0.85, ready: { post: 15, works: 70, village: 80, warcamp: 120, town: 180 }, fight: { post: 40, works: 65, village: 75, warcamp: 100, town: 140 },
  /** They have the patience to wait until a town is hungry; of those who are on so many go to a place of ours that is attacked. */ waits: 0.85, saves: 0.25, /** Goods in an hour for each place, from each of those who are on. */ brings: 0.5,
  /** How often that succeeds: with none of the outposts round it ours, with all; less for every step of how they are armed; more when more have come than it is made for. */ wins: [0.12, 0.72], less: 0.1, crowd: 0.35,
} as const;
type Kind = keyof typeof GUESS.ready;

const AIM = nodeOf(plan, (process.env.AIM ?? 'shore.5') as NodeId), HOURS = Number(process.env.HOURS ?? 4), sideOf = (q: { x: number; z: number }): 'push' | 'else' => { const a = Math.atan2(q.z - plan.portal.z, q.x - plan.portal.x) - Math.atan2(AIM.z - plan.portal.z, AIM.x - plan.portal.x); return Math.cos(a) > 0.75 ? 'push' : 'else'; };
const sent = { push: { men: 0, take: 0, takes: 0 }, else: { men: 0, take: 0, takes: 0 } };
let x = (SEED * 2_654_435_761) >>> 0 || 1; const rnd = (): number => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4_294_967_296; }, between = (a: number, b: number): number => a + (b - a) * rnd(), clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const turn = (to: Record<string, unknown>, by: Record<string, unknown>): void => { for (const [k, v] of Object.entries(by)) if (v !== null && typeof v === 'object' && !Array.isArray(v)) turn(to[k] as Record<string, unknown>, v as Record<string, unknown>); else to[k] = v; }; turn({ PACE: F.FRONT_PACE, MESH: F.MESH, PRESS: F.PRESS, TAKE: F.TAKE, OURS: (F as unknown as Record<string, unknown>).OURS }, JSON.parse(process.env.TURN ?? '{}') as Record<string, unknown>);
installRealLand(); F.settleFrontline(); const net = F.outpostNet(plan); let w: War = newWar(plan, 0, SEED); w = { ...w, front: F.openFront(plan, w, null) };
interface Group { n: number; x: number; z: number; until: number; do: 'think' | 'fight' | 'raise' | 'hold' | 'raid'; at: OutpostId | null; busy: number; met: boolean }
interface Raid { place: NodeId; groups: Group[]; until: number; need: number }
let groups: Group[] = [], raids: Raid[] = [], day = { won: 0, lost: 0, took: 0, gone: 0 }; const falls: string[] = [];
const war = (id: OutpostId): F.OutpostWar => w.front!.posts[id]!, days = (): string => (w.now / 24 / HOUR).toFixed(1);
let before: War | null = null; let layOf: unknown = null, kept: F.Lay | null = null; const lay = (): F.Lay => { if (layOf !== w.front) { layOf = w.front; kept = F.layNow(F.frontOf(plan, w)!); } return kept!; }, answers = () => F.answersFor(net, lay().side, w.front!.crowd ?? 0, w.front!), tierOf = (land: string): number => answers()[land]?.tier ?? 0;
const tell = (s: string): void => { falls.push(`${days()} ${s}`); if (process.env.LOG) console.log(`  ${days()} ${s}`); }, act = (d: Deed): void => { const r = deed(plan, w, d); w = r.war; hear(r.news); };
function hear(news: readonly F.News[]): void {
  for (const n of news) if (n.t === 'bandOut' && n.side === 'theirs') { const q = net.sites.find((k) => k.id === n.to); if (!q) continue; const k = sent[sideOf(q)]; if (n.job === 'man') k.men += n.men; if (n.job === 'take') { k.take += n.men; k.takes++; } }
  for (const n of news) if (n.t === 'outpost') { if (n.by === 'ours' && n.why === 'joined') day.won++; else if (n.was === 'ours' && n.by !== 'ours') day.lost++; } else if (n.t === 'outpostTaken' && n.by === 'theirs' && n.was === 'ours') day.lost++; else if (n.t === 'lost') { day.gone++; const q = before?.nodes[n.node], c = q?.contest; tell(`LOST ${nodeOf(plan, n.node).name} at ${hourOf(w.now)} o'clock, ${groups.reduce((m, g) => m + g.n, 0)} on, ours for ${q ? ((w.now - q.ownSince) / HOUR).toFixed(1) : '?'} h, ${q?.phase}${c ? ` ${c.why}, ${Math.round(c.left)} of theirs, wave ${c.wave} of ${c.of}` : ''}, ${Math.round(q?.garrison ?? 0)} soldiers, ring ${ring(n.node).toFixed(2)}`); }
}
const loses = (foes: number, n: number, tier: number): boolean => rnd() < clamp(0.04 + 0.42 * ((foes * (1 + 0.15 * tier)) / (n * GUESS.even) - 0.55), 0.03, 0.9);
const ring = (id: NodeId): number => F.ringOf(net, lay(), id), food = (id: NodeId): number => w.front!.food?.[id] ?? 1;
const walkTo = (g: Group, id: OutpostId): void => { const d = F.outpostOf(net, id)!; g.do = 'fight'; g.met = false; g.at = id; g.busy = w.now + (Math.hypot(d.x - g.x, d.z - g.z) / GUESS.walk) * 1000; g.x = d.x; g.z = d.z; };
const rest = (g: Group, ms = between(...GUESS.idle) * 1000): void => { g.do = 'think'; g.at = null; g.busy = w.now + ms; }, beaten = (g: Group): void => { rest(g, GUESS.back * between(0.7, 1.5)); };

function think(g: Group): void {
  const l = lay(), far = (s: { x: number; z: number }): number => Math.hypot(s.x - g.x, s.z - g.z);
  if (rnd() < GUESS.helps) { const hurt = net.sites.flatMap((s) => { const q = s.post && war(s.post.id); return q?.fight && (q.by === 'ours' || q.held?.by === 'ours') && far(s) < 1300 ? [s] : []; }).sort((a, b) => far(a) - far(b))[0]; if (hurt) { walkTo(g, hurt.post!.id); return; } }
  // Most of them close the ring round the place that is next.
  const best = net.sites.flatMap((s, i) => { if (!s.post || l.side[i] === 'ours' || war(s.post.id).held?.by === 'ours' || !(l.reach[i] && net.near[i]!.some((j) => l.side[j] === 'ours')) || groups.some((q) => q !== g && q.at === s.post!.id)) return []; return war(s.post.id).men / (g.n * GUESS.even) > 1.25 ? [] : [{ id: s.post.id, d: Math.hypot(s.x - AIM.x, s.z - AIM.z) * between(0.95, 1.1) }]; }).sort((a, b) => a.d - b.d)[0];
  if (best) walkTo(g, best.id); else rest(g, 5 * MIN);
}
function step(g: Group, ms: number): void {
  if (g.do === 'raid' || w.now < g.busy) return; if (g.do === 'think') { think(g); return; }
  const id = g.at!, q = war(id), of = F.outpostOf(net, id)!.of, tier = tierOf(of ? landOf(of) : 'shore'), dug = GUESS.dug[Math.min(4, Math.floor(q.built))]!, speed = (ms / 1000 / (GUESS.kill * (1 + GUESS.armed * tier))) * g.n, ours = q.by === 'ours' || q.held?.by === 'ours';
  if (q.fight && ours) { if (!g.met) { g.met = true; if (loses(Math.max(0, q.fight.left - q.men), g.n, tier)) { beaten(g); return; } } act({ t: 'front', d: { t: 'foe', id, n: speed * 1.2 } }); return; }
  if (q.by === 'ours') { if (g.do === 'hold' && rnd() < GUESS.awaits && w.front!.bands.some((b) => b.job === 'take' && b.via.at(-1) === id)) return; rest(g); return; } if (q.held?.by === 'ours') { g.met = false; if (g.do !== 'hold') { g.do = 'hold'; if (rnd() < GUESS.walksOff || !lay().reach[F.siteNo(net, id)]) { g.busy = w.now + 3 * MIN; g.do = 'raise'; } return; } return; }
  if (g.do === 'hold') { rest(g); return; }
  if (q.men >= 0.5) { if (!g.met) { g.met = true; if (loses(q.men * dug, g.n, tier)) { act({ t: 'front', d: { t: 'fell', id, n: Math.floor(q.men * rnd() * 0.7) } }); beaten(g); return; } } act({ t: 'front', d: { t: 'fell', id, n: Math.min(q.men, speed / dug) } }); return; }
  if (g.do === 'fight') { g.do = 'raise'; g.busy = w.now + Math.max(F.TAKE.least, F.TAKE.ms / (1 + 0.5 * (g.n - 1))) + 15_000; return; }
  act({ t: 'front', d: { t: 'raise', id } }); g.met = false; if (rnd() < GUESS.walksOff) rest(g); else { g.do = 'hold'; if (!lay().reach[F.siteNo(net, id)]) { g.do = 'raise'; rest(g, 3 * MIN); } }
}
/** Several groups go for a place together, when enough of them are on. */
function raid(online: number): void {
  const idle = net.sites.filter((s, i) => s.post && lay().side[i] !== 'ours').length < all * 0.1, free = (online <= 8 ? online : online * (idle ? GUESS.idlers : GUESS.joins)) - raids.reduce((m, r) => m + r.groups.reduce((a, g) => a + g.n, 0), 0), reach = F.reachOf(plan, (q) => (isOurs(w.nodes[q]) ? 'ours' : 'theirs'));
  const aim = plan.nodes.filter((n) => w.nodes[n.id].phase === 'enemy' && reach.has(n.id) && !raids.some((r) => r.place === n.id) && (placeOf(n) !== 'town' || linksOf(plan, n.id).every((l) => isOurs(w.nodes[l.to])))).map((n) => ({ n, need: PLACE_SIZE[placeOf(n)].people * 0.8, r: ring(n.id) })).filter((q) => q.need <= free && q.r > between(0.3, 0.8) && (food(q.n.id) < 0.15 || rnd() < (1 - GUESS.waits) / 36)).sort((a, b) => b.r - a.r)[0];
  if (!aim) return; const come: Group[] = []; let men = 0; for (const g of groups) if (g.do !== 'raid' && men < aim.need * 1.35) { come.push(g); men += g.n; } if (men < aim.need) return;
  const k = placeOf(aim.n) as Kind; for (const g of come) { g.do = 'raid'; g.at = null; g.x = aim.n.x; g.z = aim.n.z; } raids.push({ place: aim.n.id, groups: come, need: aim.need, until: w.now + (GUESS.ready[k] * between(0.8, 1.5) + GUESS.fight[k] * between(0.8, 1.3)) * MIN });
}
function decide(r: Raid): void {
  const n = nodeOf(plan, r.place), men = r.groups.reduce((m, g) => m + g.n, 0), p = clamp(GUESS.wins[0] + (GUESS.wins[1] - GUESS.wins[0]) * ring(r.place) - GUESS.less * tierOf(landOf(r.place)) + GUESS.crowd * Math.min(0.4, men / r.need - 1), 0.03, 0.9) / F.townStrength(w.front!, r.place) ** 2;
  if (w.nodes[r.place].phase === 'enemy' && rnd() < p) { act({ t: 'phase', node: r.place, to: 'front' }); day.took++; tell(`took ${n.name} (${placeOf(n)}, chance ${p.toFixed(2)})`); } else if (process.env.LOG) console.log(`  ${days()} failed at ${n.name}, chance ${p.toFixed(2)}`); for (const g of r.groups) rest(g); raids = raids.filter((q) => q !== r);
}

const hourOf = (t: number): number => Math.floor((18 + t / HOUR) % 24), dayOf = (t: number): number => Math.floor((18 + t / HOUR) / 24) % 7, weekend = (t: number): boolean => dayOf(t) === 1 || dayOf(t) === 2 || (dayOf(t) === 0 && hourOf(t) >= 18);
const all = net.sites.filter((s) => s.post).length, places = plan.nodes.length - 1, LINE = ONLY ? 30 * MIN : 24 * HOUR, end = ONLY ? HOURS * 60 * MIN : DAYS * 24 * HOUR, t0 = performance.now(); let nextCrowd = 0, nextGift = HOUR, nextLine = LINE, done = -1, played = 0;
function line(): void {
  const L = lay(); const row = (k: 'push' | 'else'): string => { const at = net.sites.flatMap((q, i) => (q.post && sideOf(q) === k && L.side[i] === 'theirs' && L.front[i] && !L.camp[i] ? [war(q.post.id)] : [])), camps = net.sites.flatMap((q, i) => (q.post && sideOf(q) === k && L.side[i] === 'theirs' && L.camp[i] ? [war(q.post.id)] : [])), own = net.sites.filter((q, i) => q.post && sideOf(q) === k && L.side[i] === 'ours').length, avg = (v: number[]): string => (v.reduce((m, n) => m + n, 0) / Math.max(1, v.length)).toFixed(1), c = sent[k];
    return `${k}: ours ${own}; small ${at.length}, want men ${avg(at.map((w) => w.men))}; camps ${camps.length}, men ${avg(camps.map((w) => w.men))}, stage ${avg(camps.map((w) => w.built))}; sent to hold ${Math.round(c.men)}, attacks ${c.takes} with ${Math.round(c.take)}`; };
  console.log(`${Math.round(w.now / MIN)} min surge ${F.surgeOf(w.front!, net.sites.filter((q, i) => q.post && L.side[i] === 'ours').length, all).toFixed(2)}\n   ${row('push')}\n   ${row('else')}`); sent.push = { men: 0, take: 0, takes: 0 }; sent.else = { men: 0, take: 0, takes: 0 }; if (process.env.PLACES) console.log('   places ' + plan.nodes.filter((n) => n.ring > 0).map((n) => `${n.name} ${Math.round(w.budget[n.id] ?? 0)}`).join(', ')); return;

  const l = lay(), own = net.sites.filter((s, i) => s.post && l.side[i] === 'ours').length, held = plan.nodes.filter((n) => n.ring > 0 && isOurs(w.nodes[n.id])).length, men = (side: string): number => Math.round(net.sites.reduce((m, s, i) => m + (s.post && l.side[i] === side ? war(s.post.id).men : 0), 0)), a = Object.values(answers())[0]!;
  if (process.env.PACE_OUT) appendFileSync(process.env.PACE_OUT, `${JSON.stringify({ n: N, seed: SEED, day: w.now / 24 / HOUR, own, all, held, places, ...day })}\n`);
  console.log(`${ONLY ? `${w.now / MIN} min` : `day ${days()}`}: ${own}/${all} outposts (+${day.won} -${day.lost}), ${held}/${places} places (+${day.took} -${day.gone}), men ${men('ours')} : ${men('theirs')}, in their places ${Math.round(Object.values(w.budget).reduce<number>((s, b) => s + (b ?? 0), 0))}, answer ${[a.men, a.come, a.rate].map((v) => v.toFixed(1)).join(' ')} tier ${a.tier}, hungry ${plan.nodes.filter((n) => food(n.id) < 0.15 && w.nodes[n.id].phase === 'enemy').length}, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
if (ONLY) for (const n of [4, 4, 4]) groups.push({ n, x: plan.portal.x, z: plan.portal.z, until: Infinity, do: 'think', at: null, busy: 2 * MIN, met: false });
while (w.now < end) {
  if (!ONLY && w.now >= nextCrowd) {
    nextCrowd = w.now + 5 * MIN; const h = hourOf(w.now), want = Math.round(N * (weekend(w.now) ? GUESS.weekend[h]! * GUESS.more : GUESS.week[h]!) * between(0.85, 1.15)); let on = groups.reduce((m, g) => m + g.n, 0);
    groups = groups.filter((g) => { if (g.do === 'raid' || w.now < g.until || on <= want * 0.6) return true; on -= g.n; return false; });
    const own = net.sites.filter((s, i) => s.post && lay().front[i] && lay().side[i] === 'ours' && lay().fed[i]);
    while (on < want) { let r = rnd(), n = 1; for (const q of GUESS.sizes) { if (r < q) break; r -= q; n++; } n = Math.min(5, n, want - on); const at = rnd() < 0.3 || !own.length ? plan.portal : own[Math.floor(rnd() * own.length)]!; groups.push({ n, x: at.x, z: at.z, until: w.now + between(...GUESS.stays) * MIN, do: 'think', at: null, busy: w.now + between(1, 6) * MIN, met: false }); on += n; }
    raid(on);
  }
  const online = groups.reduce((m, g) => m + g.n, 0), ms = online ? 30_000 : 60_000, near: Partial<Record<NodeId, number>> = {}, posts = { near: {} as Partial<Record<OutpostId, number>>, seen: new Set<string>() };
  for (const g of groups) if (g.at && w.now >= g.busy) { posts.near[g.at] = (posts.near[g.at] ?? 0) + g.n; if (war(g.at).fight) posts.seen.add(g.at); } for (const r of raids) near[r.place] = r.groups.reduce((m, g) => m + g.n, 0);
  // A place of ours is attacked: some of those who are on go there, and stand as well as others do. And now and then somebody brings a place what it needs, or lends a hand with its walls.
  const acted: Partial<Record<NodeId, { foes: number; friends: number }>> = {}; for (const n of plan.nodes) { const c = w.nodes[n.id].contest; if (c?.why === 'keeping' && c.left > 0 && online >= 6) { const go = Math.min(online * GUESS.saves, 12); act({ t: 'foe', node: n.id, worth: (ms / 1000 / (GUESS.kill * 1.3)) * go }); near[n.id] = Math.round(go); acted[n.id] = { foes: Math.max(0, Math.min(10, c.left) - go * 0.8), friends: go }; } }
  if (w.now >= nextGift && online) { nextGift = w.now + HOUR; for (const n of plan.nodes) if (n.ring > 0 && isOurs(w.nodes[n.id])) { const much = Math.min(12, online * GUESS.brings); act({ t: 'give', node: n.id, good: 'timber', n: much }); act({ t: 'give', node: n.id, good: 'grain', n: much }); act({ t: 'build', node: n.id, ms: much * MIN }); } }
  played += (online * ms) / HOUR; const r = advance(plan, w, { now: w.now + ms, online, near, acted, posts }); before = w; w = r.war; hear(r.news); for (const g of groups) step(g, ms); for (const q of [...raids]) if (w.now >= q.until) decide(q);
  if (w.now >= nextLine) { line(); nextLine += LINE; day = { won: 0, lost: 0, took: 0, gone: 0 }; if (plan.nodes.every((n) => n.ring === 0 || isOurs(w.nodes[n.id]))) { done = w.now / 24 / HOUR; break; } }
}
console.log(`N ${N} seed ${SEED}: ${done >= 0 ? `the coast is ours after ${done.toFixed(0)} days` : `not ours after ${DAYS} days`}. ${Math.round(played)} hours played. ${falls.join('; ')}`); process.exit(0);
