import { appendFileSync } from 'node:fs';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import * as F from '@frontier/shared/frontline';
import { FRONT_PLAN as plan, advance, deed, landOf, newWar, nodeOf, type Deed, type NodeId, type OutpostId, type War } from '@frontier/shared/frontline';

/**
 * An evening of pushing toward one place, by numbers alone: where they answer, and with how many. The rules are the real ones; what people do is taken for granted (GUESS, the same as in front-pace.ts).
 *   WORLD=frontline FRONT=1 GROUPS=4,4,4 AIM=shore.5 HOURS=4 SEED=1 npx tsx scripts/frontline/axis.ts
 * GROUPS: who pushes toward AIM, one number for each group. SECOND='4,4@60:shore.1': from the 60th minute on two more groups go another way, and with STOP=60 the first ones go home then.
 * SKILL=0.5: half as quick with everything as people who know what they do. EVERY: minutes between two lines. TURN as in front-pace.ts. OUT=file: a line of JSON for each. STEP=1000: as the server does it, to see what a step costs. SAY=1: every attack on us.
 */
const MIN = 60_000, HOUR = 60 * MIN, SEED = Number(process.env.SEED ?? 1), HOURS = Number(process.env.HOURS ?? 4), EVERY = Number(process.env.EVERY ?? 30), SKILL = Number(process.env.SKILL ?? 1), STOP = Number(process.env.STOP ?? 1e9), SAY = process.env.SAY === '1';
const GUESS = {
  /** Metres a second on the way, standing about included; between two things so many seconds. */ walk: 4.2 * Math.sqrt(SKILL), idle: [60 / SKILL, 420 / SKILL],
  /** Seconds one of us needs for a man of theirs; more for every step of how they are armed, and by what stands there. */ kill: 24 / SKILL, armed: 0.18, dug: [1, 1, 1.15, 1.4, 1.8],
  /** A fight is even against so many for each of us; how long it takes to come back from a lost one. */ even: 3.6 * SKILL, back: 6 * MIN,
  /** They leave before ours are there. Somebody is attacked within reach: they go there. */ walksOff: 0.18, helps: 0.35,
} as const;
let x = (SEED * 2_654_435_761) >>> 0 || 1; const rnd = (): number => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4_294_967_296; }, between = (a: number, b: number): number => a + (b - a) * rnd(), clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const turn = (to: Record<string, unknown>, by: Record<string, unknown>): void => { for (const [k, v] of Object.entries(by)) if (v !== null && typeof v === 'object' && !Array.isArray(v)) turn(to[k] as Record<string, unknown>, v as Record<string, unknown>); else to[k] = v; };
const all = F as unknown as Record<string, unknown>; turn({ PACE: all.FRONT_PACE, MESH: all.MESH, PRESS: all.PRESS, TAKE: all.TAKE, OURS: all.OURS, PUSH: all.PUSH, MEN: all.MEN }, JSON.parse(process.env.TURN ?? '{}') as Record<string, unknown>);
installRealLand(); F.settleFrontline(); const net = F.outpostNet(plan); let w: War = newWar(plan, 0, SEED); w = { ...w, front: F.openFront(plan, w, null) };
interface Group { n: number; axis: 0 | 1; x: number; z: number; do: 'think' | 'fight' | 'raise' | 'hold'; at: OutpostId | null; busy: number; met: boolean }
const sizes = (s: string): number[] => s.split(',').map(Number).filter((n) => n > 0), [secondWho = '', secondWhen = ''] = (process.env.SECOND ?? '').split('@'), [secondMin = '60', secondAim = 'shore.1'] = secondWhen.split(':');
const AIMS = [nodeOf(plan, (process.env.AIM ?? 'shore.5') as NodeId), nodeOf(plan, secondAim as NodeId)] as const;
let groups: Group[] = []; const comes = (list: number[], axis: 0 | 1): void => { for (const n of list) groups.push({ n, axis, x: plan.portal.x, z: plan.portal.z, do: 'think', at: null, busy: w.now + 2 * MIN, met: false }); }; comes(sizes(process.env.GROUPS ?? '4,4,4'), 0);
const war = (id: OutpostId): F.OutpostWar => w.front!.posts[id]!; let layOf: unknown = null, kept: F.Lay | null = null; const lay = (): F.Lay => { if (layOf !== w.front) { layOf = w.front; kept = F.layNow(F.frontOf(plan, w)!); } return kept!; }, answers = () => F.answersFor(net, lay().side, w.front!.crowd ?? 0, w.front!), tierOf = (land: string): number => answers()[land]?.tier ?? 0;
/** What each of the two ways has taken lately, and where somebody is now. */
const took: { site: number; at: number; axis: 0 | 1 }[] = []; let won = 0, lost = 0, free = 0, now: Record<string, number> = {}; interface Attack { at: number; why: string; men: number; near: number; to: string }
let attacks: Attack[] = []; const gathers: string[] = [], grown = new Map<string, number>();
const act = (d: Deed): void => { const r = deed(plan, w, d); w = r.war; hear(r.news); };
function hear(news: readonly F.News[]): void {
  for (const n of news) {
    if (n.t === 'bandOut' && n.side === 'theirs' && n.job === 'take') { const i = F.siteNo(net, n.to as OutpostId), s = net.sites[i]!; let near = 0; for (const g of groups) if (Math.hypot(g.x - s.x, g.z - s.z) < 260) near += g.n; attacks.push({ at: w.now, why: n.why ?? '', men: n.men, near, to: n.to }); if (SAY) console.log(`      ${Math.round(w.now / MIN)} min ${n.why} ${n.men} from ${n.from} at ${n.to}, ${near} of us near, there in ${(n.ms / MIN).toFixed(1)} min`); }
    if (n.t === 'outpost') { if (n.by === 'ours' && n.was !== 'ours' && n.why !== 'joined') free++; if (n.by === 'ours' && n.why === 'joined') won++; else if (n.was === 'ours' && n.by !== 'ours') lost++; } else if (n.t === 'outpostTaken' && n.by === 'theirs' && n.was === 'ours') lost++;
    if ((n as { t: string }).t === 'gathers' || (n as { t: string }).t === 'gathersOff') gathers.push(`${Math.round(w.now / MIN)} ${JSON.stringify(n)}`);
  }
}
const loses = (foes: number, n: number, tier: number): boolean => rnd() < clamp(0.04 + 0.42 * ((foes * (1 + 0.15 * tier)) / (n * GUESS.even) - 0.55), 0.03, 0.9);
const walkTo = (g: Group, id: OutpostId): void => { const d = F.outpostOf(net, id)!; g.do = 'fight'; g.met = false; g.at = id; g.busy = w.now + (Math.hypot(d.x - g.x, d.z - g.z) / GUESS.walk) * 1000; g.x = d.x; g.z = d.z; };
const rest = (g: Group, ms = between(GUESS.idle[0]!, GUESS.idle[1]!) * 1000): void => { g.do = 'think'; g.at = null; g.busy = w.now + ms; }, beaten = (g: Group): void => { rest(g, GUESS.back * between(0.7, 1.5)); };
function think(g: Group): void {
  const l = lay(), far = (s: { x: number; z: number }): number => Math.hypot(s.x - g.x, s.z - g.z), aim = AIMS[g.axis];
  if (rnd() < GUESS.helps) { const hurt = net.sites.flatMap((s) => { const q = s.post && war(s.post.id); return q?.fight && (q.by === 'ours' || q.held?.by === 'ours') && far(s) < 1300 ? [s] : []; }).sort((a, b) => far(a) - far(b))[0]; if (hurt) { walkTo(g, hurt.post!.id); return; } }
  // The next one toward where they mean to go, if they feel up to it. What they can reach on foot without running through others first, as people do.
  const best = net.sites.flatMap((s, i) => { if (!s.post || l.side[i] === 'ours' || war(s.post.id).held?.by === 'ours' || !(l.reach[i] && net.near[i]!.some((j) => l.side[j] === 'ours')) || groups.some((q) => q !== g && q.at === s.post!.id)) return []; return war(s.post.id).men / (g.n * GUESS.even) > 1.25 ? [] : [{ id: s.post.id, d: (Math.hypot(s.x - aim.x, s.z - aim.z) + 0.3 * far(s)) * between(0.95, 1.1) }]; }).sort((a, b) => a.d - b.d)[0];
  if (best) walkTo(g, best.id); else rest(g, 5 * MIN);
}
function step(g: Group, ms: number): void {
  if (w.now < g.busy) return; if (g.do === 'think') { think(g); return; }
  const id = g.at!, q = war(id), of = F.outpostOf(net, id)!.of, tier = tierOf(of ? landOf(of) : 'shore'), dug = GUESS.dug[Math.min(4, Math.floor(q.built))]!, speed = (ms / 1000 / (GUESS.kill * (1 + GUESS.armed * tier))) * g.n, ours = q.by === 'ours' || q.held?.by === 'ours';
  if (q.fight && ours) { if (!g.met) { g.met = true; if (loses(Math.max(0, q.fight.left - q.men), g.n, tier)) { beaten(g); return; } } act({ t: 'front', d: { t: 'foe', id, n: speed * 1.2 } }); return; }
  if (q.by === 'ours') { rest(g); return; } if (q.held?.by === 'ours') { g.met = false; if (g.do !== 'hold') { g.do = 'hold'; if (rnd() < GUESS.walksOff || !lay().reach[F.siteNo(net, id)]) { g.busy = w.now + 3 * MIN; g.do = 'raise'; } } else { /* The ground between them and ours has been lost: nobody can come any more, and after a while they see that. */ const i = F.siteNo(net, id), long = w.now - q.held.at; if (long > 20 * MIN || (long > 6 * MIN && !net.near[i]!.some((j) => lay().side[j] === 'ours' && lay().fed[j]))) rest(g, 30_000); } return; }
  if (g.do === 'hold') { rest(g); return; }
  if (q.men >= 0.5) { if (!g.met) { g.met = true; if (loses(q.men * dug, g.n, tier)) { act({ t: 'front', d: { t: 'fell', id, n: Math.floor(q.men * rnd() * 0.7) } }); beaten(g); return; } } act({ t: 'front', d: { t: 'fell', id, n: Math.min(q.men, speed / dug) } }); return; }
  if (g.do === 'fight') { g.do = 'raise'; g.busy = w.now + Math.max(F.TAKE.least, F.TAKE.ms / (1 + 0.5 * (g.n - 1))) + 15_000; return; }
  act({ t: 'front', d: { t: 'raise', id } }); took.push({ site: F.siteNo(net, id), at: w.now, axis: g.axis }); g.met = false; if (rnd() < GUESS.walksOff) rest(g); else { g.do = 'hold'; if (!lay().reach[F.siteNo(net, id)]) { g.do = 'raise'; rest(g, 3 * MIN); } }
}

/** Before a push: within this of what has been taken in the last forty minutes. Quiet: further than this from all of it. */
const BEFORE_M = 420, QUIET_M = 800, LATELY = 40 * MIN, avg = (v: readonly number[]): number => v.reduce((m, n) => m + n, 0) / Math.max(1, v.length), one = (v: number): string => v.toFixed(1);
function line(): void {
  const L = lay(), lately = took.filter((t) => w.now - t.at < LATELY), far = (i: number, axis?: 0 | 1): number => { const s = net.sites[i]!; return Math.min(...lately.filter((t) => axis === undefined || t.axis === axis).map((t) => Math.hypot(net.sites[t.site]!.x - s.x, net.sites[t.site]!.z - s.z)), Infinity); };
  const theirs = net.sites.flatMap((s, i) => (s.post && L.side[i] === 'theirs' && L.fed[i] && !F.isHushed(net, i) ? [i] : [])), rim = theirs.filter((i) => L.front[i] && !L.camp[i]), camps = theirs.filter((i) => L.camp[i]), men = (l: readonly number[]): number[] => l.map((i) => war(net.sites[i]!.id as OutpostId).men), built = (l: readonly number[]): number[] => l.map((i) => war(net.sites[i]!.id as OutpostId).built);
  const say = (l: readonly number[], c: readonly number[]): string => `small ${l.length} with ${one(avg(men(l)))} (none ${men(l).filter((n) => n < 0.5).length}); camps ${c.length} with ${one(avg(men(c)))}, stage ${one(avg(built(c)))} most ${one(Math.max(0, ...built(c)))}`, own = net.sites.filter((s, i) => s.post && L.side[i] === 'ours').length, big = attacks.filter((a) => a.why !== 'push' && a.men >= 7);
  const rows = ([0, 1] as const).filter((k) => groups.some((g) => g.axis === k) || lately.some((t) => t.axis === k)).map((k) => [k ? 'second' : 'push', say(rim.filter((i) => far(i, k) < BEFORE_M), theirs.filter((i) => (L.camp[i] || F.isKey(net, i)) && far(i, k) < BEFORE_M * 2))] as const);
  console.log(`${Math.round(w.now / MIN)} min: ours ${own} (+${won} -${lost}, ${free} fell to us by themselves), ${Math.round(theirs.reduce((m, i) => m + war(net.sites[i]!.id as OutpostId).men, 0))} men out, ${Math.round(Object.values(w.budget).reduce<number>((m, b) => m + (b ?? 0), 0))} in places, surge ${one(F.surgeOf(w.front!, own, net.sites.length - plan.nodes.length))}`);
  for (const [k, v] of rows) console.log(`   ${k.padEnd(6)} ${v}`); console.log(`   quiet  ${say(rim.filter((i) => far(i) > QUIET_M), camps.filter((i) => far(i) > QUIET_M))}`);
  console.log(`   attacks ${attacks.length}, with ${Math.round(attacks.reduce((m, a) => m + a.men, 0))}; large ${big.map((a) => `${Math.round(a.at / MIN)}' ${a.why} ${Math.round(a.men)}:${a.near}`).join(', ') || 'none'}`);
  const pushes = (w.front as unknown as { pushes?: unknown[] }).pushes; if (pushes?.length) console.log(`   they see ${JSON.stringify(pushes)}`);
  if (process.env.OUT) appendFileSync(process.env.OUT, `${JSON.stringify({ min: w.now / MIN, own, won, lost, before: avg(men(rim.filter((i) => far(i, 0) < BEFORE_M))), second: avg(men(rim.filter((i) => far(i, 1) < BEFORE_M))), quiet: avg(men(rim.filter((i) => far(i) > QUIET_M))), attacks })}\n`); attacks = [];
  if (SAY) for (const g of groups) { const q = g.at ? war(g.at) : null, i = g.at ? F.siteNo(net, g.at) : -1; console.log(`   ${g.n} of us: ${g.do} ${g.at ?? ''}, busy ${((g.busy - w.now) / MIN).toFixed(1)} min${q ? `; ${q.by ?? 'nobody\'s'} held ${JSON.stringify(q.held ?? null)} fight ${JSON.stringify(q.fight ?? null)} men ${q.men.toFixed(1)}, ours beside it ${net.near[i]!.filter((j) => L.side[j] === 'ours' && L.fed[j]).length}, on their way ${w.front!.bands.filter((b) => b.side === 'ours' && b.via.at(-1) === g.at).map((b) => `${b.job} ${b.men}`).join()}` : ''}`); }
  for (const i of camps) { const id = net.sites[i]!.id, b = war(id as OutpostId).built; if (Math.floor(b) > Math.floor(grown.get(id) ?? b)) console.log(`   grown: ${id} to ${one(b)}, ${Math.round(far(i))} m from the last one taken`); grown.set(id, b); }
}
const STEP = Number(process.env.STEP ?? 15_000), took_: number[] = [], t0 = performance.now(), end = HOURS * HOUR; let nextLine = 0, steps = 0;
while (w.now < end) {
  if (secondWho && w.now >= Number(secondMin) * MIN && !groups.some((g) => g.axis === 1)) comes(sizes(secondWho), 1); if (w.now >= STOP * MIN) groups = groups.filter((g) => g.axis === 1);
  const online = groups.reduce((m, g) => m + g.n, 0), ms = online ? STEP : MIN, near: Partial<Record<OutpostId, number>> = {}, seen = new Set<string>(); now = {};
  for (const g of groups) if (g.at && w.now >= g.busy) { near[g.at] = (near[g.at] ?? 0) + g.n; if (war(g.at).fight) seen.add(g.at); }
  if (w.now >= nextLine) { line(); nextLine += EVERY * MIN; }
  const begun = performance.now(), r = advance(plan, w, { now: w.now + ms, online, near: {}, posts: { near, seen } }); took_.push(performance.now() - begun); steps++; w = r.war; hear(r.news); for (const g of groups) step(g, ms);
}
line(); if (gathers.length) console.log(`gathered: ${gathers.join('; ')}`); const sorted = took_.slice(200).sort((a, b) => a - b), of = (q: number): string => (sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0).toFixed(2); console.log(`the rules alone, a step of ${STEP / 1000} s: ${avg(sorted).toFixed(2)} ms, half ${of(0.5)}, 90 of 100 ${of(0.9)}, 99 ${of(0.99)}, 999 of 1000 ${of(0.999)}, worst ${of(1)}`); console.log(`${((performance.now() - t0) / steps).toFixed(2)} ms a step, ${((performance.now() - t0) / 1000).toFixed(0)} s`); process.exit(0);
