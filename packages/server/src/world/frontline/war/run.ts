import { layAhead as layPiece, WAR, FRONT_PLAN, behindWall, STREET, advance, aheadOf, deed, homeOf, idsOf, layout, newWar, nodeOf, say, seenOf, whereIs, wireNode, gist, type BookLine, type Deed, type FrontPlan, type LandDef, type News, type NodeDef, type NodeId, type War } from '@frontier/shared/frontline';
import { isActive } from '../../../sim/activity.ts';
import { insideOf, playing } from '../playing.ts';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import { addLife } from '../../../sim/regions.ts';
import { setSafe } from '../../../sim/safe.ts';
import { rouse, type SpawnSlot, type Zone } from '../../../sim/zone.ts';
import type { FrontContext, FrontPart } from '../settle.ts';
import type { FrontChange } from '../types.ts';
import { aboutPosts } from '../outposts/fight.ts';
import { errandFell, soldierLost } from '../outposts/part.ts';
import { tendBanner } from './banner.ts';
import { fightIn, tendBells } from './bell.ts';
import { tendBarracks } from './barracks.ts';
import { askedOf, finishFrontWork, frontThingMeta, goOnWorking, useFrontThing, wakeAt } from './hands.ts';
import { squadsHome, tellSquad, tendSquads } from './horn.ts';
import { measure } from './measure.ts';
import { frontLife, frontSpawn, tendSite, type FrontSpawn } from './people.ts';
import { aboutPickets, picketFights, picketLife, tendPickets } from './pickets.ts';
import { atTheBanner, fightsOnTheRoad, rollOn, tendRoad, tendStragglers } from './road.ts';
import { runSoldiers } from './soldiers.ts';
import { tendSiegeCamps, tendYards } from './before.ts';
import { ON_NEWS, lendHand, note, selfOf, setWar, warIn, type FrontWar, type Site } from './state.ts';
import { changeOf, warFrom } from './save.ts';
import { tendEngines, tendFlight, tendPitch, tendPush, tendStreetPeople, tendComers } from './streets.ts';
import { tendWard } from './ward.ts';
import { caught, tendWrecks, turnedBack, wreck } from './wreck.ts';
import { picketManFell } from './pickets.ts';
import { sayNews, tellAll, tellNews, tellShare } from './tell.ts';

/**
 * The war as a part of the second world (settle.ts). Once a second the rules let time pass (shared/src/frontline/rules.ts) and are told what
 * people and soldiers have really done; what comes out of it becomes walls, people, waves and wagons for whoever is near enough to see them.
 */
const STEP_MS = 1000, SAVE_MS = 5000;

export function beginWar(zone: Zone, o: { plan: FrontPlan; war?: War | null; tell: FrontWar['tell']; save?: FrontWar['save']; book?: readonly BookLine[] }): FrontWar {
  const war = o.war ?? newWar(o.plan, 0, zone.tick + 1), sites = new Map<NodeId, Site>();
  for (const id of idsOf(o.plan)) { const wire = wireNode(o.plan, war, id); sites.set(id, { id, wire, gist: gist(wire), layout: null, built: '', roster: [], quarters: [], streets: [], life: '' }); }
  const f: FrontWar = { zone, plan: o.plan, war, tell: o.tell, save: o.save ?? null, fast: 1, lastAt: zone.now, stepAt: 0, saveAt: zone.now + SAVE_MS, sendAt: 0, sweepAt: 0, sites, foes: new Map(), soldiers: new Map(), carts: new Map(), stragglers: new Set(), squads: new Map(), gates: new Map(), wrecks: new Map(), farAt: new Map(), hornAt: new Map(), busy: new Map(), toldConvoys: '[]', toldLands: '', toldPickets: new Map(), hands: new Map(), book: [...(o.book ?? [])], history: [], bound: new Set(), also: [], ahead: [], aheadAt: zone.now };
  setWar(zone, f);
  const home = homeOf(o.plan);
  setSafe(zone, null, { node: null, x: home.x, z: home.z, r: home.r * 0.8, town: true });
  addLife(zone, frontLife(f)); addLife(zone, picketLife(f));
  return f;
}

/** Something somebody has done: the rules say what follows. */
export function act(f: FrontWar, d: Deed): News[] {
  const r = deed(f.plan, f.war, d);
  take(f, r.war, r.news);
  return r.news;
}
/** How it stands in the book. A place that is ours now is `front`, as ever; one that is only back in the war is `again`, and one that was ours and has held is `kept`. */
const kindOf = (n: News): string => (n.t === 'front' && !n.fresh ? 'again' : n.t === 'held' && n.why === 'keeping' ? 'kept' : n.t);
function take(f: FrontWar, war: War, news: readonly News[]): void {
  const was = f.war;
  f.war = war;
  if (!news.length) return;
  for (const n of news) if (n.t === 'wagonLost') { const c = was.convoys.find((o) => o.id === n.convoy); if (c) wreck(f, c); } else if (n.t === 'turned') { const c = was.convoys.find((o) => o.id === n.convoy); if (c) turnedBack(f, c); }
  sayNews(f, news, was);
  for (const hear of ON_NEWS) hear(f, news);
  if (news.some((n) => n.t === 'land')) layAhead(f, false);
  for (const n of news) { reward(f, n); const line = say(f.plan, n); if (line && line.loud !== 'near') note(f, { node: 'node' in n ? n.node : null, kind: kindOf(n), text: line.text }); }
  f.saveAt = Math.min(f.saveAt, f.zone.now + 500);
}

/** Every tick. */
export function runWarOfTheShore(zone: Zone): void {
  const f = warIn(zone);
  if (!f) return;
  const dt = Math.max(0, zone.now - f.lastAt);
  f.lastAt = zone.now;
  rollOn(f, dt); tendSquads(f); goOnWorking(f);
  runSoldiers(f, (s) => { if (s.picket !== undefined || s.job !== undefined || s.outpost !== undefined || s.band !== undefined) return; if (s.convoy !== null) act(f, { t: 'guard', convoy: s.convoy }); else if (s.node !== null && f.war.nodes[s.node].contest?.why === 'keeping') act(f, { t: 'soldier', node: s.node }); }, (s, id) => soldierLost(f, s, id));
  if (zone.now >= f.stepAt) {
    const ms = f.stepAt === 0 ? STEP_MS : Math.min(5000, zone.now - f.stepAt + STEP_MS);
    f.stepAt = zone.now + STEP_MS;
    step(f, ms * f.fast);
  }
  tendBells(f, dt);
  for (const s of f.sites.values()) { if (f.war.nodes[s.id].siege) tendStreetPeople(f, s); tendComers(f, s); }
  let laid = false;
  for (const s of f.sites.values()) if (inReach(f, s)) laid = tendSite(f, s, !laid) || laid;
  if (!laid && f.ahead.length && zone.now >= f.aheadAt) { /* Piece by piece, one with every step of the world. */ if (layPiece(nodeOf(f.plan, f.ahead[0]!))) { f.aheadAt = zone.now + AHEAD_MS; layOne(f, f.ahead.shift()!); } }
}
/** At the end of the step. */
function writeDown(f: FrontWar): void { f.saveAt = f.zone.now + SAVE_MS; f.save?.(f.war); f.bound.clear(); }
export const bookOfTheWar: FrontPart = { id: 'book', run(zone) { const f = warIn(zone); if (f && zone.now >= f.saveAt) writeDown(f); }, leave(zone) { const f = warIn(zone); if (f) writeDown(f); } };
/** What stands at a node is nobody's business while nobody is near it: with many lands on one map most of them lie far away. A little more than from where one is laid out (people.ts), so that nothing is late. */
const REACH_M = 330;
/** How far a place reaches from its middle: its edge, or the farthest of the camps before it, which may lie further out. */
const reaches = new WeakMap<NodeDef, number>();
const reachOf = (d: NodeDef): number => { let r = reaches.get(d); if (r === undefined) reaches.set(d, r = Math.max(d.r, ...d.camps.map((c) => Math.hypot(c.x - d.x, c.z - d.z) + c.r + 25))); return r; };
function inReach(f: FrontWar, s: Site): boolean { const d = nodeOf(f.plan, s.id); for (const p of f.zone.players.values()) if (Math.hypot(p.move.x - d.x, p.move.z - d.z) < reachOf(d) + REACH_M) return true; return false; }
/** Whoever is within this much of a node's edge counts as being there: in our siege camp as well. */
const THERE_M = WAR.siege.outM * 2, /** And within this of a camp before it as being in it, as behind its wall: whoever keeps the roads round a town does not storm it. */ IN_M = 16, /** And within this of a wagon as walking with it. */ WITH_M = 32;
/** What nobody asks for any more. A server runs for weeks. */
const SWEEP_MS = 60_000;
function sweep(f: FrontWar): void {
  const { zone } = f, { now } = zone;
  for (const [key, who] of f.hands) { for (const [id, at] of who) if (now - at > LATELY_MS) who.delete(id); if (who.size === 0) f.hands.delete(key); }
  for (const id of f.farAt.keys()) if (!zone.players.has(id)) f.farAt.delete(id);
  for (const [who, until] of f.hornAt) if (until <= now) f.hornAt.delete(who);
}
function step(f: FrontWar, ms: number): void {
  const { zone, plan } = f, near: Partial<Record<NodeId, number>> = {}, inside: Partial<Record<NodeId, number>> = {}, acted: Partial<Record<NodeId, { foes: number; friends: number }>> = {};
  let online = 0;
  for (const q of playing(zone)) { online++; if (q.zone !== zone) continue; const { p } = q; for (const d of plan.nodes) if (Math.hypot(p.move.x - d.x, p.move.z - d.z) < Math.max(d.r + THERE_M, reachOf(d))) { near[d.id] = (near[d.id] ?? 0) + 1; if (p.state !== 'dead' && (behindWall(d, p.move) || d.camps.some((c) => Math.hypot(p.move.x - c.x, p.move.z - c.z) < c.r + IN_M))) inside[d.id] = (inside[d.id] ?? 0) + 1; } }
  for (const id of idsOf(plan)) { const a = tendBanner(f, id); if (a) acted[id] = a; }
  for (const id of atTheBanner(f)) act(f, { t: 'there', convoy: id });
  for (const q of f.sites.values()) if (fightIn(f, q)) act(f, { t: 'bell', node: q.id });
  const { wagons, held } = fightsOnTheRoad(f), posts = aboutPosts(f), r = advance(plan, f.war, { now: f.war.now + ms, online, near, inside, acted, wagons, held, round: aboutPickets(f), pickets: picketFights(f), ...(posts ? { posts } : {}) });
  take(f, r.war, r.news);
  for (const s of f.sites.values()) if (s.layout || f.gates.has(s.id)) tendWard(f, s);
  // Whoever is out for something stays awake: after a chase he would lie down where he stands, and a wagon he has stopped would stand there for good.
  for (const id of f.foes.keys()) { const e = zone.enemies.get(id); if (e && e.awakeUntil !== Infinity) { rouse(zone, e); e.awakeUntil = Infinity; } }
  tendFlight(f); for (const s of f.sites.values()) if (f.war.nodes[s.id].siege) { tendPitch(f, s); tendEngines(f, s); tendPush(f, s); }
  tendRoad(f); tendStragglers(f); tendWrecks(f); measure(f); tendYards(f); tendPickets(f); tendSiegeCamps(f); tendBarracks(f, Math.min(ms, 2000));
  for (const c of f.war.convoys) if (c.ours && f.carts.has(c.id)) { const at = whereIs(plan, c); lendHand(f, `convoy:${c.id}`, [...zone.players.values()].filter((p) => p.state !== 'dead' && isActive(zone, p) && Math.hypot(p.move.x - at.x, p.move.z - at.z) < WITH_M)); }
  if (zone.now >= f.sweepAt) { f.sweepAt = zone.now + SWEEP_MS; sweep(f); }
  tellNews(f);
}

/** Each of them sees what he has done for a place since we came to it (tell.ts): so also he who will never take it alone sees that it counts. */
export function share(f: FrontWar, node: NodeId, who: readonly PlayerEntity[], goods = 0): void { if (f.war.nodes[node].phase === 'front' || f.war.nodes[node].phase === 'pacified') return; for (const p of who) { act(f, { t: 'share', node, who: selfOf(p), ...(goods ? { goods } : { men: 1 }) }); tellShare(f, p, node); } }

/** Asked before one of a camp counts as fallen: true, he will be back in a moment (halls/mend.ts). */
export const STAYS_UP: ((f: FrontWar, e: EnemyEntity, slot: SpawnSlot | null, spawn: FrontSpawn) => boolean)[] = [];
/** A man of a camp has fallen for good. */
export function manFell(f: FrontWar, s: FrontSpawn): void { if (s.camp_ === 'captain') return; const list = f.sites.get(s.front)!.roster[s.camp_]; if (list) list[s.man] = false; act(f, { t: 'camp', node: s.front, camp: s.camp_ }); }
/** One of theirs has fallen. What it means depends on what he was there for. */
export function foeFell(zone: Zone, e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]): void {
  const f = warIn(zone);
  if (!f) return;
  const errand = f.foes.get(e.id), s = frontSpawn(slot?.spawn);
  if (errand) {
    f.foes.delete(e.id);
    if (errand.t === 'banner') { lendHand(f, errand.node, earners); act(f, { t: 'foe', node: errand.node }); }
    else if (errand.t === 'picket') { lendHand(f, `picket:${errand.picket}`, earners); act(f, { t: 'picket', picket: errand.picket }); }
    else if (errand.t === 'push') { lendHand(f, errand.node, earners); act(f, { t: 'push', node: errand.node }); }
    else if (errand.t === 'flee') { lendHand(f, errand.node, earners); if (errand.stage !== null) act(f, { t: 'street', node: errand.node, stage: errand.stage, runs: true }); }
    else if (errand.t === 'gate') lendHand(f, errand.node, earners);
    else if (errand.t === 'helper') { lendHand(f, errand.node, earners); act(f, { t: 'less', node: errand.node, men: 1 }); }
    else if (errand.t === 'outpost' || errand.t === 'band') errandFell(f, errand, e, earners);
    else if (errand.t === 'loot') caught(f, errand, earners);
    else if (errand.t === 'raid') { lendHand(f, `convoy:${errand.convoy}`, earners); act(f, { t: 'raider', convoy: errand.convoy }); }
    else { lendHand(f, `convoy:${errand.convoy}`, earners); act(f, { t: 'marcher', convoy: errand.convoy }); }
    return;
  }
  if (!s || e.summoner !== null) return;
  if (s.picket !== undefined) { lendHand(f, `picket:${s.picket}`, earners); picketManFell(f, s); act(f, { t: 'picket', picket: s.picket }); return; }
  lendHand(f, s.front, earners); share(f, s.front, earners);
  // Wolves are nobody's soldiers.
  if (f.war.nodes[s.front].phase === 'pacified') return;
  if (s.stage !== undefined) { const list = f.sites.get(s.front)!.streets[s.stage]; if (list) list[s.man] = false; act(f, { t: 'street', node: s.front, stage: s.stage, ...(s.officer ? { officer: true as const } : {}) }); return; }
  if (s.quarter !== undefined) { const list = f.sites.get(s.front)!.quarters[s.quarter]; if (list) list[s.man] = false; act(f, { t: 'quarter', node: s.front, quarter: s.quarter, ...(s.officer ? { officer: true as const } : {}) }); if (s.officer) act(f, { t: 'bell', node: s.front }); return; }
  const town = f.war.nodes[s.front].siege !== undefined;
  if (s.captain || (town && STREET.say.some((k) => k === s.key))) act(f, { t: 'captain', node: s.front, ...(town ? { who: s.key } : {}) });
  else if (s.camp_ === 'captain') act(f, { t: 'bell', node: s.front });
  else if (STAYS_UP.some((ask) => ask(f, e, slot, s))) return;
  else manFell(f, s);
}

/** Everybody who has done something for it lately hears of what has come of it. What it is good for hangs on this (gear/doing.ts, tales/part.ts). */
export type FrontDeed = 'camp' | 'captain' | 'held' | 'escort' | 'front' | 'beaten' | /** Soldiers of theirs stopped on their way to that place. */ 'stopped' | /** A hand lent there: with the loading, the building, goods or gear brought, a soldier got on his feet. */ 'load' | 'build' | 'give' | 'spare' | 'help' | /** A picket of theirs has fallen (`node` is its id); a place of ours has held; the ward in a gate is spoken down; their line before that place is broken (line/part.ts). */ 'picket' | 'defended' | 'ward' | 'breach';
/** `node`: which place, or which picket. */
export const ON_DEED: ((zone: Zone, p: PlayerEntity, deed: FrontDeed, node: string | null) => void)[] = [];
const LATELY_MS = 12 * 60_000;
function reward(f: FrontWar, n: News): void {
  const give = (key: string, what: FrontDeed, node: string | null): void => {
    for (const [id, at] of f.hands.get(key) ?? []) { const here = f.zone.players.get(id), q = here ? { zone: f.zone, p: here } : insideOf(f.zone, id); if (!q || f.zone.now - at > LATELY_MS) continue; for (const tell of ON_DEED) tell(f.zone, q.p, what, node); }
  };
  switch (n.t) {
    case 'campFell': return give(n.node, 'camp', n.node);
    case 'captainDead': return give(n.node, 'captain', n.node);
    case 'held': give(n.node, 'held', n.node); if (n.why === 'keeping') give(n.node, 'defended', n.node); return;
    case 'picket': if (n.by === 'none') { give(`picket:${n.picket}`, 'picket', n.picket); f.hands.delete(`picket:${n.picket}`); } return;
    case 'quarter': return give(n.node, 'camp', n.node);
    case 'wardDown': return give(n.node, 'ward', n.node);
    case 'saved': return give(`convoy:${n.convoy}`, 'beaten', null);
    // Whoever has walked beside it to the end.
    case 'arrived': case 'supplied': give(`convoy:${n.convoy}`, 'escort', n.node); f.hands.delete(`convoy:${n.convoy}`); return;
    case 'beaten': return give(`convoy:${n.convoy}`, 'beaten', null);
    case 'stopped': return give(`convoy:${n.convoy}`, 'stopped', n.to);
    case 'front': if (n.fresh) { give(n.node, 'front', n.node); f.hands.delete(n.node); } return;
    default: return;
  }
}

/** Laying a node out for the first time takes a tenth of a second and more; what follows is remembered. So the server does it before anybody is there: when it starts, for the lands with a front and those behind their gates, half a second more or less, rather than five steps of a tenth of a second each when everybody has just come back. For a land that comes nearer later, one place after the other while it runs. */
const AHEAD_MS = 4000;
const layOne = (f: FrontWar, id: NodeId): void => { const { state, more } = seenOf(f.sites.get(id)!.wire); layout(nodeOf(f.plan, id), state, more); };
function layAhead(f: FrontWar, now: boolean): void {
  const at = f.plan.lands.filter((l) => f.war.lands[l.id]!.mode === 'war'), next = at.flatMap((l) => aheadOf(f.plan, l.id)).filter((l) => !at.includes(l)), ids = (l: readonly LandDef[]): NodeId[] => l.flatMap((q) => q.nodes.map((n) => n.id));
  if (now) for (const id of ids([...at, ...next])) layOne(f, id);
  f.ahead = now ? [] : ids([...at, ...next]);
}

export const warOfTheShore: FrontPart = {
  id: 'war',
  settle(zone, o: FrontContext) {
    const saved = o.snapshot?.front, war = saved ? warFrom(FRONT_PLAN, saved) : null;
    let was = war;
    const f = beginWar(zone, { plan: FRONT_PLAN, war, tell: o.tell, book: saved?.book ?? [], save: o.store?.saveFront ? (w) => { const change: FrontChange = Object.assign(changeOf(w, was, f.history.splice(0)), ...f.also.map((q) => q())); o.store!.saveFront!(change, [...f.bound]); was = w; } : null });
    layAhead(f, true);
  },
  run: runWarOfTheShore,
  arrived(zone, p) { const f = warIn(zone); if (f) { tellAll(f, p); const s = f.squads.get(p.id) ?? null; if (s) s.told = ''; tellSquad(f, p, s); } },
  leave(zone) { const f = warIn(zone); if (f) squadsHome(f); },
  use: useFrontThing, finish: finishFrontWork, meta: frontThingMeta, ask: askedOf, fell: foeFell, wake: wakeAt,
};
