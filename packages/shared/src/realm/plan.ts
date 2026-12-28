import { isHere } from '../which.ts';
import { atan2, cos, hypot, sin, sq } from '../exact.ts';
import { CELL_M, type RegionId, type Site } from '../continent/api.ts';
import { contRoadDistance, contSlope, landInstalled, regionAt, theLand, waterAt } from '../continent/index.ts';
import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import { roundOf } from '../sense/clear.ts';
import { HOLDS } from '../war/defs.ts';
import { holdLayout } from '../war/layouts.ts';
import type { ScatterKind, Structure } from '../frontier/layout.ts';
import { addAll } from '../lists.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import type { PersonId } from '../vale/people.ts';
import type { ThingId } from '../vale/things.ts';
import type { PlaceRow, RegionContent } from './author.ts';
import { broughtPlan, packPlan, unpackPlan, written, type BakedPlan } from './bake.ts';
import { BOOKS, bookOf } from './books.ts';
import { piecesOf, roomOf } from './camps.ts';
import { onFloor, roomOf as insideOf } from '../vale/rooms.ts';
import type { At, CampLook, Want } from './draft.ts';
import { WADE, depthAt, dry, fits, landKey, seek, siteNamed, sitesOf, surveyOf, unevenness, wants, type Spot } from './ground.ts';
import { sizeOf } from './boxes.ts';
import { roomIn, tilledIn, townOf } from './builtTown.ts';
import { seenFrom, toRim } from '../town/shape.ts';
import { HUB_R, layOutHub, type Door, type HubPlan } from './hubs.ts';
import type { RealmId } from './ids.ts';
import { bridged, type Span } from './spans.ts';
import { toLines } from './quiet.ts';
import { LANE_CALM_M, laneBetween, laneDistance, roadEnds } from './lanes.ts';
import { NEAR_M, OFF_ROAD_M, RING_M, askedFor, capAt, baseOf, entryOf, toEntry } from './entry.ts';
import { fill } from './filling.ts';
import { spreads } from './grow.ts';
import { between } from './homestead.ts';
import { joinPlaces, waysHome } from './approach.ts';
import { arrive } from './arrivals.ts';
import { headsOf, sensible } from './sense.ts';
import { avenuesOf, wondersOf } from './wonders.ts';
import { aloftIn, feetIn, type Feet } from './aloft.ts';
import { afootIn, onFoot as footOf } from './foot.ts';
import { PINS, SHAPED } from './pins.ts';
import { COMPASS, edgeAt, outlineOf, type Outline } from './outline.ts';
import type { PlaceId } from './tale.ts';
import { evenly, wayBetween } from './ways.ts';

/**
 * Where everything in a region really is. Worked out once from what the author wrote and what the land is
 * like, the first time somebody asks, and always with the same result: the server, prediction, the pictures
 * and the map all come here. Every single thing draws its luck from its own name, so adding a camp does not
 * move the others.
 */
export interface Place { row: PlaceRow; outline: Outline; hub: HubPlan | null }
export interface Heart extends Spot { area: string; yaw: number }
export interface RealmSpawn extends Spot { enemy: EnemyId; level: number; roam: number; /** Which group it stands in. */ camp: number; /** Null: open country. */ area: PlaceId | null; named?: boolean; /** Lets people pass, and fights only when it is attacked. */ mild?: boolean; respawnMs?: number; /** Its other places, for a rare one. */ haunts?: readonly Spot[]; /** Back and forth along this. */ route?: readonly Spot[] }
export interface PlacedThing extends Door { id: ThingId }
export interface Clearing extends Spot { r: number }
export interface Planted extends Spot { kind: ScatterKind; s: number; seed: number }
export interface SafeSpot extends Spot { r: number; town: boolean; /** Metres to the end of its fields. */ fields?: number; /** Is there a way through here? Only for places that are no circle. */ through?(x: number, z: number): boolean }
export interface RegionPlan {
  region: RegionId; book: RegionContent;
  places: ReadonlyMap<string, Place>;
  structures: readonly Structure[];
  people: ReadonlyMap<PersonId, Door>;
  things: readonly PlacedThing[];
  /** What the author has put somewhere. What roams between is worked out per cell (cell.ts). */
  spawns: readonly RealmSpawn[];
  guards: readonly Door[]; villagers: readonly Spot[]; chests: readonly Door[];
  /** Where the dead wake up. */
  wakes: readonly Door[];
  /** Hubs that stand on ground nobody had a name for, as sites of their own, with a waystone like every other. */
  sites: readonly Site[];
  /** Site → where its waystone stands, now that there is a hub round it. */
  stones: Readonly<Record<string, Door>>;
  /** No enemy enters: hubs, and a few steps round everybody who lives outside one. */
  safe: readonly SafeSpot[];
  /** Nothing grows here. */
  clearings: readonly Clearing[];
  /** The way in, ten metres from point to point. */
  entry: readonly Spot[];
  /** Trees and stones somebody has put here, besides those that grow by themselves. */
  planted: readonly Planted[];
  /** Where in a place there is something to do that is done nowhere else: scripts/finds/lay.ts puts the finds of the kind `heart` there. */
  hearts: readonly Heart[];
  /** Cart tracks between hubs, four metres from point to point (lanes.ts). */
  lanes: readonly (readonly Spot[])[];
  /** Boards on piles where they cross water (spans.ts). */
  spans: readonly Span[];
  /** Squares of the wild layer's dice that lie where nobody gets up to (aloft.ts). */
  aloft?: readonly number[];
  /** Where one gets to on foot, for the open country (aloft.ts). */
  tread?: Feet;
  /** Who sits by the fire and who keeps watch is settled (alone.ts, back.ts), with a walk over the whole country: too much work for a server that starts. */
  stood?: true;
  /** Trodden by so many feet that the grass is gone: tracks and yards outside of the hubs. */
  worn: readonly Clearing[];
  /** What could not be put anywhere. The validator reads this out. */
  complaints: readonly string[];
}

let plans = new Map<RegionId, RegionPlan>(), plannedFor: readonly Site[] | null = null;
export function planOf(region: RegionId): RegionPlan | null {
  if (plannedFor !== landKey()) { plans = new Map(); plannedFor = landKey(); }
  const known = plans.get(region);
  if (known) return known;
  const book = isHere(region) ? bookOf(region) : undefined;
  if (!book) return null;
  // Worked out here or brought along, it goes through the same hands and comes out the same to the millimetre.
  const plan = broughtPlan(book) ?? freshPlan(book);
  plans.set(region, plan);
  return plan;
}

/** Worked out anew, whatever has been brought along. */
export const freshPlan = (book: RegionContent): RegionPlan => unpackPlan(JSON.parse(written(packPlan(settle(book)))) as BakedPlan, book);

/** Hostile groups keep this far from people and from where the dead wake up. */
const PEACE = 21;
/** Camps want ground that does not differ by more than so much within them. */
const LEVEL = 2.6;

/** Where an area lies that the rule would have put where nobody gets to (pins.ts). */
const pinned = (region: RegionId, name: string): Spot | null => { const p = landInstalled() ? PINS[region]?.places?.[name] : undefined; return p ? { x: p[0], z: p[1] } : null; };
/** Resolves "300 metres north-east of the mill, by the water" to a point. `byRule`: as if no area were pinned. */
export function createLocator(book: RegionContent, complain: (text: string) => void, byRule = false): { site(name: string): Site | undefined; /** The middle of an area. */ area(name: string): Spot; find(at: At, ok?: (x: number, z: number) => boolean, within?: number): Spot } {
  const places = new Map<string, Spot>(), busy = new Set<string>(), { id, draft } = book;
  const here = (x: number, z: number): boolean => dry(x, z) && regionAt(x, z) === id && contSlope(x, z, 3) < 0.5;
  const named = (name: string): Spot => {
    const known = places.get(name);
    if (known) return known;
    const own = draft.hubs[name]?.at ?? draft.areas[name]?.at, s = own ? undefined : siteNamed(id, name);
    if (s) return s;
    // A hub may be called what the site it stands on is called.
    if (busy.has(name)) { const same = siteNamed(id, name); if (same) return same; }
    if (!own || busy.has(name)) { complain(own ? `"${name}" lies by itself: its place leads back to it` : `nobody knows a place called "${name}"`); return surveyOf(id)?.middle ?? { x: 0, z: 0 }; }
    busy.add(name);
    const spot = (!byRule && !draft.hubs[name] && pinned(id, name)) || find(own);
    busy.delete(name);
    places.set(name, spot);
    return spot;
  };
  const find = (at: At, ok = here, within = at.within ?? 120): Spot => {
    const from = named(at.by);
    let { x, z } = from;
    if (at.dir) { x += sin(COMPASS[at.dir]) * (at.dist ?? 0); z += cos(COMPASS[at.dir]) * (at.dist ?? 0); }
    if (at.toward) { const to = named(at.toward), dx = to.x - from.x, dz = to.z - from.z, l = hypot(dx, dz) || 1, k = at.dist !== undefined && at.share === undefined ? at.dist / l : at.share ?? 0.5, off = at.aside ?? 0; x += dx * k - (dz / l) * off; z += dz * k + (dx / l) * off; }
    const wish = wants(at.want), wet = wish.includes('shallows'), good = wet ? (px: number, pz: number) => regionAt(px, pz) === id && fits('shallows', px, pz) > 0 : ok;
    if (wish.length === 0 && good(x, z)) return { x, z };
    const spot = seek({ x, z }, Math.max(within, wish.length ? 40 : 60), wish, good) ?? seek({ x, z }, within + 260, wish, good);
    if (!spot) complain(`no fit ground near "${at.by}"${at.dir ? ` (${at.dist} m ${at.dir})` : ''}${wish.length ? ` that is ${wish.join(' and ')}` : ''}`);
    return spot ?? { x, z };
  };
  // A hub that is called what its site is called stands on that site; any other hub or area of the name is a place of its own.
  const itself = (name: string): boolean => { const at = draft.hubs[name]?.at; return at !== undefined && at.by === name && !at.dir && !at.toward; };
  return { site: (name) => (!itself(name) && (draft.hubs[name] || draft.areas[name]) ? undefined : siteNamed(id, name)), area: (name) => (!byRule && pinned(id, name)) || find(draft.areas[name]!.at), find };
}

/** It is somebody's now, and no building of this place any more. Whatever counts the buildings counts one less from there on. */
function goes(hub: HubPlan, s: Structure): void {
  const at = hub.structures.indexOf(s); if (at < 0) return; const moved = (i: number): number => (i > at ? i - 1 : i);
  hub.structures.splice(at, 1); if (hub.open) hub.open = hub.open.filter((i) => i !== at).map(moved); if (hub.sills) hub.sills = hub.sills.map(([i, up]) => [moved(i), up] as const);
}

/** Outside its last hedge a village is open country: whoever comes from the next one walks up to the first house. */
function throughOf(hub: HubPlan): (x: number, z: number) => boolean { const t = townOf(hub)!; return (x, z) => !t.plots.some((p) => toRim(p.quad, { x, z }) < 2.5) && !t.strips.some((q) => q.points.some((p) => hypot(p.x - x, p.z - z) < q.half + 2)) && (!t.input.wall || t.gates.some((g) => { const [u, v] = seenFrom(g, { x, z }); return v > 2.5 && v < 60 && Math.abs(u) < v * 1.2 + 3; })); }

type Locator = ReturnType<typeof createLocator>;
interface HubSpot { name: string; h: RegionContent['draft']['hubs'][string]; spot: Spot }
const hubsIn = ({ draft }: RegionContent, find: Locator): HubSpot[] => Object.entries(draft.hubs).map(([name, h]) => ({ name, h, spot: find.find(h.at) }));
/** One of them laid out: at the land's own site if it has one there, or else on open ground. */
function hubAt({ id: region }: RegionContent, find: Locator, { name, h, spot }: HubSpot, hubs: readonly HubSpot[]): { id: RealmId; site: Site | undefined; exact: Site; plan: HubPlan } {
  const id: RealmId = `${region}:${name}`, site = find.site(h.at.by), exact = site && hypot(site.x - spot.x, site.z - spot.z) < 1 ? site : { id, kind: 'camp' as const, region, ...spot, yaw: (hashString(id) % 628) / 100, r: HUB_R[h.kind] };
  return { id, site, exact, plan: layOutHub(id, h, exact, hubs.filter((o) => o.name !== name).map((o) => ({ ...o.spot, kind: o.h.kind }))) };
}
/** Nearer than this to a gate, and one sees the road from there. */
const NEAR_ROAD_M = 25;
/** So far from its middle a town may have its last field. */
const TOWN_REACH_M = 230;
/** Towns of the neighbours that lie at the border of this country: their gardens and their corn do not end there. */
export function townsOver(region: RegionId): HubPlan[] {
  return BOOKS.flatMap((book) => {
    if (book.id === region) return [];
    const find = createLocator(book, () => {}), hubs = hubsIn(book, find);
    return hubs.filter(({ h, spot }) => h.kind !== 'camp' && Array.from({ length: 32 }, (_, i) => { const d = i % 2 ? TOWN_REACH_M : TOWN_REACH_M / 2; return regionAt(spot.x + sin(i * 0.196) * d, spot.z + cos(i * 0.196) * d); }).includes(region)).map((o) => hubAt(book, find, o, hubs).plan);
  });
}

function settle(book: RegionContent): RegionPlan {
  const { id: region, draft } = book, complaints: string[] = [], complain = (t: string): void => { complaints.push(t); }, find = createLocator(book, complain);
  const structures: Structure[] = [], clearings: Clearing[] = [], worn: Clearing[] = [], planted: Planted[] = [], hearts: Heart[] = [], spawns: RealmSpawn[] = [], people = new Map<PersonId, Door>(), things: PlacedThing[] = [], wakes: Door[] = [], sites: Site[] = [], stones: Record<string, Door> = {}, safe: SafeSpot[] = [], guards: Door[] = [], villagers: Spot[] = [], chests: Door[] = [];
  const places = new Map<string, Place>();
  /** What must not stand on top of each other, and how much room each wants. */
  const taken: Clearing[] = [];
  const clear = (x: number, z: number, r: number, keep = r): void => { clearings.push({ x, z, r }); taken.push({ x, z, r: keep }); };
  const roomy = (x: number, z: number, r: number): boolean => taken.every((t) => sq(t.x - x) + sq(t.z - z) > sq(t.r + r));
  /** Metres on foot, where the country is laid out by the rule for walls. */
  const feet = SHAPED.includes(region) && theLand().sampleGrid ? footOf(region) : null;
  const place = (name: string): Place => places.get(name.includes(':') ? name : `${region}:${name}`)!;

  // ── Hubs, then areas: an area may lie by a hub, and a hub by an area ──
  const hubs = hubsIn(book, find);
  for (const o of hubs) {
    const { name, h } = o, { id, site, exact, plan } = hubAt(book, find, o, hubs);
    places.set(id, { row: book.places[id]!, outline: { ...outlineOf(id, plan.square, plan.r + 10, { ragged: 0.08 }), long: 1.06 }, hub: plan });
    addAll(structures, plan.structures); addAll(guards, plan.guards); addAll(villagers, plan.villagers);
    // Beside a roadside stone nobody puts up a second one: that one moves in with them, and gets their name.
    const milestone = exact.id === id ? sitesOf(region).find((s) => s.kind === 'waystone' && !stones[s.id] && hypot(s.x - plan.square.x, s.z - plan.square.z) < 60) : undefined;
    if (exact.id === id && !milestone) sites.push({ id, kind: h.kind === 'camp' ? 'camp' : 'village', region, x: plan.square.x, z: plan.square.z, yaw: plan.stone.yaw, r: Math.round(plan.r), name: h.name });
    stones[milestone?.id ?? exact.id] = plan.stone;
    if (plan.chest) chests.push(plan.chest);
    wakes.push(plan.wake); safe.push({ ...plan.square, r: plan.r + 7, town: true, ...(plan.town ? { through: throughOf(plan), fields: plan.far ?? 0 } : {}) });
    // In a town nothing grows but what was planted. In a village trees stand between the houses.
    if (plan.town) {
      // Trees make way for plots and streets, and stand where nobody has asked for the ground.
      taken.push({ ...plan.square, r: plan.r + 12 }); for (const p of townOf(plan)!.plots) clearings.push({ x: (p.quad[0].x + p.quad[2].x) / 2, z: (p.quad[0].z + p.quad[2].z) / 2, r: hypot(p.w, p.d) / 2 + 1 }); for (const l of plan.lanes) clearings.push({ x: l.x, z: l.z, r: l.r + 2 }); clearings.push({ ...plan.square, r: 20 }); for (const q of townOf(plan)!.strips) for (const [i, p] of q.points.entries()) if (i % 2 === 0) { clearings.push({ x: p.x, z: p.z, r: q.half + 2.4 }); taken.push({ x: p.x, z: p.z, r: q.half + 1 }); }
    } else clear(plan.square.x, plan.square.z, h.kind === 'town' || h.kind === 'city' ? plan.r + 3 : 14, plan.r + 12);
    for (const s of plan.structures) { const f = sizeOf(s.kind, s.s); clearings.push({ x: s.x, z: s.z, r: hypot(f.hx, f.hz) + 2 }); }
    if (plan.doors.size === 0) complain(`hub "${name}": nothing could be built there`);
    if (plan.town) for (const k of townOf(plan)!.missing) if (h.build.some((b) => b.split('*')[0] === k)) complain(`hub "${name}": no room for ${k}`);
    else for (const want of new Set(h.build)) { const [kind, n = '1'] = want.split('*'), have = plan.structures.filter((s) => s.kind === kind).length; if (have < Number(n)) complain(`hub "${name}": room for ${have} of ${n} ${kind}`); }
  }
  for (const [name, a] of Object.entries(draft.areas)) { const id: RealmId = `${region}:${name}`; places.set(id, { row: book.places[id]!, outline: outlineOf(id, find.area(name), a.r, a), hub: null }); }

  const entry = entryOf(book, (name) => places.get(`${region}:${name}`)?.hub?.square, complain);
  // ── The tracks people use every day: from gate to gate, whichever two are nearest on foot. First come, so that everything else keeps off them ──
  const spans: Span[] = [], lanes = (draft.lanes ?? []).flatMap(({ from, to }): Spot[][] => {
    const out = (name: string, far: Spot): Spot[] => { const h = places.get(`${region}:${name}`)?.hub; if (!h) return []; const l = h.gates.map((g) => ({ x: g.x + sin(g.yaw) * 4, z: g.z + cos(g.yaw) * 4 })); if (l.length) return l; const d = hypot(far.x - h.square.x, far.z - h.square.z) || 1; return [{ x: h.square.x + ((far.x - h.square.x) / d) * h.r, z: h.square.z + ((far.z - h.square.z) / d) * h.r }]; };
    const a = places.get(`${region}:${from}`)?.hub?.square, ends = to === 'road' && a ? roadEnds(a, 900) : [], b = ends[0] ?? places.get(`${region}:${to}`)?.hub?.square, free = (x: number, z: number): boolean => regionAt(x, z) === region && safe.every((s) => !s.town || hypot(s.x - x, s.z - z) > s.r + 1 || s.through?.(x, z));
    // Round somebody's corn, if there is a way round, and round what the Host has felled and burnt about its holds.
    const theirs = a && b ? HOLDS.filter((h) => h.x > Math.min(a.x, b.x) - 400 && h.x < Math.max(a.x, b.x) + 400 && h.z > Math.min(a.z, b.z) - 400 && h.z < Math.max(a.z, b.z) + 400).flatMap((h) => holdLayout(h, 'host', 3).structures).map((s) => ({ x: s.x, z: s.z, r: roundOf(s) + 2.9 })) : [];
    const own = tilledIn([...places.values()].flatMap((p) => (p.hub ? [p.hub] : []))), round = (x: number, z: number): boolean => free(x, z) && !own(x, z, 4) && !theirs.some((s) => hypot(s.x - x, s.z - z) < s.r);
    const best = a && b ? out(from, b).flatMap((p) => (ends.length ? ends : out(to, a)).flatMap((q) => { const l = laneBetween(p, q, round) ?? laneBetween(p, q, free), w = l && bridged(l); return w ? [w] : []; })).sort((p, q) => p.lane.length + p.spans.length * 25 - q.lane.length - q.spans.length * 25)[0] : undefined;
    if (!best) { complain(`lanes: no way on foot from "${from}" to "${to}"`); return []; }
    addAll(spans, best.spans);
    for (const q of evenly(best.lane, 3)) { worn.push({ x: q.x, z: q.z, r: 2.1 }); taken.push({ x: q.x, z: q.z, r: 3 }); clearings.push({ x: q.x, z: q.z, r: 3 }); }
    return [best.lane];
  });
  // A lane of a town that comes to a brook too deep for a cart goes on over boards.
  for (const { hub } of places.values()) if (hub?.town) for (const s of townOf(hub)!.streets) addAll(spans, bridged(evenly(s.line.points, 2))?.spans ?? []);
  // Whoever lives where no road comes by has trodden one, and needs nobody to write that down for him. Only who is somewhere else next week leaves none.
  const lonely = [...places].flatMap(([id, p]) => { const h = p.hub, name = id.slice(region.length + 1); if (!h || draft.hubs[name]!.roving) return []; const gates = h.gates.length ? h.gates.map((g) => ({ x: g.x + sin(g.yaw) * 3, z: g.z + cos(g.yaw) * 3 })) : [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: h.square.x + sin(i * 0.785) * (h.r + 2), z: h.square.z + cos(i * 0.785) * (h.r + 2) })); return [h.square, ...gates].some((g) => contRoadDistance(g.x, g.z) < NEAR_ROAD_M || (lanes.length > 0 && toLines(lanes, g.x, g.z, NEAR_ROAD_M + 1) < NEAR_ROAD_M)) ? [] : [{ name, gates }]; });
  const climbs: Spot[][] = [];
  if (lonely.length) { const own = [...places.values()].flatMap((p) => (p.hub ? [p.hub] : [])), home = waysHome(region, lonely, lanes, own, tilledIn(own)); for (const w of home) {
    addAll(spans, w.spans); if (w.steep) climbs.push(w.lane); else lanes.push(w.lane);
    // The post with the arms stood where somebody has now trodden a way: it stands beside it.
    for (const q of own) for (const t of q.structures) if (t.kind === 'signpost') { let n = w.lane[0]!; for (const c of evenly(w.lane, 0.5)) if (hypot(c.x - t.x, c.z - t.z) < hypot(n.x - t.x, n.z - t.z)) n = c; const d = hypot(t.x - n.x, t.z - n.z); if (d >= 4.4) continue; const u = d > 0.1 ? (t.x - n.x) / d : cos(t.yaw), v = d > 0.1 ? (t.z - n.z) / d : -sin(t.yaw); t.x = Math.round((n.x + u * 4.4) * 20) / 20; t.z = Math.round((n.z + v * 4.4) * 20) / 20; }
    for (const q of evenly(w.lane, 3)) { worn.push({ x: q.x, z: q.z, r: 2.1 }); taken.push({ x: q.x, z: q.z, r: 3 }); clearings.push({ x: q.x, z: q.z, r: 3 }); } } for (const l of lonely) if (!home.some((w) => w.name === l.name)) complain(`hub "${l.name}": no way on foot to any road`); }
  // Ground that belongs to somebody else: where towns may be founded, waystones, bridges, doors of dungeons.
  for (const o of sitesOf(region)) { const r = { founding: o.r + 6, waystone: 7, bridge: o.r + 4, dungeon: 14, gate: 12 }[o.kind as 'gate']; if (r && roomy(o.x, o.z, 0)) taken.push({ x: o.x, z: o.z, r }); }

  // ── Somewhere in an area ──
  const onFoot = afootIn(region), steady = (x: number, z: number): boolean => dry(x, z) && regionAt(x, z) === region && contSlope(x, z, 3) < 0.55 && onFoot(x, z);
  const outOfTown = (x: number, z: number, far: number): boolean => safe.every((s) => hypot(s.x - x, s.z - z) > s.r + far);
  const somewhere = (area: string, rng: Rng, room: number, o: { deep?: number; road?: number; peace?: boolean; want?: readonly Want[]; flat?: boolean }): Spot | null => {
    const { outline } = place(area), wish = o.want ?? [], wet = wish.includes('shallows');
    let best: Spot | null = null, score = 0;
    // The strip where one can stand in the water is narrow: it takes more throws to hit it.
    for (let i = 0, most = wet ? 2400 : 420; i < most; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (o.deep ?? 0.92) * edgeAt(outline, a), x = outline.x + sin(a) * d, z = outline.z + cos(a) * d;
      if (wet ? regionAt(x, z) !== region || fits('shallows', x, z) === 0 : !steady(x, z)) continue;
      if (contRoadDistance(x, z) < (o.road ?? 6) || !roomy(x, z, room) || (o.peace && !outOfTown(x, z, 14)) || (o.flat && unevenness(x, z, room * 0.8) > LEVEL)) continue;
      const s = wish.length === 0 ? 1 : wish.reduce((sum, w, k) => sum + fits(w, x, z) / (k + 1), 0) + 0.01;
      if (s > score) { score = s; best = { x, z }; }
      if (score >= 1 || (i > 200 && best)) break;
    }
    return best;
  };
  /** Puts up a set piece. */
  const build = (look: CampLook | undefined, at: Spot, rng: Rng, keep = 0): void => {
    const yaw = rng() * Math.PI * 2, pieces = piecesOf(look, rng), c = cos(yaw), s = sin(yaw);
    for (const [kind, dx, dz, turn = 0, size = 1] of pieces) {
      const x = at.x + dx * c + dz * s, z = at.z - dx * s + dz * c, f = sizeOf(kind, size), r = hypot(f.hx, f.hz);
      if (!dry(x, z) || contRoadDistance(x, z) < r * 0.7) continue;
      structures.push({ kind, x, z, yaw: yaw + turn, s: size, seed: Math.floor(rng() * 1e9) });
      clearings.push({ x, z, r: r + 1.8 });
    }
    clear(at.x, at.z, pieces.length ? Math.min(12, roomOf(pieces)) : 3, Math.max(keep, roomOf(pieces)));
  };
  const freeOfWalls = (x: number, z: number, r = 0.8): boolean => { for (const s of Object.values(stones)) if (hypot(s.x - x, s.z - z) < 1.6 + r) return false; for (const s of structures) { if (Math.abs(s.x - x) > 12 || Math.abs(s.z - z) > 12) continue; const f = sizeOf(s.kind, s.s); if (hypot(s.x - x, s.z - z) < Math.max(f.hx, f.hz) + r) return false; /* A smithy's floor goes on under its eaves, and there one is indoors. */ const room = insideOf(s); if (room && onFloor(s, room, x, z, 0.45)) return false; }
    // Nor in what stands between the houses: a barrel, a hurdle, somebody's dung heap.
    for (const p of places.values()) if (p.hub?.town && hypot(p.hub.square.x - x, p.hub.square.z - z) < p.hub.r + 20 && roomIn(p.hub, x, z) < (r < 0.5 ? 0.68 : 0.98)) return false;
    return true; };
  const beside = (at: Spot, rng: Rng, from: number, to: number, ok: (x: number, z: number) => boolean = steady): Spot => { for (let i = 0; i < 60; i++) { const a = rng() * Math.PI * 2, d = from + rng() * (to - from), x = at.x + sin(a) * d, z = at.z + cos(a) * d; if (ok(x, z) && freeOfWalls(x, z)) return { x, z }; } return at; };

  // ── People: before their doors, or out in the country with a fire of their own ──
  const crowd = new Map<string, number>();
  for (const [name, d] of Object.entries(draft.people)) {
    const id = `${region}:${name}` as PersonId, rng = mulberry32(hashString(id)), home = places.get(`${region}:${d.at}`);
    if (!home) { complain(`${name} lives in "${d.at}", which is nowhere`); continue; }
    if (home.hub) {
      const { hub } = home, key = `${d.at}/${d.by ?? 'square'}`, n = crowd.get(key) ?? 0;
      crowd.set(key, n + 1);
      const door = d.by && d.by !== 'square' && d.by !== 'gate' ? hub.doors.get(d.by) : undefined;
      if (d.by && d.by !== 'square' && d.by !== 'gate' && !door) complain(`${name} stands at "${d.by}" in ${d.at}, which was not built`);
      const free = (x: number, z: number): boolean => dry(x, z) && freeOfWalls(x, z, 0.35) && [...people.values()].every((p) => hypot(p.x - x, p.z - z) > 3.6);
      let at: Door | null = null;
      // A board where work is posted is the board that stands there, not a second one beside it.
      if (d.board && door) {
        const near = structures.findIndex((s) => s.kind === 'notice_board' && hypot(s.x - door.x, s.z - door.z) < 4);
        if (near >= 0) { const [s] = structures.splice(near, 1); at = { x: s!.x, z: s!.z, yaw: s!.yaw }; goes(hub, s!); }
      }
      if (door && !at) for (const off of [1.7, -1.7, 3.6, -3.6, 0, 5.2, -5.2]) { for (const out of [0, 1.2, 2.4]) { const x = door.x + cos(door.yaw) * off + sin(door.yaw) * out, z = door.z - sin(door.yaw) * off + cos(door.yaw) * out; if (free(x, z)) { at = { x, z, yaw: door.yaw + (rng() - 0.5) * 0.5 }; break; } } if (at) break; }
      const gate = hub.gates[n % Math.max(1, hub.gates.length)], about: Spot = d.by === 'gate' && gate ? { x: gate.x - sin(gate.yaw) * 7, z: gate.z - cos(gate.yaw) * 7 } : door ?? hub.square;
      for (let i = 0; i < 90 && !at; i++) { const a = rng() * Math.PI * 2, r = 3 + i * 0.12, x = about.x + sin(a) * r, z = about.z + cos(a) * r; if (free(x, z)) at = { x, z, yaw: atan2(hub.square.x - x, hub.square.z - z) }; }
      people.set(id, at ?? { x: about.x, z: about.z, yaw: 0 });
      continue;
    }
    // Who waits by a place waits on this side of the wall: what is a stone's throw as the crow flies may be five minutes round the cliff.
    const walk = d.spot && !home.hub ? feet?.walk(home.outline) : undefined, on = (x: number, z: number): boolean => !walk || walk(x, z) < 1.8 * hypot(x - home.outline.x, z - home.outline.z) + 110;
    const at = d.spot ? find.find(d.spot, (x, z) => steady(x, z) && contRoadDistance(x, z) > 2.5 && roomy(x, z, 8) && on(x, z)) : somewhere(d.at, rng, 9, { road: 4, want: ['road'], flat: true }) ?? home.outline;
    build(d.camp ?? 'fire', at, rng);
    const spot = beside(at, rng, 1.6, 3.4);
    people.set(id, { ...spot, yaw: atan2(at.x - spot.x, at.z - spot.z) + Math.PI + (rng() - 0.5) });
    if (!safe.some((s) => hypot(s.x - at.x, s.z - at.z) < 30)) { safe.push({ x: at.x, z: at.z, r: 9, town: false }); wakes.push({ ...beside(at, rng, 3.5, 6), yaw: 0 }); taken.push({ x: at.x, z: at.z, r: PEACE }); }
  }

  // ── Those with a name, each in their own place; then the camps; then what is lying about ──
  let camp = 1;
  const stand = (who: readonly EnemyId[], at: Spot, level: number, area: PlaceId | null, rng: Rng, more: Partial<RealmSpawn> = {}): void => {
    const turn = rng() * Math.PI * 2;
    who.forEach((enemy, k) => { const a = turn + (k / who.length) * Math.PI * 2, full = who.length === 1 ? 0 : 1.6 + who.length * 0.35, /* Not over a bank that falls away into a tarn, nor up on a rock. */ d = [full, full * 0.5].find((r) => depthAt(at.x + sin(a) * r, at.z + cos(a) * r) <= WADE && onFoot(at.x + sin(a) * r, at.z + cos(a) * r)) ?? 0; spawns.push({ enemy, x: at.x + sin(a) * d, z: at.z + cos(a) * d, level, roam: 2.5, camp, area, ...more }); });
  };
  const levelIn = (area: string, o: readonly [number, number] | undefined, rng: Rng): number => { const [lo, hi] = o ?? place(area).row.levels ?? book.def.levels; return lo + Math.floor(rng() * (hi - lo + 1)); };
  for (const n of book.named) {
    const rng = mulberry32(hashString(`${region} named ${n.enemy}`)), spots: Spot[] = [];
    for (let i = 0; i < (n.places ?? 1); i++) {
      const at = n.at && i === 0 ? find.find(n.at, (x, z) => steady(x, z) && outOfTown(x, z, 16) && roomy(x, z, 8)) : somewhere(n.area, rng, 14, { deep: n.places ? 0.9 : 0.5, peace: true, flat: true })
        // Between walls there may be no such spot: then anywhere in the place, on ground that is less of a floor.
        ?? (SHAPED.includes(region) ? somewhere(n.area, rng, 10, { deep: 0.92, peace: true }) : null);
      if (!at) { complain(`no room for ${n.enemy} in ${n.area}`); continue; }
      build(n.look ?? 'bare', at, rng, 18);
      spots.push(at);
    }
    if (!spots[0]) continue;
    const at = beside(spots[0], rng, 0, 4);
    stand([n.enemy], at, n.level, n.area, rng, { named: true, roam: 1.5, respawnMs: (n.every ?? (n.places ? 25 : 3)) * 60_000, ...(spots.length > 1 ? { haunts: spots } : {}) });
    for (const g of n.guards) stand([g], beside(at, rng, 3.5, 6), Math.max(n.level - 1, 1), n.area, rng);
    camp++;
  }
  const put = (id: ThingId, at: Spot, rng: Rng): void => { things.push({ id, x: at.x, z: at.z, yaw: rng() * Math.PI * 2 }); clear(at.x, at.z, 1.6, 2.4); };
  book.camps.forEach((c, k) => {
    for (let i = 0; i < (c.n ?? 1); i++) {
      const rng = mulberry32(hashString(`${region} camp ${k} ${c.area} ${i}`)), room = Math.max(9, roomOf(piecesOf(c.look, mulberry32(1)))), hostile = c.who.length > 0, apart = (c.apart ?? 34) - room;
      const at = c.at && i === 0 ? find.find(c.at, (x, z) => steady(x, z) && roomy(x, z, room * 0.7) && (!hostile || outOfTown(x, z, 14))) : somewhere(c.area, rng, Math.max(room, apart), { peace: hostile, flat: true, want: wants(c.at?.want) }) ?? somewhere(c.area, rng, room, { peace: hostile, want: wants(c.at?.want) });
      if (!at) { complain(`no room for camp ${i + 1} (${typeof c.look === 'string' ? c.look : 'own layout'}) in ${c.area}`); continue; }
      build(c.look, at, rng, hostile ? Math.max(room, 15) : room);
      if (hostile) { /* nobody younger than his kind begins */ stand(c.who, beside(at, rng, 1.5, 3.5), Math.max(levelIn(c.area, c.levels, rng), ...c.who.map((w) => ENEMIES[w]?.level ?? 1)), c.area, rng); camp++; }
      for (const [t, n] of Object.entries(c.things)) for (let j = 0; j < n; j++) put(t as ThingId, beside(at, rng, 2.5, room, (x, z) => steady(x, z) && things.every((o) => hypot(o.x - x, o.z - z) > 1.8)), rng);
    }
  });
  for (const t of Object.values(book.things)) for (let i = 0; i < (t.draft.n ?? 0); i++) {
    const rng = mulberry32(hashString(`${t.id} ${i}`)), d = t.draft, want = wants(d.want), gap = (d.apart ?? 14) / 2;
    const at = d.at ? find.find({ ...d.at, want: d.at.want ?? d.want }, (x, z) => steady(x, z) && things.every((o) => hypot(o.x - x, o.z - z) > (d.apart ?? 6)) && freeOfWalls(x, z, 0.6), d.at.within ?? 40) : somewhere(d.area, rng, gap, { road: want.includes('road') ? 1 : 3, want });
    if (at) put(t.id, at, rng); else complain(`room for ${i} of ${d.n} "${t.name}" in ${d.area}`);
  }
  // ── A stone to wake up at wherever it is a long way to the nearest ──
  // Between walls the nearest as the crow flies may lie across a firth: there it is near only if feet say so.
  const homes = [...places.values()].filter((o) => o.hub);
  for (const p of places.values()) {
    if (p.hub) continue;
    const c = p.outline, near = c.r + 320, walk = feet?.walk(c), close = wakes.filter((w) => hypot(w.x - c.x, w.z - c.z) < c.r + 170); if (close.some((w) => !walk || walk(w.x, w.z) < near)) continue;
    const rng = mulberry32(hashString(`${p.row.id} wake`)), far = (o: Place): number => (walk ? walk(o.hub!.square.x, o.hub!.square.z) : hypot(o.outline.x - c.x, o.outline.z - c.z)), town = [...homes].sort((q, o) => far(q) - far(o))[0];
    // Where one comes in: between walls that is not where the settlement lies as the crow flies, and a stone on the wrong side of the wall is nobody's.
    const door = town && walk && far(town) < Infinity ? [...feet!.way(town.hub!.square, c) ?? []].reverse().find((q) => hypot(q.x - c.x, q.z - c.z) >= edgeAt(c, atan2(q.x - c.x, q.z - c.z)) * 1.02) : undefined;
    const a = door ? atan2(door.x - c.x, door.z - c.z) : town ? atan2(town.outline.x - c.x, town.outline.z - c.z) : 0, d = edgeAt(c, a) * 1.02, edge = door ?? { x: c.x + sin(a) * d, z: c.z + cos(a) * d };
    const ok = (x: number, z: number): boolean => steady(x, z) && contRoadDistance(x, z) > 2 && roomy(x, z, 6) && (!walk || walk(x, z) < near), at = seek(edge, 60, ['road', 'flat'], ok) ?? (walk ? seek(edge, 150, ['flat'], ok) : null);
    if (!at) continue;
    structures.push({ kind: 'waystone', x: at.x, z: at.z, yaw: a, s: 0.75, seed: hashString(p.row.id) });
    clear(at.x, at.z, 4, PEACE - 6);
    wakes.push({ ...beside(at, rng, 2, 3.5), yaw: a }); safe.push({ x: at.x, z: at.z, r: 8, town: false });
  }
  // ── Patrols ──
  book.patrols.forEach((p, k) => {
    const rng = mulberry32(hashString(`${region} patrol ${k}`)), a = find.find({ by: p.from }), b = find.find({ by: p.to }), road = evenly(wayBetween(a, b), 14),
      // Between walls the straight way across the country leads over them: then the one that feet would take.
      way = (SHAPED.includes(region) && theLand().sampleGrid && !road.every((q) => onFoot(q.x, q.z)) ? evenly(footOf(region).way(a, b) ?? road, 14) : road).filter((q) => outOfTown(q.x, q.z, 12) && dry(q.x, q.z) && onFoot(q.x, q.z));
    if (way.length < 3) { complain(`patrol ${k + 1}: no way from ${p.from} to ${p.to} outside of towns`); return; }
    stand(p.who, way[0]!, p.level, null, rng, { route: way, roam: 0 });
    camp++;
  });
  const ways: Spot[][] = [...climbs], bare: Clearing[] = [];
  if (spreads(book)) fill({
    region, book, places, taken, structures, clearings, worn, planted, hearts, lanes, ways, bare, spawns, people: [...people.values()], complain, steady, outOfTown, freeOfWalls, levelIn, build, put: (id, at, rng) => put(id as ThingId, at, rng),
    stand: (who, at, level, area, rng, mild) => { stand(who, at, level, area, rng, mild ? { mild: true } : {}); camp++; },
  });
  // Whoever stands beside a cart track lets people pass.
  if (lanes.length) spawns.forEach((s, i) => { if (!s.named && [s, ...(s.route ?? [])].some((q) => laneDistance(lanes, q.x, q.z) < LANE_CALM_M)) spawns[i] = { ...s, mild: true }; });
  // Along the way in nobody is stronger than the country begins, and nobody jumps at people on the road itself.
  if (entry.length) spawns.forEach((s, i) => {
    const d = Math.min(...[s, ...(s.route ?? [])].map((q) => toEntry(entry, q.x, q.z)));
    if (d >= RING_M) return;
    // Whoever has a name keeps their strength, but lets people pass if the road goes by their door.
    if (s.named) { if (d < OFF_ROAD_M * 2) spawns[i] = { ...s, mild: true }; return; }
    // Some kinds are stronger than that from the day they are born: then somebody else from here has the camp.
    const cap = capAt(book, d);
    // Unless a tale sends people here for this very kind: then it stays, a little way off, and lets others pass.
    if (d >= NEAR_M && baseOf([s.enemy]) > cap && askedFor(book, s.area, [s.enemy])) { spawns[i] = { ...s, level: baseOf([s.enemy]), mild: true }; return; }
    const own = s.area ? places.get(s.area)?.row.packs ?? [] : [], weak = baseOf([s.enemy]) <= cap ? null : [...own, ...book.wild.packs].filter((k) => k.who.length === 1 && baseOf(k.who) <= cap)[0]?.who[0] ?? null, enemy = weak ?? s.enemy;
    spawns[i] = { ...s, enemy, level: Math.max(baseOf([enemy]), Math.min(s.level, cap)), ...(d < OFF_ROAD_M ? { mild: true } : {}) };
  });
  const towns = [...[...places.values()].flatMap((p) => (p.hub ? [p.hub] : [])), ...townsOver(region)];
  const tracks = !spreads(book) ? [] : joinPlaces({ region, gates: new Map(avenuesOf({ book, hearts }).map((q) => [q.area, q])), coming: wondersOf({ book, hearts }).flatMap((w) => w.pieces), places, towns, hearts, spawns, structures, planted, clearings, worn, lanes, ways, spans, tilled: tilledIn(towns) });
  if (spreads(book)) arrive({
    region, tilled: tilledIn(towns), towns: towns.map((t) => ({ x: t.square.x, z: t.square.z, r: t.r })), structures, planted, clearings, lanes, ways, tracks, bare,
    feet: [...people.values(), ...things, ...wakes, ...guards, ...villagers, ...chests, ...hearts, ...Object.values(stones), ...sitesOf(region), ...spawns, ...spawns.flatMap((s) => (s.route ? evenly(s.route, 3) : []))],
  });
  const heads = headsOf(region, [...people.values(), ...wakes, ...things, ...structures.filter((q) => q.kind === 'waystone'), ...sitesOf(region).filter((q) => q.kind === 'waystone' || q.kind === 'bridge'), ...lanes.flatMap((l) => evenly(l, 4))]); addAll(structures, heads.springs); for (const s of heads.springs) clearings.push({ x: s.x, z: s.z, r: 6 * s.s });
  for (const s of heads.stones) { planted.push({ kind: 'boulder', x: s.x, z: s.z, s: Math.round(s.s * 100) / 100, seed: Math.abs(Math.round(s.x * 7 + s.z)) % 4096 }); clearings.push({ x: s.x, z: s.z, r: 2.5 }); }
  // Black thorn comes up where something is wrong with the ground. Everywhere else what grows over things is a bramble. (The small ones are glass that lightning has left in the sand.)
  if (!BLACK_THORN.has(region)) for (const q of structures) if (q.kind === 'thorn_wall' && q.s > 0.75) { q.kind = 'bramble'; q.s = Math.round(q.s * 78) / 100; }
  const laid = sensible({ region, book, places, structures, people, things, wakes, guards, chests, hearts, lanes, stones, towns }, ways);
  // (And no bench stands in a brook.)
  const all = [...laid.town, ...laid.own].filter((s) => s.kind !== 'bench' || (waterAt(s.x, s.z)?.depth ?? 0) < 0.25);
  // The clearing round a building goes with it, and grows over where nothing has been built after all.
  const went = new Map(laid.went.map((w) => [`${Math.round(w.from.x * 1000)} ${Math.round(w.from.z * 1000)}`, w]));
  for (let i = clearings.length - 1; i >= 0; i--) { const c = clearings[i]!, w = went.get(`${Math.round(c.x * 1000)} ${Math.round(c.z * 1000)}`); if (!w) continue; const f = sizeOf(w.from.kind, w.from.s); if (Math.abs(c.r - hypot(f.hx, f.hz) - 2) > 0.25) continue; if (w.to) clearings[i] = { x: w.to.x, z: w.to.z, r: c.r }; else clearings.splice(i, 1); }
  // Then what lies between the things: only where somebody has thought about what the places are made of.
  if (spreads(book)) addAll(all, between({ region, places, towns, standing: [...all, ...laid.others], own: laid.own, planted, clearings, worn, lanes, ways, bare, spawns, feet: [...people.values(), ...things, ...wakes, ...guards, ...villagers, ...chests], hearts }));
  // A foot is no more exact than twenty centimetres, and that is a third less to write down.
  const fifth = (v: number): number => Math.round(v * 5) / 5; worn.forEach((q, i) => { worn[i] = { x: fifth(q.x), z: fifth(q.z), r: fifth(q.r) }; });
  // Nor is the room a tree leaves; but what lies round a building follows from the building, and is not written down at all (bake.ts).
  const built = new Set(all.map((q) => `${Math.round(q.x * 1000)} ${Math.round(q.z * 1000)}`)); clearings.forEach((q, i) => { if (!built.has(`${Math.round(q.x * 1000)} ${Math.round(q.z * 1000)}`)) clearings[i] = { x: fifth(q.x), z: fifth(q.z), r: fifth(q.r + 0.05) }; });
  const aloft = aloftIn(region), tread = feetIn(region);
  return { region, book, places, structures: all, people, things, spawns, guards, villagers, chests, wakes, sites, stones, safe, clearings, worn, planted, hearts, lanes, spans, entry, complaints, ...(aloft ? { aloft } : {}), ...(tread ? { tread } : {}) };

}

const BLACK_THORN: ReadonlySet<RegionId> = new Set<RegionId>(['gloamwood', 'palewaste', 'cinderlands', 'stormcrown', 'wyrmspine', 'riven']);

/** Sorted into cells, for those who look at one at a time. */
export const cellKey = (cx: number, cz: number): number => (cx + 512) * 4096 + (cz + 512);
export const cellOf = (v: number): number => Math.floor(v / CELL_M);

/** Where a goal or anything else said by an author is, for whoever has to point at it. */
const spots = new WeakMap<At, Spot>();
export function spotOf(region: RegionId, at: At): Spot {
  const known = spots.get(at);
  if (known) return known;
  const book = bookOf(region), found = book ? createLocator(book, () => {}).find(at) : { x: 0, z: 0 };
  spots.set(at, found);
  return found;
}
