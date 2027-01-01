import { pow } from '../../exact.ts';
import { plentyAt } from '../halls/gifts.ts';
import { owedTo, replaced } from '../deep/men.ts';
import { siegeStep, slowAt } from '../outposts/mesh/cut.ts';
import { fedShare } from '../outposts/pace.ts';
import { fieldAt, maySend, sendFrom } from '../outposts/ready.ts';
import { MESH } from '../outposts/tuning.ts';
import { linksOf, route } from '../paths.ts';
import { freshQuarters } from '../places/quarters.ts';
import { lastFell, onFeet, runForTheGate, sayFell, tendStreets, type Storm } from '../places/storm.ts';
import { STREET, streetsOf } from '../places/streets.ts';
import { placeOf, type PlaceKind } from '../places/types.ts';
import { campMen, isOurs, isWon, type CampState, type NodeWar, type War } from '../state.ts';
import { aheadOf, depthOf, isSeat, landDef, nodeOf, placeSize } from '../theatre.ts';
import { WAR } from '../tuning.ts';
import { wardStands } from '../ward.ts';
import { landOf, type FrontPlan, type NodeDef, type NodeId } from '../types.ts';
import { isCut, seatAt, send, type Step } from './step.ts';

/**
 * A place of theirs, and an assault on it. It is made for a group of a certain size (size.ts), as a dungeon is: many of them, in squads, in the camps before it and
 * then quarter by quarter, with an officer in some and whoever commands at the end. What has fallen stays down as long as one of ours is about and half an hour
 * longer. Then those who are left spread out again, and who is missing comes on the road, column by column, if we have not cut it.
 * How many live is `war.budget`: whoever stands somewhere is one of them.
 */
export const kindAt = (plan: FrontPlan, id: NodeId): PlaceKind => placeOf(nodeOf(plan, id));
export const menAt = (w: War, id: NodeId): number => w.budget[id] ?? 0;
export const wholeAt = (plan: FrontPlan, id: NodeId): number => placeSize(nodeOf(plan, id)).stands;
/** What a hall that feeds them is good for (halls/): more men in every camp before the place, as long as it is at work. */
const fedMen = (w: War, d: NodeDef): number => Math.round(campMen(d) * plentyAt(w, d.id));
/** As many as live there at the most: with those who are fed out of a hall. */
export const mostAt = (plan: FrontPlan, w: War, id: NodeId): number => { const d = nodeOf(plan, id); return wholeAt(plan, id) + Math.max(0, fedMen(w, d) - campMen(d)) * d.camps.length; };
/** Of so many men so many are there with what is left in its stores; all of them where there are no outposts round it. */
const leanAt = (s: Step, id: NodeId, men: number): number => (s.w.front ? Math.max(1, Math.round(men * fedShare(s.w.front, id))) : men);
/** They come as soon as there is something for them, and go when there is not, one after the other if somebody looks on. */
function feed(s: Step, d: NodeDef, n: NodeWar, people: number): void {
  const want = fedMen(s.w, d), all = wholeAt(s.plan, d.id) + (want - campMen(d)) * d.camps.length;
  d.camps.forEach((_, i) => { const c = n.camps[i]!; if (c.full === want) return;
    if (c.full < want) { const more = Math.min(want - c.full, all - menAt(s.w, d.id)); if (more > 0 && c.men > 0) { c.men += more; s.w.budget[d.id] = menAt(s.w, d.id) + more; } c.full = want; return; }
    if (Math.floor(s.now / WAR.place.starves) === Math.floor((s.now - s.dt) / WAR.place.starves) && people > 0) return; c.full = people > 0 ? Math.max(want, Math.min(c.full, Math.ceil(c.men)) - 1) : want; if (c.men > c.full) { s.w.budget[d.id] = Math.max(0, menAt(s.w, d.id) - (c.men - c.full)); c.men = c.full; }
  });
}
export const weigh = (n: NodeWar): void => { const full = n.camps.reduce((m, c) => m + c.full, 0); n.weak = full ? 1 - n.camps.reduce((m, c) => m + c.men, 0) / full : 1; };
/** Quarters that still stand; an officer keeps his from breaking. */
export const quartersLeft = (n: Pick<NodeWar, 'quarters'>): number => n.quarters.filter((c) => c.men > 0).length;
/** Places of its own land by which a main place is fed: each of them has to be ours, or to have our camp before it. */
export const feeders = (plan: FrontPlan, w: War, id: NodeId): NodeId[] => (isSeat(nodeOf(plan, id)) ? linksOf(plan, id).map((l) => l.to).filter((o) => landOf(o) === landOf(id) && !isOurs(w.nodes[o]) && (w.nodes[o].before?.built ?? 0) < 1) : []);

/** Why whoever commands there does not come out; null: he does. */
export type Why = 'fed' | 'camp' | 'rams' | 'ward' | 'streets' | 'men';
export function whyInside(plan: FrontPlan, w: War, id: NodeId): Why | null {
  const n = w.nodes[id], d = nodeOf(plan, id), kind = placeOf(d);
  if (feeders(plan, w, id).length > 0) return 'fed';
  if (WAR.siege.goods[kind] > 0 && (n.before?.built ?? 0) < 1) return 'camp';
  if ((n.before?.engines ?? 0) < WAR.siege.engines[kind]) return 'rams';
  if (wardStands(plan, w, id)) return 'ward';
  return streetsOf(d) ? ((n.siege?.won ?? 0) < 3 ? 'streets' : null) : quartersLeft(n) > 0 || n.camps.some((c) => c.men > 0) ? 'men' : null;
}
export const stormOf = (s: Step): Storm => ({ plan: s.plan, w: s.w, now: s.now, news: s.news, open: (id) => whyInside(s.plan, s.w, id) === 'streets', out: (id, n) => callOut(s, id, n) });
/** Nothing is left that keeps him: whoever commands there shows himself. */
export function callOut(s: Step, id: NodeId, n: NodeWar): void {
  if (n.captain !== 'hidden' || whyInside(s.plan, s.w, id) !== null) return;
  // Whoever sits at the end of his streets stays out until they are his again.
  n.captain = 'out'; n.until = streetsOf(nodeOf(s.plan, id)) ? null : s.now + WAR.captain.outFor;
  s.news.push({ t: 'captainOut', node: id });
}
/** Somebody of ours is about, or was until just now. */
export const isAssault = (n: Pick<NodeWar, 'aboutAt'>, now: number): boolean => now - n.aboutAt < WAR.place.holds;

/** With us before the walls nobody is sent out: neither against us elsewhere nor to help the neighbours. */
export const isBesieged = (n: NodeWar, now: number): boolean => (n.before?.built ?? 0) >= 1 || isAssault(n, now);

export function theirs(s: Step, id: NodeId, n: NodeWar): void {
  feed(s, nodeOf(s.plan, id), n, s.a.near?.[id] ?? 0);
  const { w, now, dt, plan } = s, d = nodeOf(plan, id), whole = leanAt(s, id, wholeAt(plan, id) + (fedMen(w, d) - campMen(d)) * d.camps.length), people = s.a.near?.[id] ?? 0, land = w.lands[landOf(id)]!, won = isWon(w, landOf(id)); if (n.hunts) w.budget[id] = Math.min(Math.max(menAt(w, id), whole), menAt(w, id) + replaced(n, wholeAt(plan, id), dt));
  const have = menAt(w, id), owed = owedTo(n);
  // With the front somebody of ours always stands somewhere round a place: on the posts of the ring, on his way from one to the next. That alone is no assault, or a town that is shut in would neither go hungry nor strike out while anybody holds the ring.
  if (people > 0 && (!w.front || now - lastFell(n) < WAR.place.storms)) n.aboutAt = now;
  if (won) w.budget[id] = have * pow(0.5, dt / WAR.place.runs);
  // The ground round it is ours, and its stores run low: they are fewer from day to day (outposts/pace.ts, `starve`).
  // What a hall fed goes one after the other while somebody looks on (feed): those who still sit there are not missing yet.
  else if (w.front && have > whole && !isAssault(n, now)) w.budget[id] = Math.min(have, whole + (people > 0 ? d.camps.reduce((m, _, i) => m + Math.max(0, n.camps[i]!.full - fedMen(w, d)), 0) : 0));
  else if (have + owed < whole) w.budget[id] = Math.min(whole - owed, have + (whole * dt) / ((land.mode === 'far' ? WAR.place.far : WAR.place.mends) * slowAt(w.front, id)));
  const town = streetsOf(d) !== null, hot = isAssault(n, now);
  if (town && land.mode === 'war') tendStreets(stormOf(s), id, n, hot || !w.front ? people : 0);
  if (!hot && !won && land.mode === 'war') fetch(s, id, n);
  const within = s.a.inside ? s.a.inside[id] ?? 0 : people; if (hot && w.front && within > 0) helped(s, id, n, within);
  if (!hot || people <= 0) thinOut(n, Math.floor(menAt(w, id) + 1e-6), d.camps.length);
  if (hot) n.fillAt = now + WAR.place.spreadMs; else if (now >= n.fillAt) { /* Shut in, they come back more and more slowly, and at last not at all. */ const slow = slowAt(w.front, id); n.fillAt = now + WAR.place.spreadMs * Math.min(30, slow); if (slow < Infinity) spread(s, id, n); }
  weigh(n);
  if (n.captain === 'out' && !town && n.until !== null) { if (w.online === 0) n.until += dt; else if (now >= n.until && people === 0) { n.captain = 'hidden'; n.until = null; s.news.push({ t: 'rallied', node: id }); } }
  callOut(s, id, n);
}
/** For so many more there is room in the camps, quarters and streets that are still theirs, beyond those who wait inside already (below 0: more of them wait than it has room for): whoever gets in goes where men have fallen, never to what has been lost. */
export function roomIn(plan: FrontPlan, w: War, id: NodeId): number {
  const n = w.nodes[id], fed = siegeStep(w.front, id) ? fedShare(w.front, id) : 1, all = [...n.quarters, ...n.camps.slice(0, nodeOf(plan, id).camps.length)].filter((c) => c.men > 0), street = n.siege ? n.siege.stages.reduce((m, c, k) => m + (k >= n.siege!.won ? Math.max(0, c.full * STREET.crammed * fed - c.men - c.due) : 0), 0) : 0;
  return all.reduce((m, c) => m + Math.max(0, c.full * fed - c.men), 0) + street - Math.max(0, menAt(w, id) - onFeet(n));
}
/** While it is being stormed: whoever has got in from outside (outposts/mesh/help.ts), or lies ready inside a place that is shut in, goes where men have fallen, a squad at a time; not to what has been lost already. In a place that goes hungry a squad is filled up to what its stores feed, not to what it was made for: otherwise the first blow there would bring back all whom hunger has taken. */
function helped(s: Step, id: NodeId, n: NodeWar, us: number): void {
  const { w, plan, now } = s; if (now < (n.helpAt ?? 0)) return; n.helpAt = now + MESH.help.fills; const d = nodeOf(plan, id), squad = Math.round(placeSize(d).squad[1] * Math.max(1, us / placeSize(d).people)); let more = Math.floor(menAt(w, id) - onFeet(n) + 1e-6);
  if (more < squad && siegeStep(w.front, id)) { const k = Math.floor(Math.min(squad - Math.max(0, more), fieldAt(plan, w, id))); if (k > 0) { sendFrom(plan, w, id, k); w.budget[id] = menAt(w, id) + k; more = Math.max(0, more) + k; } }
  if (more < 1) return; const fed = siegeStep(w.front, id) ? fedShare(w.front, id) : 1, room = (q: { full: number }, much = 1): number => Math.max(1, Math.round(q.full * much * fed)), k = Math.min(more, squad), street = n.siege && n.siege.won < 3 && n.camps.slice(0, d.camps.length).every((c) => c.men <= 0) ? n.siege.stages[n.siege.won] : undefined;
  if (street) { const go = Math.min(k, Math.floor(room(street, STREET.crammed) - street.men - street.due)); if (go > 0) { street.due += go; street.dueAt = Math.max(street.dueAt, now + STREET.runMs); } return; }
  const c = [...n.quarters, ...n.camps.slice(0, d.camps.length)].filter((q) => q.men > 0 && q.men < room(q)).sort((x, y) => x.hitAt - y.hitAt)[0]; if (c) c.men = Math.min(room(c), c.men + k);
}
/** More stand there than are alive: they have starved, run, or gone with a column. Nobody is shown who is not counted, however long the place has been shut in; the fullest squads give first, and an officer stays. */
function thinOut(n: NodeWar, left: number, camps: number): void {
  const all: CampState[] = [...n.quarters, ...(n.siege ? n.siege.stages.filter((_, k) => k >= n.siege!.won) : []), ...n.camps.slice(0, camps)];
  for (let up = onFeet(n); up > left + 0.5;) { const c = all.filter((q) => q.men > (q.officer ? 1 : 0)).sort((a, b) => b.men - a.men)[0] ?? all.find((q) => q.men > 0); if (!c) break; const k = Math.min(1, c.men, up - left); c.men -= k; up -= k; }
}
/** After an assault: one squad more stands where fewest are left, and an officer comes back to a quarter that is nearly whole. */
function spread(s: Step, id: NodeId, n: NodeWar): void {
  const d = nodeOf(s.plan, id), left = Math.floor(menAt(s.w, id) + 1e-6), stages = n.siege ? n.siege.stages.filter((_, k) => k >= n.siege!.won) : [], all: CampState[] = [...n.quarters, ...stages, ...n.camps.slice(0, d.camps.length)];
  const up = onFeet(n);
  if (up < left) { const c = all.filter((q) => q.men < q.full).sort((a, b) => a.men / a.full - b.men / b.full)[0]; if (c) c.men = Math.min(c.full, c.men + Math.min(placeSize(d).squad[1], left - up)); }
  freshQuarters(d, s.now).forEach((q, i) => { const c = n.quarters[i]; if (c && q.officer && c.men >= c.full * 0.8) c.officer = true; });
}

/** A column for whoever is short of men: out of the nearest place deeper in the land that can spare them, for the main place out of the land ahead. One at a time, on the road, where it can be met; and not on a road that we hold. */
function fetch(s: Step, id: NodeId, n: NodeWar): void {
  if (siegeStep(s.w.front, id)) return; const { w, plan, now } = s, { men } = WAR.column, land = landOf(id);
  if (menAt(w, id) + owedTo(n) > leanAt(s, id, wholeAt(plan, id)) - men * 0.5 || now < Math.max(n.sentAt, n.aboutAt + WAR.column.first)) return;
  if (w.convoys.some((c) => !c.ours && !c.hostile && c.via.at(-1) === id)) return;
  n.sentAt = now + WAR.column.again;
  const theirs_ = (o: NodeId): boolean => w.nodes[o].phase === 'enemy' && !isWon(w, landOf(o)), open = (way: number): boolean => !isCut(plan, w, way), spare = (o: NodeId): boolean => !isBesieged(w.nodes[o], now) && maySend(plan, w, o, men, menAt(w, o) - men >= wholeAt(plan, o) * WAR.column.keeps);
  const seat = seatAt(s, id), deep = depthOf(plan, id), ahead = aheadOf(plan, land), from = (seat ? ahead.flatMap((l) => l.nodes) : landDef(plan, land).nodes).filter((o) => o.id !== id && theirs_(o.id) && spare(o.id) && (seat || depthOf(plan, o.id) >= deep));
  const best = from.map((o) => ({ id: o.id, way: route(plan, o.id, id, theirs_, open) })).filter((o) => o.way).sort((a, b) => a.way!.length - b.way!.length || menAt(w, b.id) - menAt(w, a.id))[0];
  if (best) { sendFrom(plan, w, best.id, men); n.sentAt = now + WAR.column.each; send(s, { kind: 'warband', ours: false, from: best.id, via: best.way!, count: men, guard: 0, load: {}, hostile: false }); s.news.push({ t: 'sends', node: id, from: best.id, men }); return; }
  // Behind the last land we know of there is more of their country, and no road of ours leads there: they simply come.
  if (seat && ahead.length === 0) { w.budget[id] = Math.min(wholeAt(plan, id), menAt(w, id) + men); n.sentAt = now + WAR.column.each; }
}

/** Theirs again, or still. `strong`: 0 to 1, how much of what stands there stands. */
export function backToThem(s: Step, id: NodeId, strong: number): void {
  const { w, now, plan } = s, n = w.nodes[id], d = nodeOf(plan, id), full = campMen(d);
  Object.assign(n, { phase: 'enemy', since: now, until: null, captain: 'hidden', contest: null, loading: null, garrison: 0, growth: 0, ownSince: now, calmSince: null, /* Those who have taken it back are still there; and nobody goes to sleep after a fight. */ ready: strong >= 1 ? 0 : strong > 0.6 ? 2 : (Math.max(1, n.ready) as NodeWar['ready']), readyAt: now, column: null, answer: null, fillAt: now, sentAt: now } satisfies Partial<NodeWar>);
  // What lay in store for our soldiers now lies in theirs.
  delete n.armoury; delete n.siege; delete n.shares; delete n.hungry; delete n.hunts; if (strong > 0.6) delete n.before;
  // Of a place that is shut in no more come back than its stores feed.
  if (w.front) strong = Math.min(strong, fedShare(w.front, id)); w.budget[id] = wholeAt(plan, id) * strong;
  n.camps = d.camps.map(() => ({ full, men: Math.round(full * strong), hitAt: now })); n.quarters = freshQuarters(d, now).map((c) => ({ ...c, men: Math.round(c.full * strong) }));
  weigh(n);
}

// ── Some of them go out, and come back ─────────────────────────────────────────

/** So many leave: out of the camps and the quarters where most stand, so that whoever comes by sees who is missing. An officer stays, and no camp is given up for it. */
const STAYS = 0.35;
export function sendOut(w: War, id: NodeId, men: number): void {
  const n = w.nodes[id], all = [...n.camps, ...n.quarters]; less(w, id, men);
  for (let left = men; left > 0;) { const c = [...all].filter((q) => q.men - 1 >= Math.max(1, q.full * STAYS)).sort((a, b) => b.men - a.men)[0]; if (!c) break; const k = Math.min(1, left); c.men -= k; left -= k; }
  weigh(n);
}

/** Some run out of the gate at whoever speaks the ward down, or come in again (`men` below 0): out of the street or the quarter where most of them stand, and back to where fewest do. An officer stays. */
export function runOut(w: War, id: NodeId, men: number): void {
  const n = w.nodes[id], all: CampState[] = n.siege ? n.siege.stages.filter((_, k) => k >= n.siege!.won) : n.quarters; w.budget[id] = Math.max(0, menAt(w, id) - men);
  for (let left = Math.abs(men); left > 0; left--) { const k = Math.min(1, left), c = men > 0 ? [...all].filter((q) => q.men >= k + (q.officer ? 1 : 0)).sort((a, b) => b.men - a.men)[0] : [...all].filter((q) => q.men > 0 && q.men < q.full).sort((a, b) => a.men / a.full - b.men / b.full)[0]; if (!c) break; c.men += men > 0 ? -k : k; }
  weigh(n);
}

// ── One of them has fallen ──────────────────────────────────────────────────────

const less = (w: War, id: NodeId, much: number): void => { w.budget[id] = Math.max(0, menAt(w, id) - much); };
/** One of a camp before it. True: it is down. */
export function campManFell(s: Step, id: NodeId, camp: number, worth = 1): boolean {
  const { w, now } = s, n = w.nodes[id], c = n.camps[camp]; n.aboutAt = now; if (!c || c.men <= 0) return false;
  less(w, id, worth); c.men = Math.max(0, c.men - worth); c.hitAt = now;
  // Before a town the last few of a camp do not wait for it: they run for the gate.
  if (n.siege && c.men > 0 && c.full >= STREET.campLeast && c.men <= c.full * STREET.campBreaks) { runForTheGate(s, n, Math.ceil(c.men)); c.men = 0; }
  weigh(n); callOut(s, id, n); return c.men <= 0;
}
/** One of a quarter, or its officer. True: it has broken, and whoever still stood there runs. */
export function quarterManFell(s: Step, id: NodeId, quarter: number, officer: boolean, worth = 1): boolean {
  const { w, now } = s, n = w.nodes[id], c = n.quarters[quarter]; n.aboutAt = now; if (!c || c.men <= 0) return false;
  less(w, id, worth); c.men = Math.max(0, c.men - worth); c.hitAt = now; if (officer) { delete c.officer; s.news.push({ t: 'officer', node: id, quarter }); }
  // He is one of its men: without anybody else there he fights on.
  if (c.officer) { c.men = Math.max(1, c.men); return false; }
  if (c.men > c.full * WAR.place.breaks) return false;
  const ran = Math.round(c.men); c.men = 0; s.news.push({ t: 'quarter', node: id, quarter, ran }); callOut(s, id, n); return true;
}
export { less, onFeet, sayFell };
