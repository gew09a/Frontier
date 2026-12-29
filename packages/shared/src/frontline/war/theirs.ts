import { pow } from '../../exact.ts';
import { plentyAt } from '../halls/gifts.ts';
import { linksOf, route } from '../paths.ts';
import { partMen, partsOf } from '../places/answer.ts';
import { runForTheGate, sayFell, tendStreets, type Storm } from '../places/storm.ts';
import { STREET, streetsOf, type Stage } from '../places/streets.ts';
import { brokenAt, campMen, isWon, yardMen, type CampState, type NodeWar, type War } from '../state.ts';
import { aheadOf, depthOf, isSeat, landDef, nodeOf, placeSize } from '../theatre.ts';
import { WAR, type By } from '../tuning.ts';
import { wardStands } from '../ward.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';
import { DAY, isCut, seatAt, send, type Step } from './step.ts';

/**
 * A place of theirs. It has a force (size.ts), stored in `war.budget`: every man who falls is one less, wherever he stood. A part of it is out there, in the camps
 * before it and within; into the gaps step others, squad by squad, at a pace that belongs to the place and not to us. So a few people see it always full and only
 * the number behind it go down, and enough of them see it empty. It gets men back in two ways: its own people, slowly, and columns by road.
 */
export const kindAt = (plan: FrontPlan, id: NodeId): keyof By<number> => { const d = nodeOf(plan, id); return (d.place ?? (d.ring === 4 ? 'town' : 'village')) as keyof By<number>; };
export const forceAt = (w: War, id: NodeId): number => w.budget[id] ?? 0;
export const fullAt = (plan: FrontPlan, id: NodeId): number => placeSize(nodeOf(plan, id)).force;
/** So many have to fall before nobody is sent out again into a camp that is down; 0: it can be stormed. */
export const stillStand = (plan: FrontPlan, w: War, id: NodeId): number => Math.max(0, Math.ceil(forceAt(w, id) - brokenAt(nodeOf(plan, id)) - 1e-6));
export const weigh = (n: NodeWar): void => { const full = n.camps.reduce((m, c) => m + c.full, 0); n.weak = full ? 1 - n.camps.reduce((m, c) => m + c.men, 0) / full : 1; };
/** One who has fallen there is replaced after so long, as things are. */
export const paceAt = (plan: FrontPlan, w: War, id: NodeId): number => { const z = placeSize(nodeOf(plan, id)); return z.refillMs * Math.max(1, Math.min(WAR.place.slowest, z.force / Math.max(1, forceAt(w, id)))); };

/** Why whoever commands there does not come out although the camps before it are down; null: he does. */
export type Why = 'men' | 'camp' | 'rams' | 'ward' | 'storm' | 'yard' | 'streets';
export function whyInside(plan: FrontPlan, w: War, id: NodeId): Why | null {
  const n = w.nodes[id], d = nodeOf(plan, id), storm = n.stormUntil !== undefined;
  if (!storm) {
    if (stillStand(plan, w, id) > 0) return 'men';
    if ((n.before?.built ?? 0) < 1) return 'camp';
    if (n.before!.engines < WAR.siege.engines[kindAt(plan, id)]) return 'rams';
    if (wardStands(plan, w, id)) return 'ward';
    return 'storm';
  }
  return streetsOf(d) ? ((n.siege?.won ?? 0) < 3 ? 'streets' : null) : n.yard.men > 0 ? 'yard' : null;
}
export const stormOf = (s: Step): Storm => ({ plan: s.plan, w: s.w, now: s.now, news: s.news, open: (id) => whyInside(s.plan, s.w, id) === 'streets', out: (id, n) => callOut(s, id, n) });
/** Nothing is left that keeps him: whoever commands there shows himself. */
export function callOut(s: Step, id: NodeId, n: NodeWar): void {
  const town = streetsOf(nodeOf(s.plan, id)) !== null;
  if (n.captain !== 'hidden' || (!town && n.camps.some((c) => c.men > 0)) || whyInside(s.plan, s.w, id) !== null) return;
  // Whoever sits at the end of his streets stays out until they are his again.
  n.captain = 'out'; n.until = town ? null : s.now + WAR.captain.outFor;
  s.news.push({ t: 'captainOut', node: id });
}

interface Gap { men: number; full: number; add(n: number): void }
/** Whoever stands somewhere there and could be more. A camp that is down stays down once they have nobody left to send. */
function gaps(s: Step, id: NodeId, n: NodeWar, broken: boolean, watched: boolean): Gap[] {
  const outer = nodeOf(s.plan, id).camps.length, storm = n.stormUntil !== undefined, of = (c: CampState): Gap => ({ men: c.men, full: c.full, add: (k) => { c.men += k; } }), out: Gap[] = [];
  n.camps.forEach((c, i) => { if (c.men < c.full && !(c.men < 0.5 && (i >= outer || ((broken || storm) && watched)))) out.push(of(c)); });
  if (n.yard.full > 0 && n.yard.men < n.yard.full && n.captain === 'hidden') out.push(of(n.yard));
  if (n.siege) n.siege.stages.forEach((c, k) => { if (k >= n.siege!.won && c.men + c.due < c.full) out.push({ men: c.men + c.due, full: c.full, add: (m) => { c.due += m; c.dueAt = s.now + STREET.runMs; } }); });
  return out;
}
/** Those who are on their feet there, wherever. */
export const onFeet = (n: NodeWar): number => n.camps.reduce((m, c) => m + c.men, 0) + n.yard.men + (n.siege ? n.siege.stages.reduce((m, c, k) => m + (k >= n.siege!.won ? c.men + c.due : 0), 0) : 0);

export function theirs(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now, dt, plan } = s, d = nodeOf(plan, id), z = placeSize(d), kind = kindAt(plan, id), people = s.a.near?.[id] ?? 0, land = w.lands[landOf(id)]!, have = forceAt(w, id);
  if (people > 0) n.aboutAt = now;
  if (isWon(w, landOf(id))) w.budget[id] = have * pow(0.5, dt / WAR.place.runs);
  else if (land.mode === 'far') w.budget[id] = Math.min(Math.max(have, z.force), have + (z.force * dt) / WAR.place.mends);
  else { w.budget[id] = Math.min(Math.max(have, z.force), have + (WAR.place.grows[kind] * dt) / DAY); fetch(s, id, n); }
  const town = streetsOf(d) !== null, left = forceAt(w, id);
  if (town && land.mode === 'war') tendStreets(stormOf(s), id, n, people);

  // How many are meant to stand in each camp: more where a hall feeds them (halls/). They come one day when nobody looks.
  const outer = d.camps.length, whole = Math.round(campMen(d) * plentyAt(w, id)), within = Math.round(yardMen(d) * plentyAt(w, id));
  for (const [i, c] of [...n.camps, n.yard].entries()) { const full = i < outer ? whole : i < n.camps.length ? partMen(campMen(d)) : within; if (people === 0 && c.full !== full) { if (c.men === c.full) c.men = full; c.full = full; c.men = Math.min(c.men, full); } }
  const up = onFeet(n), broken = stillStand(plan, w, id) === 0, watched = now - n.aboutAt < WAR.place.fallenFor;
  // Nobody stands there who does not belong to them any more.
  for (let over = up - left; over >= 1;) { const c = [n.yard, ...n.camps, ...(n.siege?.stages ?? [])].sort((a, b) => b.men - a.men)[0]!; if (c.men < 1) break; const k = Math.min(over, c.men); c.men -= k; over -= k; }
  const open = up < left ? gaps(s, id, n, broken, watched) : [];
  if (open.length === 0) n.fill = Math.min(n.fill, z.squad[0] / 2);
  else {
    n.fill += dt / paceAt(plan, w, id);
    for (let more = left - up; n.fill >= z.squad[0] && more >= 1;) {
      // To where fewest are left, a whole squad of them.
      const g = open.sort((a, b) => a.men / a.full - b.men / b.full)[0]!, k = Math.floor(Math.min(z.squad[0], g.full - g.men + 0.999, more)); if (k < 1 || g.men >= g.full) break;
      g.add(k); g.men += k; n.fill -= k; more -= k;
    }
    n.fill = Math.min(n.fill, z.squad[1] * 2);
  }
  weigh(n); if (n.spent && left > brokenAt(d) * 1.2) delete n.spent;
  // A storm lasts as long as it lasts; at night, with nobody on, it stands still like everything we have begun.
  if (n.stormUntil !== undefined) { if (w.online === 0) n.stormUntil += dt; else if (now >= n.stormUntil) stormOver(s, id, n); }
  if (n.captain === 'out' && !town && n.until !== null) { if (w.online === 0) n.until += dt; else if (now >= n.until && people === 0) { n.captain = 'hidden'; n.until = null; n.yard.men = Math.max(n.yard.men, Math.min(left, Math.ceil(n.yard.full / 2))); s.news.push({ t: 'rallied', node: id }); } }
  callOut(s, id, n);
}
function stormOver(s: Step, id: NodeId, n: NodeWar): void {
  if (n.captain === 'out') { n.stormUntil = s.now + 60_000; return; }
  delete n.stormUntil; if (n.before) { n.before.engines = 0; n.before.making = 0; }
  s.news.push({ t: 'stormOver', node: id });
}

/** A column for whoever is short of men: out of the nearest place deeper in the land that can spare them, for the main place out of the land ahead. One at a time, on the road, where it can be met; and not on a road that we hold. */
function fetch(s: Step, id: NodeId, n: NodeWar): void {
  const { w, plan, now } = s, kind = kindAt(plan, id), men = WAR.column.men[kind], land = landOf(id);
  if (now < n.sentAt || forceAt(w, id) > fullAt(plan, id) - men) return;
  if (w.convoys.some((c) => !c.ours && !c.hostile && c.via.at(-1) === id)) return;
  n.sentAt = now + WAR.column.again;
  const theirs_ = (o: NodeId): boolean => w.nodes[o].phase === 'enemy' && !isWon(w, landOf(o)), open = (way: number): boolean => !isCut(plan, w, way), spare = (o: NodeId): boolean => forceAt(w, o) >= fullAt(plan, o) * WAR.column.keeps && forceAt(w, o) >= men * 2;
  const seat = seatAt(s, id), deep = depthOf(plan, id), ahead = aheadOf(plan, land), from = (seat ? ahead.flatMap((l) => l.nodes) : landDef(plan, land).nodes).filter((o) => o.id !== id && theirs_(o.id) && spare(o.id) && (seat || depthOf(plan, o.id) > deep || (depthOf(plan, o.id) === deep && forceAt(w, o.id) > forceAt(w, id) * 1.5)));
  const best = from.map((o) => ({ id: o.id, way: route(plan, o.id, id, theirs_, open) })).filter((o) => o.way).sort((a, b) => a.way!.length - b.way!.length || forceAt(w, b.id) - forceAt(w, a.id))[0];
  if (best) { w.budget[best.id]! -= men; n.sentAt = now + WAR.column.each[kind]; send(s, { kind: 'warband', ours: false, from: best.id, via: best.way!, count: men, guard: 0, load: {}, hostile: false }); return; }
  // Behind the last land we know of there is more of their country, and no road of ours leads there: they simply come.
  if (seat && ahead.length === 0) { w.budget[id] = Math.min(fullAt(plan, id), forceAt(w, id) + men); n.sentAt = now + WAR.column.each[kind]; }
}

/** Theirs again, or still. `strong`: 0 to 1, how much of what stands there stands. */
export function backToThem(s: Step, id: NodeId, strong: number, force?: number): void {
  const { w, now, plan } = s, n = w.nodes[id], d = nodeOf(plan, id), full = campMen(d), within = yardMen(d);
  Object.assign(n, { phase: 'enemy', since: now, until: null, captain: 'hidden', contest: null, loading: null, garrison: 0, growth: 0, ownSince: now, calmSince: null, /* Those who have taken it back are still there; and nobody goes to sleep after a fight. */ ready: strong >= 1 ? 0 : strong > 0.6 ? 2 : (Math.max(1, n.ready) as NodeWar['ready']), readyAt: now, column: null, answer: null, fill: 0, sentAt: now } satisfies Partial<NodeWar>);
  // What lay in store for our soldiers now lies in theirs.
  delete n.armoury; delete n.siege; delete n.before; delete n.stormUntil; delete n.shares; delete n.spent;
  if (force !== undefined) w.budget[id] = Math.min(fullAt(plan, id), force);
  const out = Math.min(1, forceAt(w, id) / Math.max(1, placeSize(d).stands)) * strong;
  n.camps = d.camps.map(() => ({ full, men: Math.max(1, Math.round(full * out)), hitAt: now })); n.yard = { full: within, men: Math.round(within * out), hitAt: now };
  weigh(n);
}

// ── One of them has fallen ──────────────────────────────────────────────────────

const less = (w: War, id: NodeId, much: number): void => { w.budget[id] = Math.max(0, forceAt(w, id) - much); };
/** `camp`: its number; null: he stood within. */
export function manFell(s: Step, id: NodeId, camp: number | null, worth = 1): 'camp' | null {
  const { w, now, plan } = s, n = w.nodes[id]; if (n.phase !== 'enemy') return null;
  const c = camp === null ? n.yard : n.camps[camp], had = stillStand(plan, w, id) > 0; n.aboutAt = now; less(w, id, worth);
  if (had && stillStand(plan, w, id) === 0 && !n.spent) { n.spent = true; s.news.push({ t: 'broken', node: id }); }
  if (!c || c.men <= 0) { callOut(s, id, n); return null; }
  c.men = Math.max(0, c.men - worth); c.hitAt = now;
  // Before a town the last few of a camp do not wait for it: they run for the gate.
  if (camp !== null && n.siege && stillStand(plan, w, id) === 0 && c.men > 0 && c.full >= STREET.campLeast && c.men <= c.full * STREET.campBreaks) { runForTheGate(s, n, Math.ceil(c.men)); c.men = 0; }
  weigh(n); callOut(s, id, n);
  return camp !== null && c.men <= 0 ? 'camp' : null;
}
export { less, sayFell };
