import { benchSpot, forgeSpot } from '../gear/bench.ts';
import { hallById } from '../halls/list.ts';
import { isPosted } from './work.ts';
import { FRONT_PLAN } from '../plan.ts';
import { linksOf, whereIs } from '../paths.ts';
import type { NodeDef, NodeId } from '../types.ts';
import type { TaleDef, TaleGoal } from '../../realm/tale.ts';
import { enderOf, goalCountOf } from '../../realm/tale.ts';
import type { ClassId } from '../../data/types.ts';
import { layout, mainGate, ringAt } from '../layouts/index.ts';
import { nextPlot } from '../lend.ts';
import { seenOf } from '../wire.ts';
import type { FrontTerms, WarGoal } from './terms.ts';
import { borderOf } from '../line/index.ts';
import { FRONT_ON } from '../outposts/switch.ts';
import { quartersOf } from '../places/quarters.ts';
import { campNeeds } from '../war/before.ts';
import { siegeHands, siegeSpot } from '../war/yards.ts';
import { homeOfPerson, isThere, lookout, placeId, watcherAt } from './people.ts';
import { FRONT_PLACES } from './places.ts';
import { jobPart } from '../jobs/lay.ts';
import { counterId, jobId } from '../haunts/theirs.ts';
import { COUNTER } from './outlaws.ts';
import { COUNTERS } from './shore/nodes.ts';
import { hasYard, isGone, isHeld, lineBefore, picketsBy, soldiersFor, standOf, type FrontNow } from './view.ts';

/** What the war has to do with quests: when one is told, what the land itself has already done of it, and when it is over. Pure: it is told how things stand. */
type Is = (id: string) => boolean;
type War = TaleGoal & WarGoal;
/** The Vhar, and not our own thieves. */
const isTheirs = (id: string): boolean => id.startsWith('front:') && !id.startsWith('front:outlaw_');
const NODES = FRONT_PLAN.nodes, IDS: readonly NodeId[] = NODES.map((n) => n.id), nodeDef = (id: NodeId): NodeDef => NODES.find((n) => n.id === id)!;

const stands = (t: TaleDef, v: FrontNow): boolean => t.front!.open.includes(standOf(v.nodes[t.front!.node]));
/** It could be told right now, as far as the war goes: the node stands as it should, and whoever has it is there. */
export function isOpen(t: TaleDef, v: FrontNow): boolean {
  return stands(t, v) && isThere(t.giver, v) && !(t.front!.yard && !hasYard(v, t.front!.node)) && hasItsTime(t.front!, v) && t.goals.every((g) => hasSense(g, v)) && !beyond(t, v) && (t.front!.board === undefined || isPosted(t, v, (o) => stands(o, v)));
}
/** The building it is about stands, and the war has come as far as it says and no further. */
const hasItsTime = (f: FrontTerms, v: FrontNow): boolean => (!f.stands || (v.nodes[f.node].plots[f.stands] ?? 0) >= 1) && (!f.ours || f.ours.filter((id) => isHeld(v, id)).length >= (f.least ?? 1)) && !(f.theirs?.some((id) => isHeld(v, id)) ?? false);
/** Whoever one is to see on the way is there, and what one is to lend a hand with is not finished. */
function hasSense(g: TaleGoal, v: FrontNow): boolean {
  if (g.t === 'talk') return g.who === undefined || isThere(g.who, v);
  if (g.t !== 'war') return true;
  switch (g.act) {
    case 'build': return shownBy(g, v) === 0;
    case 'picket': return isUntold(v) || picketsBy(v, g.node!).length > 0;
    // Their line stands before it, and nobody has broken it just now.
    case 'breach': { const l = lineBefore(v, g.node!); return l.length > 0 && !l.some((o) => o.open); }
    // Our camp is marked out, or somebody could get there to do it.
    case 'bring': { const { siege } = v.nodes[g.node!]; const l = lineBefore(v, g.node!); return siege ? siege.built < 1 : campNeeds(FRONT_PLAN, g.node!) > 0 && (l.length === 0 || l.some((o) => o.open)); }
    default: return true;
  }
}
/** The page has not heard yet how the front stands. */
const isUntold = (v: FrontNow): boolean => FRONT_ON && v.posts === null;
/** Its turn has come. What came before it is behind him, or the war has gone on without it: nobody is asked to break a camp in the middle of our tents. */
export function isTold(t: TaleDef, v: FrontNow, find: (id: string) => TaleDef | undefined, done: Is, has: Is): boolean {
  const behind = (id: string): boolean => { const a = find(id); return !a || done(id) || (!has(id) && (!isOpen(a, v) || /* He has gone on without it. */ (a.front!.not?.some((o) => done(o) || has(o)) ?? false)) && a.after.every(behind)); };
  return isOpen(t, v) && !(t.front!.not?.some((id) => done(id) || has(id)) ?? false) && t.after.every(behind);
}

/** How much of this goal is done because the land is as it is, by whoever's hand. */
export function shownBy(g: War, v: FrontNow): number {
  const all = goalCountOf(g), n = g.node ? v.nodes[g.node] : null;
  if (!n || g.fresh) return 0;
  const s = standOf(n);
  switch (g.act) {
    case 'camp': return s === 'theirs' ? Math.min(all, n.camps.filter((m) => m <= 0).length) : all;
    case 'captain': return s === 'theirs' ? 0 : all;
    case 'held': return n.phase === 'enemy' || (n.phase === 'contested' && !n.keeping) ? 0 : all;
    case 'load': return s === 'front' || s === 'peace' || (n.load !== undefined && n.load.convoy !== null) ? all : 0;
    case 'walk': case 'ours': return s === 'front' || s === 'peace' ? all : 0;
    case 'plot': return g.plot && (n.plots[g.plot] ?? 0) >= 1 ? all : 0;
    case 'picket': return isUntold(v) || picketsBy(v, n.id).length ? 0 : all;
    case 'breach': return s !== 'theirs' || lineBefore(v, n.id).some((o) => o.open) ? all : 0;
    case 'bring': return s !== 'theirs' || (n.siege?.built ?? 0) >= 1 ? all : 0;
    // Everything there has been built, by whoever's hands.
    case 'build': return isHeld(v, n.id) && nextPlot(n.plots) === null ? all : 0;
    default: return 0;
  }
}
/** What whoever has it says when he tells it: something else if somebody has been quicker, and something else again if there is nothing left of it to do. */
export const saidOfIt = (t: TaleDef, v: FrontNow): string => { const g = t.goals[0]; if (t.front?.over && t.goals.every((o) => o.t === 'war' && shownBy(o, v) >= goalCountOf(o))) return t.front.over; return t.front?.late && g?.t === 'war' && shownBy(g, v) >= goalCountOf(g) ? t.front.late : t.text; };
/** It is taken from him, and paid: the war has gone where it can no longer be done, or nobody is left to hear of it. */
export function isOver(t: TaleDef, ready: boolean, v: FrontNow, c: ClassId): boolean {
  const f = t.front;
  if (!f) return false;
  // Whoever is still sitting on the wagon has not gone: he will get down in a moment.
  if (ready) { const who = enderOf(t, c), home = homeOfPerson(who); return !isThere(who, v) && !(home && standOf(v.nodes[home]) === 'taken'); }
  if (f.keep !== undefined && !f.keep.includes(standOf(v.nodes[f.node]))) return true;
  return beyond(t, v);
}
/** It wants somebody of theirs who is no longer there, because our line has come to where he lived (haunts/theirs.ts). */
export const lostGround = (t: TaleDef, v: FrontNow): boolean => Boolean(v.gone?.length) && t.goals.some((g) => {
  if (g.t === 'kill' && g.enemies[0] === COUNTER) return COUNTERS.filter((_, i) => !isGone(v, counterId(i))).length < 2;
  if (g.t === 'war' && g.act === 'job' && isGone(v, jobId(g.job!))) return true; const at = 'area' in g ? g.area : undefined; return at !== undefined && v.gone!.some((id) => at.endsWith(`_${id}`));
});
const OF_THEM: ReadonlySet<string | undefined> = new Set(['vhar', 'fought', 'hound', 'singer', 'mailed']);
/** It is about them, and nobody of theirs is left in any land, or on any road. */
function beyond(t: TaleDef, v: FrontNow): boolean {
  const gone = !IDS.some((id) => !isHeld(v, id)), beaten = !v.convoys.some((o) => o.hostile || o.beset);
  return lostGround(t, v) || t.goals.some((g) => (g.t === 'war' && (g.act === 'trouble' ? !v.trouble.some((o) => o.place === g.wild) : g.act === 'raid' ? beaten : g.act === 'stop' && !soldiersFor(v, g.node!))) || (gone && ((g.t === 'war' && g.act === 'did' && OF_THEM.has(g.what)) || (g.t === 'kill' && g.enemies.every(isTheirs)) || (g.t === 'collect' && g.from.every(isTheirs)))));
}

/** Where the road goes through the line before a place: the way in that is open, or else the nearest to its lookout. */
function gapTo(v: FrontNow, id: NodeId): { x: number; z: number } {
  const l = lineBefore(v, id), from = (l.find((o) => o.open) ?? l[0])?.from, s = from && (borderOf(FRONT_PLAN, `${from}|${id}`) ?? borderOf(FRONT_PLAN, `${id}|${from}`))?.stretches.filter((q) => q.gate >= 0).sort((a, b) => Number(b.road) - Number(a.road))[0];
  return s ? s.points[s.gate]! : lookout(id);
}
/** The stores of a node of ours as they stand there now: that is where things are handed in. F loads there and at the wagons themselves. */
function thingOf(d: NodeDef, v: FrontNow, kind: 'stores' | 'wagon'): { x: number; z: number } | undefined { const { state, more } = seenOf(v.nodes[d.id]); return layout(d, state, more).things.find((q) => q.kind === kind); }
const storesOf = (d: NodeDef, v: FrontNow): { x: number; z: number } => thingOf(d, v, 'stores') ?? d.yard;
/** Where one has to go for it, as things stand. Null: there is no such place just now. */
export function placeOfWar(g: War, v: FrontNow, from: { x: number; z: number }, /** He has been told by whoever watches this place for us what is to be done there. */ asked?: (id: NodeId) => boolean): { x: number; z: number; r: number } | null {
  const at = (p: { x: number; z: number }, r: number): { x: number; z: number; r: number } => ({ x: Math.round(p.x), z: Math.round(p.z), r }), far = (p: { x: number; z: number }): number => Math.hypot(p.x - from.x, p.z - from.z);
  const nearest = <T extends { x: number; z: number }>(l: readonly T[]): T | undefined => l.reduce<T | undefined>((a, b) => (a && far(a) <= far(b) ? a : b), undefined);
  /** The nearest camp of theirs that still stands. */
  const theirs = (): { x: number; z: number; r: number } | null => { const near = nearest(NODES.flatMap((o) => (isHeld(v, o.id) ? [] : o.camps.filter((_, i) => v.nodes[o.id].camps[i]! > 0)))); return near ? at(near, 40) : null; };
  const id = g.node, d = id ? nodeDef(id) : null, n = id ? v.nodes[id] : null;
  switch (g.act) {
    case 'camp': { const up = d!.camps.filter((_, i) => n!.camps[i]! > 0); const c = (up.length ? up : d!.camps).reduce((a, b) => (far(b) < far(a) ? b : a)); return at(c, 26); }
    case 'captain': {
      // In a town: to the gate while a ward hangs in it, then to the stage that is fought over.
      if (n!.street && n!.cap !== 'out' && !n!.camps.some((m) => m > 0)) { if (n!.inside === 'ward') { const r = ringAt(d!), g = r.gates[mainGate(d!, r.gates)]; if (g) return at(g, 16); } if (n!.inside === 'streets') { const { state, more } = seenOf(n!), o = layout(d!, state, more).stages[Math.min(2, n!.street.won)]; if (o) return at(o, 15); } }
      // Nobody comes out before our siege camp stands, and its rams: that is what there is to do first.
      if (n!.inside === 'camp') return placeOfWar({ ...g, act: 'bring' }, v, from);
      if (n!.inside === 'rams' && n!.siege) { const y = nodeDef(n!.siege.from).plots.find((p) => p.kind === 'workshop'); if (y) return at(forgeSpot(y), 5); }
      // In any other place: quarter by quarter, the nearest that still stands.
      if (n!.cap !== 'out' && !n!.camps.some((m) => m > 0)) { const q = nearest(quartersOf(d!).filter((_, i) => (n!.quarters?.[i] ?? 0) > 0)); if (q) return at(q, 18); }
      return n!.cap === 'out' || !n!.camps.some((m) => m > 0) ? at(d!.captain, 14) : placeOfWar({ ...g, act: 'camp' }, v, from);
    }
    case 'held': return standOf(n!) === 'theirs' ? placeOfWar({ ...g, act: 'captain' }, v, from) : at(d!.banner, 6);
    case 'load': { const yard = n?.load?.from ?? null; return yard ? at(thingOf(nodeDef(yard), v, 'wagon') ?? storesOf(nodeDef(yard), v), 4) : standOf(n!) === 'theirs' ? placeOfWar({ ...g, act: 'captain' }, v, from) : at(d!.banner, 8); }
    case 'walk': {
      const mine = v.convoys.filter((c) => c.ours && (!id || c.via.at(-1) === id));
      if (mine.length) { const near = mine.map((c) => whereIs(FRONT_PLAN, c)).reduce((a, b) => (far(b) < far(a) ? b : a)); return { x: Math.round(near.x / 4) * 4, z: Math.round(near.z / 4) * 4, r: 12 }; }
      if (id) return n!.load ? at(n!.load.convoy === null ? nodeDef(n!.load.from).yard : d!.yard, 12) : placeOfWar({ ...g, act: 'held' }, v, from);
      const yards = IDS.filter((o) => isHeld(v, o)).map((o) => nodeDef(o).yard); return at(yards.reduce((a, b) => (far(b) < far(a) ? b : a)), 14);
    }
    case 'raid': { const theirs = v.convoys.filter((c) => c.hostile || c.beset); if (!theirs.length) return null; const p = theirs.map((c) => whereIs(FRONT_PLAN, c)).reduce((a, b) => (far(b) < far(a) ? b : a)); return { x: Math.round(p.x / 4) * 4, z: Math.round(p.z / 4) * 4, r: 14 }; }
    case 'stop': { const c = soldiersFor(v, id!); if (!c) return null; const p = whereIs(FRONT_PLAN, c); return { x: Math.round(p.x / 4) * 4, z: Math.round(p.z / 4) * 4, r: 14 }; }
    case 'watch': return at(g.at!, 7);
    // Which cage is still shut, how far the walker has come, whose turn it is in a trail: that the server knows (server world/frontline/jobs). This is where it begins.
    case 'job': { const p = FRONT_PLACES.find((q) => q.id === placeId(id!, jobPart(g.job!))); return p ? at(p, Math.min(p.r, 20)) : null; }
    case 'picket': { const p = nearest(picketsBy(v, id!)); return p ? at(p, 26) : null; }
    case 'breach': return at(gapTo(v, id!), 24);
    case 'bring': { const from = n!.siege?.from ?? lineBefore(v, id!).find((o) => o.open && o.road)?.from ?? lineBefore(v, id!).find((o) => o.road)?.from ?? linksOf(FRONT_PLAN, id!).find((o) => isHeld(v, o.to))?.to, q = from && siegeSpot(FRONT_PLAN, id!, from); return q ? at(siegeHands(q), 5) : at(gapTo(v, id!), 24); }
    case 'defend': return at(d!.banner, 14);
    case 'spare': return at(d!.plots.find((p) => p.kind === 'barracks') ?? d!, 7);
    case 'plot': case 'build': return at(d!.plots.find((p) => p.kind === (g.plot ?? nextPlot(n!.plots))) ?? d!, 9);
    case 'give': return at(storesOf(d!, v), 6);
    // As long as it is theirs, whoever watches it for us knows how one begins. Whoever has been told goes on to camps, captain, banner and wagons: back at the lookout nobody has anything more to say.
    case 'ours': {
      const s = standOf(n!); if (d!.ring === 0 || s === 'front' || s === 'peace') return at(d!.yard, 14);
      return s === 'theirs' && !asked?.(id!) ? at(watcherAt(v, id!), 6) : placeOfWar({ ...g, act: s === 'theirs' ? 'held' : 'walk' }, v, from);
    }
    // Where there is somebody to be fought: that is what one blows it for. Without anybody left, at the nearest banner of ours.
    case 'horn': return theirs() ?? at(nearest(NODES.filter((o) => isHeld(v, o.id)).map((o) => o.banner))!, 20);
    // Whoever is after some of theirs finds them where they camp. Where beasts are the server knows (server world/frontline/tales); a night outside is anywhere.
    case 'did': return g.what === 'horn' ? placeOfWar({ ...g, act: 'horn' }, v, from) : OF_THEM.has(g.what) ? theirs() : null;
    case 'cache': { const w = FRONT_PLAN.wilds.find((o) => o.id === g.wild); return w ? at(w, w.r) : null; }
    // Whoever commands somewhere keeps one, and he comes out when his camps are gone: to them first. When nobody of theirs is left, there are the caches.
    case 'rare': {
      const boss = NODES.filter((o) => o.lord && !isHeld(v, o.id) && v.nodes[o.id].cap !== 'dead').reduce<NodeDef | undefined>((a, b) => (a && far(a.captain) <= far(b.captain) ? a : b), undefined); if (boss) return placeOfWar({ ...g, node: boss.id, act: 'captain' }, v, from);
      const chest = nearest(FRONT_PLAN.wilds.filter((o) => o.kind === 'cache')); return chest ? at(chest, 16) : null;
    }
    case 'trouble': { const w = FRONT_PLAN.wilds.find((o) => o.id === g.wild); return w && v.trouble.some((o) => o.place === w.id) ? at(w, w.r) : null; }
    // Its door. Once it has been gone through, whatever is behind it knows the way.
    case 'hall': { const h = hallById(g.hall!); return h ? at(h.at, 5) : null; }
    case 'mark': case 'made': case 'wear': {
      if (d && g.plot) return at(forgeSpot(d.plots.find((p) => p.kind === g.plot)!), 3);
      const all = [...NODES.flatMap((n) => (isHeld(v, n.id) ? benchSpot(n) ?? [] : [])), ...IDS.filter((o) => isHeld(v, o) && (v.nodes[o].plots.workshop ?? 0) >= 1).map((o) => forgeSpot(nodeDef(o).plots.find((p) => p.kind === 'workshop')!))]; return at(all.reduce((a, b) => (far(b) < far(a) ? b : a)), 3); }
  }
}
