import { atan2, cos, sin } from '../exact.ts';
import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import type { RegionId } from '../continent/api.ts';
import { encloseSteps } from '../realm/walls.ts';
import { hashString, mulberry32 } from '../rng.ts';
import type { CultureId } from '../settlements/cultures.ts';
import { Ground, fence, furnish, green, halvesOf, overgrown } from './furnish.ts';
import { ON_MARKET, setCamp, setMarket, type MarketSpots } from './market.ts';
import { CORNERED, ELSEWHERE, HOMES, THIN, askedFor, cutPlots, isPlaced, undivided } from './plots.ts';
import { hypot, Grid, Line, clash, deepIn, cornersOf, evenly, far, from, mix, offPiece, seenFrom, toPiece, toRim, within, type Pt, type Rect } from './shape.ts';
import { placesOf, setPlaces, type Places } from './growing.ts';
import { ASIDE, gateAt, signsOf } from './landmarks.ts';
import { REACH, halfAt, layWays, rooted, type Net, type Ways } from './streets.ts';
import { outward } from './outward.ts';
import { plant } from './trees.ts';
import type { Door, Market, Placed, Plot, Steps, Street, Strip, Town, TownInput, TownLand } from './types.ts';

/**
 * How a place is made. Ways first, then the green or the market, then plots, then whatever stands on them, then the wall round all of
 * it, the open fields outside, and last trees and bushes on every corner nobody has asked for. All of it follows from what is asked (TownInput) and from
 * the land; nothing is kept, nobody draws it, and whoever asks again gets the same town, stone by stone. In plain words:
 * docs/TOWNS.md.
 */
export function buildTown(o: TownInput, land: TownLand, look: { culture: CultureId; region: RegionId | null }): Town { for (const job = townSteps(o, land, look); ;) { const q = job.next(); if (q.done) return q.value; } }
/** What never changes in a town that grows, worked out once: where it lies, its ways, everybody's ground, and what stands where in the middle. */
export interface TownBase { readonly x: number; readonly z: number; readonly ways: Ways; readonly plots: Plot[]; readonly missing: readonly string[]; readonly places: Places | null }
/** For the largest it may ever become. Whoever asks for it at another stage, or with other buildings, gets the same. */
export function* planSteps(asked: TownInput, land: TownLand): Steps<TownBase> {
  const o: TownInput = { ...asked, stage: asked.most, wall: 'palisade' }, base = yield* laid(o, land), { net, market } = base.ways; yield;
  const g = new Ground(land, (p) => net.edge(p)); for (const s of net.streets) blockStreet(g, s);
  if (market) for (const s of net.streets) for (const at of [0, s.line.length]) { const p = s.line.on(at); if (toRim(market.rim, p) < 3) g.keep(p.x, p.z, s.half + s.more + 0.4); }
  for (const p of base.plots) if (!market || far(p, market) < market.hx + 24) g.block(boxOfPlot(p));
  yield; return { ...base, places: placesOf({ ...o, x: base.x, z: base.z }, market, g, net.streets.filter((s) => s.kind === 'main')) };
}
function* laid(asked: TownInput, land: TownLand): Steps<TownBase> {
  const o = asked.here ? asked : rooted(asked, land), luck = (what: string) => mulberry32(hashString(`${o.id}:${what}`)), ways = yield* layWays(o, land, luck('ways')); yield;
  const { plots, missing } = yield* cutPlots(o, ways, luck('plots')); return { x: o.x, z: o.z, ways, plots, missing, places: null };
}
/** The same in small pieces, for whoever must not be kept waiting: a browser that has a picture to draw, a server with a tick to keep. */
export function* townSteps(asked: TownInput, given: TownLand, look: { culture: CultureId; region: RegionId | null }, plan?: TownBase): Steps<Town> {
  // Two that lie close together have settled long ago whose field ends where.
  const theirs = asked.beside, land: TownLand = theirs?.length ? { ...given, taken: (x, z) => theirs.some((s) => hypot(s.x - x, s.z - z) < hypot(asked.x - x, asked.z - z) * s.share) || !!given.taken?.(x, z) } : given;
  const luck = (what: string) => mulberry32(hashString(`${asked.id}:${what}`)), base = plan ?? (yield* laid(asked, land)), o: TownInput = { ...asked, x: base.x, z: base.z }, { net, market: place } = base.ways, wanted = askedFor(o).filter((q) => q.from <= o.stage).map((q) => q.kind);
  // A town that grows has its plan for good; what stands on it, and that its green is a green still, belongs to the day.
  const market = place && base.places ? { ...place, green: o.stage <= 4 } : place, missing = [...base.missing], signs = signsOf(base.places ? base.plots : [], place ?? o, o.stage, (p, w, d) => ASIDE.some((u) => { const hs = [-0.5, 0, 0.5].flatMap((k) => [0.02, 0.35, 0.7, 1].map((v) => { const c = from(p, u + k * w, -0.5 - v * d); return land.wet(c.x, c.z) || land.taken?.(c.x, c.z) || net.edge(c) < 0.05 || toRim(p.quad, c) > 2.4 ? NaN : land.height(c.x, c.z); })); return Math.max(...hs) - Math.min(...hs) < 5; }), (x, z) => land.height(x, z)), all = base.places ? base.plots.map((p): Plot => { const s = p.lot === undefined ? signs.get(p.id) : o.stands?.[p.lot]; return { ...p, ...(p.lot === undefined ? (s?.state ? { state: s.state } : {}) : { state: s ? s.state : 'free' }), kind: s?.kind ?? p.kind }; }) : base.plots;
  yield; const g = new Ground(land, (p) => net.edge(p)), here = net.streets.filter((s) => s.from <= Math.max(3, o.stage));
  for (const s of here) blockStreet(g, s);
  // Where a street comes out on the market place one has to get past.
  if (market) for (const s of here) for (const at of [0, s.line.length]) { const p = s.line.on(at); if (toRim(market.rim, p) < 3) g.keep(p.x, p.z, s.half + s.more + 0.4); }
  // What people live in: every plot somebody has moved into by now, and next to them the ones that are only used.
  const now = o.stage < 3 ? [] : all.filter((p) => p.from <= o.stage), farms = o.most >= 5 && o.stage <= 4 ? undivided(now) : now, /* In a village nobody lives on five paces of ground: what is too narrow for a farm is a garden until the town comes. */ thin = (p: Plot): boolean => base.places !== null && o.stage <= 4 && p.lot === undefined && p.kind === null && p.w < THIN, lived = farms.filter((p) => !thin(p)), close = (p: Plot): boolean => lived.some((q) => far(p, q) < 46), used = o.stage < 3 ? [] : [...farms.filter(thin), ...all.filter((p) => p.from > o.stage && net.streets[p.street] !== undefined && net.streets[p.street]!.from <= o.stage && close(p))], plots = [...lived, ...used];
  for (const p of lived) { furnish(g, p, { input: o, stage: o.stage }); yield; }
  for (const p of used) { p.use = 'orchard'; green(g, p, o); }
  // The market comes last: whoever sells there has to leave the doors free.
  const spots: MarketSpots = base.places ? setPlaces(g, base.places, market, o, new Set(wanted.filter((k) => ON_MARKET.has(k))), luck('market')) : o.stage < 3 ? setCamp(g, o, luck('camp')) : market ? setMarket(g, market, o, wanted.filter((k) => ON_MARKET.has(k)), luck('market'), here) : bare(o);
  yield;
  // Whoever has a corner takes it before anybody plants a hedge there or leaves a barrel.
  if (o.stage >= 6) yield* corners(g, o);
  yield;
  for (const p of plots) { yield; if (p.kind !== 'chapel') fence(g, p, o, o.most >= 5 && p.address !== 'lane' ? back(g, p) : 0.5, !plots.some((q) => q !== p && p.street === q.street && far(p.quad[1], q.quad[0]) < 0.6)); }
  for (const p of plots) { overgrown(g, p, mulberry32(p.seed + 77)); yield; }
  if (o.stage >= 3) named(g, wanted, missing); else missing.length = 0;
  if (o.stage >= 6) yield* arches(g, here, o);
  lamps(g, o);
  yield;
  // ── Round it, and at the gates ──
  const mid: Pt = market ?? o, boxes: Rect[] = plots.map(boxOfPlot), open = market ? hypot(market.hx, market.hz) : 8, gates: Door[] = []; let rim: readonly Pt[] | null = null, r = plots.reduce((m, p) => Math.max(m, ...p.quad.map((q) => far(q, o))), open + 4);
  if (o.wall && plots.length > 0) {
    const wall = yield* encloseSteps(o.wall, mid, boxes, here.map((s) => ({ points: s.line.points as Pt[], half: s.half + s.more, inner: s.kind !== 'main' })).concat(o.postern === undefined ? [] : [{ points: Array.from({ length: Math.ceil(r * 0.7) }, (_, i): Pt => ({ x: mid.x + sin(o.postern!) * (open + 6 + i * 2), z: mid.z + cos(o.postern!) * (open + 6 + i * 2) })), half: 1.4, inner: false }]), open, luck('wall'));
    yield;
    const roads = here.filter((s) => s.kind === 'main').map((s) => s.line);
    for (const q of wall.pieces) { const w = base.places ? { ...q, kind: gateAt(q.kind, q, roads, o.stage) } : q; g.structures.push(w); g.block({ x: w.x, z: w.z, yaw: w.yaw, ...halvesOf(w.kind, w.s) }); } gates.push(...wall.gates); rim = wall.line; r = Math.max(r, ...wall.line.map((p) => far(p, o)));
  } else for (const s of here.filter((q) => q.kind === 'main')) for (const end of [0, 1] as const) if (s.out[end]) { const at = lastHouse(plots, s, end, o), p = s.line.on(at), d = s.line.dir(at), k = end ? 1 : -1; gates.push({ x: p.x, z: p.z, yaw: atan2(d.ux * k, d.uz * k) }); }
  for (const q of gates) { g.keep(q.x, q.z, 4.5); const p = POSTS.map(([u, v]) => from(q, u, v)).find((c) => !land.wet(c.x, c.z) && Math.abs(land.height(c.x, c.z) - land.height(q.x, q.z)) < 1.8); if (p) g.put('signpost', p.x, p.z, q.yaw, { large: true, seed: hashString(o.id) % 97 }); }
  yield;
  outskirts(g, o, wanted, rim ?? hullOf(o, r), here, missing, luck('fields'));
  yield;
  if (o.stage >= 3) about(g, wanted, here, market, rim, o, missing, luck('about'));
  yield;
  if (o.stage >= 3) landing(g, wanted, here, market ?? o, missing, luck('landing'));
  const strips = yield* furlongs(g, o, net.streets, plots, rim, luck('furlongs'));
  for (const [i, k] of wanted.filter((q) => q === 'field').entries()) { const q = strips[(i * 5 + 2) % Math.max(1, strips.length)]; if (q) g.door(k, { ...q.points[0]!, yaw: 0 }); else missing.push(k); }
  // A town of the realm gets the ways to its gates from the country (realm/approach.ts). Where people found one there is nobody else to tread them.
  if (base.places) for (const q of gates) { const s = here.filter((v) => v.kind === 'main').map((v) => ({ v, n: v.line.near(q) })).sort((a, b) => a.n.d - b.n.d)[0]; if (!s || s.n.d > 4) continue; const l = s.v.line, off = (d: number): number => far(l.on(Math.max(0, Math.min(l.length, s.n.s + d))), mid); for (const p of outward(land, l, s.n.s, off(8) > off(-8) ? 1 : -1, strips, o.stage > 6 ? 1.9 : o.stage > 5 ? 1.55 : 1.2, (c) => (far(c, q) > 5 && !!rim && within(rim, c.x, c.z)) || plots.some((k) => Math.abs(k.x - c.x) < 40 && Math.abs(k.z - c.z) < 40 && toRim(k.quad, c) < 1))) { g.paths.push(p); for (const c of p.points) g.keep(c.x, c.z, p.half + 0.8); } yield; }
  yield* fill(g, o, net, plots, rim, market, luck('green'));
  yield; yield* tidy(g); yield;
  const shown: Street[] = []; for (const s of here) { if (s.kind !== 'main' && !plots.some((p) => p.street === s.id) && upFace(land, s.line)) continue; shown.push(...trimmed(s, here, plots, rim, o)); yield; }
  return { input: asked, x: o.x, z: o.z, streets: shown, market: o.stage >= 3 ? market : null, plots, structures: g.structures, small: g.small, trees: g.trees.map((t) => plant(look.culture, look.region, t)), paths: g.paths, patches: g.patches, strips, doors: g.doors, gates, ...{ wake: spots.wake, stone: spots.stone }, chest: chestOf(g, spots), r, out: Math.max(r, ...strips.flatMap((q) => q.points.map((p) => far(p, o)))), missing };
}

/** The last look round, for what one plot has put into another or a wall into the street. */
function* tidy(g: Ground): Steps<void> {
  const houses = g.structures.filter((s) => s.plot !== undefined).map((s) => ({ s, q: cornersOf({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) }, -0.1) })), solid = (s: Placed): boolean => FOOTPRINTS[s.kind].k !== 'none' && FOOTPRINTS[s.kind].k !== 'gate';
  const bad = (s: Placed): boolean => solid(s) && ((g.edge(s) < -0.26 || cornersOf({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) }, -0.05).some((p) => g.edge(p) < -0.26)) && !STANDS_THERE.has(s.kind) || houses.some((h) => h.s !== s && Math.abs(h.s.x - s.x) < 12 && Math.abs(h.s.z - s.z) < 12 && clash(cornersOf({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) }), h.q, 0) && !WALLS.has(s.kind)));
  for (const l of [g.small, g.structures]) for (let i = l.length - 1; i >= 0; i--) { if (i % 40 === 0) yield; if (l[i]!.plot === undefined && bad(l[i]!)) l.splice(i, 1); }
}
/** What may stand on a street, and what may touch a house. */
const STANDS_THERE: ReadonlySet<StructureKind> = new Set<StructureKind>(['lamp_post', 'signpost', 'rain_barrel', 'sack_heap', 'ale_pole', 'bollard', 'lane_arch', 'corner_front', 'outer_stair']), WALLS: ReadonlySet<StructureKind> = new Set<StructureKind>(['low_wall', 'wattle', 'hedge', 'fence', 'palisade', 'stone_wall', 'ale_pole']);

/** Beside a gate, where the post with the arms may stand: on the right, or where that is water or a bank, on the left, or a little further out. */
const POSTS = [[4.8, 4.4], [-4.8, 4.4], [5.2, 8], [-5.2, 8]] as const;
/** Does it go up where nobody can walk? Then it is no lane, if nobody lives there. */
const upFace = (land: TownLand, l: Line): boolean => { let n = 0; for (let d = 1.5; d < l.length - 1.5; d++) { const a = l.on(d - 1.5), b = l.on(d + 1.5); if (Math.abs(land.height(a.x, a.z) - land.height(b.x, b.z)) > 3) n++; } return n > 2; };
/** A main street is one as far as the town goes. Beyond its gate it is the road it was before, and where it comes in by another gate, a street again. */
function trimmed(s: Street, here: readonly Street[], plots: readonly Plot[], rim: readonly Pt[] | null, o: TownInput): Street[] {
  if (s.kind !== 'main') return [s];
  const end = s.line.length, mid = s.line.near(o).s, piece = (lo: number, hi: number): Street => { const a = s.line.on(lo), b = s.line.on(hi); return { ...s, skip: lo, out: [lo > 0 || s.out[0], hi < end || s.out[1]], line: new Line([a, ...s.line.points.filter((_, i) => s.line.at[i]! > lo + 0.5 && s.line.at[i]! < hi - 0.5), b].map(({ x, z }) => ({ x, z }))) }; };
  if (!rim) {
    const met = here.filter((q) => q !== s).flatMap((q) => [0, q.line.length].map((at) => s.line.near(q.line.on(at))).filter((n) => n.d < 2.5).map((n) => n.s));
    return [piece(s.out[0] ? Math.min(lastHouse(plots, s, 0, o), ...met) : 0, s.out[1] ? Math.max(lastHouse(plots, s, 1, o), ...met) : end)];
  }
  const runs: [number, number][] = [], inside = (d: number): boolean => { const p = s.line.on(d); return within(rim, p.x, p.z); };
  // Where the wall cuts a corner the road is outside for a few paces only: that is still the same street.
  for (let d = mid % 1; d <= end; d++) if ((d < mid && !s.out[0]) || (d > mid && !s.out[1]) || inside(d)) { const run = runs[runs.length - 1]; if (run && d - run[1] < 25) run[1] = d; else runs.push([d, d]); }
  const own = runs.find(([a, b]) => a <= mid && b >= mid) ?? [mid + 1, mid - 1], cut = ([a, b]: readonly [number, number]): Street => piece(a < 1 ? 0 : a - 1.4, b > end - 1 ? end : Math.min(end, b + 1.4));
  return [cut(own as [number, number]), ...runs.filter((r) => r !== own && r[1] - r[0] > 12).map(cut)];
}
const hullOf = (o: TownInput, r: number): Pt[] => Array.from({ length: 16 }, (_, i) => ({ x: o.x + sin((i / 16) * 6.283) * (r + 3), z: o.z + cos((i / 16) * 6.283) * (r + 3) }));
/** Fields side by side where the ground outside is level, a barn by them, and the mill where the wind is. */
function outskirts(g: Ground, o: TownInput, wanted: readonly StructureKind[], rim: readonly Pt[], here: readonly Street[], missing: string[], r: () => number): void {
  /** Somebody has to carry the sacks there: neither through a ravine nor up a cliff. */
  const afoot = (p: Pt): boolean => { const q = here.map((s) => { const n = s.line.near(p); return { ...s.line.on(n.s), d: n.d }; }).sort((a, b) => a.d - b.d)[0]; if (!q) return true; const n = Math.max(2, Math.ceil(q.d / 2)); let h = land.height(p.x, p.z); for (let i = 1; i <= n; i++) { const c = mix(p, q, i / n), k = land.height(c.x, c.z); if (Math.abs(k - h) > (q.d / n) * 0.8 || land.wet(c.x, c.z)) return false; h = k; } return true; };
  const { land } = g, reach = Math.max(...rim.map((p) => far(p, o))) + 130, near = land.roads.flatMap((q) => q.points.flatMap((c, i) => (i > 0 && Math.abs(c.x - o.x) < reach && Math.abs(c.z - o.z) < reach ? [{ a: q.points[i - 1]!, c, half: q.half }] : []))), onRoad = (p: Pt, room: number): boolean => near.some(({ a, c, half }) => Math.abs(c.x - p.x) < 60 && Math.abs(c.z - p.z) < 60 && toPiece(p, a, c).d < half + room), placed: Rect[] = [];
  const spots: { p: Pt; yaw: number; out: number }[] = [];
  for (let i = 0; i < rim.length; i++) { const a = rim[i]!, b = rim[(i + 1) % rim.length]!, l = far(a, b), n = Math.max(1, Math.floor(l / 4)); for (let k = 0; k < n; k++) for (const out of [8.5, 13, 19, 25, 33]) { const m = mix(a, b, (k + 0.5) / n); for (const s of [1, -1]) { const p = { x: m.x + ((b.z - a.z) / l) * out * s, z: m.z - ((b.x - a.x) / l) * out * s }; if (!within(rim, p.x, p.z)) spots.push({ p, yaw: atan2(((b.z - a.z) / l) * s, (-(b.x - a.x) / l) * s), out }); } } }
  for (const kind of wanted) {
    if (!OUT.has(kind)) continue; const s = kind === 'field' ? 1.25 : 1, h = halvesOf(kind, s); let best: { p: Pt; yaw: number } | null = null, worst = Infinity;
    for (const q of spots) {
      const box: Rect = { ...q.p, yaw: q.yaw, hx: h.hx, hz: h.hz }, near = placed.length ? Math.min(...placed.map((c) => far(c, q.p))) : 0, up = kind === 'windmill' ? -(land.height(q.p.x, q.p.z) - land.height(o.x, o.z)) * 3 : 0, plain = q.out * 0.5 + (kind === 'windmill' ? 0 : near * 0.8) + up + r() * 5; if (plain >= worst || q.out < h.hz + 4) continue; const score = plain + (afoot(q.p) ? 0 : 200);
      if (score >= worst) continue;
      const hs = cornersOf(box).map((c) => (land.wet(c.x, c.z) || land.taken?.(c.x, c.z) || within(rim, c.x, c.z) ? Infinity : land.height(c.x, c.z))), roll = Math.max(...hs) - Math.min(...hs);
      if (hs.includes(Infinity) || roll > (kind === 'field' ? 3.2 : 2) || onRoad(q.p, Math.max(h.hx, h.hz) + 1.5) || !g.free(box, 0.5)) continue;
      best = q; worst = score;
    }
    if (!best) { missing.push(kind); continue; }
    g.put(kind, best.p.x, best.p.z, best.yaw + (kind === 'field' ? 0 : Math.PI), { s, seed: Math.floor(r() * 1e8), large: true, any: true }); placed.push({ ...best.p, yaw: best.yaw, ...h }); g.door(kind, { ...from({ ...best.p, yaw: best.yaw + Math.PI }, 0, h.hz + 1.3), yaw: best.yaw + Math.PI });
  }
}
/** What belongs outside, among the fields. */
const OUT: ReadonlySet<StructureKind> = new Set<StructureKind>(['windmill', 'haystack', 'scarecrow', 'burrow_hut', 'crypt']);

const bare = (o: TownInput): MarketSpots => ({ wake: { x: o.x + 3, z: o.z, yaw: o.yaw }, stone: { x: o.x, z: o.z + 5, yaw: o.yaw }, chest: { x: o.x - 4, z: o.z, yaw: o.yaw } });
const chestOf = (g: Ground, s: MarketSpots): Door | null => { const d = g.doors.get('storehouse'); return d ? { ...from(d, 1.9, -0.2), yaw: d.yaw } : g.doors.has('market') ? s.chest : null; };
function boxOfPlot(p: Plot): Rect { const c = { x: (p.quad[0].x + p.quad[1].x + p.quad[2].x + p.quad[3].x) / 4, z: (p.quad[0].z + p.quad[1].z + p.quad[2].z + p.quad[3].z) / 4 }; return { ...c, yaw: p.yaw, hx: Math.max(p.w, far(p.quad[2], p.quad[3])) / 2, hz: p.d / 2 }; }
/** How far behind the front the fence between two gardens begins: at the back of the house, where houses stand wall to wall, or a little behind the front. */
function back(g: Ground, p: Plot): number { const own = g.structures.find((s) => s.plot === p.id); if (!own) return 0.6; const h = halvesOf(own.kind, own.s), front = Math.abs((p.x - own.x) * sin(p.yaw) + (p.z - own.z) * cos(p.yaw)) - h.hz; return front < 1.2 ? front + h.hz * 2 + 0.3 : 0.6; }
/** Nothing is ever put on a street or a garden path. */
function blockStreet(g: Ground, s: Street): void { for (let i = 1; i < s.line.points.length; i += 2) { const a = s.line.points[i - 1]!, b = s.line.points[Math.min(i + 1, s.line.points.length - 1)]!, l = far(a, b); if (l > 0.1) g.block({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: atan2(b.x - a.x, b.z - a.z), hx: halfAt(s, s.line.at[i]!) - 0.1, hz: l / 2 + 0.1 }); } }
function lastHouse(plots: readonly Plot[], s: Street, end: 0 | 1, o: TownInput): number { const mid = s.line.near(o).s, ats = plots.map((p) => s.line.near(p)).filter((n) => n.d < 9).map((n) => n.s); return end ? Math.min(s.line.length - 1, Math.max(mid + 12, ...ats) + 9) : Math.max(1, Math.min(mid - 12, ...ats) - 9); }

const HOUSE_DOOR: ReadonlySet<string> = new Set<string>(['cottage', 'townhouse', 'fine_house', 'longhouse', 'gable_house', 'high_house', 'merchant_house', ...ELSEWHERE]);
/** The houses an author has asked for by no other name than "cottage": the nearest there are. */
function named(g: Ground, wanted: readonly StructureKind[], missing: string[]): void {
  for (const kind of [...HOMES, ...ELSEWHERE]) { const want = wanted.filter((k) => k === kind).length; for (let i = 0; i < want; i++) { const name = i === 0 ? kind : `${kind}#${i + 1}`; if (g.doors.has(name)) continue; const other = [...g.doors].filter(([n]) => HOUSE_DOOR.has(n.split('#')[0]!)), d = other[(i * 7 + 3) % Math.max(1, other.length)]; if (d) g.doors.set(name, d[1]); else missing.push(kind); } }
}

/** Where a lane leaves a street somebody has built a room over it, from his house to the one across: it costs no ground, and the lane is dry there. */
function* arches(g: Ground, here: readonly Street[], o: TownInput): Steps<void> {
  const r = mulberry32(hashString(`${o.id}:arches`)), steps = [...g.doors.values()], houses = g.structures.filter((s) => s.plot !== undefined).map((s) => ({ s, q: cornersOf({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) }) }));
  for (const s of here) if (s.kind !== 'main') for (const end of [0, 1] as const) {
    yield;
    const roll = r(); if (s.out[end] || s.line.length < 14) continue; const tip = s.line.on(end ? s.line.length : 0), met = here.find((q) => q !== s && q.line.near(tip).d < 0.6); if (!met || roll > (met.kind === 'main' ? 0.94 : 0.55)) continue;
    // As far in as the first houses that stand to both sides of it.
    for (let d = met.half + met.more + 1.9; d < Math.min(met.half + 17, s.line.length * 0.6); d += 0.8) {
      const at = end ? s.line.length - d : d, c = s.line.on(at), w = s.line.dir(at, 3), half = Math.max(halfAt(s, at - 1.4), halfAt(s, at + 1.4)), yaw = atan2(w.ux, w.uz), by = (k: number): boolean => houses.some((h) => [-0.9, 0.9].every((v) => within(h.q, c.x + w.uz * k * (half + 1.3) + w.ux * v, c.z - w.ux * k * (half + 1.3) + w.uz * v)));
      if (!by(1) || !by(-1) || steps.some((q) => { const [u, v] = seenFrom({ x: c.x, z: c.z, yaw }, q); return Math.abs(v) < 2.1 && Math.abs(u) < half + 1; })) continue;
      if (g.put('lane_arch', c.x, c.z, yaw, { s: (half + 0.08) / 1.9, seed: Math.floor(roll * 1e6), large: true, any: true })) {
        // The room over the lane is front enough for the corners it rests on.
        for (let i = g.small.length - 1; i >= 0; i--) { const q = g.small[i]!; if (q.kind !== 'corner_front' && q.kind !== 'outer_stair') continue; const [u, v] = seenFrom({ x: c.x, z: c.z, yaw }, q); if (Math.abs(v) < 3.6 && Math.abs(u) < half + 1.2) g.small.splice(i, 1); }
        break;
      }
    }
  }
}

/**
 * Whoever has a corner turns to both streets. A side wall that looks at a street gets a front of its own: a counter let down, a door
 * with steps, or stairs outside to whoever lives above. A bare gable is money left lying in the street.
 */
function* corners(g: Ground, o: TownInput): Steps<void> {
  const r = mulberry32(hashString(`${o.id}:corners`));
  for (const s of g.structures.filter((q) => q.plot !== undefined && CORNERED.has(q.kind))) for (const k of [1, -1] as const) {
    if (k > 0) yield;
    const { hx, hz } = halvesOf(s.kind, s.s), at = (u: number, v: number): Pt => from(s, k * (hx + u), v), v = hz - 2.5, roll = r();
    if ([-1.4, 0, 1.4].filter((q) => g.edge(at(1.2, v + q)) < 1.3).length < 2) continue;
    // As high as the floor of the house, which stands on the highest ground under it.
    let y = -Infinity; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const q = from(s, a * hx, b * hz); y = Math.max(y, g.land.height(q.x, q.z)); }
    // Flat against the wall it may hang over the street, as a sign does; only what really stands there is in the way, and somebody else's door.
    const free = (u: number, deep: number): boolean => { const c = at(u, v), box = cornersOf({ x: c.x, z: c.z, yaw: s.yaw + (k * Math.PI) / 2, hx: 1.55, hz: deep }); return ![...g.structures, ...g.small].some((q) => q !== s && FOOTPRINTS[q.kind].k !== 'none' && Math.abs(q.x - c.x) < 12 && Math.abs(q.z - c.z) < 12 && clash(box, cornersOf({ x: q.x, z: q.z, yaw: q.yaw, ...halvesOf(q.kind, q.s) }), 0)) && ![...g.doors.values()].some((d) => far(d, c) < 1.5); }, yaw = s.yaw + (k * Math.PI) / 2, p = at(0, v), more = { y: y + 0.02 };
    if (roll < 0.3 && [-1.9, 0, 1.9].every((q) => g.edge(at(1.1, v - 0.4 + q)) > -0.4) && free(0.62, 0.6)) { const q = at(0.62, v - 0.4); if (g.put('outer_stair', q.x, q.z, yaw, { seed: Math.floor(roll * 1e6), any: true, more })) continue; }
    if (free(0.3, 0.22) && g.put('corner_front', p.x, p.z, yaw, { seed: Math.floor(roll * 1e6), any: true, more })) g.keep(at(0.8, v).x, at(0.8, v).z, 0.9);
  }
}

/** Oil costs money. There is a light where strangers come after dark, at the inn and at the gate, and where somebody keeps watch. */
function lamps(g: Ground, o: TownInput): void {
  if (o.stage < 3) return;
  for (const [name, d] of g.doors) { const k = name.split('#')[0]!, by = k === 'inn' || k === 'watch_house' || k === 'guildhall' || (k === 'chapel' && o.stage >= 5); if (by) for (const u of [-1.9, 2.1, -2.6]) { const p = from(d, u, -0.35); if (g.edge(p) > -0.7 && g.put('lamp_post', p.x, p.z, d.yaw, { large: true, gap: 0.05 })) break; } }
}

/** Whatever else somebody has asked for by name and is too small for a plot: poles, racks, carts, awnings. At the edge of the green or the market, then along the streets near it, never in the way. */
function about(g: Ground, wanted: readonly StructureKind[], here: readonly Street[], market: Market | null, rim: readonly Pt[] | null, o: TownInput, missing: string[], r: () => number): void {
  const rest = wanted.filter((k) => !isPlaced(k) && !HOMES.has(k) && !ELSEWHERE.has(k) && !ON_MARKET.has(k) && !OUT.has(k) && !AT_WATER.has(k) && k !== 'field'); if (rest.length === 0) return;
  const mid: Pt = market ?? o, spots: { p: Pt; yaw: number; d: number }[] = [], look = (p: Pt): number => atan2(mid.x - p.x, mid.z - p.z);
  if (market) for (const side of market.sides) { const l = new Line(side); for (let at = 1.5; at < l.length - 1; at += 2.2) { const q = l.on(at), p = mix(q, mid, 1.7 / Math.max(2, far(q, mid))); spots.push({ p, yaw: look(p), d: far(p, mid) * 0.4 + r() * 6 }); } }
  for (const s of here) for (let at = 3; at < s.line.length - 2; at += 3.1) for (const side of [1, -1]) { const a = s.line.on(at), d = s.line.dir(at, 4), out = halfAt(s, at) + 1.5, p = { x: a.x + d.uz * side * out, z: a.z - d.ux * side * out }; spots.push({ p, yaw: atan2(-d.uz * side, d.ux * side), d: far(p, mid) + r() * 14 }); }
  spots.splice(0, spots.length, ...spots.filter((q) => far(q.p, mid) < REACH[o.stage]! && (!rim || toRim(rim, q.p) < -2)));
  if (market) { const m = Math.ceil(market.hx / 2.4), n = Math.ceil(market.hz / 2.2); for (let i = -m; i <= m; i++) for (let k = -n; k <= n; k++) { const p = from(market, i * 2.4, k * 2.2); if (toRim(market.rim, p) < -1.8) spots.push({ p, yaw: look(p) + Math.PI, d: 26 + r() * 20 }); } }
  spots.sort((a, b) => a.d - b.d);
  for (const k of rest) { const h = halvesOf(k); let i = -1; const step = (q: (typeof spots)[number]): Pt => from({ ...q.p, yaw: q.yaw }, 0, h.hz + 1.1);
    for (const [gap, before] of [[0.35, 0.5], [0.05, 0.5], [0.05, 0.25]] as const) if (i < 0) i = spots.findIndex((q) => !g.land.wet(q.p.x, q.p.z) && g.room(step(q).x, step(q).z, before) && g.put(k, q.p.x, q.p.z, q.yaw, { large: true, seed: Math.floor(r() * 1e8), gap }) !== null);
    // Wood and barrels stand in the yards as it is.
    if (i < 0) { if (!g.small.some((q) => q.kind === k)) missing.push(k); continue; } const [q] = spots.splice(i, 1); g.door(k, { ...step(q!), yaw: q!.yaw }); g.keep(step(q!).x, step(q!).z, 0.7); }
}

/** Stages, boats and nets, where the water comes nearest to where people are. A boat lies in the water and a stage along the bank, or they are not there. */
function landing(g: Ground, wanted: readonly StructureKind[], here: readonly Street[], mid: Pt, missing: string[], r: () => number): void {
  const want = wanted.filter((k) => AT_WATER.has(k)); if (want.length === 0) return;
  const { land } = g, banks: { p: Pt; from: Pt; ux: number; uz: number; d: number }[] = [];
  for (const s of here) for (let at = 2; at < s.line.length; at += 2.5) for (const side of [1, -1]) { const a = s.line.on(at), d = s.line.dir(at, 5), ux = d.uz * side, uz = -d.ux * side; if (land.wet(a.x, a.z)) continue; for (let w = 3; w < 26; w += 1) { const p = { x: a.x + ux * w, z: a.z + uz * w }; if (!land.wet(p.x, p.z)) continue; if (land.wet(p.x + ux * 2, p.z + uz * 2)) banks.push({ p, from: from({ ...a, yaw: atan2(ux, uz) }, 0, halfAt(s, at)), ux, uz, d: far(p, mid) }); break; } }
  banks.sort((a, b) => a.d - b.d); const taken: { p: Pt; r: number }[] = [];
  for (const kind of want) {
    const q = banks.find((b) => {
      const room = kind === 'dock' ? 5.4 : 2.6; if (taken.some((t) => far(t.p, b.p) < t.r + room)) return false;
      const out = kind === 'dock' ? 0.9 : kind === 'rowboat' ? 2.4 : -2.6, turn = atan2(b.ux, b.uz), c = { x: b.p.x + b.ux * out, z: b.p.z + b.uz * out, yaw: turn + Math.PI / 2 }, tips = [from(c, 0, room - 1.2), from(c, 0, 1.2 - room)], wet = tips.filter((t) => land.wet(t.x, t.z)).length;
      const step = { x: b.p.x - b.ux * 1.9, z: b.p.z - b.uz * 1.9 };
      if (kind === 'fish_rack' ? wet > 0 || land.wet(c.x, c.z) || !g.room(step.x, step.z, 0.55) : kind === 'rowboat' ? wet < 2 || !land.wet(c.x, c.z) : wet < 1) return false;
      if (!g.put(kind, c.x, c.z, kind === 'fish_rack' ? turn : c.yaw + (kind === 'rowboat' ? (r() - 0.5) * 0.24 : 0), { large: true, seed: Math.floor(r() * 1e6), gap: 0.1 })) return false;
      taken.push({ p: b.p, r: room }); if (kind !== 'rowboat' || g.room(step.x, step.z, 0.5)) g.door(kind, { ...step, yaw: turn + Math.PI });
      if (kind === 'dock') { g.paths.push({ points: [b.from, mix(b.from, step, 0.5), step], half: 0.8, laid: false }); g.patches.push({ ...step, yaw: turn, hx: 4.4, hz: 1.9, of: 'mud' }); for (const [k, u, v] of [['crates', -3.2, -0.6], ['barrels', 3, -0.4], ['sack_heap', -1.7, -1.4]] as const) { const t = from({ ...step, yaw: turn }, u, v); g.put(k, t.x, t.z, r() * 6, { seed: Math.floor(r() * 1e6), gap: 0.1 }); } }
      return true;
    }); if (!q) missing.push(kind);
  }
}
const AT_WATER: ReadonlySet<StructureKind> = new Set<StructureKind>(['dock', 'rowboat', 'fish_rack']);

/**
 * The open field. Beyond the last hedge the land lies in furlongs, and every furlong in strips, a man's morning each, long
 * because an ox team does not like to turn and bent because it has to. Next to each other lies what does not ripen at the
 * same time, so that no hail takes everything.
 */
export function* furlongs(g: Ground, o: TownInput, streets: readonly Street[], plots: readonly Plot[], rim: readonly Pt[] | null, r: () => number): Steps<Strip[]> {
  if (o.stage < 3 || plots.length === 0) return [];
  const { land } = g, like = o.fields ?? 'crops', want = like === 'none' ? 0 : Math.ceil([0, 0, 0, 3, 5, 4, 4, 5][o.stage]! * (like === 'paddocks' ? 0.5 : 1)), out: Strip[] = [], gone = new Grid<Pt>(12), quads = plots.map((p) => p.quad), roads = streets.filter((s) => s.kind === 'main' || s.from <= o.stage), crops = like === 'paddocks' ? (['hay', 'green', 'hay', 'plough', 'hay', 'green'] as const) : (['corn', 'plough', 'green', 'corn', 'stubble', 'corn', 'hay', 'green'] as const);
  const passing = land.roads.flatMap((w) => w.points.flatMap((b, i) => (i > 0 && Math.min(far(b, o), far(w.points[i - 1]!, o)) < 260 ? [{ a: w.points[i - 1]!, b, half: w.half }] : [])));
  // Round everything a circle first: most of the land has nothing to do with most of the town.
  const yards = quads.map((q) => { const c = mix(q[0], q[2], 0.5); return { q, c, r: Math.max(...q.map((k) => far(k, c))) }; }), ways = roads.map((s) => { const c = s.line.on(s.line.length / 2); return { s, c, r: Math.max(...s.line.points.map((k) => far(k, c))) }; }), wide = rim ? { c: rim.reduce((a, b) => ({ x: a.x + b.x / rim.length, z: a.z + b.z / rim.length }), { x: 0, z: 0 }), r: 0 } : null; if (wide && rim) wide.r = Math.max(...rim.map((k) => far(k, wide.c)));
  const passed = new Grid<{ a: Pt; b: Pt; half: number }>(12), REST = 8; for (const w of passing) { const r = w.half + REST; passed.add(w, Math.min(w.a.x, w.b.x) - r, Math.min(w.a.z, w.b.z) - r, Math.max(w.a.x, w.b.x) + r, Math.max(w.a.z, w.b.z) + r); }
  // What is quickly asked comes first: most of the land is full, and it does not matter of what.
  const clear = (p: Pt, room: number): boolean => !land.wet(p.x, p.z) && !gone.at(p.x, p.z).some((q) => far(q, p) < room + 4.6) && !passed.at(p.x, p.z).some((w) => offPiece(p.x, p.z, w.a, w.b) < w.half + room + 1) && g.room(p.x, p.z, room) && (!wide || far(wide.c, p) > wide.r + 8 + room || toRim(rim!, p) > 7 + room)
    && !yards.some((w) => { const r = w.r + room + 1.7; return Math.abs(w.c.x - p.x) < r && Math.abs(w.c.z - p.z) < r && far(w.c, p) < r && toRim(w.q, p) < room + 1.6; }) && !ways.some((w) => far(w.c, p) < w.r + w.s.half + w.s.more + room + 1.5 && w.s.line.closer(p, w.s.half + w.s.more + room + 1.4)) && !land.taken?.(p.x, p.z) && !land.kept?.(p.x, p.z) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, k]) => land.wet(p.x + i! * (room + 1.5), p.z + k! * (room + 1.5)));
  const size = plots.reduce((m, p) => Math.max(m, ...p.quad.map((q) => far(q, o))), 20); let found = 0;
  for (let i = 0; i < 90 && found < want; i++) {
    yield;
    const a = r() * 6.283, d = size * (0.55 + r() * 0.35) + i * 0.55, mid = { x: o.x + sin(a) * d, z: o.z + cos(a) * d }, turn = a + (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.5, long = 40 + r() * 22, n = 5 + Math.floor(r() * 4), bend = (r() < 0.5 ? 1 : -1) * (2.5 + r() * 3), ux = sin(turn), uz = cos(turn), strips: Strip[] = []; let v = 0, k = Math.floor(r() * 8);
    for (let s = 0; s < n; s++) {
      const half = 1.9 + r() * 0.9, c = v + half, m = Math.ceil(long / 2.5), pts = Array.from({ length: m + 1 }, (_, j): Pt => { const t = j / m - 0.5, q = c + bend * sin(t * Math.PI) * Math.abs(sin(t * Math.PI)); return { x: mid.x + ux * t * long + uz * q, z: mid.z + uz * t * long - ux * q }; });
      // As long as the ground lets it be: one strip ends at the brook, the next goes on.
      let run: Pt[] = [], best: Pt[] = []; for (let j = 0; j < pts.length; j++) { const p = pts[j]!, ok = clear(p, half) && (j === 0 || Math.abs(land.height(p.x, p.z) - land.height(pts[j - 1]!.x, pts[j - 1]!.z)) < 1.05); if (ok) run.push(p); if (!ok || j === pts.length - 1) { if (run.length > best.length) best = run; run = []; } }
      v += half * 2 + 0.35; if (best.length >= 8) strips.push({ points: best, half, crop: crops[k++ % crops.length]! }); else if (strips.length) break;
    }
    if (strips.length < 4) continue;
    found++; out.push(...strips); for (const s of strips) for (const q of s.points) gone.round(q, q, REST);
  }
  for (const s of out) {
    const l = new Line(s.points); for (let at = 2.2; at < l.length - 1.8; at += s.crop === 'hay' ? 9 : 3.9) {
      const p = l.on(at), d = l.dir(at, 3), yaw = atan2(d.uz, -d.ux) + Math.PI / 2; if (s.crop === 'corn' || s.crop === 'green') for (const side of [-1, 1]) g.put('corn', p.x + d.uz * side * s.half * 0.5, p.z - d.ux * side * s.half * 0.5, atan2(-d.uz, d.ux), { s: 1, seed: s.crop === 'green' ? 2 : side > 0 ? 0 : 1, any: true });
      else if (s.crop === 'hay' && r() < 0.8) g.put('haystack', p.x, p.z, yaw, { s: 0.62 + r() * 0.24, seed: Math.floor(r() * 1e6) });
    }
  }
  return out;
}

/** What is left between plots, streets and wall belongs to nobody, and so it grows: trees where there is room, bushes where there is less. */
function* fill(g: Ground, o: TownInput, net: Net, plots: readonly Plot[], rim: readonly Pt[] | null, market: Market | null, r: () => number): Steps<void> {
  if (o.stage < 3) return;
  const boxes = rim ? [] : plots.map(boxOfPlot), inside = (p: Pt): boolean => (rim ? deepIn(rim, p, 2) : boxes.some((q) => Math.abs(q.x - p.x) < 16 && Math.abs(q.z - p.z) < 16 && far(q, p) < 16)), size = plots.reduce((m, p) => Math.max(m, far(p, o) + p.d), 20) + 8, step = 4.6;
  for (let i = -Math.ceil(size / step); i <= size / step; i++) { yield; for (let k = -Math.ceil(size / step); k <= size / step; k++) {
    const p = { x: o.x + (i + (k % 2) * 0.5) * step + (r() - 0.5) * 1.8, z: o.z + k * step + (r() - 0.5) * 1.8 }, roll = r();
    if (!inside(p) || net.edge(p) < 0.9 || (market && toRim(market.rim, p) < 1) || plots.some((q) => Math.abs(q.x - p.x) < 34 && Math.abs(q.z - p.z) < 34 && within(q.quad, p.x, p.z)) || g.land.wet(p.x, p.z)) continue;
    if (roll < 0.62 && g.room(p.x, p.z, 1.9)) { if (!g.tree(p.x, p.z, 'about', roll / 0.62, 1.4)) continue; } else if (g.room(p.x, p.z, 0.8)) g.put('garden_bush', p.x, p.z, roll * 40, { s: 0.8 + roll * 0.5, seed: Math.floor(roll * 1e6), gap: 0.05 });
  } }
}
export { evenly };
