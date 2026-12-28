import { atan2, cos, hypot, sin } from '../exact.ts';
import { CONTINENT_CLIMB, type RegionId } from '../continent/api.ts';
import { contHeight, contRoadDistance, contRoads, contSlope, regionAt, theLand, waterAt } from '../continent/index.ts';
import { besideFind } from '../finds/defs.ts';
import { SPOTS } from '../finds/spots.ts';
import type { Structure } from '../frontier/layout.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { plateOf } from '../sense/tidy.ts';
import { holdOn } from '../war/defs.ts';
import { townOf } from './builtTown.ts';
import { onFoot, type Foot } from './foot.ts';
import type { Spot } from './ground.ts';
import type { HubPlan } from './hubs.ts';
import { SHAPED } from './pins.ts';
import type { Clearing, Heart, Place, Planted, RealmSpawn } from './plan.ts';
import { TOO_DEEP, boardsAt, bridged, type Span } from './spans.ts';
import { evenly } from './ways.ts';
import { WALL } from '../world.ts';

/**
 * Every place can be seen from the road, by the track that leaves it. filling.ts treads tracks from ground to ground within a
 * place, and to a road where one is near; between the last of them and the next road there were up to eight hundred metres of
 * grass, and whoever stood at the gate of a town saw no way to go anywhere. One search over the whole country, from all roads,
 * lanes and streets outwards: what is trodden already is as good as a road, slopes and water are dear, nobody goes through
 * beans, holds or a camp. What is left without a track gets one, with boards where there is a brook, and a post with arms where
 * it leaves the road.
 */
const G = 6, /** Shorter than this one sees where it goes on. */ LEAST_M = 13, TREAD_M = 1.7, /** Farther apart than this two places are no neighbours. */ NEXT_M = 750, /** More than this, in metres of road, nobody treads round a town to get from a gate to the next track. */ OUT_M = 2600, /** A bridge that runs along a street as near as this is none. */ SHORE_M = 16, /** From the wall of a hold: so far its guards notice who passes. */ SIGHT_M = 46, /** So far the last bit of a track may be one that only feet find. */ FOOT_M = 400;
const ROAD = 2, TRODDEN = 1, /** Rise a metre that one still walks, along the track; and how steep the hillside may be that it goes across. */ CLIMB = CONTINENT_CLIMB * 0.92, /** Where people live a child can walk it, unless there is no other way up. */ EASY = [CONTINENT_CLIMB * 0.72, CONTINENT_CLIMB * 0.84], CLIFF = 3.2, STEEP = 0.75;

export interface Joining {
  region: RegionId; places: ReadonlyMap<string, Place>; towns: readonly HubPlan[]; hearts: readonly Heart[]; spawns: readonly RealmSpawn[];
  structures: Structure[]; planted: Planted[]; clearings: Clearing[]; worn: Clearing[]; lanes: readonly (readonly Spot[])[]; ways: Spot[][]; spans: Span[];
  /** Where one goes in at a place that has a gate, by its name, and what will stand there and is in no list yet (wonders.ts). */ gates: ReadonlyMap<string, Spot>; coming: readonly Structure[];
  tilled(x: number, z: number, r: number): boolean;
}

/** The lowest first. */
function heap(): { push(cost: number, i: number): void; pop(): number; size(): number } {
  const c: number[] = [], v: number[] = [];
  const swap = (a: number, b: number): void => { const x = c[a]!, y = v[a]!; c[a] = c[b]!; v[a] = v[b]!; c[b] = x; v[b] = y; };
  return {
    size: () => c.length,
    push(cost, i) { let k = c.push(cost) - 1; v.push(i); while (k > 0) { const up = (k - 1) >> 1; if (c[up]! <= c[k]!) break; swap(k, up); k = up; } },
    pop() { const top = v[0]!, lc = c.pop()!, lv = v.pop()!; if (c.length) { c[0] = lc; v[0] = lv; for (let k = 0; ;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < c.length && c[l]! < c[m]!) m = l; if (r < c.length && c[r]! < c[m]!) m = r; if (m === k) break; swap(k, m); k = m; } } return top; },
  };
}

/** Corners cut three times: nobody walks along a grid. */
export const smooth = (way: readonly Spot[]): Spot[] => { let l = [...way]; for (let r = 0; r < 3; r++) l = [l[0]!, ...l.slice(1).flatMap((q, i) => { const p = l[i]!; return [{ x: p.x * 0.75 + q.x * 0.25, z: p.z * 0.75 + q.z * 0.25 }, { x: p.x * 0.25 + q.x * 0.75, z: p.z * 0.25 + q.z * 0.75 }]; }), l.at(-1)!]; return l; };
const roadsOf = (region: RegionId, lanes: readonly (readonly Spot[])[], towns: readonly HubPlan[]): (readonly Spot[])[] => [...contRoads().map((r) => r.points as readonly Spot[]).filter((l) => l.some((p) => regionAt(p.x, p.z) === region)), ...lanes, ...towns.flatMap((t) => townOf(t)?.streets.map((s) => s.line.points as readonly Spot[]) ?? [])];

/** Where the rule for walls holds a track runs where feet do: not along the top of a ridge nobody gets up to, and not from there down into the next valley. */
const feetIn = (region: RegionId): Foot | null => (SHAPED.includes(region) && theLand().sampleGrid ? onFoot(region) : null);
/** Metres of it one after the other where nobody can stand. A stone as high as a knee is no wall: one goes round it (roundLips). */
const astray = (f: Foot, a: Spot, b: Spot, within: number): number => { const n = Math.ceil(hypot(b.x - a.x, b.z - a.z)); let most = 0, now = 0; for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; now = f.reach(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, within) ? 0 : now + 1; if (now > most) most = now; } return most; };

/** The country in squares of six metres, what one walks on in each, and a search over it. */
interface Field { of(x: number, z: number): number; at(i: number): Spot; what: Uint8Array; cost: Float64Array; again(i: number): void; /** Not this way: the water is too wide there. */ shut(i: number): void; search(starts: readonly number[], goal?: number, least?: number): void; pathTo(i: number): number[]; roads(): number[] }
function fieldOf(o: { region: RegionId; about: readonly Spot[]; /** Metres it looks beyond them. */ edge?: number; /** People live at the end of it: it keeps out of sight of the Host, as roads do, goes round towns. */ home?: readonly HubPlan[]; /** Rise a metre along it, at the most. */ climb?: number; roads: readonly (readonly Spot[])[]; worn: readonly Clearing[]; structures: readonly Structure[]; spawns: readonly RealmSpawn[]; tilled(x: number, z: number, r: number): boolean }): Field {
  const { region, about: all, edge = 420 } = o, x0 = Math.min(...all.map((p) => p.x)) - edge, z0 = Math.min(...all.map((p) => p.z)) - edge, w = Math.ceil((Math.max(...all.map((p) => p.x)) + edge - x0) / G), h = Math.ceil((Math.max(...all.map((p) => p.z)) + edge - z0) / G), n = w * h;
  const of = (x: number, z: number): number => { const i = Math.floor((x - x0) / G), k = Math.floor((z - z0) / G); return i < 0 || k < 0 || i >= w || k >= h ? -1 : k * w + i; }, at = (i: number): Spot => ({ x: x0 + ((i % w) + 0.5) * G, z: z0 + (Math.floor(i / w) + 0.5) * G });
  const what = new Uint8Array(n), solid = new Uint8Array(n), done = new Uint8Array(n), price = new Float32Array(n), high = new Float32Array(n).fill(NaN), cost = new Float64Array(n).fill(Infinity), back = new Int32Array(n).fill(-1);
  const round = (into: Uint8Array, x: number, z: number, r: number, v: number): void => { for (let i = -r; i <= r; i += G / 2) for (let k = -r; k <= r; k += G / 2) if (i * i + k * k <= r * r) { const c = of(x + i, z + k); if (c >= 0 && into[c]! < v) into[c] = v; } };
  for (const q of o.worn) round(what, q.x, q.z, Math.max(3, q.r), TRODDEN);
  for (const l of o.roads) for (const q of evenly(l, 3)) round(what, q.x, q.z, 3, ROAD);
  for (const s of o.structures) { const p = plateOf(s); round(solid, p.cx, p.cz, p.r * 0.8 + 0.8, 1); }
  for (const s of o.spawns) if (!s.mild) round(solid, s.x, s.z, 13, 2);
  const feet = feetIn(region), known = feet ? new Uint8Array(n * 4) : null, DIR = [1, w - 1, w, w + 1];
  /** One gets from this square to the next, on foot. Beside a road there is a bank, and its square may have its middle on it. */
  const passes = (i: number, k: number): boolean => {
    if (!feet || (what[i] === ROAD && what[k] === ROAD)) return true; const e = Math.min(i, k) * 4 + DIR.indexOf(Math.abs(k - i)); let v = known![e]!;
    if (!v) v = known![e] = astray(feet, at(i), at(k), what[i] === ROAD || what[k] === ROAD ? 1.5 : 0) > 0 ? 2 : 1; return v === 1;
  };
  /** What a metre costs here, in metres of road; nothing is shut that one can walk on, or somebody's place might have no way at all. */
  const dear = (i: number): number => {
    if (what[i] === ROAD) return 0.12; const p = at(i); if (regionAt(p.x, p.z) !== region || holdOn(p.x, p.z, 14) || o.home?.some((t) => hypot(t.square.x - p.x, t.square.z - p.z) < t.r - 2)) return Infinity;
    if (feet && !feet.reach(p.x, p.z, 2)) return Infinity;
    if (what[i] === TRODDEN) return 0.25;
    const steep = contSlope(p.x, p.z, 4); if (steep > CLIFF) return Infinity; const wet = Math.max(...[[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([a, b]) => waterAt(p.x + a!, p.z + b!)?.depth ?? 0));
    return 1 + steep * 5 + Math.max(0, steep - STEEP) * 30 + (wet > TOO_DEEP ? 16 : wet * 20) + (solid[i] === 1 ? 7 : solid[i] === 2 ? 4 : 0) + (o.tilled(p.x, p.z, 2) ? 24 : 0) + (besideFind(p.x, p.z) ? 9 : 0) + (holdOn(p.x, p.z, SIGHT_M) ? (o.home ? 60 : 5) : 0);
  };
  const up = (i: number): number => { if (Number.isNaN(high[i]!)) { const p = at(i); high[i] = contHeight(p.x, p.z); } return high[i]!; };
  /** From here to wherever one wants, or, without a goal, to everywhere. `least`: what a metre costs at the least; the lower, the longer a way round people take to stay on a road. */
  const search = (starts: readonly number[], goal = -1, least = 0): void => {
    cost.fill(Infinity); back.fill(-1); done.fill(0); const open = heap(); for (const i of starts) { cost[i] = 0; open.push(0, i); }
    while (open.size()) {
      const i = open.pop(), c = cost[i]!; if (done[i]) continue; done[i] = 1; if (i === goal) return; const cx = i % w, cz = Math.floor(i / w);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const nx = cx + dx, nz = cz + dz, k = nz * w + nx; if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= w || nz >= h || done[k]) continue; const d = (price[k] ||= dear(k)); if (d === Infinity || (d > 1 + STEEP * 5 && Math.abs(up(k) - up(i)) > (o.climb ?? CLIMB) * G * (dx && dz ? 1.414 : 1)) || !passes(i, k)) continue; const e = c + Math.max(least, d) * G * (dx && dz ? 1.414 : 1); if (e < cost[k]!) { cost[k] = e; back[k] = i; open.push(e, k); } }
    }
  };
  const pathTo = (i: number): number[] => { const l: number[] = []; for (; i !== -1; i = back[i]!) l.push(i); return l.reverse(); };
  return { of, at, what, cost, search, pathTo, again: (i) => { price[i] = 0; }, shut: (i) => { price[i] = Infinity; }, roads: () => Array.from({ length: n }, (_, i) => i).filter((i) => what[i] === ROAD && regionAt(at(i).x, at(i).z) === region) };
}

/** Where the rule for walls holds, a lip of rock as high as a man's knee is one: a track goes round it, a step or five aside. */
function roundLips(region: RegionId, lane: Spot[]): Spot[] {
  if (!SHAPED.includes(region)) return lane;
  const wall = (x: number, z: number): boolean => hypot(contHeight(x + 0.5, z) - contHeight(x - 0.5, z), contHeight(x, z + 0.5) - contHeight(x, z - 0.5)) > WALL * 0.92 && contRoadDistance(x, z) > 0 && !waterAt(x, z);
  const free = (a: Spot, b: Spot): boolean => { const n = Math.ceil(hypot(b.x - a.x, b.z - a.z) * 2); for (let i = 1; i <= n; i++) if (wall(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false; return true; };
  const out = [...lane];
  for (let turn = 0; turn < 3; turn++) for (let i = 1; i < out.length - 1; i++) {
    const a = out[i - 1]!, p = out[i]!, b = out[i + 1]!, bad = (q: Spot): number => (free(a, q) ? 0 : 1) + (free(q, b) ? 0 : 1); let least = bad(p); if (!least) continue;
    const l = hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / l, nz = -(b.x - a.x) / l;
    for (const d of [1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) { const q = { x: Math.round((p.x + nx * d) * 10) / 10, z: Math.round((p.z + nz * d) * 10) / 10 }, n = bad(q); if (n < least) { least = n; out[i] = q; if (!n) break; } }
  }
  return out;
}
/** Whether anybody can walk it from one end to the other and back without a jump: nowhere does the ground rise faster than feet go up. */
function walksWell(lane: readonly Spot[], spans: readonly Span[]): boolean {
  let was: number | null = null; for (const q of evenly(lane, 0.5)) { const h = Math.max(contHeight(q.x, q.z), boardsAt(spans, q.x, q.z)); if (was !== null && Math.abs(h - was) > CONTINENT_CLIMB * 0.5) return false; was = h; } return true;
}
export interface WayHome { name: string; lane: Spot[]; spans: Span[]; /** No cart comes up there: a footpath over ledges, where one jumps now and then. */ steep: boolean }
/**
 * Where people live a track leads to the next road, whether an author has thought of it or not: from whichever gate has the
 * shortest way. `homes`: the gates of every camp and village that no road comes near.
 */
export function waysHome(region: RegionId, homes: readonly { name: string; gates: readonly Spot[] }[], lanes: readonly (readonly Spot[])[], towns: readonly HubPlan[], tilled: (x: number, z: number, r: number) => boolean): WayHome[] {
  if (!homes.length) return [];
  const around = towns.filter((t) => !homes.some((q) => q.gates.some((g) => hypot(g.x - t.square.x, g.z - t.square.z) < t.r + 12)));
  // Into a town one goes by its gate, and not over the wall where a street happens to be near.
  const doors = around.flatMap((t) => t.gates.map((g) => { const q = { x: g.x + sin(g.yaw) * 3, z: g.z + cos(g.yaw) * 3 }; return [q, { x: q.x + sin(g.yaw) * 9, z: q.z + cos(g.yaw) * 9 }]; }));
  const field = (climb: number): Field => fieldOf({ region, home: around, climb, about: homes.flatMap((q) => q.gates), edge: 1300, roads: [...roadsOf(region, lanes, []), ...doors], worn: [], structures: towns.flatMap((t) => t.structures), spawns: [], tilled });
  const wayOf = (f: Field, { name, gates }: { name: string; gates: readonly Spot[] }, there: (i: number) => boolean): WayHome[] => {
    const best = gates.map((g) => ({ g, i: f.of(g.x, g.z) })).filter((q) => q.i >= 0 && f.cost[q.i]! < Infinity).sort((a, b) => f.cost[a.i]! - f.cost[b.i]!)[0]; if (!best) return [];
    const path = f.pathTo(best.i); let from = 0; for (let i = 0; i < path.length; i++) if (there(path[i]!)) from = i;
    const way = bridged(roundLips(region, evenly(smooth([...path.slice(from).map(f.at).slice(0, -1), best.g].reverse()), 4).map((p) => ({ x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 })))); return way ? [{ name, lane: way.lane, spans: way.spans, steep: !walksWell(way.lane, way.spans) }] : [];
  };
  const out: WayHome[] = [], left = (): typeof homes => homes.filter((h) => !out.some((w) => w.name === h.name));
  for (const climb of EASY) { if (!left().length) return out; const f = field(climb); f.search(f.roads()); out.push(...left().flatMap((h) => wayOf(f, h, (i) => f.what[i] === ROAD))); }
  const ropes = (SPOTS[region] ?? []).filter((r) => r[0] === 'rope'), f = field(EASY[1]!); if (!left().length || !ropes.length) return out;
  // Whoever lives where no foot comes up goes over the chasm in a basket: then the track leads to that.
  const baskets = new Set(ropes.map((r) => f.of(r[2], r[3])).filter((i) => i >= 0)); f.search([...baskets]);
  return [...out, ...left().flatMap((h) => wayOf(f, h, (i) => baskets.has(i)))];
}

/** Gives back what it has trodden, for whoever puts something beside it. */
export function joinPlaces(o: Joining): Spot[][] {
  const trodden: Spot[][] = [];
  const { region } = o, goals = [...o.places].flatMap(([id, p]) => (p.hub ? [] : [{ id, ...(o.gates.get(id) ?? o.hearts.find((h) => h.area === id) ?? { x: p.outline.x, z: p.outline.z }) }])); if (!goals.length) return trodden;
  const { of, at, what, cost, search, pathTo, again, shut, roads } = fieldOf({ ...o, structures: [...o.structures, ...o.coming], about: [...goals, ...[...o.places.values()].map((p) => p.outline)], roads: roadsOf(region, o.lanes, o.towns) });
  const feet = feetIn(region), strays = new Set<number>();
  /** What there is no track on yet gets one. */
  const deep = (i: number): boolean => { const p = at(i); return (waterAt(p.x, p.z)?.depth ?? 0) > TOO_DEEP; };
  /** False where no bridge would hold: then one looks for another way, and not over that water again. */
  const join = (path: readonly number[], id: string): boolean => {
    let all = true;
    for (let a = 1; a < path.length; a++) {
      if (what[path[a]!]) continue; let b = a; while (b < path.length - 1 && !what[path[b]!]) b++;
      const piece = path.slice(a - 1, b + 1), begins = what[piece[0]!] === ROAD; a = b; if ((piece.length - 2) * G < LEAST_M && !piece.some(deep)) continue; if (!tread(piece.map(at), begins, id)) { all = false; for (const i of piece) if (deep(i) || strays.has(i)) shut(i); continue; } for (const i of piece) if (!what[i]) { what[i] = TRODDEN; again(i); }
    }
    return all;
  };
  /** The middle of a place may lie on a rock: then the track ends before it. */
  const endOf = (q: Spot): number => { if (!feet) return of(q.x, q.z); let best = -1, least = 40; for (let a = -36; a <= 36; a += G) for (let b = -36; b <= 36; b += G) { const d = hypot(a, b), i = d < least ? of(q.x + a, q.z + b) : -1; if (i < 0) continue; const p = at(i); if (feet.reach(p.x, p.z, 2)) { least = d; best = i; } } return best < 0 ? of(q.x, q.z) : best; };
  const ends = goals.map((q) => ({ ...q, i: endOf(q) })).filter((q) => q.i >= 0), there = (q: { i: number }): boolean => cost[q.i]! < Infinity;
  // The dearest last: the way to a place far off runs along what the nearer ones have trodden.
  const joinAll = (list: readonly (typeof ends)[number][]): (typeof ends)[number][] => list.filter(there).sort((a, b) => cost[a.i]! - cost[b.i]!).map((g) => ({ g, path: pathTo(g.i) })).filter(({ g, path }) => !join(path, g.id)).map(({ g }) => g);
  const starts = roads(); search(starts); const cut = ends.filter((q) => !there(q)); for (let k = 0, left = joinAll(ends); k < 3 && left.length; k++) { search(starts); left = joinAll(left); }
  // Where no road goes one arrives in a basket, and the track begins at that.
  const baskets = (SPOTS[region] ?? []).filter((r) => r[0] === 'rope').map((r) => of(r[2], r[3])).filter((i) => i >= 0); if (cut.length && baskets.length) { search(baskets); joinAll(cut); }
  // A gap in the rock may be narrower than a square of six metres. Whoever is still cut off gets his track as near as the squares come, and from there it goes where feet go, two metres at a time.
  if (feet) for (const g of cut) for (let go = 0; go < 4 && !holdOn(g.x, g.z, 14); go++) {
    search(starts); if (there(g)) { if (join(pathTo(g.i), g.id)) break; continue; }
    const end = at(g.i), far = feet.walk(end); let from = -1, least = Infinity;
    for (let i = 0; i < what.length; i++) { if (cost[i] === Infinity) continue; const p = at(i); if (hypot(p.x - end.x, p.z - end.z) > FOOT_M) continue; const d = far(p.x, p.z); if (d <= FOOT_M && cost[i]! + d * 2 < least) { least = cost[i]! + d * 2; from = i; } }
    if (from < 0) break; const near = at(from), way = feet.way(near, end); if (!way || way.some((p) => holdOn(p.x, p.z, 14))) break;
    if (!join(pathTo(from), g.id)) continue;
    if (far(near.x, near.z) < LEAST_M || tread(evenly(way, G), what[from] === ROAD, `${g.id} foot`)) for (const p of way) { const i = of(p.x, p.z); if (i >= 0 && !what[i]) { what[i] = TRODDEN; again(i); } }
    break;
  }
  // And whoever is done with one of them sees where it goes on: to the nearest of the others, if that would mostly be grass.
  const told = new Set<string>();
  for (const g of ends) {
    const next = ends.filter((o) => o !== g).sort((a, b) => hypot(a.x - g.x, a.z - g.z) - hypot(b.x - g.x, b.z - g.z))[0]; if (!next || hypot(next.x - g.x, next.z - g.z) > NEXT_M || told.has(`${next.id} ${g.id}`)) continue; told.add(`${g.id} ${next.id}`);
    search([g.i], next.i, 0.62); if (!there(next)) continue; const path = pathTo(next.i); if (path.filter((i) => !what[i]).length > path.length * 0.25) join(path, `${g.id} ${next.id}`);
  }
  atGates();
  return trodden;

  /**
   * Every gate has a road before it, or nobody would have cut a hole into the wall there: the land's own, or else a track to whatever
   * is trodden already, outside, round the town if need be. Last of all, so that it finds what everybody else has trodden.
   */
  function atGates(): void {
    const paths = [...o.lanes, ...o.ways, ...trodden], along = (x: number, z: number, d: number): boolean => contRoadDistance(x, z) < d - 1.5 || paths.some((l) => l.some((p, i) => { const q = l[i + 1] ?? p; if (Math.min(p.x, q.x) - d > x || Math.max(p.x, q.x) + d < x || Math.min(p.z, q.z) - d > z || Math.max(p.z, q.z) + d < z) return false; const dx = q.x - p.x, dz = q.z - p.z, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - p.x - dx * t, z - p.z - dz * t) < d; }));
    for (const h of o.towns) {
      const t = townOf(h); if (!t || !h.gates.length || regionAt(h.square.x, h.square.z) !== region) continue;
      const lone = h.gates.filter((g) => [9, 16, 23].filter((d) => [-0.7, -0.35, 0, 0.35, 0.7].some((u) => along(g.x + sin(g.yaw + u) * d, g.z + cos(g.yaw + u) * d, 4))).length < 2); if (!lone.length) continue;
      // Not back through a gate, along somebody's street, over the wall or through his garden: what is the town's own is shut.
      const own = new Set<number>(), close = (x: number, z: number, r: number): void => { for (let u = -r; u <= r; u += G / 2) for (let v = -r; v <= r; v += G / 2) if (u * u + v * v <= r * r) { const c = of(x + u, z + v); if (c >= 0) own.add(c); } };
      for (const s of t.streets) for (const q of evenly(s.line.points, 3)) close(q.x, q.z, 3); for (const s of t.structures) if (/wall|palisade|gate|tower/.test(s.kind)) close(s.x, s.z, 3);
      for (const p of t.plots) { const [a, b, c, d] = p.quad, m = Math.max(2, Math.ceil(p.d / 5)), n = Math.max(2, Math.ceil(p.w / 5)); for (let v = 0; v <= m; v++) for (let u = 0; u <= n; u++) { const f = u / n, k = v / m; close((a.x * (1 - f) + b.x * f) * (1 - k) + (d.x * (1 - f) + c.x * f) * k, (a.z * (1 - f) + b.z * f) * (1 - k) + (d.z * (1 - f) + c.z * f) * k, 0.5); } }
      for (const i of own) shut(i);
      for (const g of lone) {
        const door = { x: g.x + sin(g.yaw) * 1.5, z: g.z + cos(g.yaw) * 1.5 }, start = [7, 10, 13, 17].map((d) => of(g.x + sin(g.yaw) * d, g.z + cos(g.yaw) * d)).find((i) => i >= 0 && !own.has(i)); if (start === undefined) continue;
        // Not on boards along his own shore, beside the street he could have walked on: then another way, or none.
        for (let go = 0; go < 4; go++) {
          search([start]); let best = -1; for (let i = 0; i < what.length; i++) { if (!what[i] || !(cost[i]! < (best < 0 ? OUT_M : cost[best]!))) continue; const p = at(i); if (hypot(p.x - g.x, p.z - g.z) > 15 && !own.has(i)) best = i; }
          if (best < 0) break; const path = pathTo(best), way = [door, ...path.map(at)].reverse(), wrong = bridged(evenly(smooth(way), 4), o.spans)?.spans.find((s) => t.streets.some((q) => evenly(q.line.points, 4).some((p, i, l) => { const n = l[i + 1]; return !!n && hypot(p.x - s.x, p.z - s.z) < SHORE_M && Math.abs((n.x - p.x) * sin(s.yaw) + (n.z - p.z) * cos(s.yaw)) > 0.7 * hypot(n.x - p.x, n.z - p.z); })));
          if (wrong) { for (const i of path) { const p = at(i); if (hypot(p.x - wrong.x, p.z - wrong.z) < wrong.long && deep(i)) shut(i); } continue; }
          if (tread(way, what[best] === ROAD, `${h.square.x} gate ${Math.round(g.x)} ${Math.round(g.z)}`)) for (const i of path) if (!what[i]) { what[i] = TRODDEN; again(i); }
          break;
        }
      }
    }
  }
  function tread(way: Spot[], fromRoad: boolean, id: string): boolean {
    way = smooth(way);
    const laid = bridged(roundLips(region, evenly(way, 4)), o.spans); if (!laid) return false;
    const rng = mulberry32(hashString(`${id} approach ${Math.round(way[0]!.x)} ${Math.round(way[0]!.z)}`)), fifth = (v: number): number => Math.round(v * 5) / 5, { lane } = laid;
    // Its corners are cut, and beyond a corner there may be a wall: then not this way.
    if (feet) { let over = false; for (let i = 1; i < lane.length; i++) if (astray(feet, lane[i - 1]!, lane[i]!, 1.5) > 2) { const k = of(lane[i]!.x, lane[i]!.z); if (k >= 0 && what[k] !== ROAD) { strays.add(k); over = true; } } if (over) return false; }
    o.spans.push(...laid.spans); o.ways.push(lane); trodden.push(lane);
    // Closer than they are wide, or it is a string of beads and no track.
    for (const q of evenly(lane, 2.8)) { if (contRoadDistance(q.x, q.z) > 0.5 && (waterAt(q.x, q.z)?.depth ?? 0) <= TOO_DEEP) o.worn.push({ x: fifth(q.x + (rng() - 0.5) * 0.7), z: fifth(q.z + (rng() - 0.5) * 0.7), r: fifth(TREAD_M + rng() * 0.4) }); }
    for (let i = 0; i < lane.length; i += 2) o.clearings.push({ x: fifth(lane[i]!.x), z: fifth(lane[i]!.z), r: TREAD_M + 2 });
    for (let i = o.planted.length - 1; i >= 0; i--) { const t = o.planted[i]!; if (lane.some((q) => Math.abs(q.x - t.x) < 3 && Math.abs(q.z - t.z) < 3)) o.planted.splice(i, 1); }
    if (fromRoad && lane.length > 5) for (const k of [2, 3, 4]) { const p = lane[k]!, q = lane[k + 1]!, l = hypot(q.x - p.x, q.z - p.z) || 1, side = rng() < 0.5 ? 1 : -1, x = p.x - ((q.z - p.z) / l) * side * 2.7, z = p.z + ((q.x - p.x) / l) * side * 2.7; if (contRoadDistance(x, z) < 2.1 || waterAt(x, z) || o.tilled(x, z, 1)) continue; o.structures.push({ kind: 'signpost', x: fifth(x), z: fifth(z), yaw: Math.round(atan2(p.x - q.x, p.z - q.z) * 100) / 100, s: 1, seed: Math.floor(rng() * 240) }); break; }
    return true;
  }
}
