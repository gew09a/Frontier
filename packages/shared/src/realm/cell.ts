import { cos, hypot, sin, sq } from '../exact.ts';
import { CELL_M, type RegionId, type Site } from '../continent/api.ts';
import { growthDef } from '../continent/growth.ts';
import { cellScatter, contRoadDistance, contSites, contSlope, regionAt } from '../continent/index.ts';
import { aggroReach } from '../aggro.ts';
import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import { findsNear } from '../finds/defs.ts';
import { isAloft } from './aloft.ts';
import { FIND_KINDS } from '../finds/kinds.ts';
import type { ScatterProp, Structure } from '../frontier/layout.ts';
import { hashString } from '../rng.ts';
import type { PersonId } from '../vale/people.ts';
import type { Pack, RegionContent } from './author.ts';
import { BOOKS } from './books.ts';
import { outOf } from './boxes.ts';
import { neighbourly } from './borders.ts';
import { LANE_CALM_M, LANE_CLEAR_M, laneDistance } from './lanes.ts';
import { NEAR_M, OFF_ROAD_M, WIDE_M, askedFor, baseOf, weakest } from './entry.ts';
import { dry, fits, landKey, surveyOf, type Spot } from './ground.ts';
import { toHold } from './held.ts';
import { fromTowns, furtherBack, standOff, standOffTown, toRoad } from './quiet.ts';
import type { Door } from './hubs.ts';
import { oneOf } from './alone.ts';
import { grazes, openIn } from './open.ts';
import { farthest, reachIn } from './outline.ts';
import { WOODS, treeOf } from './woods.ts';
import { underGiant } from './giants/index.ts';
import { wonderPieces } from './wonders.ts';
import { cellKey, cellOf, planOf, type Clearing, type Place, type PlacedThing, type Planted, type RealmSpawn, type RegionPlan, type SafeSpot } from './plan.ts';

/**
 * One square of 64 metres, and all that content has put into it. This is the only door for whoever builds the
 * world bit by bit: the server for people, enemies and walls, the client for the same walls and trees.
 */
export interface RealmCell {
  cx: number; cz: number;
  structures: readonly Structure[];
  /** Trees people have put here. They are in `scatter` as well. */
  planted: readonly Planted[];
  /** The trees and rocks of the land, without those that would stand in somebody's kitchen. */
  scatter: readonly ScatterProp[];
  people: readonly PersonId[];
  villagers: readonly Spot[]; guards: readonly Door[]; chests: readonly Door[];
  things: readonly PlacedThing[];
  spawns: readonly RealmSpawn[];
  /** Circles no enemy enters, by their middle. */
  safe: readonly SafeSpot[];
}

const empty = () => ({ structures: [] as Structure[], people: [] as PersonId[], villagers: [] as Spot[], guards: [] as Door[], chests: [] as Door[], things: [] as PlacedThing[], spawns: [] as RealmSpawn[], safe: [] as SafeSpot[], planted: [] as Planted[] });
interface Bins { cells: Map<number, ReturnType<typeof empty>>; clearings: Map<number, Clearing[]> }
const bins = new WeakMap<RegionPlan, Bins>();
function sorted(plan: RegionPlan): Bins {
  const known = bins.get(plan);
  if (known) return known;
  const cells: Bins['cells'] = new Map(), clearings: Bins['clearings'] = new Map();
  const into = (p: Spot) => { const k = cellKey(cellOf(p.x), cellOf(p.z)); let c = cells.get(k); if (!c) cells.set(k, c = empty()); return c; };
  for (const s of plan.structures) into(s).structures.push(s);
  for (const [id, p] of plan.people) into(p).people.push(id);
  for (const p of plan.villagers) into(p).villagers.push(p);
  for (const p of plan.guards) into(p).guards.push(p);
  for (const p of plan.chests) into(p).chests.push(p);
  for (const p of plan.things) into(p).things.push(p);
  for (const p of plan.spawns) into(p).spawns.push(p);
  for (const p of plan.safe) into(p).safe.push(p);
  for (const p of plan.planted) into(p).planted.push(p);
  // A clearing counts in every cell it reaches into.
  for (const c of plan.clearings) for (let x = cellOf(c.x - c.r - 2); x <= cellOf(c.x + c.r + 2); x++) for (let z = cellOf(c.z - c.r - 2); z <= cellOf(c.z + c.r + 2); z++) { const k = cellKey(x, z), l = clearings.get(k); if (l) l.push(c); else clearings.set(k, [c]); }
  const out = { cells, clearings };
  bins.set(plan, out);
  return out;
}

const whole = new WeakMap<RegionPlan, readonly Clearing[]>();
/** All that is trodden, with one step more between two of the same track that do not touch: seen along it, a row of patches is no track. It follows from the others, so the plan does not say it. Not on the boards of a bridge; asking the land for its water would work out the whole country at once. */
export function troddenOf(plan: RegionPlan): readonly Clearing[] {
  let l = whole.get(plan); if (l) return l;
  l = plan.worn.flatMap((b, i) => { const a = plan.worn[i - 1]; if (!a) return [b]; const d = hypot(b.x - a.x, b.z - a.z), r = Math.min(a.r, b.r), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; return r < 3.5 && d > r * 1.5 && d < 7.5 && !plan.spans.some((q) => sq(q.x - x) + sq(q.z - z) < sq(q.long / 2)) ? [{ x, z, r }, b] : [b]; });
  whole.set(plan, l); return l;
}
const trodden = new WeakMap<RegionPlan, Map<number, Clearing[]>>();
/** Tracks, paths and yards that reach into this square: nothing grows on them. */
export function wornIn(cx: number, cz: number): readonly Clearing[] {
  return plansNear(cx, cz).flatMap((plan) => {
    let m = trodden.get(plan); if (!m) { trodden.set(plan, m = new Map()); for (const c of troddenOf(plan)) for (let x = cellOf(c.x - c.r - 2); x <= cellOf(c.x + c.r + 2); x++) for (let z = cellOf(c.z - c.r - 2); z <= cellOf(c.z + c.r + 2); z++) { const k = cellKey(x, z), l = m.get(k); if (l) l.push(c); else m.set(k, [c]); } }
    return m.get(cellKey(cx, cz)) ?? [];
  });
}

/** Regions whose ground comes near this square. A hub at the border may spread into its neighbour's. */
function plansNear(cx: number, cz: number): RegionPlan[] {
  const x0 = cx * CELL_M, z0 = cz * CELL_M, m = 200;
  return BOOKS.flatMap((b) => { const s = surveyOf(b.id); return s && x0 + CELL_M > s.minX - m && x0 < s.maxX + m && z0 + CELL_M > s.minZ - m && z0 < s.maxZ + m ? [planOf(b.id)!] : []; });
}

/** Who stands in this square because an author has said so: by name, or by what roams there. What is left over is for open.ts. */
const settled = new Map<number, readonly RealmSpawn[]>();
export function settledIn(cx: number, cz: number): readonly RealmSpawn[] {
  if (cachedFor !== landKey()) { cache.clear(); settled.clear(); thrown.clear(); moved.clear(); cachedFor = landKey(); }
  const key = cellKey(cx, cz);
  let l = settled.get(key);
  if (!l) {
    // Camps and patrols of a far stronger country keep away from where the newcomers of its neighbour come past.
    l = [...plansNear(cx, cz).flatMap((p) => (sorted(p).cells.get(key)?.spawns ?? []).filter((s) => s.named || !wayIn(p, s.x, s.z).shut)), ...wildIn(cx, cz)];
    if (settled.size > 6000) settled.clear();
    settled.set(key, l);
  }
  return l;
}

/** Nobody waits inside a wall, a rock or somebody's house: whoever would steps out of it. */
function outside(cx: number, cz: number, list: readonly RealmSpawn[]): readonly RealmSpawn[] {
  if (list.length === 0) return list;
  const walls: Structure[] = [];
  for (const plan of plansNear(cx, cz)) { const { cells } = sorted(plan); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) walls.push(...cells.get(cellKey(cx + i, cz + k))?.structures ?? []); }
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) walls.push(...wonderPieces(cx + i, cz + k));
  // Out of the wall and into the lava is no way out: there is no room here for one more, unless its author has put it there.
  return walls.length === 0 ? list : list.flatMap((s) => { const p = outOf(walls, s, 0.6); return p.x === s.x && p.z === s.z ? [s] : dry(p.x, p.z) || !dry(s.x, s.z) || s.camp < 100_000 ? [{ ...s, ...p }] : []; });
}

/** The trees of the country, and those of a place where a place has its own (woods.ts). */
function grown(list: readonly ScatterProp[], cx: number, cz: number): readonly ScatterProp[] {
  const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, here: Place[] = [];
  for (const plan of plansNear(cx, cz)) for (const p of plan.places.values()) if (WOODS[p.row.id] && hypot(p.outline.x - x, p.outline.z - z) < farthest(p.outline) * 1.15 + CELL_M) here.push(p);
  if (here.length === 0) return list;
  return list.flatMap((t) => { let best: Place | null = null, d = 1.12; for (const p of here) { const r = reachIn(p.outline, t.x, t.z); if (r < d) { d = r; best = p; } } if (!best) return [t]; const n = treeOf(t, best.row.id, best.outline); return n ? [n] : []; });
}

const asTree = ({ kind, x, z, s, seed }: Planted): ScatterProp => { const d = growthDef(kind); return { kind, x, z, r: d.r * s, h: d.h * s, s, yaw: (seed / 4096) * Math.PI * 2, seed }; };

const cache = new Map<number, RealmCell>();
let cachedFor: readonly Site[] | null = null;
/** Enough for thirty people in thirty different corners. */
const KEEP = 900;
export function realmCell(cx: number, cz: number): RealmCell {
  if (cachedFor !== landKey()) { cache.clear(); settled.clear(); thrown.clear(); moved.clear(); cachedFor = landKey(); }
  const key = cellKey(cx, cz), known = cache.get(key);
  if (known) return known;
  const c = empty(), near: Clearing[] = [];
  for (const plan of plansNear(cx, cz)) {
    const b = sorted(plan), mine = b.cells.get(key);
    if (mine) for (const k of Object.keys(c) as (keyof typeof c)[]) (c[k] as unknown[]).push(...mine[k]);
    near.push(...(b.clearings.get(key) ?? []));
  }
  let everybody: readonly RealmSpawn[] | null = null;
  // Trees are the dearest part, and whoever only counts enemies does not need them.
  let trees: readonly ScatterProp[] | null = null;
  const cell: RealmCell = { cx, cz, ...c,
    // Only the server asks who lives here.
    get spawns() { return everybody ??= offTheStep(neighbourly(outside(cx, cz, [...settledIn(cx, cz), ...openIn(cx, cz, cachedFor)]).filter((s) => !underGiant(s.x, s.z)), cx, cz, cachedFor)); },
    get scatter() { if (!trees) { trees = grown(cellScatter(cx, cz), cx, cz); if (near.length > 0) trees = trees.filter((t) => !near.some((n) => sq(n.x - t.x) + sq(n.z - t.z) < sq(n.r + t.r))); if (c.planted.length > 0) trees = [...trees, ...c.planted.map(asTree)]; } return trees; } };
  if (cache.size >= KEEP) cache.delete(cache.keys().next().value!);
  cache.set(key, cell);
  return cell;
}

/** So far before a dungeon's door people come out of it (dungeons/doors.ts), often hurt and with the picture still coming up. Whoever would notice somebody standing there has his place further back, by as little as will do: whoever has a name is asked after where he is. */
const STEP_M = 7, STEP_CALM_M = 4;
function offTheStep(list: readonly RealmSpawn[]): readonly RealmSpawn[] {
  const doors = list.length ? contSites().filter((d) => d.kind === 'dungeon' && list.some((s) => hypot(s.x - d.x, s.z - d.z) < 48)).map((d) => ({ x: d.x + sin(d.yaw) * STEP_M, z: d.z + cos(d.yaw) * STEP_M })) : [];
  return doors.length === 0 ? list : list.map((s) => {
    if (s.mild) return s;
    const def = ENEMIES[s.enemy], level = Math.max(s.level, def.level), need = aggroReach(def, level, level - 2) + s.roam + STEP_CALM_M, far = (x: number, z: number): boolean => doors.every((d) => hypot(d.x - x, d.z - z) >= need);
    if (far(s.x, s.z)) return s;
    // And not into anybody's road or garden instead.
    const lanes = planOf(regionAt(s.x, s.z)!)?.lanes ?? [], road = Math.min(toRoad(lanes, s.x, s.z), standOff([s.enemy], s.level, s.roam)), town = Math.min(fromTowns(towns(), s.x, s.z), standOffTown([s.enemy], s.level, s.roam));
    const q = furtherBack(s, BACK_M, (x, z) => far(x, z) && dry(x, z) && contSlope(x, z, 3) <= 0.6 && toRoad(lanes, x, z) >= road && fromTowns(towns(), x, z) >= town); return q ? { ...s, ...q } : { ...s, mild: true };
  });
}

// ── What roams ──────────────────────────────────────────────────────────────────

/** Three by three spots per cell, each a little off its place: groups can never come closer than a fight apart. */
export const GRID = CELL_M / 3; const OFF = 3.6;
/** A number from 0 to 1 that belongs to this spot. */
export const luck = (gx: number, gz: number, salt: number): number => { let h = Math.imul(gx, 374761393) + Math.imul(gz, 668265263) + Math.imul(salt, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** Where the dice of this square fall. */
export const nodeOf = (gx: number, gz: number): Spot => at(gx, gz);
const at = (gx: number, gz: number): Spot => ({ x: (gx + 0.5) * GRID + (luck(gx, gz, 1) - 0.5) * 2 * OFF, z: (gz + 0.5) * GRID + (luck(gx, gz, 2) - 0.5) * 2 * OFF });

const levelled = new WeakMap<RegionPlan, readonly Place[]>();
const areasOf = (p: RegionPlan): readonly Place[] => { let l = levelled.get(p); if (!l) levelled.set(p, l = [...p.places.values()].filter((a) => a.row.levels !== null)); return l; };

/** The area whose ground this is, the one it lies deepest in. */
export function placeIn(plan: RegionPlan, x: number, z: number): Place | null {
  let best: Place | null = null, d = 1;
  for (const p of plan.places.values()) { const far = farthest(p.outline); if (Math.abs(x - p.outline.x) > far || Math.abs(z - p.outline.z) > far) continue; const r = reachIn(p.outline, x, z); if (r < d) { d = r; best = p; } }
  return best;
}

/** Between the areas it is about as dangerous as in the nearest ones, and a little less. */
export function wildLevelOf(plan: RegionPlan, x: number, z: number, roll: number): number {
  let sum = 0, weight = 0;
  for (const a of areasOf(plan)) { const d = Math.max(20, hypot(a.outline.x - x, a.outline.z - z) - a.outline.r), w = 1 / sq(d), [lo, hi] = a.row.levels!; sum += w * (lo + (hi - lo) * 0.3); weight += w; }
  const [lo, hi] = plan.book.def.levels;
  return Math.max(lo, Math.min(hi, Math.floor((weight > 0 ? sum / weight : lo) + roll)));
}

/** In a place it grows more dangerous towards its middle. */
export function levelAt(plan: RegionPlan, area: Place | null, x: number, z: number, roll: number, levels?: readonly [number, number]): number {
  const band = levels ?? area?.row.levels, deep = area ? 1 - reachIn(area.outline, x, z) : 0;
  return band ? Math.min(band[1], band[0] + Math.floor(Math.max(0, Math.min(0.999, deep * 1.15 + (roll - 0.5) * 0.5)) * (band[1] - band[0] + 1))) : wildLevelOf(plan, x, z, roll);
}

const plansFor = new WeakMap<object, RegionPlan[]>();
/** How strong one may be here because newcomers pass, and how far that way is. */
export function wayIn(plan: RegionPlan, x: number, z: number): { cap: number; d: number; shut: boolean } { const key = landKey(); let all = plansFor.get(key); if (!all) plansFor.set(key, all = BOOKS.map((b) => planOf(b.id)!).filter(Boolean)); return weakest(plan.book, all, x, z); }
/** A share of peaceful ones, and what a country adds to it. */
export const calmer = (book: RegionContent, share: number): number => share + (1 - share) * ((book.draft.wild.calm ?? 0) / 100);
interface Standing extends Spot { mild: boolean; who: Pack; level: number; roam: number; area: Place | null; region: RegionId }
const thrown = new Map<number, Standing | null>(), moved = new Map<number, Standing | null>();
const spotKey = (gx: number, gz: number): number => (gx + 32768) * 65536 + gz + 32768;
function kept(m: Map<number, Standing | null>, gx: number, gz: number, make: () => Standing | null): Standing | null {
  const k = spotKey(gx, gz), known = m.get(k);
  if (known !== undefined) return known;
  const v = make(); if (m.size > 60_000) m.clear(); m.set(k, v); return v;
}
const townsFor = new WeakMap<object, RegionPlan['safe']>();
/** Every village and town there is: a garden is no less quiet because the border runs behind it. */
const towns = (): RegionPlan['safe'] => { const key = landKey(); let all = townsFor.get(key); if (!all) townsFor.set(key, all = BOOKS.flatMap((b) => planOf(b.id)?.safe.filter((s) => s.town) ?? [])); return all; };
/** So far back somebody goes who has been thrown down beside a road or a village. */
const BACK_M = 48;
/** Whether anybody has his place here, and who. Whoever would attack people on a road, or at something they have to hold, has it further back; and where there is no room he lets them pass. */
function whoAt(gx: number, gz: number): Standing | null {
  return kept(moved, gx, gz, () => {
    const me = whoFell(gx, gz); if (!me || me.mild) return me;
    const plan = planOf(me.region)!, need = standOff(me.who.who, me.level, me.roam), off = standOffTown(me.who.who, me.level, me.roam); if (toRoad(plan.lanes, me.x, me.z) >= need && fromTowns(towns(), me.x, me.z) >= off && toHold(plan, me.x, me.z) >= need) return me;
    const by: Standing[] = []; for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (i || k) { const o = whoFell(gx + i, gz + k); if (o) by.push(o); }
    const q = furtherBack(me, BACK_M, (x, z) => {
      if (toRoad(plan.lanes, x, z) < need || fromTowns(towns(), x, z) < off || toHold(plan, x, z) < need || !dry(x, z) || contSlope(x, z, 3) > 0.6 || regionAt(x, z) !== me.region || placeIn(plan, x, z) !== me.area) return false;
      if (by.some((o) => hypot(o.x - x, o.z - z) < (o.mild ? APART : ONE_FIGHT + 1.5)) || !roomFor(plan, x, z)) return false;
      const { cap, shut } = wayIn(plan, x, z); return !shut && me.level <= cap;
    });
    return q ? { ...me, ...q } : { ...me, mild: true };
  });
}
/** Neither beside people, nor beside a camp of the author's, nor beside somebody who lives out here alone and has peace. */
function roomFor(plan: RegionPlan, x: number, z: number): boolean {
  for (const s of plan.safe) if (hypot(s.x - x, s.z - z) < s.r + (s.town ? 16 : 13)) return false;
  // Whoever has a name is fought alone: a spell that goes round, or two steps back, must not bring the neighbours.
  // A border keeps nobody from being attacked: the neighbour's camps count as one's own.
  for (const p of plansNear(cellOf(x), cellOf(z))) for (const s of p.spawns) if (hypot(s.x - x, s.z - z) < (s.named ? NAMED_ROOM : 17)) return false;
  for (const f of findsNear(x, z, 26)) { const k = FIND_KINDS[f.kind], d = hypot(f.x - x, f.z - z); if (d < (k.calm || k.guards || f.kind === 'beast' ? 25 : 9)) return false; }
  return true;
}
/** Where the dice have thrown whom. Asks only about the spot itself, so a neighbour can ask as well. */
const whoFell = (gx: number, gz: number): Standing | null => kept(thrown, gx, gz, () => fell(gx, gz));
function fell(gx: number, gz: number): Standing | null {
  const p = at(gx, gz), region = regionAt(p.x, p.z), plan = region && planOf(region);
  if (!plan) return null;
  const area = placeIn(plan, p.x, p.z), every = area ? area.row.every : plan.book.wild.every, packs = area ? area.row.packs : plan.book.wild.packs;
  if (packs.length === 0 || luck(gx, gz, 3) > sq(GRID / every)) return null;
  if (!dry(p.x, p.z) || contSlope(p.x, p.z, 3) > 0.6 || contRoadDistance(p.x, p.z) < (area ? 7 : 11) || isAloft(plan.aloft, gx, gz)) return null;
  const track = plan.lanes.length ? laneDistance(plan.lanes, p.x, p.z) : Infinity;
  if (track < LANE_CLEAR_M) return null;
  if (!roomFor(plan, p.x, p.z)) return null;
  const { cap, d: way, shut } = wayIn(plan, p.x, p.z);
  if (shut) return null;
  const may = (who: readonly EnemyId[]): boolean => baseOf(who) <= cap || (way >= NEAR_M + WIDE_M && askedFor(plan.book, area?.row.id, who)), fit = packs.filter((k) => (!k.want || fits(k.want, p.x, p.z) > 0.3) && may(k.who));
  let roll = luck(gx, gz, 4) * fit.reduce((s, k) => s + k.share, 0);
  const who = fit.find((k) => (roll -= k.share) <= 0);
  if (!who) return null;
  const level = Math.min(cap, levelAt(plan, area, p.x, p.z, luck(gx, gz, 5), who.levels));
  // Nobody is met before their time: a kind that begins at level nine is never eight.
  // Whoever only wants to pass is chased by those who live off others: hardly by a ram, and by every second of the rest.
  const mild = way < OFF_ROAD_M || track < LANE_CALM_M || baseOf(who.who) > cap || luck(gx, gz, 8) < (who.who.every(grazes) ? (area ? 0.85 : 1) : calmer(plan.book, 0.55));
  // A herd stands there as its author wrote it, and none of it minds what happens to a neighbour. Everybody else stands alone, those who let
  // people pass as well: a spell that goes round hits both of a pair, and then there are two who mind.
  const here = mild && who.who.every(grazes) ? who : { ...who, who: oneOf(who.who, luck(gx, gz, 9), may) };
  return { ...p, mild, who: here, level: Math.max(level, ...here.who.map((e) => ENEMIES[e]?.level ?? 0)), roam: who.roam ?? (area ? 4 : 7), area, region };
}
const NAMED_ROOM = 32;
/** Two groups closer than this would become one fight. */
const APART = 17;
/**
 * And where one of them is more than one, even this far: an archer sees ten metres, a call for help carries as far again, and whoever
 * fights takes steps. Of two such neighbours the lesser is a single one who lets people pass: the land is no emptier for it.
 */
const ONE_FIGHT = 24;
/** Whether there is a camp of the author's, or a pair that attacks, so near that whoever stands here would come along. */
function joins(me: Standing, plan: RegionPlan, gx: number, gz: number): boolean {
  if (me.mild) return false;
  const many = me.who.who.length > 1;
  for (const p of plansNear(cellOf(me.x), cellOf(me.z))) for (const s of p.spawns) if (!s.mild && hypot(s.x - me.x, s.z - me.z) < ONE_FIGHT + 1.5) return true;
  const mine = luck(gx, gz, 6);
  for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) {
    if (i === 0 && k === 0) continue;
    const o = whoAt(gx + i, gz + k); if (!o || hypot(o.x - me.x, o.z - me.z) >= ONE_FIGHT + 1.5 || o.mild || !(many || o.who.who.length > 1)) continue;
    // The larger one stays what it is; of two alike, the one with more luck.
    if (o.who.who.length > me.who.who.length || (o.who.who.length === me.who.who.length && luck(gx + i, gz + k, 6) > mine)) return true;
  }
  return false;
}

function wildIn(cx: number, cz: number): RealmSpawn[] {
  const out: RealmSpawn[] = [];
  // Somebody who has gone back from a road may have come over from the next square.
  for (let gx = cx * 3 - 3; gx < cx * 3 + 6; gx++) for (let gz = cz * 3 - 3; gz < cz * 3 + 6; gz++) {
    const me = whoAt(gx, gz);
    if (!me || cellOf(me.x) !== cx || cellOf(me.z) !== cz) continue;
    const mine = luck(gx, gz, 6);
    let crowded = false;
    for (let i = -4; i <= 4 && !crowded; i++) for (let k = -4; k <= 4 && !crowded; k++) { if (i === 0 && k === 0) continue; const o = whoAt(gx + i, gz + k); crowded = o !== null && hypot(o.x - me.x, o.z - me.z) < APART && luck(gx + i, gz + k, 6) > mine; }
    if (crowded) continue;
    // Camps of the author are numbered from one; these get a number nobody else is likely to have.
    const camp = 100_000 + (hashString(`${gx} ${gz}`) % 1_000_000_000), turn = luck(gx, gz, 7) * Math.PI * 2, plan = planOf(me.region)!, alone = joins(me, plan, gx, gz), who = alone ? [me.who.who[0]!] : me.who.who, mild = me.mild || alone, n = who.length;
    who.forEach((enemy, i) => {
      const a = turn + (i / n) * Math.PI * 2, full = n === 1 ? 0 : 1.7 + n * 0.25, d = [full, full * 0.35].find((r) => dry(me.x + sin(a) * r, me.z + cos(a) * r)) ?? 0;
      out.push({ enemy, x: me.x + sin(a) * d, z: me.z + cos(a) * d, level: me.level, roam: me.roam, camp, area: me.area?.row.id ?? null, ...(mild ? { mild: true } : {}) });
    });
  }
  return out;
}
