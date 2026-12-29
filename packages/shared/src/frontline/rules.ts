import { pow } from '../exact.ts';
import { forget, stirUp, tierAt } from './alert.ts';
import { between, roll } from './dice.ts';
import type { ItemInstance } from '../items/types.ts';
import { NO_ARMOURY, lay, used } from './gear/armoury.ts';
import { plentyAt, type Gifts } from './halls/gifts.ts';
import type { News } from './news.ts';
import { leftToGo, linkBetween, linksOf, roadsFrom, route } from './paths.ts';
import { ROUSE, cameIn, rouse, type Rousing } from './places/alarm.ts';
import { answer, cameToCamp, partMen } from './places/answer.ts';
import { pusherFell, runForTheGate, sayFell, streetFell, tendStreets, thingDone, type Storm } from './places/storm.ts';
import { STREET, streetsOf, type Stage, type ThingKey } from './places/streets.ts';
import { MASTER } from './master/limits.ts';
import type { Will } from './master/types.ts';
import { alertIn, campMen, copyWar, isOurs, isWon, type ConvoyWar, type NodeWar, type War } from './state.ts';
import { aheadOf, idsOf, isSeat, landDef, nodeOf } from './theatre.ts';
import { WAR, growthOf, moreFor } from './tuning.ts';
import { wardStands } from './ward.ts';
import { landOf, type FrontPlan, type Good, type LandDef, type LandId, type LandMode, type NodeId, type PlotKind } from './types.ts';

/**
 * The war by rules alone (docs/FRONTLINE.md). `advance` lets time pass, `deed` is what somebody has done; both give a
 * new war and what has happened, and touch nothing else: the time comes in, and the dice are part of the war.
 * Where somebody looks on, soldiers of flesh fight it out and report (`acted`, `press`, deeds). Everywhere else it goes by numbers.
 */
export interface Acted { /** Of theirs who stand at the banner or the wagon, and how many of ours fight there. */ foes: number; friends: number }
export interface Around {
  now: number; /** People who are playing, wherever they are. */ online: number;
  /** People at a node. */ near?: Partial<Record<NodeId, number>>;
  /** Fights that are really going on, because somebody can see them. */ acted?: Partial<Record<NodeId, Acted>>; wagons?: Readonly<Record<number, Acted>>;
  /** Convoys that stand still because somebody is fighting there. */ held?: ReadonlySet<number>;
}
export interface After { war: War; news: News[] }
interface Step { plan: FrontPlan; w: War; now: number; dt: number; a: Around; news: News[]; /** Roads from every node to the nearest one that is not ours; reckoned when somebody asks. */ far?: Map<NodeId, number> }
/** Metres are for wagons; a front is counted in roads, through gates as through anything else. */
const farAt = (s: Step, id: NodeId): number => (s.w.behind?.includes(id) ? 1 : (s.far ??= roadsFrom(s.plan, (o) => !isOurs(s.w.nodes[o]))).get(id) ?? Infinity);

/** Longest piece of time that is reckoned in one go; and while nobody is on, nobody marches and nothing is fought over. */
const SLICE = 5000, ASLEEP = 30_000;
export function advance(plan: FrontPlan, war: War, a: Around): After {
  const w = copyWar(war), news: News[] = [];
  if (a.online > 0 !== w.online > 0) w.onlineSince = a.now;
  w.online = a.online;
  while (w.now < a.now) {
    const still = a.online === 0 && w.convoys.every((c) => c.halted) && !idsOf(plan).some((id) => w.nodes[id].contest), dt = Math.min(still ? ASLEEP : SLICE, a.now - w.now), s: Step = { plan, w, now: w.now + dt, dt, a, news };
    w.now = s.now;
    for (const l of plan.lands) tendLand(s, l);
    for (const c of [...w.convoys]) march(s, c);
    if (w.now >= w.next) { w.next = w.now + 60_000; if (plan.lands.some((l) => !isWon(w, l.id))) { reinforce(s); attack(s); } }
  }
  return { war: w, news };
}

/** What wakes a place of theirs is in places/alarm.ts. */
const rousing = (s: Step): Rousing => ({ plan: s.plan, w: s.w, now: s.now, news: s.news, march: (from, via, men) => send(s, { kind: 'warband', ours: false, from, via, count: men, guard: 0, load: {}, hostile: false }).id });

// ── A land, once a step, or once a minute where there is no front ───────────────

/** What the front makes of a land. */
export function modeOf(plan: FrontPlan, w: War, land: LandDef): LandMode {
  const near = land.nodes.flatMap((n) => linksOf(plan, n.id)).filter((l) => landOf(l.to) !== land.id), ours = land.nodes.filter((n) => isOurs(w.nodes[n.id])).length;
  if (ours === land.nodes.length && near.every((l) => isOurs(w.nodes[l.to]))) return 'rest';
  return ours === 0 && land.nodes.every((n) => w.nodes[n.id].phase === 'enemy') && !near.some((l) => isOurs(w.nodes[l.to])) ? 'far' : 'war';
}
function tendLand(s: Step, l: LandDef): void {
  const { w, now, plan } = s, q = w.lands[l.id]!, mode = modeOf(plan, w, l);
  if (mode !== q.mode) { s.news.push({ t: 'land', land: l.id, mode, was: q.mode }); q.mode = mode; q.since = now; } else if (mode !== 'war' && now - q.tendedAt < WAR.lands.look) return;
  const dt = Math.max(s.dt, now - q.tendedAt), t: Step = dt === s.dt ? s : { ...s, dt };
  q.tendedAt = now;
  forget(l, w, dt);
  for (const n of l.nodes) { rouse(rousing(t), n.id, w.nodes[n.id]); answer(rousing(t), n.id, w.nodes[n.id]); tend(t, n.id); }
}
/** Somebody is there. */
const seenIn = (s: Step, land: LandId): boolean => landDef(s.plan, land).nodes.some((n) => (s.a.near?.[n.id] ?? 0) > 0);

// ── A node, once a step ─────────────────────────────────────────────────────────

function tend(s: Step, id: NodeId): void {
  const n = s.w.nodes[id];
  switch (n.phase) {
    case 'enemy': return theirs(s, id, n);
    case 'contested': if (n.contest) contest(s, id, n); return;
    case 'staging': return loading(s, id, n);
    default: return ours(s, id, n);
  }
}

const ringOf = (s: { plan: FrontPlan }, id: NodeId): number => nodeOf(s.plan, id).ring, seatAt = (s: { plan: FrontPlan }, id: NodeId): boolean => isSeat(nodeOf(s.plan, id));
const weigh = (n: NodeWar): void => { const full = n.camps.reduce((m, c) => m + c.full, 0); n.weak = full ? 1 - n.camps.reduce((m, c) => m + c.men, 0) / full : 1; };

/** How many of his men one of his numbers stands for: he fights more people with more, and never with harder ones. */
const force = (w: War): number => moreFor(w.online, WAR.troops);
/** Those who have to fall before whoever commands there shows himself; 0: he would come. */
/** In a town they stand in its streets, and no longer in the camps before it. */
export function stillStand(plan: FrontPlan, w: War, id: NodeId): number { const d = nodeOf(plan, id), { ring } = d; return streetsOf(d) ? 0 : Math.max(0, Math.ceil(((w.budget[id] ?? 0) - WAR.troops.most[ring]! * WAR.troops.stand[ring]!) * force(w) - 1e-6)); }
/** While nobody bothers them they come back, as long as there is anybody left who could. */
function theirs(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now, dt } = s, ring = ringOf(s, id), people = s.a.near?.[id] ?? 0, have = w.budget[id] ?? 0;
  if (isWon(w, landOf(id))) w.budget[id] = have * pow(0.5, dt / WAR.troops.runs);
  else if (w.lands[landOf(id)]!.mode === 'far') w.budget[id] = Math.min(WAR.troops.most[ring]!, have + (WAR.troops.most[ring]! * dt) / WAR.troops.mends);
  // Behind the last land we know of there is more of their country; everywhere else whoever comes has to march (reinforce).
  else if (seatAt(s, id) && aheadOf(s.plan, landOf(id)).length === 0) w.budget[id] = Math.min(WAR.troops.most[ring]!, have + (WAR.troops.perHour * dt) / 3_600_000);
  const town = streetsOf(nodeOf(s.plan, id)) !== null; if (town && w.lands[landOf(id)]!.mode === 'war') tendStreets(storm(s), id, n, people);
  // People go in groups: half of those who are on are thought to come here.
  const quiet = now - n.stirredAt > WAR.camp.rallyAfter, whole = Math.round(campMen(ring, tierAt(s.plan, w, id), 1 + (Math.max(1, w.online) - 1) / 2) * fedBy(s.plan, w, id) * plentyAt(w, id)), outer = nodeOf(s.plan, id).camps.length;
  callOut(s, id, n);
  const stands = n.captain === 'hidden' && ring >= 2 && stillStand(s.plan, w, id) > 0, hit = n.camps.map((c) => c.hitAt), next = stands && n.camps.every((c) => c.men === 0) && now - Math.max(...hit) >= WAR.troops.nextOnes ? hit.indexOf(Math.min(...hit)) : -1;
  for (const [i, c] of n.camps.entries()) {
    const full = i < outer ? whole : partMen(whole);
    // A part of their war camp that has fallen waits for the next column (places/answer.ts).
    if (c.men === 0 && i >= outer) continue;
    // Before a town what has fallen stays down as long as somebody of ours is about, and a while longer.
    if (c.men === 0 && n.siege && now - n.siege.aboutAt < STREET.holds) continue;
    // How many it is meant to have changes. More of them stand there one day when somebody comes, never under his eyes; whoever is no longer fed goes home, one after the other, and may be seen to (server war/bell.ts).
    if (c.men === c.full && people === 0) c.men = c.full = full;
    else if (c.men === c.full && c.full > full && now - c.hitAt >= WAR.camp.leaveEach) { c.men--; c.full--; c.hitAt = now; }
    if (c.men >= c.full || now - c.hitAt < (c.men === 0 ? (i === next ? 0 : stands ? WAR.troops.refill[ring]! : WAR.camp.fallenFor) : WAR.camp.rallyAfter)) continue;
    if (n.camps.reduce((m, o) => m + o.men, 0) + 1 > have * force(w)) continue;
    // Deeper in the land the next ones stand ready.
    if (stands && c.men === 0) c.men = Math.min(c.full, Math.max(2, Math.floor(have * force(w)))); else c.men++;
    c.hitAt = now - (WAR.camp.rallyAfter - WAR.camp.rallyEach);
  }
  weigh(n);
  if (n.captain === 'out' && !town && ((n.until !== null && now >= n.until) || (quiet && n.weak < 0.6 && people === 0))) { n.captain = 'hidden'; n.until = null; for (const c of n.camps) c.men = Math.max(c.men, Math.ceil(c.full / 2)); weigh(n); s.news.push({ t: 'rallied', node: id }); }
}
/** The places before a main place: those of its own land one has to go through. */
const doors = (plan: FrontPlan, id: NodeId): NodeId[] => linksOf(plan, id).map((l) => l.to).filter((o) => landOf(o) === landOf(id));
const fedBy = (plan: FrontPlan, w: War, id: NodeId): number => (isSeat(nodeOf(plan, id)) ? 1 + doors(plan, id).filter((o) => !isOurs(w.nodes[o])).length * WAR.keep.fed : 1);
/** Why he stays inside although his camps are down; null: he comes. */
export function whyInside(plan: FrontPlan, w: War, id: NodeId): 'fed' | 'rams' | 'men' | 'ward' | 'streets' | null {
  if (isSeat(nodeOf(plan, id))) { if (doors(plan, id).some((o) => !isOurs(w.nodes[o]))) return 'fed'; if (doors(plan, id).some((o) => (w.nodes[o].plots.workshop ?? 0) < 1)) return 'rams'; }
  return stillStand(plan, w, id) > 0 ? 'men' : wardStands(plan, w, id) ? 'ward' : streetsOf(nodeOf(plan, id)) && (w.nodes[id].siege?.won ?? 0) < 3 ? 'streets' : null;
}
/** All camps down: whoever commands there shows himself. */
function callOut(s: Step, id: NodeId, n: NodeWar): void {
  const town = streetsOf(nodeOf(s.plan, id)) !== null;
  if (n.captain !== 'hidden' || (!town && n.camps.some((c) => c.men > 0)) || whyInside(s.plan, s.w, id) !== null) return;
  // Whoever sits at the end of his streets stays out until they are his again.
  n.captain = 'out'; n.until = town ? null : s.now + WAR.captain.outFor;
  s.news.push({ t: 'captainOut', node: id });
}
const storm = (s: Step): Storm => ({ plan: s.plan, w: s.w, now: s.now, news: s.news, open: (id) => whyInside(s.plan, s.w, id) === 'streets', out: (id, n) => callOut(s, id, n) });
/** Theirs again, or still. `strong`: 0 to 1, how much of the camps stands. */
function backToThem(s: Step, id: NodeId, strong: number): void {
  const { w, now } = s, n = w.nodes[id], ring = ringOf(s, id), full = campMen(ring, tierAt(s.plan, w, id), 1);
  Object.assign(n, { phase: 'enemy', since: now, until: null, captain: 'hidden', contest: null, loading: null, garrison: 0, growth: 0, ownSince: now, calmSince: null, /* Those who have taken it back are still there; and nobody goes to sleep after a fight. */ ready: strong >= 1 ? 0 : strong > 0.6 ? 2 : (Math.max(1, n.ready) as NodeWar['ready']), readyAt: now, column: null, answer: null } satisfies Partial<NodeWar>);
  // What lay in store for our soldiers now lies in theirs.
  delete n.armoury; delete n.siege;
  n.camps = nodeOf(s.plan, id).camps.map(() => ({ full, men: Math.max(1, Math.round(full * strong)), hitAt: now }));
  weigh(n);
}

/** Troops of the neighbours who still belong to them, for as many as are wanted. What comes here is missing there. */
function draw(s: { plan: FrontPlan; w: War }, id: NodeId, want: number): { men: number; from: NodeId[] } {
  const from = linksOf(s.plan, id).map((l) => l.to).filter((o) => s.w.nodes[o].phase === 'enemy' && (s.w.budget[o] ?? 0) >= 1).sort((a, b) => (s.w.budget[b] ?? 0) - (s.w.budget[a] ?? 0)).slice(0, 2);
  const f = force(s.w); let men = 0;
  for (const o of from) { const take = Math.min((want - men) / f / (o === from[0] ? from.length : 1), s.w.budget[o]!); s.w.budget[o]! -= take; men += take * f; }
  // A few always come out of the hills: a banner nobody shakes at would be no deed.
  return { men: Math.max(2, Math.round(men)), from };
}
function waveMen(s: Step, id: NodeId, k: number): number {
  const list = WAR.waves.men[ringOf(s, id)]!, people = Math.max(1, s.a.near?.[id] ?? 1);
  return Math.min(WAR.waves.most, Math.round(list[Math.min(k, list.length - 1)]! * (1 + (people - 1) * WAR.waves.perPerson) * (1 + tierAt(s.plan, s.w, id) * WAR.waves.perTier)));
}

function contest(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now, dt } = s, c = n.contest!, seen = s.a.acted?.[id];
  if (!c.planted) { if (now >= c.nextAt) { backToThem(s, id, 0.6); s.news.push({ t: 'rallied', node: id }); } return; }
  // Nobody of ours is left in the whole land: they do not take in the night what nobody defends, they wait outside.
  if (w.online === 0 && !c.night) { if (c.why === 'keeping') { withdraw(s, id, n, c.left); keep(s, id, n); } else { backToThem(s, id, 0.5); s.news.push({ t: 'bannerDown', node: id }); } return; }
  if (c.wave < c.of && (now >= c.nextAt || (c.left < 0.5 && c.wave > 0 && now >= c.nextAt - WAR.waves.every + WAR.waves.breath))) {
    const { men, from } = draw(s, id, waveMen(s, id, c.wave));
    c.wave++; c.left += men; c.from = from; c.nextAt = now + WAR.waves.every;
    s.news.push({ t: 'wave', node: id, wave: c.wave, of: c.of, men, from });
  }
  const sec = dt / 1000;
  if (seen) {
    n.until = Math.max(now + (c.of - c.wave) * WAR.waves.every, now + 1000);
    if (seen.foes > 0) c.hold -= (sec / WAR.banner.downS) * Math.min(1.5, seen.foes / 3) * (seen.friends > 0 ? WAR.banner.held : 1); else c.hold = Math.min(1, c.hold + sec / WAR.banner.mendS);
  } else if (c.left > 0) {
    const walls = wallsOf(n), k = WAR.unseen.perS * sec, d = n.garrison;
    n.garrison = Math.max(0, d - c.left * k); c.left = Math.max(0, c.left - d * walls * k);
    // Fractions of a man do not go on for ever.
    if (c.left < 0.3) c.left = 0;
    if (n.garrison < 0.4) c.hold -= sec / WAR.banner.downS; else c.hold = Math.min(1, c.hold + sec / WAR.banner.mendS);
  }
  if (c.hold <= 0) return c.why === 'taking' ? (backToThem(s, id, 0.5), void s.news.push({ t: 'bannerDown', node: id })) : lose(s, id, n);
  if (c.wave >= c.of && (c.left < 0.5 || now >= c.nextAt - WAR.waves.every + WAR.waves.last + (c.why === 'keeping' ? 6 * WAR.waves.last : 0))) {
    s.news.push({ t: 'held', node: id, why: c.why });
    if (c.why === 'keeping') { w.restUntil = Math.max(w.restUntil, now + restFor(w)); return keep(s, id, n); }
    Object.assign(n, { phase: 'staging', since: now, until: null, contest: null, garrison: 2, captain: 'dead' } satisfies Partial<NodeWar>);
    beginLoading(s, id, n, false);
  }
}
const wallsOf = (n: NodeWar): number => (1 + (n.plots.palisade ?? 0) * WAR.unseen.palisade + Math.max(0, n.growth - 1) * WAR.unseen.growth) * WAR.unseen.atHome;
const restFor = (w: War): number => (w.online <= 2 ? WAR.attack.restAlone : w.online > 8 ? WAR.attack.restMany : WAR.attack.rest);
function keep(s: Step, id: NodeId, n: NodeWar): void { Object.assign(n, { phase: 'front', since: s.now, until: null, contest: null } satisfies Partial<NodeWar>); void id; }
/** Buildings are damaged and not gone, and half of what lay there is still there for whoever comes back. */
function lose(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now } = s, left = Math.round(n.contest?.left ?? 4), /** What was announced takes the walls, not what people have put away. */ safe = n.contest?.night === true, { armoury } = n;
  backToThem(s, id, 0.7);
  if (safe && armoury) n.armoury = armoury;
  for (const k of Object.keys(n.plots) as PlotKind[]) n.plots[k] = Math.round(n.plots[k]! * 50) / 100;
  if (!safe) for (const g of Object.keys(n.goods) as Good[]) n.goods[g] = Math.floor(n.goods[g]! / 2);
  w.budget[id] = Math.min(WAR.troops.most[ringOf(s, id)]!, left / force(w) + 8);
  w.restUntil = Math.max(w.restUntil, now + 2 * restFor(w));
  // They have what they wanted, and grow easy for a while.
  w.lands[landOf(id)]!.alert *= 0.8; n.alert *= 0.6;
  // Their main place is theirs again, and so is the war in that land.
  if (seatAt(s, id)) w.lands[landOf(id)]!.wonAt = null;
  s.news.push({ t: 'lost', node: id });
}

// ── Wagons for a new node ───────────────────────────────────────────────────────

/** From the nearest of ours that has a yard for it; null: no neighbour has. */
export function yardFor(plan: FrontPlan, w: War, id: NodeId): NodeId | null { const least = nodeOf(plan, id).ring >= WAR.loading.walls ? 2 : 1; return linksOf(plan, id).filter((l) => isOurs(w.nodes[l.to]) && w.nodes[l.to].growth >= least).sort((a, b) => a.length - b.length)[0]?.to ?? null; }
function beginLoading(s: Step, id: NodeId, n: NodeWar, again: boolean): void {
  const from = yardFor(s.plan, s.w, id);
  if (!from) { backToThem(s, id, 0.5); s.news.push({ t: 'lost', node: id }); return; }
  const ms = again ? WAR.loading.again : WAR.loading.ms[ringOf(s, id)]!;
  n.loading = { from, done: 0, ms, given: 0, convoy: null, unpackAt: null };
  n.until = s.now + ms;
  s.news.push({ t: 'loading', node: id, from, ms });
}
function loading(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now, dt } = s, l = n.loading;
  if (!l) return beginLoading(s, id, n, true);
  if (l.unpackAt !== null) { if (now >= l.unpackAt) settle(s, id, n); return; }
  if (l.convoy !== null) return;
  if (!isOurs(w.nodes[l.from])) return beginLoading(s, id, n, true);
  const fed = spend(w.nodes[l.from].goods, (WAR.loading.needs[ringOf(s, id)]! * dt) / l.ms), pace = fed ? 1 : WAR.loading.idle;
  l.done = Math.min(1, l.done + (dt / l.ms) * pace);
  n.until = Math.round(now + ((1 - l.done) * l.ms) / pace);
  if (l.done < 1) return;
  const c = send(s, { kind: 'pioneers', ours: true, from: l.from, via: [id], count: ringOf(s, id) === 1 ? 2 : 3, guard: WAR.guard.pioneers + (w.nodes[l.from].growth >= 2 ? WAR.guard.walls : 0), load: { timber: 12 }, hostile: false });
  l.convoy = c.id; n.until = null;
  layAmbush(s, c, ringOf(s, id) === 1 ? 1 : 1.3);
  s.news.push({ t: 'rolling', node: id, from: l.from, convoy: c.id });
}
/** A main place has fallen, with its whole land: nobody loads anything first. Our wagons have been waiting down the road, out of sight, and roll in through the gate. */
function moveIn(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now } = s, from = yardFor(s.plan, w, id) ?? linksOf(s.plan, id).filter((l) => isOurs(w.nodes[l.to])).sort((a, b) => a.length - b.length)[0]?.to;
  delete n.siege; if (!from) return settle(s, id, n);
  const c = send(s, { kind: 'pioneers', ours: true, from, via: [id], count: 3, guard: WAR.guard.pioneers + WAR.guard.walls, load: { timber: 12 }, hostile: false }); c.at = Math.max(0, c.length - STREET.wagonsM);
  Object.assign(n, { phase: 'staging', since: now, until: null, contest: null, captain: 'dead', garrison: WAR.garrison.perGrowth, ownSince: now, loading: { from, done: 1, ms: WAR.loading.again, given: 0, convoy: c.id, unpackAt: null } } satisfies Partial<NodeWar>);
  w.budget[id] = 0; w.restUntil = Math.max(w.restUntil, now + WAR.attack.rest);
  s.news.push({ t: 'rolling', node: id, from, convoy: c.id });
}
/** The first tents: it is ours. */
function settle(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now } = s;
  Object.assign(n, { phase: 'front', since: now, until: null, loading: null, contest: null, captain: 'dead', growth: 1, garrison: WAR.garrison.perGrowth, ownSince: now, supplyAt: now + 4 * 60_000, calmSince: null } satisfies Partial<NodeWar>);
  n.goods.timber = (n.goods.timber ?? 0) + 12;
  w.budget[id] = 0;
  stirUp(s.plan, w, id, WAR.alert.taken, now);
  w.restUntil = Math.max(w.restUntil, now + WAR.attack.rest);
  s.news.push({ t: 'front', node: id, fresh: true });
}

// ── A node of ours ──────────────────────────────────────────────────────────────

export const garrisonOf = (ring: number, n: Pick<NodeWar, 'growth' | 'plots' | 'goods'>): number => { const most = (ring === 0 ? WAR.garrison.portal : n.growth * WAR.garrison.perGrowth) + ((n.plots.barracks ?? 0) >= 1 ? WAR.garrison.barracks : 0); return total(n.goods) > 0 ? most : Math.ceil(most / 2); };
export const total = (g: NodeWar['goods']): number => Object.values(g).reduce((m, v) => m + (v ?? 0), 0);
/** Whatever there is most of goes first. False: there is not enough. */
function spend(g: NodeWar['goods'], much: number): boolean {
  if (total(g) < much) return false;
  for (let left = much; left > 1e-9;) { const k = (Object.keys(g) as Good[]).sort((a, b) => g[b]! - g[a]!)[0]!, take = Math.min(left, g[k]!); g[k]! -= take; left -= take; }
  return true;
}
function ours(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now, dt, plan } = s, d = nodeOf(plan, id), most = garrisonOf(d.ring, n);
  n.goods[d.good] = Math.min(Math.max(WAR.goods.most, n.goods[d.good] ?? 0), (n.goods[d.good] ?? 0) + dt / WAR.goods.each);
  spend(n.goods, Math.min(total(n.goods), dt / WAR.goods.eat));
  n.garrison = n.garrison < most ? Math.min(most, n.garrison + dt / WAR.garrison.each) : Math.max(most, n.garrison - dt / WAR.garrison.each);
  build(s, id, n, dt);
  // How far the war is from here.
  const far = farAt(s, id);
  if (far >= 2) { n.calmSince ??= now; if (n.phase === 'front' && now - n.calmSince >= WAR.calm) { n.phase = 'pacified'; n.since = now; s.news.push({ t: 'pacified', node: id }); } }
  else { n.calmSince = null; if (n.phase === 'pacified') { n.phase = 'front'; n.since = now; s.news.push({ t: 'front', node: id, fresh: false }); } }
  const quiet = w.lands[landOf(id)]!.mode === 'rest' && !seenIn(s, landOf(id));
  if (quiet) drift(s, id, n);
  if (w.online > 0 && now >= n.supplyAt) { n.supplyAt = now + between(w, WAR.supply.least, WAR.supply.most); supply(s, id, n, quiet); }
}
function build(s: Step, id: NodeId, n: NodeWar, ms: number): void {
  const next = WAR.order.find((k) => (n.plots[k] ?? 0) < 1);
  if (next) {
    const p = WAR.plots[next], was = n.plots[next] ?? 0, by = Math.min(1 - was, ms / p.ms);
    if (!spend(n.goods, by * p.goods)) return;
    n.plots[next] = was + by > 0.9999 ? 1 : was + by;
    if (n.plots[next] === 1) s.news.push({ t: 'built', node: id, plot: next });
  }
  const land = ringOf(s, id) === 0 ? idsOf(s.plan).filter((o) => isOurs(s.w.nodes[o])).length - 1 : Infinity, ripe = growthOf(n.plots, !next && n.growth >= 2 && land >= WAR.portal.stone && total(n.goods) >= WAR.stone.goods && s.now - n.ownSince >= WAR.stone.after);
  const g = Math.max(n.growth, land < WAR.portal.walls ? 1 : ripe) as NodeWar['growth'];
  if (g > n.growth) { if (g === 3) spend(n.goods, WAR.stone.goods); n.growth = g; s.news.push({ t: 'grown', node: id, growth: g }); }
}
/** In a land at rest nobody needs to see every wagon: what a place has too much of is one road nearer to the front after a while. So what lies far behind still feeds it, through any number of lands. */
function drift(s: Step, id: NodeId, n: NodeWar): void {
  const { w, plan, dt } = s, to = linksOf(plan, id).map((l) => l.to).filter((o) => w.lands[landOf(o)]!.mode === 'rest' && farAt(s, o) < farAt(s, id)).sort((a, b) => total(w.nodes[a].goods) - total(w.nodes[b].goods))[0];
  if (!to) return;
  const there = w.nodes[to].goods;
  for (const g of Object.keys(n.goods) as Good[]) { const much = Math.min(dt / WAR.lands.drift, Math.max(0, n.goods[g]! - WAR.lands.keep), Math.max(0, WAR.goods.most - (there[g] ?? 0))); n.goods[g]! -= much; there[g] = (there[g] ?? 0) + much; }
}
/** Its own good to whoever of ours has least of it, two roads away at most; through a gate whatever is wanted most on the other side. `through`: only that. */
function supply(s: Step, id: NodeId, n: NodeWar, through: boolean): void {
  const { w, plan } = s, own = nodeOf(plan, id).good, ok = (o: NodeId): boolean => isOurs(w.nodes[o]) && w.nodes[o].phase !== 'contested', abroad = (o: NodeId): boolean => landOf(o) !== landOf(id);
  const wants = (o: NodeId, g: Good): number => (w.nodes[o].goods[g] ?? 0) + total(w.nodes[o].goods) * 0.3;
  const goodFor = (o: NodeId): Good | null => { const has = (Object.keys(n.goods) as Good[]).filter((g) => n.goods[g]! >= WAR.supply.load && (g === own || abroad(o))); return has.sort((a, b) => wants(o, a) - wants(o, b))[0] ?? null; };
  const to = idsOf(plan).filter((o) => o !== id && ok(o) && (!through || (abroad(o) && w.lands[landOf(o)]!.mode === 'war'))).map((o) => ({ o, good: goodFor(o), way: route(plan, id, o, ok) })).filter((q) => q.good && q.way && q.way.length <= 2 && q.way.every(ok))
    .sort((a, b) => wants(a.o, a.good!) + a.way!.length * 4 - (wants(b.o, b.good!) + b.way!.length * 4))[0];
  if (!to) return;
  n.goods[to.good!]! -= WAR.supply.load;
  layAmbush(s, send(s, { kind: 'supply', ours: true, from: id, via: to.way!, count: 1, guard: WAR.guard.supply + (n.growth >= 2 ? WAR.guard.walls : 0), load: { [to.good!]: WAR.supply.load }, hostile: false }), 1);
}

// ── On the road ─────────────────────────────────────────────────────────────────

function send(s: Step, o: Pick<ConvoyWar, 'kind' | 'ours' | 'from' | 'via' | 'count' | 'guard' | 'load' | 'hostile' | 'lead' | 'night'>): ConvoyWar {
  const l = linkBetween(s.plan, o.from, o.via[0]!)!, c: ConvoyWar = { id: s.w.ids++, at: 0, mps: WAR.pace[o.kind], halted: false, way: l.way, length: l.length, ambush: null, hurt: 0, to: o.via.at(-1)!, ...o };
  s.w.convoys.push(c);
  return c;
}
/** An enemy next to this piece of road may have sent somebody ahead. Taken out of what he has there. */
function layAmbush(s: Step, c: ConvoyWar, luck: number): void {
  const { w, plan } = s, to = c.via[0]!, near = [c.from, to].flatMap((o) => linksOf(plan, o).map((l) => l.to)).filter((o) => w.nodes[o].phase === 'enemy' && (w.budget[o] ?? 0) >= 4);
  if (!near.length || w.online === 0) return;
  const alert = Math.max(alertIn(w, to), w.nodes[to].alert) / 100, p = Math.max(c.kind === 'pioneers' ? WAR.ambush.pioneers : 0, WAR.ambush.least + (WAR.ambush.most - WAR.ambush.least) * alert) * luck * (w.will?.raids.some((r) => r.until > s.now && (r.node === to || r.node === c.from)) ? MASTER.robbers : 1);
  if (roll(w) >= p) return;
  const from = near[Math.floor(roll(w) * near.length)]!, men = Math.min(Math.floor((w.budget[from]! - 1) * force(w)), Math.round(WAR.ambush.men[tierAt(plan, w, from)] * (1 + Math.min(6, w.online - 1) * WAR.ambush.perPerson)));
  w.budget[from]! -= men / force(w);
  c.ambush = { at: c.length * between(w, WAR.ambush.from, WAR.ambush.to), men, from, out: false };
}
const what = (c: ConvoyWar): 'pioneers' | 'supply' => (c.kind === 'pioneers' ? 'pioneers' : 'supply');
const gone = (w: War, c: ConvoyWar): void => { w.convoys = w.convoys.filter((o) => o !== c); };

function march(s: Step, c: ConvoyWar): void {
  const { w, plan, now, dt } = s, sec = dt / 1000;
  if (s.a.held?.has(c.id) && !c.ambush?.out) return;
  if (c.ours) {
    const a = c.ambush;
    if (a && !a.out && c.at >= a.at) { a.out = true; s.news.push({ t: 'ambush', convoy: c.id, from: c.from, to: c.via[0]!, men: a.men, what: what(c) }); }
    if (a?.out) {
      c.halted = true;
      const seen = s.a.wagons?.[c.id];
      if (seen) { if (seen.foes > 0) c.hurt += (sec / WAR.ambush.lostS) * Math.min(1.5, seen.foes / 3) * (seen.friends > 0 ? 0.4 : 1); }
      else { const k = WAR.unseen.perS * sec * 1.5, g = c.guard; c.guard = Math.max(0, g - a.men * k); a.men = Math.max(0, a.men - g * k * 1.2); if (a.men < 0.4) a.men = 0; if (c.guard < 0.4) c.hurt += sec / WAR.ambush.lostS; }
      if (a.men < 0.5) { c.ambush = null; c.halted = false; stirUp(plan, w, c.from, WAR.alert.beaten, now); s.news.push({ t: 'saved', convoy: c.id, what: what(c) }); }
      else if (c.hurt >= 1) { gone(w, c); s.news.push({ t: 'wagonLost', convoy: c.id, what: what(c), to: c.via.at(-1)! }); const n = w.nodes[c.via.at(-1)!]; if (c.kind === 'pioneers' && n.loading?.convoy === c.id) beginLoading(s, c.via.at(-1)!, n, true); return; }
    }
    if (c.halted) return;
  } else if (c.hostile && holdsBack(s, c)) return;
  c.at += c.mps * sec;
  if (c.at < c.length) return;
  // Over the last point, and on along the next way.
  const here = c.via[0]!, rest = c.via.slice(1);
  if (rest.length && (c.ours ? isOurs(w.nodes[here]) : w.nodes[here].phase === 'enemy') && linkBetween(plan, here, rest[0]!)) { const l = linkBetween(plan, here, rest[0]!)!; Object.assign(c, { from: here, via: rest, at: c.at - c.length, way: l.way, length: l.length }); if (c.ours) layAmbush(s, c, 0.6); return; }
  arrive(s, c, here);
}
/** With nobody on they stay within sight of the fires and wait, and for a while after somebody has come back. */
function holdsBack(s: Step, c: ConvoyWar): boolean {
  if (c.night) { c.halted = false; return false; }
  const { w, now } = s, close = c.via.length === 1 && c.length - c.at <= WAR.attack.waitM, wait = close && (w.online === 0 || now - w.onlineSince < WAR.attack.welcome || w.nodes[c.via[0]!].phase === 'contested');
  if (wait && !c.halted) { c.halted = true; if (w.nodes[c.via[0]!].phase !== 'contested') s.news.push({ t: 'waiting', to: c.via[0]!, men: Math.round(c.count) }); }
  if (!wait) c.halted = false;
  return c.halted;
}
function arrive(s: Step, c: ConvoyWar, id: NodeId): void {
  const { w, now, plan } = s, n = w.nodes[id];
  gone(w, c);
  if (c.ours) {
    if (c.kind === 'pioneers') { if (n.phase === 'staging' && n.loading?.convoy === c.id) { n.loading.unpackAt = now + WAR.unpack; n.until = n.loading.unpackAt; stirUp(plan, w, id, WAR.alert.wagon, now); s.news.push({ t: 'arrived', node: id, convoy: c.id }); } return; }
    if (!isOurs(n)) return;
    for (const [g, v] of Object.entries(c.load) as [Good, number][]) n.goods[g] = Math.min(WAR.goods.most * 1.5, (n.goods[g] ?? 0) + v);
    s.news.push({ t: 'supplied', node: id, from: c.from, convoy: c.id });
    return;
  }
  if (!c.hostile || !isOurs(n)) { /* Against one or two of us they only stand guard; against more they are troops like all others. */ if (cameIn(s, id, c.id) && w.online <= 2) return; cameToCamp(s, id, c.id); const at = n.phase === 'enemy' ? id : c.from; w.budget[at] = Math.min(WAR.troops.most[ringOf(s, at)]!, (w.budget[at] ?? 0) + c.count / (c.hostile ? force(w) : 1)); return; }
  const party = Math.round(c.count);
  Object.assign(n, { phase: 'contested', since: now, until: null, contest: { why: 'keeping', planted: true, wave: 1, of: 1, left: party, nextAt: now + WAR.waves.every, hold: 1, from: [c.from], ...(c.night ? { night: true as const } : {}) } } satisfies Partial<NodeWar>);
  s.news.push({ t: 'planted', node: id, why: 'keeping' });
}
/** Back to within sight of it. */
function withdraw(s: Step, id: NodeId, n: NodeWar, men: number): void {
  // Whoever came by no road goes by none.
  if (n.contest?.by !== undefined) return;
  const from = n.contest?.from[0] ?? linksOf(s.plan, id)[0]!.to;
  if (men < 1) return;
  const c = send(s, { kind: 'warband', ours: false, from, via: [id], count: Math.round(men), guard: 0, load: {}, hostile: true });
  c.at = Math.max(0, c.length - WAR.attack.waitM); c.halted = true;
}

// ── What the enemy decides, once a minute ───────────────────────────────────────

/** Troops go where they are missing, along roads that are still theirs, and take as long as it takes. One party at a time in each land; what comes from outside comes to its main place first (feed). */
function reinforce(s: Step): void {
  const { w, plan, now } = s;
  for (const land of plan.lands) {
    const q = w.lands[land.id]!;
    if (q.mode === 'war' && q.wonAt === null) feed(s, land, q);
    if (q.mode !== 'war' || q.wonAt !== null || w.convoys.some((c) => !c.ours && !c.hostile && landOf(c.via.at(-1)!) === land.id && !isSeat(nodeOf(plan, c.via.at(-1)!))) || roll(w) > 60_000 / WAR.troops.every * 3) continue;
    const ok = (id: NodeId): boolean => w.nodes[id].phase === 'enemy' && !isWon(w, landOf(id)), most = (id: NodeId): number => WAR.troops.most[ringOf(s, id)]!;
    const need = land.nodes.map((n) => n.id).filter((id) => ok(id) && !seatAt(s, id) && (w.budget[id] ?? 0) < most(id) * WAR.troops.low && now - w.nodes[id].stirredAt > 2 * 60_000).sort((a, b) => (w.budget[a] ?? 0) / most(a) - (w.budget[b] ?? 0) / most(b))[0];
    if (!need) continue;
    const from = land.nodes.map((n) => n.id).filter((id) => ok(id) && id !== need && (w.budget[id] ?? 0) > most(id) * 0.5 && ringOf(s, id) > ringOf(s, need)).map((id) => ({ id, way: route(plan, id, need, ok) })).filter((o) => o.way).sort((a, b) => a.way!.length - b.way!.length)[0];
    if (!from) continue;
    const men = Math.min(WAR.troops.party, Math.floor(w.budget[from.id]! * 0.3));
    if (men < 3) continue;
    w.budget[from.id]! -= men;
    send(s, { kind: 'warband', ours: false, from: from.id, via: from.way!, count: men, guard: 0, load: {}, hostile: false });
  }
}
/** The main place of a land is fed out of the land ahead: a column in so long, on the road, where one can wait for it. As many in an hour as their own country sends to its last land. */
function feed(s: Step, land: LandDef, q: War['lands'][LandId]): void {
  const { w, plan, now } = s, seat = land.nodes.find(isSeat)?.id;
  if (!seat || now < q.columnAt || w.nodes[seat].phase !== 'enemy' || w.budget[seat]! > WAR.troops.most[ringOf(s, seat)]! - WAR.troops.party) return;
  const ahead = aheadOf(plan, land.id).filter((l) => !isWon(w, l.id)), ok = (id: NodeId): boolean => w.nodes[id].phase === 'enemy';
  // Whoever has most to give, by a road that is still theirs all the way.
  const from = ahead.flatMap((l) => l.nodes).filter((n) => ok(n.id) && w.budget[n.id]! >= WAR.troops.party * 1.5).sort((a, b) => w.budget[b.id]! - w.budget[a.id]!).map((n) => ({ id: n.id, way: route(plan, n.id, seat, ok) })).find((o) => o.way);
  if (!from) return;
  w.budget[from.id]! -= WAR.troops.party;
  q.columnAt = now + (WAR.troops.party / WAR.troops.perHour) * 3_600_000;
  send(s, { kind: 'warband', ours: false, from: from.id, via: from.way!, count: WAR.troops.party, guard: 0, load: {}, hostile: false });
}
/** They come for what is next to them. */
function attack(s: Step): void {
  const { w, now } = s, about = w.convoys.filter((c) => c.hostile).length + idsOf(s.plan).filter((id) => w.nodes[id].contest?.why === 'keeping').length;
  if (now < w.restUntil) return;
  const night = w.online === 0, tierNow = (id: NodeId): 0 | 1 | 2 | 3 => tierAt(s.plan, w, id);
  if (about >= (night ? WAR.attack.waiting : w.online <= 2 ? WAR.attack.atOnce[1] : w.online <= 8 ? WAR.attack.atOnce[2] : WAR.attack.atOnce[3])) return;
  const front = idsOf(s.plan).filter((id) => w.nodes[id].phase === 'front' && ringOf(s, id) > 0 && now - w.nodes[id].ownSince > WAR.attack.grace[ringOf(s, id)]!), aims = (w.will?.aims ?? []).filter((o) => o.until > now);
  // Whoever has set his mind on something looks at that first, and at the rest with half an eye.
  if (aims.length) front.sort((a, b) => Number(aims.some((o) => o.at === b)) - Number(aims.some((o) => o.at === a)));
  for (const to of front) {
    const from = linksOf(s.plan, to).map((l) => l.to).filter((o) => w.nodes[o].phase === 'enemy' && !isWon(w, landOf(o)) && (w.budget[o] ?? 0) >= 6).sort((a, b) => w.budget[b]! - w.budget[a]!)[0];
    if (!from) continue;
    const tier = tierNow(from);
    if (roll(w) >= WAR.attack.perMinute[tier] * (night ? 0.5 : 1) * (aims.length ? (aims.some((o) => o.at === to) ? MASTER.aimed : MASTER.elsewhere) : 1)) continue;
    const people = Math.max(1, w.online), men = Math.min(Math.floor(w.budget[from]! * WAR.attack.share * force(w)), Math.round(WAR.attack.men[tier] * (0.75 + Math.min(12, people) * WAR.attack.perPerson) * plentyAt(w, from)));
    if (men < 3) continue;
    launch(s, from, to, men);
    return;
  }
}
function launch(s: Step, from: NodeId, to: NodeId, men: number): void {
  const { w, now } = s;
  w.budget[from] = Math.max(0, w.budget[from]! - men / force(w));
  const c = send(s, { kind: men >= 14 ? 'siege' : 'warband', ours: false, from, via: [to], count: men, guard: 0, load: {}, hostile: true });
  w.restUntil = now + (w.online === 0 ? WAR.attack.night : restFor(w));
  s.news.push({ t: 'marching', from, to, men, convoy: c.id });
}

// ── What people do ──────────────────────────────────────────────────────────────

export type Deed =
  /** One of a camp's men has fallen, `worth` more than one if he was somebody. */
  | { t: 'camp'; node: NodeId; camp: number; worth?: number } | { t: 'captain'; node: NodeId; /** In a town: which of those who have the say, by his key; left out: all of them. */ who?: string } | { t: 'plant'; node: NodeId }
  /** In a town of theirs: one of a stage has fallen; something there has been seen to. */
  | { t: 'street'; node: NodeId; stage: Stage; worth?: number; /** He was still on his way there. */ runs?: true } | /** One of those who come for a stage of ours. */ { t: 'push'; node: NodeId } | { t: 'thing'; node: NodeId; key: ThingKey }
  /** One of those who come for a banner; one of ours who holds it; one of those at a wagon, one of its guard; one of those who march. */
  | { t: 'foe'; node: NodeId } | { t: 'soldier'; node: NodeId } | { t: 'raider'; convoy: number } | { t: 'guard'; convoy: number } | { t: 'marcher'; convoy: number }
  /** The first of a party stands at the banner it has come for, whatever the clock says. */ | { t: 'there'; convoy: number }
  /** Goods handed in where wagons are loaded, or for building. */
  | { t: 'give'; node: NodeId; good: Good; n: number } /** By hand, without goods of one's own. */ | { t: 'load'; node: NodeId; n: number } | { t: 'build'; node: NodeId; ms: number }
  /** So many of a garrison march off with somebody, and so many of them have come back. */ | { t: 'muster'; node: NodeId; n: number } | { t: 'home'; node: NodeId; n: number }
  /** A piece of gear for the soldiers there; and so many of them have fought for so long in what they were given. */ | { t: 'spare'; node: NodeId; item: ItemInstance } | { t: 'worn'; node: NodeId; men: number; ms: number }
  /** The ward in its gate has been spoken down; so many have come out at whoever was at it. */ | { t: 'ward'; node: NodeId } | { t: 'sally'; node: NodeId; men: number }
  /** By hand of whoever tries it out, or of the game master. */
  /** Somebody in the place itself, and not in a camp before it, is fighting or has fallen: they ring the bell. */ | { t: 'bell'; node: NodeId }
  /** Trouble behind the lines (incidents/): so many come at a banner of ours out of a place of the wild; so much of what lies there is gone; and which places have such a door at their back. */
  | { t: 'breach'; node: NodeId; men: number; by: string } | { t: 'robbed'; node: NodeId; n: number } | { t: 'behind'; nodes: readonly NodeId[] }
  /** What the halls give them just now (halls/). */ | { t: 'gifts'; gifts: Gifts }
  /** The game master (master/): men out of the troops there, by road, as many as there are at most; and what they want at the moment. */
  | { t: 'order'; from: NodeId; to: NodeId; men: number; lead?: string; night?: true } | { t: 'will'; will: Will }
  | { t: 'wake'; node: NodeId; to: NodeWar['ready'] } /** A column has come to the main place of a land, or so it seems. */ | { t: 'pitch'; node: NodeId }
  | { t: 'phase'; node: NodeId; to: NodeWar['phase'] } | { t: 'attack'; to: NodeId; men?: number } | { t: 'alert'; n: number; /** Everywhere, if none is named. */ land?: LandId } | { t: 'raid'; convoy?: number };

export const INSIDE = { fed: 'He sits behind his walls as long as a road still feeds him.', rams: 'His gate wants rams. Both places before it need a workshop.', men: 'He still has men. In a moment they are in the camps again.', ward: 'A ward hangs in his gate, and he stays behind it. It takes more than one voice to speak it down.', streets: 'He sits at the far end of the streets. Whoever wants him has to come through them.' } as const;
/** Why nobody can plant a banner there; null: go on. */
export function whyNotPlant(plan: FrontPlan, w: War, id: NodeId): string | null {
  const n = w.nodes[id];
  if (isOurs(n) || n.phase === 'staging') return 'Our banner stands here already.';
  if (n.contest?.planted) return 'It stands. Hold it.';
  if (n.phase !== 'contested') return n.captain === 'out' ? 'Not while their captain is on his feet.' : n.camps.some((c) => c.men > 0) ? 'Not while their camps stand.' : INSIDE[whyInside(plan, w, id) ?? 'men'];
  if (!yardFor(plan, w, id)) return linksOf(plan, id).some((l) => isOurs(w.nodes[l.to])) ? 'Wagons this far out come from a place with walls. Build up the one behind us first.' : 'No wagon would ever get here. Take a place next to one of ours first.';
  return null;
}

export function deed(plan: FrontPlan, war: War, d: Deed, a: Around = { now: war.now, online: war.online }): After {
  const w = copyWar(war), news: News[] = [], s: Step = { plan, w, now: w.now, dt: 0, a, news }, { now } = s;
  switch (d.t) {
    case 'camp': {
      const n = w.nodes[d.node], c = n.camps[d.camp];
      stirUp(plan, w, d.node, WAR.alert.man, now);
      if (n.phase !== 'enemy' || !c || c.men === 0) break;
      c.men = Math.max(0, c.men - (d.worth ?? 1)); c.hitAt = now;
      // Whoever has come with a column is not one of those who are here anyway.
      if (d.camp < nodeOf(plan, d.node).camps.length) w.budget[d.node] = Math.max(0, (w.budget[d.node] ?? 0) - (d.worth ?? 1) / force(w));
      // Before a town the last few of a camp do not wait for it: they run for the gate.
      if (n.siege && c.men > 0 && c.full >= STREET.campLeast && c.men <= c.full * STREET.campBreaks) { runForTheGate(s, n, Math.ceil(c.men)); c.men = 0; }
      weigh(n);
      if (c.men > 0) break;
      stirUp(plan, w, d.node, WAR.alert.camp, now);
      news.push({ t: 'campFell', node: d.node, camp: d.camp });
      callOut(s, d.node, n);
      break;
    }
    case 'captain': {
      const n = w.nodes[d.node];
      if (n.phase !== 'enemy' || (d.who !== undefined && !sayFell(storm(s), d.node, n, d.who))) break;
      Object.assign(n, { phase: 'contested', since: now, until: null, captain: 'dead', contest: { why: 'taking', planted: false, wave: 0, of: WAR.waves.n[ringOf(s, d.node)]!, left: 0, nextAt: now + WAR.captain.plantWithin, hold: 1, from: [] } } satisfies Partial<NodeWar>);
      stirUp(plan, w, d.node, WAR.alert.captain, now);
      news.push({ t: 'captainDead', node: d.node });
      // Whoever was on his way to him turns round: those who come now come for the banner (draw), and nobody comes twice.
      for (const c of w.convoys.filter((o) => !o.ours && !o.hostile && o.via.at(-1) === d.node)) { gone(w, c); w.budget[c.from] = Math.min(WAR.troops.most[ringOf(s, c.from)]!, (w.budget[c.from] ?? 0) + c.count); news.push({ t: 'turned', node: d.node, from: c.from, men: Math.round(c.count), convoy: c.id }); }
      // The last one: with him their land falls apart.
      if (seatAt(s, d.node)) { const land = landOf(d.node); w.lands[land]!.wonAt = now; w.convoys = w.convoys.filter((c) => c.ours || landOf(c.from) !== land); news.push({ t: 'won', land }); moveIn(s, d.node, n); }
      break;
    }
    case 'street': { const n = w.nodes[d.node]; stirUp(plan, w, d.node, WAR.alert.man, now); if (n.phase !== 'enemy') break; w.budget[d.node] = Math.max(0, (w.budget[d.node] ?? 0) - (d.worth ?? 1) / force(w)); streetFell(storm(s), d.node, n, d.stage, d.worth ?? 1, d.runs); break; }
    case 'push': { const n = w.nodes[d.node]; stirUp(plan, w, d.node, WAR.alert.man, now); if (n.phase === 'enemy') pusherFell(storm(s), d.node, n); break; }
    case 'thing': { const n = w.nodes[d.node]; if (n.phase === 'enemy') thingDone(storm(s), d.node, n, d.key); break; }
    case 'plant': {
      const n = w.nodes[d.node];
      if (whyNotPlant(plan, w, d.node) !== null) break;
      const c = n.contest!; Object.assign(c, { planted: true, nextAt: now + WAR.waves.first });
      // Two or three have run after whoever carried it.
      n.until = now + WAR.waves.first + c.of * WAR.waves.every; n.since = now; n.garrison = 3;
      news.push({ t: 'planted', node: d.node, why: 'taking' });
      break;
    }
    case 'foe': { const c = w.nodes[d.node].contest; stirUp(plan, w, d.node, WAR.alert.man, now); if (c) c.left = Math.max(0, c.left - 1); break; }
    case 'soldier': { const n = w.nodes[d.node]; n.garrison = Math.max(0, n.garrison - 1); break; }
    case 'muster': { const n = w.nodes[d.node]; n.garrison = Math.max(0, n.garrison - d.n); break; }
    case 'home': { const n = w.nodes[d.node]; if (isOurs(n)) n.garrison += d.n; break; }
    case 'spare': { const n = w.nodes[d.node]; if (isOurs(n)) n.armoury = lay(n.armoury ?? NO_ARMOURY, d.item); break; }
    case 'worn': { const n = w.nodes[d.node]; if (n.armoury) n.armoury = used(n.armoury, d.men, d.ms); break; }
    case 'ward': { const n = w.nodes[d.node]; if (!wardStands(plan, w, d.node)) break; n.wardDown = now; stirUp(plan, w, d.node, WAR.alert.captain, now); news.push({ t: 'wardDown', node: d.node }); callOut(s, d.node, n); break; }
    // Fewer than none: they are in again. What belongs to nobody of theirs has no troops.
    case 'sally': if (w.nodes[d.node].phase === 'enemy') w.budget[d.node] = Math.max(0, (w.budget[d.node] ?? 0) - d.men / force(w)); break;
    case 'raider': { const c = w.convoys.find((o) => o.id === d.convoy); if (c?.ambush) c.ambush.men = Math.max(0, c.ambush.men - 1); break; }
    case 'guard': { const c = w.convoys.find((o) => o.id === d.convoy); if (c) c.guard = Math.max(0, c.guard - 1); break; }
    case 'marcher': {
      const c = w.convoys.find((o) => o.id === d.convoy);
      if (!c || c.ours) break;
      c.count = Math.max(0, c.count - 1); stirUp(plan, w, c.from, WAR.alert.man, now);
      if (c.count < 0.5) { gone(w, c); if (c.hostile) { w.restUntil = Math.max(w.restUntil, now + restFor(w)); news.push({ t: 'beaten', to: c.via.at(-1)!, convoy: c.id }); } else news.push({ t: 'stopped', to: c.via.at(-1)!, convoy: c.id }); }
      break;
    }
    case 'there': { const c = w.convoys.find((o) => o.id === d.convoy); if (c && !c.ours && c.hostile && w.nodes[c.via.at(-1)!].phase !== 'contested') arrive(s, c, c.via.at(-1)!); break; }
    case 'give': { const n = w.nodes[d.node]; n.goods[d.good] = Math.min(WAR.goods.most * 2, (n.goods[d.good] ?? 0) + d.n); hurry(s, d.node, d.n, true); break; }
    case 'load': hurry(s, d.node, d.n); break;
    case 'build': { const n = w.nodes[d.node]; if (isOurs(n)) build(s, d.node, n, d.ms); break; }
    case 'alert': for (const l of plan.lands) if (d.land === undefined || d.land === l.id) { const to = w.lands[l.id]!.alert = Math.max(0, Math.min(100, d.n)); for (const n of l.nodes) w.nodes[n.id].alert = Math.min(w.nodes[n.id].alert, to); } break;
    case 'attack': { const from = linksOf(plan, d.to).map((l) => l.to).filter((o) => w.nodes[o].phase === 'enemy').sort((x, y) => (w.budget[y] ?? 0) - (w.budget[x] ?? 0))[0]; if (from && isOurs(w.nodes[d.to])) { const men = d.men ?? 6; w.budget[from] = Math.max(men, w.budget[from] ?? 0); launch(s, from, d.to, men); /* Ordered, so nobody waits outside until people have had their breakfast. */ w.onlineSince = Math.min(w.onlineSince, now - WAR.attack.welcome); } break; }
    case 'raid': { const c = d.convoy === undefined ? w.convoys.find((o) => o.ours && !o.ambush) : w.convoys.find((o) => o.id === d.convoy); if (c?.ours) c.ambush = { at: Math.min(c.length - 20, c.at + 25), men: 3, from: c.via[0]!, out: false }; break; }
    case 'breach': { const n = w.nodes[d.node]; if (!isOurs(n) || n.phase === 'contested' || ringOf(s, d.node) === 0 || d.men < 1) break; Object.assign(n, { phase: 'contested', since: now, until: null, contest: { why: 'keeping', planted: true, wave: 1, of: 1, left: Math.round(d.men), nextAt: now + WAR.waves.every, hold: 1, from: [], by: d.by } } satisfies Partial<NodeWar>); news.push({ t: 'planted', node: d.node, why: 'keeping' }); break; }
    case 'order': {
      const via = route(plan, d.from, d.to, (o) => w.nodes[o].phase === 'enemy'), men = Math.min(Math.round(d.men), Math.floor(((w.budget[d.from] ?? 0) - MASTER.home) * force(w) + 1e-6));
      if (!via || w.nodes[d.from].phase !== 'enemy' || !isOurs(w.nodes[d.to]) || w.nodes[d.to].phase === 'contested' || ringOf(s, d.to) === 0 || men < MASTER.least) break;
      w.budget[d.from]! -= men / force(w);
      const c = send(s, { kind: men >= 14 ? 'siege' : 'warband', ours: false, from: d.from, via, count: men, guard: 0, load: {}, hostile: true, ...(d.lead ? { lead: d.lead } : {}), ...(d.night ? { night: true as const } : {}) });
      w.restUntil = Math.max(w.restUntil, now + restFor(w));
      news.push({ t: 'marching', from: d.from, to: d.to, men, convoy: c.id });
      break;
    }
    case 'will': if (d.will.aims.length + d.will.raids.length) w.will = d.will; else delete w.will; break;
    case 'robbed': { const n = w.nodes[d.node]; spend(n.goods, Math.min(total(n.goods), d.n)); break; }
    case 'gifts': w.gifts = d.gifts; break;
    case 'behind': if (d.nodes.length) w.behind = [...d.nodes]; else delete w.behind; break;
    case 'pitch': { const n = w.nodes[d.node]; if (n.phase === 'enemy' && seatAt(s, d.node)) { n.answer = { nextAt: now + 60_000, column: -1 }; cameToCamp(s, d.node, -1); } break; }
    case 'bell': { const n = w.nodes[d.node]; if (n.phase !== 'enemy') break; n.alert = Math.max(n.alert, ROUSE.warnAt); stirUp(plan, w, d.node, WAR.alert.man, now); rouse(rousing(s), d.node, n); break; }
    case 'wake': { const n = w.nodes[d.node]; if (n.phase === 'enemy') { n.ready = d.to; n.readyAt = now; n.stirredAt = now; n.column = null; n.alert = d.to ? Math.max(n.alert, 5) : 0; } break; }
    case 'phase': setPhase(s, d.node, d.to); break;
  }
  return { war: w, news };
}
/** Whoever lends a hand in a yard: `WAR.loading.goods` of it, and only a third of the waiting is left. */
function hurry(s: Step, yard: NodeId, much: number, own = false): void {
  for (const id of idsOf(s.plan)) {
    const l = s.w.nodes[id].loading, least = WAR.loading.least[ringOf(s, id)]!;
    if (!l || l.from !== yard || l.convoy !== null) continue;
    const counts = Math.min(much, Math.max(0, WAR.loading.goods - l.given));
    l.given += much; l.done = Math.min(1, l.done + (counts / WAR.loading.goods) * (1 - least));
    // Hands can do no more than that. What somebody has brought himself need not be fetched: with as much of it again only `brought` of the time is left.
    if (!own || much <= counts) continue;
    const more = Math.min(much - counts, Math.max(0, WAR.loading.goods - (l.own ?? 0)));
    l.own = (l.own ?? 0) + more; l.done = Math.min(1, l.done + (more / WAR.loading.goods) * Math.max(0, least - WAR.loading.brought));
  }
}
/** Whatever it was: from now on it is this. */
function setPhase(s: Step, id: NodeId, to: NodeWar['phase']): void {
  const { w, now } = s, n = w.nodes[id];
  w.convoys = w.convoys.filter((c) => c.via.at(-1) !== id || (c.ours && c.kind !== 'pioneers'));
  n.loading = null; n.contest = null;
  if (to === 'enemy') { backToThem(s, id, 1); w.budget[id] = WAR.troops.most[ringOf(s, id)]!; }
  else if (to === 'contested') Object.assign(n, { phase: 'contested', since: now, until: null, captain: 'dead', contest: { why: 'taking', planted: false, wave: 0, of: WAR.waves.n[ringOf(s, id)] || 3, left: 0, nextAt: now + WAR.captain.plantWithin, hold: 1, from: [] } } satisfies Partial<NodeWar>);
  else if (to === 'staging') { Object.assign(n, { phase: 'staging', since: now, until: null, garrison: 2, captain: 'dead' } satisfies Partial<NodeWar>); beginLoading(s, id, n, false); }
  else { settle(s, id, n); if (to === 'pacified') { n.phase = 'pacified'; n.calmSince = now - WAR.calm; } }
}
/** Seconds until whoever is on the road is there. */
export const etaOf = (plan: FrontPlan, c: ConvoyWar): number => leftToGo(plan, c) / c.mps;
