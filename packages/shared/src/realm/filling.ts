import { atan2, cos, hypot, sin, sq } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import { biomeAt, contHeight, contRoadDistance, contRoads, contSites, regionAt } from '../continent/index.ts';
import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import { growthDef } from '../continent/growth.ts';
import type { ScatterKind, Structure, StructureKind } from '../frontier/layout.ts';
import { FIND_LIST, findsNear } from '../finds/defs.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import { holdOn } from '../war/defs.ts';
import type { RegionContent } from './author.ts';
import { outOf, sizeOf } from './boxes.ts';
import { SHAPED } from './pins.ts';
import { roomOf } from './camps.ts';
import type { Piece, Want } from './draft.ts';
import { dry, fits, surveyOf, unevenness, wants, type Spot } from './ground.ts';
import { GROUNDS, homesOf, wished, type Ground, type GroundName, type GroundWish } from './grounds.ts';
import { beforeFigure, openGround, strokesAt } from './figures.ts';
import { growPlaces } from './grow.ts';
import { LANE_CLEAR_M, laneDistance } from './lanes.ts';
import { HEARTS, type HeartName } from './hearts.ts';
import { calmer } from './cell.ts';
import { grazes } from './open.ts';
import { lookouts, sees, tallIn } from './landmarks.ts';
import { fallsNear } from './falls.ts';
import { wouldBeClear, wouldBeDry, wouldBeSeen } from './wonders.ts';
import { edgeAt, heartOf, reachIn, type Outline } from './outline.ts';
import type { Clearing, Heart, Place, Planted, RealmSpawn } from './plan.ts';
import { remainsFor } from './remains.ts';
import type { PlaceId } from './tale.ts';
import { evenly } from './ways.ts';
import { toRim } from '../town/shape.ts';
import { townOf } from './builtTown.ts';

/**
 * What a place has grown by, and what fills it: the grounds its author has asked for (grounds.ts), trodden tracks from one to the
 * next with what is left of a hedge or a wall beside them, and small remains in between. Then the same, thinner, for the open
 * country. Runs last, and draws its luck from its own names: nothing the author has put somewhere moves for it.
 */
export interface Site { region: RegionId; book: RegionContent; places: Map<string, Place>; taken: Clearing[]; structures: Structure[]; clearings: Clearing[]; worn: Clearing[]; planted: Planted[]; hearts: Heart[]; lanes: readonly (readonly Spot[])[]; /** The paths that have been trodden here, for whoever has to keep them free (sense.ts). */ ways: Spot[][]; /** Turf with a picture in it, where nothing may stand. */ bare: Clearing[]; spawns: RealmSpawn[]; people: readonly Spot[]; complain(text: string): void;
  steady(x: number, z: number): boolean; outOfTown(x: number, z: number, far: number): boolean; freeOfWalls(x: number, z: number, r?: number): boolean;
  stand(who: readonly EnemyId[], at: Spot, level: number, area: PlaceId, rng: Rng, mild: boolean): void; levelIn(area: string, o: readonly [number, number] | undefined, rng: Rng): number;
  build(look: readonly Piece[], at: Spot, rng: Rng, keep: number): void; put(id: string, at: Spot, rng: Rng): void }

/** In a place there is something to see on every so many square metres. */
const SCENE_M2 = 85 * 85;
/** Ground may differ by so much under a house, a field and a small scene. */
const LEVEL = { house: 1.9, field: 1.7, scene: 2.6 };
/** Goes over uneven ground piece by piece, and nobody builds on it. */
const THIN: ReadonlySet<StructureKind> = new Set(['fence', 'hedge', 'low_wall', 'iron_fence', 'spike_wall', 'thorn_wall', 'barricade', 'abbey_wall', 'cliff', 'rubble', 'felled']);
/** Metres a track is wide, from its middle. */
const TRACK = 2.3;
/** Where there is a picture in the turf one leaves things where one stands and looks at it, a few paces more or less. */
const j2 = (rng: Rng): number => (rng() - 0.5) * 36;
/** How far the wood keeps away from a heart. */
const OPEN_M = 11;
/** Where a town may be founded one day it grows this far, and further along its roads: what a place is known for stands outside, with its middle and with all of its things. */
const TOWN_M = 190, OUTSKIRTS_M = 165;
interface Laid extends Spot { name: GroundName | HeartName; /** Where one comes in. */ gates: Spot[]; done: boolean }
type Standing = { kind: StructureKind; x: number; z: number; yaw: number; s: number; r: number }[];
type Frame = (right: number, before: number) => Spot & { yaw: number };

/** Circles in boxes of 32 metres, for questions of up to 24 metres round a point. */
function roomBook(first: readonly Clearing[]): { add(c: Clearing): void; free(x: number, z: number, r: number): boolean } {
  const B = 32, MOST = 24, boxes = new Map<number, Clearing[]>(), key = (i: number, k: number): number => (i + 2048) * 8192 + k + 2048;
  const add = (c: Clearing): void => { const q = c.r + MOST; for (let i = Math.floor((c.x - q) / B); i <= Math.floor((c.x + q) / B); i++) for (let k = Math.floor((c.z - q) / B); k <= Math.floor((c.z + q) / B); k++) { const l = boxes.get(key(i, k)); if (l) l.push(c); else boxes.set(key(i, k), [c]); } };
  first.forEach(add);
  return { add, free: (x, z, r) => (boxes.get(key(Math.floor(x / B), Math.floor(z / B))) ?? []).every((t) => sq(t.x - x) + sq(t.z - z) > sq(t.r + r)) };
}

/** Between two tracks in this kind of place there stood once … */
const EDGE: Partial<Record<GroundName | HeartName, 'hedge' | 'wall' | 'fence'>> = { show_ring: 'fence', hedge_maze: 'hedge', star_fold: 'wall', offerings: 'wall', nine_stones: 'wall', great_tor: 'wall', three_mills: 'hedge', great_gallows: 'wall', potters_field: 'wall', dry_quay: 'wall', great_abbey: 'wall', great_farm: 'hedge', farm: 'hedge', burnt_farm: 'hedge', hedge_lane: 'hedge', fields: 'hedge', hamlet: 'fence', mill: 'wall', sheepfold: 'wall', wall_run: 'wall', tor: 'wall', stone_row: 'wall', burial: 'wall', chapel_ruin: 'wall', paupers: 'wall', broch: 'wall', cairns: 'wall', beacon: 'wall', clan_camp: 'wall', diggings: 'wall', grove: 'hedge' };

export function fill(o: Site): void {
  const { region, book, places, spawns, steady, outOfTown } = o, homes = homesOf(region);
  const grown = growPlaces(region, [...places].map(([id, p]) => ({ id, outline: p.outline, hub: p.hub ? { r: p.hub.r } : null })));
  const room = roomBook([...o.taken,
    // Finds were here first, those of the neighbours too, and so was everybody's round.
    ...FIND_LIST.filter((f) => f.kind !== 'heart').map((f) => ({ x: f.x, z: f.z, r: 32 })), ...spawns.flatMap((s) => (s.route ? evenly(s.route, 3) : []).map((q) => ({ x: q.x, z: q.z, r: 1.8 })))]);
  const groundOf = (l: Outline): number => { let sum = 0; for (let i = 0; i < 48; i++) sum += sq(edgeAt(l, (i / 48) * Math.PI * 2)); return (sum / 48) * Math.PI; };
  const within = (l: Outline, rng: Rng, deep: number): Spot => { const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * deep * edgeAt(l, a); return { x: l.x + sin(a) * d, z: l.z + cos(a) * d }; };
  const cm = (v: number): number => Math.round(v * 20) / 20, hundredth = (v: number): number => Math.round(v * 100) / 100;

  const firm = (kind: StructureKind, x: number, z: number, r: number): boolean => {
    const thin = THIN.has(kind);
    if (!steady(x, z) || contRoadDistance(x, z) < (thin ? 0.9 : Math.min(r, 3) * 0.7 + 0.9) || !room.free(x, z, r * 0.8) || !outOfTown(x, z, 4 + r) || holdOn(x, z, 20)) return false;
    return thin || r <= 2.6 || unevenness(x, z, r * 0.8) <= (kind === 'field' ? LEVEL.field : LEVEL.house);
  };
  /** Puts one up for good. Half a decimetre and half a degree are exact enough, and shorter to write down. */
  const raise = (kind: StructureKind, x: number, z: number, yaw: number, s: number, r: number, rng: Rng): void => {
    const thin = THIN.has(kind), turn = atan2(sin(yaw), cos(yaw));
    o.structures.push({ kind, x: cm(x), z: cm(z), yaw: hundredth(turn), s: hundredth(s), seed: Math.floor(rng() * 256) });
    o.clearings.push({ x: cm(x), z: cm(z), r: r + 2 });
    room.add({ x, z, r: thin ? 2 : r * 0.8 + 1.4 });
  };
  /** Puts a tree into the ground if there is room for its trunk and nobody would run into it. */
  const plant = (kind: ScatterKind, x: number, z: number, s: number, rng: Rng, apart = 1.2): boolean => {
    const r = growthDef(kind).r * s;
    if (bare.some((b) => sq(b.x - x) + sq(b.z - z) < b.r * b.r)) return false;
    if (!dry(x, z) || !steady(x, z) || contRoadDistance(x, z) < r + 1.6 || !room.free(x, z, r + apart) || !outOfTown(x, z, 3) || holdOn(x, z, 16)) return false;
    o.planted.push({ kind, x: cm(x), z: cm(z), s: hundredth(s), seed: Math.floor(rng() * 4096) }); room.add({ x, z, r: r + 0.6 });
    return true;
  };
  const tread = (x: number, z: number, r: number): void => { o.worn.push({ x: cm(x), z: cm(z), r: cm(r) }); };

  /** Pieces of road outside of towns that are `good`, four metres from point to point. */
  const roadsIn = (good: (x: number, z: number) => boolean): Spot[][] => [...contRoads(), ...o.lanes.map((points) => ({ points }))].flatMap((r) => {
    const runs: Spot[][] = []; let run: Spot[] = [];
    for (const q of evenly(r.points, 4)) { if (good(q.x, q.z) && outOfTown(q.x, q.z, 10)) run.push({ x: q.x, z: q.z }); else { if (run.length > 12) runs.push(run); run = []; } }
    if (run.length > 12) runs.push(run);
    return runs;
  });

  /** Turf, and nothing that stands higher than a sheep. */
  const { bare } = o;
  // A picture in the turf: nothing is put on it and nothing grows on it, and its lines are mown.
  for (const [name, a] of Object.entries(book.draft.areas)) {
    const at = a.figure && places.get(`${region}:${name}`)?.outline;
    if (!at) continue;
    for (const q of openGround(a.figure!, at)) { if (q.own) room.add({ x: q.x, z: q.z, r: 12 }); bare.push(q); o.clearings.push({ x: cm(q.x), z: cm(q.z), r: q.r }); }
    for (const s of strokesAt(a.figure!, at)) for (const q of evenly(s, 1.6)) o.worn.push({ x: cm(q.x), z: cm(q.z), r: 1.2 });
  }

  // Only where the plan was laid by this rule: the others keep what stands in them until they are laid anew.
  const growing = o.region === 'elderwood' || o.region === 'highmarch' ? contSites().filter((s) => s.kind === 'founding') : [];
  /** A ground stands where the most of it can: what cannot stand there is left out. With more than a third left out it is hardly a ground, but better than nothing on a steep slope. */
  const lay = (id: string, name: GroundName | HeartName, no: number, roads: readonly Spot[][], others: readonly Spot[], somewhere: (rng: Rng, /** Nothing has suited so far. */ wider: boolean) => Spot, area: string | null): Laid | null => {
    // One name serves for a middle and for an ordinary ground (`lamp_row`): it is the middle only in the place that says so, or each row of lamps would be one.
    const own = name in HEARTS && (!(name in GROUNDS) || (area !== null && book.draft.areas[area.slice(area.indexOf(':') + 1)]?.heart === name));
    const rng = mulberry32(hashString(`${id} ${name} ${no}`)), g: Ground = own ? HEARTS[name as HeartName] : GROUNDS[name as GroundName], pieces = g.pieces(rng, homes), weight = pieces.map(([k, , , , s = 1]) => { const f = sizeOf(k, s); return Math.sqrt(hypot(f.hx, f.hz)); }), whole = weight.reduce((a, b) => a + b, 0);
    const onRoad = g.along === 'road' && roads.length > 0;
    let best: Standing | null = null, frame: Frame | null = null, middle: Spot = { x: 0, z: 0 }, score = 0;
    // What the place is known for has to have ground of its own, whatever else of it can stand there: it is as large as a house, and it is put up last (wonders.ts). Asked in the middle and round it, for level is not reached.
    const seated = (at: Frame, ease: number): boolean => (g.seat ?? []).every(([right, before, r]) => { const { x, z } = at(right, before); return [0, 1, 2, 3, 4].every((k) => steady(x + (k ? sin(k * 1.571) * r : 0), z + (k ? cos(k * 1.571) * r : 0))) && contRoadDistance(x, z) > r + 1.5 / ease && room.free(x, z, r * 0.8) && outOfTown(x, z, 4 + r) && !holdOn(x, z, 26 + r) && unevenness(x, z, r * 0.8) <= (r > 4 ? 3.2 : LEVEL.scene) * ease; });
    // One comes to it on foot, with dry feet and not up a bank nor through somebody's camp, and what there is to do lies on ground one can stand on, out of the way of any war. If nothing else suits, the way in may be anything, the spot never.
    const dryShod = (at: Frame, ease: number): boolean => {
      // The Elderwood was laid before this was asked, and stays as it is.
      if (!g.seat || o.region === 'elderwood') return true;
      const [sx, sz] = g.spot ?? [0, 0], [gx, gz] = (g.gates?.[0] ?? [0, 30]).map((v) => v * 1.15) as [number, number], n = ease > 1 ? 0 : 16, step = hypot(gx - sx, gz - sz) / 16, foot = at(sx, sz), y = contHeight(foot.x, foot.z); let last = y;
      if (holdOn(foot.x, foot.z, 60)) return false;
      for (const [a, b] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]] as const) if (Math.abs(contHeight(foot.x + a, foot.z + b) - y) > 0.9) return false;
      for (let i = 0; i <= n; i++) { const p = at(sx + ((gx - sx) * i) / 16, sz + ((gz - sz) * i) / 16), h = contHeight(p.x, p.z); if (!dry(p.x, p.z) || Math.abs(h - last) > step * 0.8 || !room.free(p.x, p.z, 1.2)) return false; last = h; }
      return ease > 1 || wouldBeSeen(name, area ?? '', at, g.gates?.[0] ?? [0, 30]);
    };
    // In a country made anew there is level ground enough: how much the land falls under all of it, and beyond three metres a spot is only taken if there is nothing better.
    const even = own && g.seat !== undefined && SHAPED.includes(region), tilt = (at: Frame): number => { let low = Infinity, high = -Infinity; const see = (right: number, before: number): void => { const p = at(right, before), y = contHeight(p.x, p.z); low = Math.min(low, y); high = Math.max(high, y); }; for (const d of [12, 24, 36]) for (let k = 0; k < 16; k++) see(sin((k / 8) * Math.PI) * d, cos((k / 8) * Math.PI) * d); return Math.min(0.6, Math.max(0, high - low - 3) * 0.08); };
    // The falls behind the table, and not at one's back.
    let falls: readonly Spot[] | null = null; const facing = (at: Frame, mid: Spot): number => { falls ??= fallsNear(mid.x, mid.z, 180).slice(0, 4); const a = at(0, 30), dx = mid.x - a.x, dz = mid.z - a.z; return falls.reduce((m, q) => { const l = hypot(q.x - mid.x, q.z - mid.z); return l < 24 ? m : Math.max(m, ((dx * (q.x - mid.x) + dz * (q.z - mid.z)) / (30 * l)) * Math.min(1, 60 / l)); }, 0); };
    // And if it belongs to the water, or on a height, so that a whole country sees it, it is worth a long look for that.
    const ashore = g.seat !== undefined && (g.want?.[0] === 'shore' || (g.want?.[0] === 'high' && o.region !== 'elderwood'));
    for (let i = 0; (i < 220 || (g.seat !== undefined && !best && i < 520)) && score < (ashore || g.faces ? 2 : 1.3); i++) {
      let at: Frame, mid: Spot;
      if (onRoad) {
        const run = roads[Math.floor(rng() * roads.length)]!, from = Math.floor(rng() * run.length), flip = rng() < 0.5 ? 1 : -1;
        mid = run[from]!;
        at = (right, before) => {
          // Metres along the road, whichever way it bends, and beyond its end straight on.
          const u = from + (right * flip) / 4, k = Math.max(0, Math.min(run.length - 2, Math.floor(u))), p = run[k]!, q = run[k + 1]!, l = hypot(q.x - p.x, q.z - p.z) || 1, tx = ((q.x - p.x) / l) * flip, tz = ((q.z - p.z) / l) * flip, w = (u - k) * l * flip;
          return { x: p.x + tx * w - tz * before, z: p.z + tz * w + tx * before, yaw: atan2(-tz, tx) };
        };
      } else {
        const yaw = rng() * Math.PI * 2, bend = g.along ? (rng() - 0.5) * 0.014 || 0.001 : 0;
        mid = somewhere(rng, i >= 220);
        const { x: mx, z: mz } = mid;
        at = (right, before) => {
          if (!bend) return { x: mx + right * cos(yaw) + before * sin(yaw), z: mz - right * sin(yaw) + before * cos(yaw), yaw };
          // On an arc: the track turns by `bend` with every metre.
          const t = yaw + right * bend, ax = (sin(t) - sin(yaw)) / bend, az = (cos(t) - cos(yaw)) / bend;
          return { x: mx + ax + before * sin(t), z: mz + az + before * cos(t), yaw: t };
        };
        if (!steady(mid.x, mid.z) || contRoadDistance(mid.x, mid.z) < (g.off ?? 0)) continue;
      }
      const wish = g.want?.length ? g.want.reduce((n, w, k) => n + fits(w, mid.x, mid.z) / (k + 1), 0) / g.want.reduce((n, _, k) => n + 1 / (k + 1), 0) : 1;
      // The emptiest part of the place first.
      const lonely = Math.min(1, others.reduce((m, q) => Math.min(m, hypot(q.x - mid.x, q.z - mid.z)), 200) / 125), extra = wish * (ashore ? 0.9 : 0.16) + lonely * 0.3 + (g.faces ? facing(at, mid) * 0.8 : 0), most = whole * Math.min(best || i < 140 ? 0.36 : 0.52, 1 - score + extra);
      if (most <= 0 || (area && own && (!wouldBeDry(name, area, at) || (!onRoad && (i < 170 || best !== null) && !wouldBeClear(name, area, at)) || !seated(at, i < 160 ? 1 : 1.5) || !dryShod(at, i < 160 ? 1 : 1.5) || (growing.some((t) => hypot(t.x - mid.x, t.z - mid.z) < TOWN_M || pieces.some(([, dx, dz]) => { const p = at(dx, dz); return hypot(t.x - p.x, t.z - p.z) < OUTSKIRTS_M; })))))) continue;
      let bad = 0; const set: Standing = [];
      for (let k = 0; k < pieces.length && bad <= most; k++) { const [kind, dx, dz, turn = 0, s = 1] = pieces[k]!, p = at(dx, dz), f = sizeOf(kind, s), r = hypot(f.hx, f.hz); if (firm(kind, p.x, p.z, r)) set.push({ kind, x: p.x, z: p.z, yaw: p.yaw + turn, s, r }); else bad += weight[k]!; }
      // Where nothing has suited altogether, at least the one of them whose large thing one sees from the gate.
      const v = 1 - bad / whole + extra - (even && bad <= most ? tilt(at) : 0) + (own && g.seat && i >= 160 && bad <= most && o.region !== 'elderwood' && wouldBeSeen(name, area ?? '', at, g.gates?.[0] ?? [0, 30]) ? 0.4 : 0);
      if (bad <= most && v > score) { score = v; best = set; frame = at; middle = mid; }
    }
    if (!best || !frame) return null;
    const at = frame;
    for (const q of best) raise(q.kind, q.x, q.z, q.yaw, q.s, q.r, rng);
    // What a place is known for is meant to be seen: the wood stands back from it.
    if (own) for (const q of best) if (!THIN.has(q.kind)) o.clearings.push({ x: cm(q.x), z: cm(q.z), r: hundredth(q.r + (g.open ?? OPEN_M)) });
    for (const [right, before, r] of g.seat ?? []) { const q = at(right, before); room.add({ x: q.x, z: q.z, r: r + 1.2 }); o.clearings.push({ x: cm(q.x), z: cm(q.z), r: hundredth(r + (g.open ?? OPEN_M)) }); }
    if (g.spot && area) { const p = at(...g.spot); o.hearts.push({ area, x: cm(p.x), z: cm(p.z), yaw: hundredth(p.yaw) }); room.add({ x: p.x, z: p.z, r: 1.6 }); o.clearings.push({ x: cm(p.x), z: cm(p.z), r: 3 }); }
    for (const [x, z, r] of g.worn ?? []) { if (onRoad && Math.abs(z) < 5) continue; const p = at(x, z); if (dry(p.x, p.z)) tread(p.x, p.z, r); }
    for (const [kind, x, z, s] of g.trees?.(rng) ?? []) { const p = at(x, z); plant(kind, p.x, p.z, s, rng, 0.5); }
    // Whoever lives off the place now is found in the yard, not behind the hill.
    const packs = area ? places.get(area)!.row.packs : [], luck = packs.reduce((n, k) => n + k.share, 0);
    for (const [right, before] of g.crew ?? []) {
      // Beside what stands there, not in it.
      const p = g.seat ? outOf(best, at(right, before), 0.8) : at(right, before);
      if (!luck || rng() < 0.2 || !steady(p.x, p.z) || laneDistance(o.lanes, p.x, p.z) < LANE_CLEAR_M || !o.freeOfWalls(p.x, p.z, 1.4) || !outOfTown(p.x, p.z, 14) || holdOn(p.x, p.z, 26) || findsNear(p.x, p.z, 34).some((f) => f.kind !== 'heart') || spawns.some((s) => sq(s.x - p.x) + sq(s.z - p.z) < sq(26)) || o.people.some((q) => hypot(q.x - p.x, q.z - p.z) < 28)) continue;
      let roll = rng() * luck; const pack = packs.find((k) => (roll -= k.share) <= 0) ?? packs[0]!;
      const who = pack.who.slice(0, 3);
      o.stand(who, p, Math.max(o.levelIn(area!, pack.levels, rng), ...who.map((e) => ENEMIES[e]?.level ?? 0)), area as PlaceId, rng, rng() < (who.every(grazes) ? 0.85 : calmer(book, who.length === 1 ? 0.5 : 0.25)));
      room.add({ x: p.x, z: p.z, r: 8 });
    }
    return { ...middle, name, gates: (g.gates ?? [[0, 0]]).map(([x, z]) => at(x, z)), done: onRoad };
  };

  /** A track from a to b, not quite straight, and beside it what has not been burnt. False if there is no way. */
  const track = (a: Spot, b: Spot, edge: StructureKind, rng: Rng, tree?: ScatterKind): boolean => {
    const l = hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.round(l / 5)), first = (rng() < 0.5 ? 1 : -1) * (0.05 + rng() * 0.09);
    for (const sag of [first, -first, first * 2.6, -first * 2.6]) {
      const way = Array.from({ length: n + 1 }, (_, i): Spot => { const t = i / n, out = sin(t * Math.PI) * sag * l + sin(t * Math.PI * 3) * l * 0.018; return { x: a.x + (b.x - a.x) * t - ((b.z - a.z) / l) * out, z: a.z + (b.z - a.z) * t + ((b.x - a.x) / l) * out }; });
      const bad = way.filter((q, i) => !dry(q.x, q.z) || holdOn(q.x, q.z, 12) !== null || !steady(q.x, q.z) || (i > 5 && i < n - 5 && !room.free(q.x, q.z, 0.5))).length;
      if (bad > n * 0.14) continue;
      o.ways.push(way);
      for (const q of way) if (dry(q.x, q.z) && contRoadDistance(q.x, q.z) > 0.5) { tread(q.x + (rng() - 0.5) * 0.8, q.z + (rng() - 0.5) * 0.8, TRACK + rng() * 0.5); o.clearings.push({ x: cm(q.x), z: cm(q.z), r: TRACK + 0.8 }); }
      // On the one side more than on the other, and in stretches: whoever pulls out a hedge does not take every second bush.
      const hx = sizeOf(edge, 1).hx, long = edge === 'hedge' ? 1.7 : edge === 'fence' ? 1.25 : 1.45, step = hx * 2 * long;
      for (const side of [1, -1]) {
        let left = 0, up = false;
        for (let d = 7; d < l - 7; d += step) {
          if (left-- <= 0) { up = rng() < (side > 0 ? 0.62 : 0.3); left = 2 + Math.floor(rng() * 5); }
          if (!up) continue;
          const k = Math.min(n - 1, Math.floor((d / l) * n)), p = way[k]!, q = way[k + 1]!, m = hypot(q.x - p.x, q.z - p.z) || 1, tx = (q.x - p.x) / m, tz = (q.z - p.z) / m, w = ((d / l) * n - k) * m, off = side * (TRACK + 1.7), x = p.x + tx * w - tz * off, z = p.z + tz * w + tx * off, r = hx * long;
          if (firm(edge, x, z, r)) raise(edge, x, z, atan2(-tz, tx) + (rng() - 0.5) * 0.07, long, r, rng);
        }
      }
      for (const q of way) room.add({ ...q, r: TRACK + 0.3 });
      // A tree every fifteen paces, now on the one side and now on the other.
      if (tree) for (let k = 2; k < n - 1; k += 3) { const p = way[k]!, q = way[k + 1]!, m = hypot(q.x - p.x, q.z - p.z) || 1, off = (k % 2 ? 1 : -1) * (TRACK + 3.4 + rng()); plant(tree, p.x - ((q.z - p.z) / m) * off, p.z + ((q.x - p.x) / m) * off, 0.85 + rng() * 0.35, rng, 0.3); }
      return true;
    }
    return false;
  };
  /** Everything in a place hangs together: from the road to the nearest, from there to the next. */
  const join = (id: string, all: Laid[], roads: readonly Spot[][], far: number, tree?: ScatterKind): void => {
    const rng = mulberry32(hashString(`${id} tracks`)), way = roads.flat(), tried = new Set<string>();
    if (!way.length && all.length && !all.some((g) => g.done)) all[0]!.done = true;
    for (let round = 0; round < all.length * 3; round++) {
      let best: { g: Laid; a: Spot; b: Spot; to: Laid | null; d: number } | null = null;
      for (const g of all) if (!g.done) for (const a of g.gates) {
        const see = (b: Spot, to: Laid | null, d = hypot(b.x - a.x, b.z - a.z)): void => { if (d < (best?.d ?? far) && !tried.has(`${a.x} ${a.z} ${b.x} ${b.z}`)) best = { g, a, b, to, d }; };
        for (const b of way) see(b, null);
        for (const to of all) if (to.done && to !== g) for (const b of to.gates) see(b, to);
      }
      if (!best) { const next = all.find((g) => !g.done); if (!next || far < 400) break; next.done = true; continue; }
      const { g, a, b } = best as { g: Laid; a: Spot; b: Spot; d: number };
      tried.add(`${a.x} ${a.z} ${b.x} ${b.z}`);
      const kind = EDGE[g.name], edge: StructureKind = kind === 'hedge' ? homes.hedge : kind === 'wall' ? homes.wall : 'fence';
      if ((best as { d: number }).d < 9 || track(b, a, edge, rng, tree)) g.done = true;
    }
  };

  for (const [id, p] of places) {
    if (p.hub) continue;
    const wide = grown.get(id)!, inside = (x: number, z: number): boolean => reachIn(wide, x, z) < 1, roads = roadsIn(inside), wishes = wished(book.draft.areas[id.slice(region.length + 1)]?.grounds ?? []);
    const laid: Laid[] = [], others: Spot[] = [], draft = book.draft.areas[id.slice(region.length + 1)];
    // What it is known for comes first and lies near the middle. It is large: the next ones keep a little further away.
    if (draft?.heart) { const g = lay(id, draft.heart, 0, roads, others, draft.figure ? (rng) => { const b = beforeFigure(draft.figure!, p.outline, 185 + rng() * 40); return { x: b.x + j2(rng), z: b.z + j2(rng) }; } : (rng, wider) => within(heartOf(wide), rng, wider ? 1.1 : 0.62), id); if (g) { laid.push(g); others.push(g); } else o.complain(`${id}: no room for its heart, ${draft.heart}`); }
    wishes.forEach((name, i) => { const g = lay(id, name, wishes.slice(0, i).filter((w) => w === name).length, roads, others, (rng) => within(wide, rng, 0.88), id); if (g) { laid.push(g); others.push(g); } });
    if (laid.length < (wishes.length + (draft?.heart ? 1 : 0)) * 0.7) o.complain(`${id}: room for ${laid.length} of ${wishes.length} grounds`);
    join(id, laid, roads, 300, draft?.growth?.along);
    // In groups of three to six, where the kind likes to stand: one tree by itself is a tree, five are a place.
    for (const [kind, n, want] of draft?.growth?.about ?? []) {
      const rng = mulberry32(hashString(`${id} trees ${kind}`));
      for (let left = n, tries = 0; left > 0 && tries < n * 6; tries++) {
        const at = within(wide, rng, 0.94);
        if (want && fits(want, at.x, at.z) < 0.35) continue;
        for (let k = 3 + Math.floor(rng() * 4); k > 0 && left > 0; k--) { const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 13; if (plant(kind, at.x + sin(a) * d, at.z + cos(a) * d, 0.8 + rng() * 0.45, rng, 2)) left--; }
      }
    }
    // What stands about between them, each by itself.
    const camps = book.camps.reduce((n, c) => n + (c.area === id ? c.n ?? 1 : 0), 0), more = Math.min(40, Math.round(groundOf(wide) / SCENE_M2)) - camps - laid.length * 2;
    for (let i = 0; i < more; i++) {
      const rng = mulberry32(hashString(`${id} scene ${i}`)), at = about(wide, rng, 12, rng() < 0.45 ? [2.5, 11] : [6, Infinity], []) ?? about(wide, rng, 13, [6, Infinity], []);
      if (!at) continue;
      const pieces = remainsFor(rng, biomeAt(at.x, at.z), contRoadDistance(at.x, at.z) < 12).pieces(rng), keep = Math.max(10, roomOf(pieces));
      o.build(pieces, at, rng, keep);
      room.add({ ...at, r: keep });
    }
  }

  // ── Before the walls ──
  for (const [id, p] of places) {
    const { hub } = p, h = book.draft.hubs[id.slice(region.length + 1)];
    if (!hub || !h || h.kind === 'camp') continue;
    // The ring round a town belongs to the town: here one only has to keep out of the way of what is there.
    const t = townOf(hub), beds = !t && homes.yard.includes('garden'), wish = wished((h.kind === 'village' ? ['ricks', ...(beds ? ['allotments'] as const : []), 'latecomers'] : ['pens*2', ...(beds ? ['allotments*3'] as const : []), 'carters*2', 'ricks*2', 'latecomers*3']) as readonly GroundWish[]);
    const own = roomBook([...hub.structures.map((s) => { const f = sizeOf(s.kind, s.s); return { x: s.x, z: s.z, r: hypot(f.hx, f.hz) + 0.8 }; }), ...hub.gates.map((g) => ({ x: g.x, z: g.z, r: 11 })), ...o.people.filter((q) => hypot(q.x - hub.square.x, q.z - hub.square.z) < hub.r + 40).map((q) => ({ x: q.x, z: q.z, r: 3.5 })), { ...hub.wake, r: 5 }, { ...hub.stone, r: 5 }, ...o.taken.filter((t) => t.r < 24 && hypot(t.x - hub.square.x, t.z - hub.square.z) < hub.r + 60)]);
    const walls = hub.structures.filter((s) => /palisade|wall|fence|gate|tower/.test(s.kind)), wallAt = (a: number): number => walls.reduce((m, s) => { const dx = s.x - hub.square.x, dz = s.z - hub.square.z, d = atan2(dx, dz) - a; return Math.abs(atan2(sin(d), cos(d))) < 0.3 ? Math.max(m, hypot(dx, dz)) : m; }, hub.r * 0.55);
    const neighbours = [...places.values()].flatMap((q) => { const o = q.hub && townOf(q.hub); return o && hypot(o.x - hub.square.x, o.z - hub.square.z) < 420 ? [o] : []; });
    /** Not in somebody's cabbages, not in the corn and not on the way there. */
    const common = (x: number, z: number, r: number): boolean => !t || neighbours.every((t) => t.plots.every((q) => toRim(q.quad, { x, z }) > r * 0.8 + 1.4) && t.strips.every((q) => q.points.every((c) => hypot(c.x - x, c.z - z) > q.half + r * 0.8 + 1)) && t.streets.every((q) => q.line.near({ x, z }).d > q.half + q.more + r * 0.8 + 0.8));
    wish.forEach((name, i) => {
      const no = wish.slice(0, i).filter((w) => w === name).length, rng = mulberry32(hashString(`${id} before the walls ${name} ${no}`)), pieces = GROUNDS[name].pieces(rng, homes);
      for (let k = 0; k < (t ? 160 : 60); k++) {
        const a = rng() * Math.PI * 2, w = wallAt(a), d = w + 9 + rng() * (t ? 34 : Math.max(5, Math.min(18, hub.r + 6 - w))), x = hub.square.x + sin(a) * d, z = hub.square.z + cos(a) * d, yaw = a + (rng() - 0.5) * 0.5, c = cos(yaw), n = sin(yaw);
        // All of it or nothing: half a sheep pen before a town looks like a mistake.
        const set = pieces.map(([kind, dx, dz, turn = 0, s = 1]) => { const f = sizeOf(kind, s); return { kind, x: x + dx * c + dz * n, z: z - dx * n + dz * c, yaw: yaw + turn, s, r: hypot(f.hx, f.hz) }; });
        if (!set.every((q) => steady(q.x, q.z) && contRoadDistance(q.x, q.z) > 1.8 && own.free(q.x, q.z, q.r * 0.75) && common(q.x, q.z, q.r) && !holdOn(q.x, q.z, 12)) || unevenness(x, z, 9) > 2.6) continue;
        for (const q of set) { raise(q.kind, q.x, q.z, q.yaw, q.s, q.r, rng); own.add({ x: q.x, z: q.z, r: q.r * 0.8 + 1.8 }); }
        tread(x, z, 3.4);
        break;
      }
    });
  }

  // ── The country between them ──
  const outside = (x: number, z: number, far: number): boolean => { for (const [id, p] of places) { const l = grown.get(id) ?? p.outline; if (hypot(l.x - x, l.z - z) < l.r * 2.2 && reachIn(l, x, z) < 1 + far / l.r) return false; } return true; };
  // First what one steers by: where most of the road that sees nothing yet would see it.
  const marks = wished(book.draft.wild.landmarks ?? []);
  if (marks.length) {
    const stops = lookouts(region), others: Spot[] = [];
    marks.forEach((name, i) => {
      const tall = tallIn(region, o.structures), blind = stops.filter((s) => !tall.some((t) => sees(s.x, s.z, t)));
      if (blind.length < 2) return;
      const no = marks.slice(0, i).filter((w) => w === name).length, dice = mulberry32(hashString(`${region} mark ${name} ${no}`)), h = 15, tried: { x: number; z: number; n: number }[] = [];
      for (let k = 0; k < 170; k++) {
        const b = blind[Math.floor(dice() * blind.length)]!, a = dice() * Math.PI * 2, d = 45 + dice() * 190, x = b.x + sin(a) * d, z = b.z + cos(a) * d;
        if (!steady(x, z) || !outOfTown(x, z, 40) || holdOn(x, z, 50) || !room.free(x, z, 14) || unevenness(x, z, 12) > 5) continue;
        const t = { x, z, top: contHeight(x, z) + h, h, kind: name };
        tried.push({ x, z, n: blind.filter((s) => hypot(s.x - x, s.z - z) < 300 && sees(s.x, s.z, t)).length });
      }
      tried.sort((a, b) => b.n - a.n);
      const best = tried.slice(0, 5).filter((t) => t.n > 0 && t.n >= tried[0]!.n * 0.6);
      if (!best.length) return;
      let turn = 0; const g = lay(`${region} mark`, name, no, [], others, (rng) => { const t = best[Math.floor(turn++ / 9) % best.length]!; return { x: t.x + (rng() - 0.5) * 16, z: t.z + (rng() - 0.5) * 16 }; }, null);
      if (g) others.push(g);
    });
  }

  const wild = wished(book.draft.wild.grounds ?? []), points = surveyOf(region)?.points ?? [];
  if (wild.length && points.length) {
    const roads = roadsIn((x, z) => regionAt(x, z) === region && outside(x, z, 30)), way = roads.flat(), laid: Laid[] = [], others: Spot[] = [];
    const somewhere = (rng: Rng): Spot => {
      for (let i = 0; i < 40; i++) {
        // Most of it is seen from a road. The rest is for those who leave it.
        const from = rng() < 0.68 && way.length ? way[Math.floor(rng() * way.length)]! : points[Math.floor(rng() * points.length)]!, a = rng() * Math.PI * 2, d = 30 + rng() * 80, x = from.x + sin(a) * d, z = from.z + cos(a) * d;
        if (outside(x, z, 55)) return { x, z };
      }
      return { x: Infinity, z: Infinity };
    };
    wild.forEach((name, i) => { const g = lay(`${region} wild`, name, wild.slice(0, i).filter((w) => w === name).length, roads, others, somewhere, null); if (g) { laid.push(g); others.push(g); } });
    if (laid.length < wild.length * 0.5) o.complain(`open country: room for ${laid.length} of ${wild.length} grounds`);
    join(`${region} wild`, laid, roads, 190);
  }

  // ── More of what lies about, on more ground ──
  function about(l: Outline, rng: Rng, r: number, [near, far]: readonly [number, number], wish: readonly Want[]): Spot | null {
    let best: Spot | null = null, score = 0;
    for (let i = 0; i < 260; i++) {
      const { x, z } = within(l, rng, 0.95), road = contRoadDistance(x, z);
      if (road < near || road > far || !steady(x, z) || !room.free(x, z, r) || !outOfTown(x, z, 5) || holdOn(x, z, 22) || unevenness(x, z, r * 0.8) > LEVEL.scene) continue;
      const s = wish.length === 0 ? 1 : wish.reduce((sum, w, k) => sum + fits(w, x, z) / (k + 1), 0) + 0.01;
      if (s > score) { score = s; best = { x, z }; }
      if (score >= 1 || (i > 130 && best)) break;
    }
    return best;
  }
  for (const t of Object.values(book.things)) {
    const d = t.draft, n = d.n ?? 0, wish = wants(d.want);
    if (n < 3 || d.at || !d.area) continue;
    const id = `${region}:${d.area}`, wide = grown.get(id), heart = places.get(id);
    if (!wide || !heart || heart.hub) continue;
    for (let i = 0, more = Math.round(n * (groundOf(wide) / groundOf(heart.outline) - 1) * 0.7); i < more; i++) { const rng = mulberry32(hashString(`${t.id} more ${i}`)), at = about(wide, rng, Math.max(3, (d.apart ?? 14) / 2), [wish.includes('road') ? 1 : 3, Infinity], wish); if (at) { o.put(t.id, at, rng); room.add({ ...at, r: 2.4 }); } }
  }
  for (const [id, p] of places) if (!p.hub) places.set(id, { ...p, outline: grown.get(id)! });
}
