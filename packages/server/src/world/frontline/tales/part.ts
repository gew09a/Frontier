import { CELL_M, INVENTORY_SIZE, PEOPLE, TALES, contSlope, enderOf, goalCountOf, resolveCollisions, taleGifts, wildGround } from '@frontier/shared';
import { NEAR_ON, CAMP_FOLK, COUNTER, FRONT_MATERIALS, FRONT_PEOPLE, FRONT_PLAN, OLD_ONES, RARES, forgeSpot, frontNow, isOver, isThere, kindsDid, type Did, nodeOf, shownBy, spotOf, tellFront, tellLines, tellPickets, whyNoCamp, wireConvoys, wireLines, wirePickets, picketsBy, isBefore, type NodeId } from '@frontier/shared/frontline';
import { CRAFT_NODES, nodesNear, isGrown, nextToMake, shortOf } from '@frontier/shared/crafts';
import { createNpc, type PlayerEntity } from '../../../sim/entities.ts';
import { addLife, stir, type CellFigure } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { intern } from '../../interact.ts';
import { ON_MADE } from '../../crafts/make.ts';
import { onActivity } from '../../realm/activity.ts';
import { HOMEWARD, advance, countStores, creditPlaces, findTale, isReady, openGoals, payTale, taleMark } from '../../vale/tales.ts';
import { HERD_AT, NOW_AT } from '../../vale/whereNow.ts';
import type { FrontPart } from '../settle.ts';
import { ON_DID } from '../gear/heard.ts';
import { whereOld } from '../gear/wild.ts';
import { herdFor } from '../wild/life.ts';
import { ON_HALL } from '../halls/state.ts';
import { hadCache } from '../incidents/caches.ts';
import { ON_TROUBLE } from '../incidents/state.ts';
import { counterFor, counters } from './counters.ts';
import { haunts } from './haunts.ts';
import { forestFolk, forestTalk } from './forest.ts';
import { hideouts, seekThieves } from './thieves.ts';
import { runWatches } from './watch.ts';
import { ON_DEED, act, type FrontDeed } from '../war/run.ts';
import { warIn } from '../war/state.ts';

/**
 * People and quests of the Far Shore (shared/src/frontline/tales). The quests themselves run by the same code as those of the Aldermark
 * (world/vale/tales.ts); here is what is different: who stands where changes with the war, deeds of the war count, what the land shows
 * counts as well, and what the war has made impossible is paid and taken off the list.
 */
const LOOK_MS = 1000;
interface Told { at: number; /** Who is where, as text: when it changes, cells are asked again. */ who: Map<string, string> }
const told = new WeakMap<Zone, Told>();

// ── People ──────────────────────────────────────────────────────────────────────
/** Those before the portal are put there by firstCamp.ts. */
const NEWCOMERS = FRONT_PEOPLE.filter((d) => !CAMP_FOLK.some((c) => c.id === d.id));
const cell = (v: number): number => Math.floor(v / CELL_M);
const whereOf = (id: string): string => { const v = frontNow(); if (!isThere(id, v)) return ''; const s = spotOf(id, v); return `${Math.round(s.x)},${Math.round(s.z)}`; };
function people(cx: number, cz: number): { figures: CellFigure[] } | null {
  const v = frontNow(), figures = NEWCOMERS.filter((d) => isThere(d.id, v) && cell(d.x) === cx && cell(d.z) === cz).map((d): CellFigure => ({
    key: `${d.id}@${whereOf(d.id)}`, make: (z) => { const s = spotOf(d.id, frontNow()), at = d.board ? s : resolveCollisions(z.collision, s.x, s.z, 0.4); return createNpc(z.nextId(), 'person', d.name, null, at.x, at.z, s.yaw, z.collision, { person: PEOPLE[d.id], ...(d.board ? { body: 'find' } : {}) }); },
  }));
  return figures.length ? { figures } : null;
}
/** Somebody has come with a wagon, or got up out of the grass. */
function tendPeople(zone: Zone, t: Told): void {
  for (const d of NEWCOMERS) {
    const now = whereOf(d.id), was = t.who.get(d.id) ?? '';
    if (now === was) continue;
    t.who.set(d.id, now);
    for (const s of [was, now]) if (s) { const [x, z] = s.split(',').map(Number) as [number, number]; stir(zone, x, z, 3); }
  }
}

// ── What counts ─────────────────────────────────────────────────────────────────
const COUNTS: Readonly<Record<FrontDeed, readonly string[]>> = { camp: ['camp'], captain: ['captain'], held: ['held'], escort: ['walk'], front: ['ours'], beaten: ['raid'], stopped: ['stop'], load: ['load'], build: ['build'], give: ['give', 'bring'], spare: ['spare'], help: [], picket: ['picket'], defended: ['defend'], ward: [], breach: ['breach'] };
function credit(p: PlayerEntity, acts: readonly string[], here: (node: NodeId | undefined) => boolean): void {
  for (const { tale, i, goal } of openGoals(p, 'war')) if (acts.includes(goal.act) && here(goal.node)) advance(p, tale.id, i);
}
ON_DEED.push((_zone, p, deed, node) => {
  // Wagons are loaded in one place for another.
  if (deed === 'load') { const v = frontNow(); return credit(p, COUNTS.load, (g) => g === undefined || v.nodes[g].load?.from === node); }
  // A picket belongs to the places at both ends of its road.
  if (deed === 'picket') return credit(p, COUNTS.picket, (g) => g === undefined || isBefore(node!, g));
  credit(p, COUNTS[deed], (g) => g === undefined || g === node);
});
// Whoever has cleared a hall is still inside, and hears of it there.
ON_HALL.push((_zone, p, hall) => { for (const { tale, i, goal } of openGoals(p, 'war')) if (goal.act === 'hall' && goal.hall === hall) advance(p, tale.id, i); });
// A war gate is down, a den empty: whoever had a hand in it and has been asked for it.
ON_TROUBLE.push((_zone, p, _kind, _stage, place) => { for (const { tale, i, goal } of openGoals(p, 'war')) if (goal.act === 'trouble' && goal.wild === place) advance(p, tale.id, i); });
// Whatever is counted of what he does: whoever teaches something asks for so much of it.
ON_DID.push((_zone, p, what, _which, times) => { for (const { tale, i, goal } of openGoals(p, 'war')) if (goal.act === 'did' && goal.what === what && !goal.kinds) for (let n = 0; n < times; n++) advance(p, tale.id, i); });
/** Metres from a bench at which one is still at work there. */
const AT_BENCH_M = 6;
ON_MADE.push((zone, p, _best, what) => {
  if (!zone.front) return;
  for (const { tale, i, goal } of openGoals(p, 'war')) {
    if (goal.act !== 'made' || (goal.only === 'weapon' && what.slot !== 'mainhand' && what.slot !== 'twohand')) continue;
    const plot = goal.plot && nodeOf(FRONT_PLAN, goal.node!).plots.find((q) => q.kind === goal.plot), at = plot && forgeSpot(plot);
    if (!at || Math.hypot(at.x - p.move.x, at.z - p.move.z) < AT_BENCH_M) advance(p, tale.id, i);
  }
});
/** What only he himself can have done, read off him: soldiers who have come to his horn march with him, a cache he has opened stays empty for the week, and whatever is rare lies in his bag or has become a mark on something. */
function hisOwn(zone: Zone, p: PlayerEntity, goal: { act: string; wild?: string; what?: Did; kinds?: true }): number {
  switch (goal.act) {
    case 'did': return goal.kinds ? kindsDid(p.front?.did, goal.what!) : 0;
    case 'horn': { const s = warIn(zone)?.squads.get(p.id); return s && !s.home ? 1 : 0; }
    case 'cache': return hadCache(zone, p, goal.wild!) ? 1 : 0;
    case 'mark': return isMarked(p) ? 1 : 0;
    case 'rare': return isMarked(p) || RARES.some((r) => (p.inv.goods[r.id] ?? 0) > 0) ? 1 : 0;
    default: return 0;
  }
}
const isMarked = (p: PlayerEntity): boolean => p.inv.bag.some((o) => o.mark) || Object.values(p.inv.gear).some((o) => o?.mark);
// The old beasts are somewhere else every hour, and whoever is sent after one is told where.
NOW_AT.push((zone, g) => { const at = zone.front && g.t === 'kill' && g.enemies.length === 1 ? whereOld(zone, g.enemies[0]!) : null; return at && { x: at.x, z: at.z, r: LAIR_M }; });
const LAIR_M = 24;
// Of theirs, whoever they are: first where a few of them sit beside a road, and only then where many do.
NOW_AT.push((zone, g, from) => {
  if (!zone.front || g.t !== 'kill' || !g.enemies.includes('front:spear' as never)) return null;
  const id = FRONT_PLAN.nodes.find((n) => g.area.startsWith(`front:${n.id}_`))?.id, l = id ? [...picketsBy(frontNow(), id)] : []; if (!l.length) return null;
  const far = (o: { x: number; z: number }): number => Math.hypot(o.x - from.x, o.z - from.z), p = l.reduce((a, b) => (far(b) < far(a) ? b : a)); return { x: Math.round(p.x), z: Math.round(p.z), r: 26 };
});
// Whoever is to make something and is short of the stuff: to where it lies, and not to a bench that can do nothing for him.
NOW_AT.push((zone, g, from, p) => {
  if (!zone.front || g.t !== 'war' || g.act !== 'made' || g.plot || !p) return null;
  const n = nextToMake(p.classId, p.inv.gear, p.inv.bag, p.inv.goods, g.only), short = n && shortOf(n); if (!short) return null;
  if (HIDES.includes(short.id)) return herdFor([short.id], from.x, from.z, 0);
  const far = (o: { x: number; z: number }): number => Math.hypot(o.x - from.x, o.z - from.z) + HOMEWARD * Math.hypot(o.x - FRONT_PLAN.portal.x, o.z - FRONT_PLAN.portal.z), now = Date.now(), at = [...CRAFT_NODES, ...nodesNear('continent', from.x, from.z, 110).filter((q) => q.tree)].filter((q) => q.material.id === short.id && isGrown(p.crafts, q.id, now)).sort((a, b) => far(a) - far(b))[0];
  return at ? { x: Math.round(at.x), z: Math.round(at.z), r: 2.5 } : null;
});
/** The ring one is shown for it. */
const BED_M = 10;
// A bed out there: where one stands if that will do, or else the nearest spot that will, further out.
NOW_AT.push((zone, g, from) => {
  if (!zone.front || g.t !== 'war' || g.act !== 'did' || g.what !== 'own_camp') return null;
  // He sets it up wherever he comes into the ring on the map, not in the middle of it: all of that ring has to do.
  const good = (x: number, z: number): boolean => whyNoCamp(x, z, []) === null && contSlope(x, z, 3) < 0.15 && wildGround(x, z), fits = (x: number, z: number): boolean => good(x, z) && [0, 1, 2, 3, 4, 5].every((k) => good(x + Math.sin(k * 1.047) * BED_M, z + Math.cos(k * 1.047) * BED_M)), x0 = Math.round(from.x / 8) * 8, z0 = Math.round(from.z / 8) * 8;
  for (let d = 0; d <= 240; d += 16) for (let i = 0; i < Math.max(1, d / 8); i++) { const a = (i * Math.PI * 16) / Math.max(8, d), x = Math.round(x0 + Math.sin(a) * d), z = Math.round(z0 + Math.cos(a) * d); if (fits(x, z)) return { x, z, r: BED_M - 2 }; }
  return null;
});
// Of those who sit there and count us, to the nearest who is still at it.
NOW_AT.push((zone, g, from) => (zone.front && g.t === 'kill' && g.enemies[0] === COUNTER ? counterFor(zone, from.x, from.z) : null));
// And whoever is sent after beasts of whatever kind, to the nearest of them.
NOW_AT.push((zone, g, from) => {
  if (!zone.front || g.t !== 'war' || g.act !== 'did') return null;
  if (g.what === 'beast') return herdFor(HIDES, from.x, from.z, 0);
  const all = g.what === 'old' ? OLD_ONES.flatMap((o) => whereOld(zone, o.enemy) ?? []) : [], near = all.sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0];
  return near ? { x: Math.round(near.x), z: Math.round(near.z), r: LAIR_M } : null;
});
const HIDES = FRONT_MATERIALS.filter((m) => m.family === 'hide').map((m) => m.id);
// No beast lives in a place of the war, ours or theirs, and that is where every quest for hides would have led.
HERD_AT.push((zone, of, x, z, beyond) => (zone.front ? herdFor(of, x, z, beyond) : null));
// What was handed over goes into the stores of the place.
onActivity(({ zone, tale }) => { const f = warIn(zone), takes = tale.front?.takes; if (f && takes) act(f, { t: 'give', node: tale.front!.node, good: takes.good, n: takes.n }); });

/** What the land shows counts for whoever is asked for it, stage by stage; and what the war has taken from him is paid. */
function settleTales(zone: Zone, p: PlayerEntity): void {
  const v = frontNow();
  for (const { id } of p.tales.active) {
    const t = TALES[id];
    if (!t?.front) continue;
    for (let again = true; again;) {
      again = false;
      for (const { tale, i, goal } of openGoals(p, 'war')) if (tale.id === id) for (let n = findTale(p, id)!.parts[i] ?? 0, all = Math.min(goalCountOf(goal), Math.max(shownBy(goal, v), hisOwn(zone, p, goal))); n < all; n++) { advance(p, id, i); again = true; }
    }
    const mine = findTale(p, id)!, ready = isReady(mine);
    if (!isOver(t, ready, v, p.classId) || p.state === 'dead') continue;
    // No room for what he is owed: another time.
    if (p.inv.bag.length >= INVENTORY_SIZE && taleGifts(t, p.classId).length) continue;
    if (payTale(zone, p, t, mine)) p.outbox.push({ t: 'notice', kind: 'info', text: ready ? `${PEOPLE[enderOf(t, p.classId)].name} is gone. You have received the reward for "${t.name}".` : `The situation at ${nodeOf(FRONT_PLAN, t.front.node).name} has changed. You have received the reward for "${t.name}".` });
  }
}

export const talesOfTheShore: FrontPart = {
  id: 'tales',
  settle(zone) {
    told.set(zone, { at: 0, who: new Map() });
    look(zone);
    addLife(zone, { id: 'front people', cell: people });
    addLife(zone, hideouts(zone));
    addLife(zone, counters); addLife(zone, haunts); if (NEAR_ON) addLife(zone, forestFolk);
  },
  // What one sees there is built (layouts/ours.ts); this is only something to press F on.
  meta(_zone, p, e) { const d = e.person; return d?.board ? hangs(intern('talk', 0, taleMark(p, d.id), { who: d.id, title: d.title, prompt: 'Read the orders' })) : null; },
  run(zone) {
    if (NEAR_ON) forestTalk(zone); const t = told.get(zone);
    if (!t || zone.now < t.at) return;
    t.at = zone.now + LOOK_MS;
    look(zone); tendPeople(zone, t); seekThieves(zone);
    for (const p of zone.players.values()) if (p.tales.active.length) { if (p.state !== 'dead') creditPlaces(p); countStores(p); settleTales(zone, p); }
    runWatches(zone);
  },
};
type Meta = Record<string, string | number | boolean | null>;
const ghosts = new WeakMap<Meta, Meta>();
/** The same object for the same answer, because snapshots compare by reference. */
const hangs = (m: Meta): Meta => { let g = ghosts.get(m); if (!g) ghosts.set(m, g = { ...m, ghost: true }); return g; };
function look(zone: Zone): void { const f = warIn(zone); if (!f) return; tellPickets(wirePickets(f.plan, f.war)); tellLines(f.war.line ? wireLines(f.plan, f.war.line, f.war.now) : []); tellFront([...f.sites.values()].map((s) => s.wire), wireConvoys(f.war)); }
