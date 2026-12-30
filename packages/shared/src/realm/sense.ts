import { atan2, cos, hypot, sin } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import { biomeAt, contHeight, contRoadDistance, contSlope, regionAt, theLand, waterAt } from '../continent/index.ts';
import { FIND_LIST, besideFind } from '../finds/defs.ts';
import { piecesAt } from '../finds/pieces.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { COVER } from '../sense/cover.ts';
import { isLevel, leanOf } from '../sense/lean.ts';
import { isHouse } from '../sense/roads.ts';
import { covers, plateOf, tidy } from '../sense/tidy.ts';
import { HOLDS } from '../war/defs.ts';
import { holdLayout } from '../war/layouts.ts';
import { tilledIn, townOf } from './builtTown.ts';
import { dry, type Spot } from './ground.ts';
import type { HeartName } from './hearts.ts';
import type { HubPlan } from './hubs.ts';
import type { RegionPlan } from './plan.ts';
import { toLines } from './quiet.ts';
import { asTheyWillStand, avenuesOf, wondersOf } from './wonders.ts';

/**
 * Common sense for a country, last of all, when every place has been filled (sense/tidy.ts does the work): nothing in a road, on a
 * cart track or on a trodden path, nothing in anything else, boats on water. `ways`: the paths that filling.ts has trodden.
 */
type Laid = Pick<RegionPlan, 'region' | 'book' | 'places' | 'structures' | 'people' | 'things' | 'wakes' | 'guards' | 'chests' | 'hearts' | 'lanes' | 'stones'>;
/** `towns`: all that lie here or reach over a border into it. */
type Told = Laid & { readonly towns: readonly HubPlan[] };
/** Half a cart track, and half a path between two farms: grass grows at its edges, and hedges may come nearer. */
const LANE_HALF_M = 2.1, PATH_HALF_M = 1.5, AROUND_M = 120;

/** Two, three, four, five, six and eight go into it, so everything keeps the look it had; and it takes a tenth of a plan less to write down than a number out of a billion. */
const LOOKS = 240;

/** `others`: what stands there besides and is not the country's own: holds, finds, the large things of places. */
export function sensible(o: Told, ways: readonly (readonly Spot[])[]): { town: Structure[]; own: Structure[]; others: Structure[]; /** Where each of the country's own stood before, and where it stands now, if anywhere. */ went: { from: Structure; to: Structure | null }[] } {
  const { region, places, lanes } = o, all = asTheyWillStand(o as Laid as RegionPlan), ofTown = new Set([...places.values()].flatMap((p) => p.hub?.structures ?? [])), town = all.filter((s) => ofTown.has(s)), own = all.filter((s) => !ofTown.has(s));
  const box = own.reduce((b, s) => ({ x0: Math.min(b.x0, s.x), x1: Math.max(b.x1, s.x), z0: Math.min(b.z0, s.z), z1: Math.max(b.z1, s.z) }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity });
  const near = (p: Spot): boolean => p.x > box.x0 - AROUND_M && p.x < box.x1 + AROUND_M && p.z > box.z0 - AROUND_M && p.z < box.z1 + AROUND_M;
  // A town is full of what is in nobody's plan, because both sides work it out: barrels, hurdles, lamps. It is there all the same.
  const here = new Set([...places.values()].map((p) => p.hub)), over = o.towns.filter((h) => !here.has(h)), tilled = tilledIn(o.towns), theirs = tilledIn(over);
  const others = [...town, ...over.flatMap((h) => h.structures), ...o.towns.flatMap((h) => townOf(h)?.small ?? []), ...HOLDS.filter(near).flatMap((h) => holdLayout(h, 'host', 3).structures), ...FIND_LIST.filter((f) => f.kind !== 'heart' && near(f)).flatMap((f) => piecesAt(f)), ...wondersOf(o as Laid as RegionPlan).flatMap((w) => w.pieces)];
  const feet = new Map<string, Spot[]>(), G = 16; for (const p of [...o.people.values(), ...o.things, ...o.wakes, ...o.guards, ...o.chests, ...o.hearts, ...Object.values(o.stones)]) { const k = `${Math.floor(p.x / G)},${Math.floor(p.z / G)}`, l = feet.get(k); if (l) l.push(p); else feet.set(k, [p]); }
  const onFeet = (s: Structure): boolean => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const p of feet.get(`${Math.floor(s.x / G) + i},${Math.floor(s.z / G) + k}`) ?? []) if (covers(s, p.x, p.z, 0.7)) return true; return false; };
  const boats: Structure[] = [];
  // Every piece keeps its number on the way, so that what belongs to it can go along.
  const numbered = clearViews(own, avenuesOf(o as Laid as RegionPlan)).map((s, i): Structure & { no: number } => ({ ...s, no: i })), laid = tidy(numbered.filter((s) => s.kind === 'waystone' || !theirs(s.x, s.z, 0.6)).flatMap((s) => afloat(asMeant(s), o, boats, others)).flatMap((s) => flatter(s, (x, z) => dry(x, z) && regionAt(x, z) === region && !besideFind(x, z))), {
    others,
    road: (x, z) => Math.min(contRoadDistance(x, z), lanes.length ? toLines(lanes, x, z, 14) - LANE_HALF_M : Infinity, ways.length ? toLines(ways, x, z, 12) - PATH_HALF_M : Infinity),
    stays: (s) => s.kind === 'waystone' || s.kind === 'spring_head' || (BOATS.has(s.kind) && !dry(s.x, s.z)),
    room: (s) => (BOATS.has(s.kind) || dry(s.x, s.z)) && regionAt(s.x, s.z) === region && contSlope(s.x, s.z, 3) < 0.7 && bears(s) && !onFeet(s) && !besideFind(s.x, s.z) && !tilled(s.x, s.z, 0.6),
  });
  const left = new Set(laid.map((s) => (s as Structure & { no: number }).no)), exact = (v: number): number => Math.round(v * 20) / 20, went: { from: Structure; to: Structure | null }[] = [];
  own.forEach((from, i) => { if (!left.has(i)) went.push({ from, to: null }); });
  // Half a decimetre is exact enough for what has stepped aside, and shorter to write down.
  return { town, others, went, own: laid.map((q) => { const { no, seed, ...o } = q as Structure & { no: number }, s: Structure = { ...o, seed: seed % LOOKS }, from = own[no]!; if (s.x === from.x && s.z === from.z) return s; const to = { ...s, x: exact(s.x), z: exact(s.z), yaw: Math.round(s.yaw * 100) / 100 }; went.push({ from, to }); return to; }) };
}

// ── What one comes for ─

/** Metres before its gate, and to each side of that line, which belong to the view of it. */
const VIEW_M = 48, VIEW_HALF_M = 6.5, CAMPING = /tent$|campfire|barricade|crates|barrels|loot_pile|^cart$|log_pile|horse_line|^bench$|^well$|cage|bone_pile|haystack|rubble/;
/** Whoever has made camp right before the gate of such a place has put his tent up beside the way. A camp moves as one, to the side it is nearer to. */
function clearViews(own: readonly Structure[], views: readonly (Spot & { yaw: number })[]): Structure[] {
  const out = [...own];
  for (const v of views) {
    const c = cos(v.yaw), n = sin(v.yaw), seen = (s: Structure): { right: number; before: number } => { const x = s.x - v.x, z = s.z - v.z; return { right: x * c - z * n, before: x * n + z * c }; };
    const camp = out.map((s, i) => ({ s, i, ...seen(s) })).filter((q) => q.before > -3 && q.before < VIEW_M + 12 && Math.abs(q.right) < VIEW_HALF_M + 12 && CAMPING.test(q.s.kind)), left = new Set(camp.filter((q) => q.before < VIEW_M && Math.abs(q.right) < VIEW_HALF_M));
    while (left.size) {
      const group = [[...left][0]!]; left.delete(group[0]!); for (let k = 0; k < group.length; k++) for (const q of camp) if (!group.includes(q) && hypot(q.s.x - group[k]!.s.x, q.s.z - group[k]!.s.z) < 6.5) { group.push(q); left.delete(q); }
      const mean = group.reduce((a, q) => a + q.right, 0) / group.length, side = mean < 0 ? -1 : 1, by = Math.max(...group.map((q) => VIEW_HALF_M + Math.min(3, plateOf(q.s).r) - q.right * side)); if (by > 0 && by < 22) for (const q of group) out[q.i] = { ...q.s, x: q.s.x + side * by * c, z: q.s.z - side * by * n };
    }
  }
  return out;
}

// ── Slopes ──────────────────────────────────────────────────────────────────────

const ROWS = /wall|fence|hedge|stakes|barricade|_rail|palisade/, CLOTH = /tent|market|awning|yurt|hut|pavilion/, FRAME = /rack|frame|scaffold/, LIES = /cliff|rubble|bone|felled|fallen|field(?!_)|web|cocoon|thorn/;
/** How much higher the ground is under one end of it than under the other. Nobody puts anything down right at an edge either: at least a pace of ground each way. */
function steepUnder(s: Structure): number {
  const p = plateOf(s), least = ROWS.test(s.kind) ? 0 : FRAME.test(s.kind) ? 1.6 : 0.9, hx = Math.max(p.hx, least), hz = Math.max(p.hz, least); let lo = Infinity, hi = -Infinity;
  for (const u of [-0.85, 0, 0.85]) for (const v of [-0.85, 0, 0.85]) { const h = contHeight(p.cx + u * hx * p.c + v * hz * p.n, p.cz - u * hx * p.n + v * hz * p.c); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  return hi - lo;
}
/** Long and stiff, and lying on the ground with all four corners: how far one of them hangs in the air when it leans as the ground does (sense/lean.ts). */
const BOARDS = /^(duckboard|open_shelf|stone_sled|reed_stand)$/, HANG_M = 0.12, /** Boards lie on sleepers, a hand high, which are part of them. */ SLEEPERS_M = 0.1;
function hangsBy(s: Structure): number {
  const l = leanOf(s, contHeight), [a, b, d, e] = COVER[s.kind] ?? [-0.5, 0.5, -0.5, 0.5], k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s, c = cos(s.yaw), n = sin(s.yaw); let most = 0;
  for (const u of [a, 0, b]) for (const v of [d, 0, e]) { const x = u * s.s, z = v * k; most = Math.max(most, l.y + x * l.right + z * l.front - contHeight(s.x + x * c + z * n, s.z - x * n + z * c)); }
  return most + (s.kind === 'duckboard' ? SLEEPERS_M : 0);
}
/** How far the ground lies off the straight line between the two ends of a piece of wall: over that it would hang, or be buried. */
function bumpUnder(s: Structure): number {
  if (!ROWS.test(s.kind)) return 0; const p = plateOf(s), at = (t: number): number => contHeight(p.cx + t * p.hx * p.c, p.cz - t * p.hx * p.n), a = at(-0.9), b = at(0.9);
  return Math.max(...[-0.45, 0, 0.45].map((t) => Math.abs(at(t) - (a + ((b - a) * (t + 0.9)) / 1.8))));
}
const BUMP_M = 0.22;
/** Metres on a metre: steeper than this nobody digs a well or puts up an oven or a table, there is a flatter spot a few paces on. Anything else that is level may have as much hill under it as goes into its base, half in and half out (sense/lean.ts); a gate or a hall is dug in like a house. */
const STEEP = 0.2, EVEN = /^(well|fountain|cistern|pump|trough|f_basin|bread_oven|market|f_shrine)$|table$/, BASE_M = 0.67, /** As it was: nobody has looked for a slope to burn a house on. */ RUIN = /burnt|ruin_house|mine_entrance|frozen_tower|mud_house|tent$/, RUIN_M = 0.55;
/** And how much of that it bears: a fence follows a bank, a tent leans, a house has a footing, a statue stands or falls. */
function mostUnder(s: Structure): number {
  if (LIES.test(s.kind)) return Infinity; const p = plateOf(s), long = Math.max(p.hx, p.hz) * 1.7;
  // Water lies level, or it runs out on one side.
  if (s.kind === 'pond') return 0.45;
  if (ROWS.test(s.kind)) return 0.2 + long * 0.45; if (isHouse(s.kind)) return 2.6; if (CLOTH.test(s.kind) && !isLevel(s.kind)) return 0.3 + long * 0.2; if (FRAME.test(s.kind)) return 0.12 + long * 0.08; if (RUIN.test(s.kind) && isLevel(s.kind)) return RUIN_M; return isLevel(s.kind) ? (EVEN.test(s.kind) ? Math.max(0.35, Math.min(BASE_M, long * STEEP)) : FOOTPRINTS[s.kind].k === 'gate' || long > 6 ? Math.max(BASE_M, long * 0.22) : BASE_M) : 0.12 + long * 0.36;
}
/** Whether the ground takes it as it lies there. */
export const bears = (s: Structure): boolean => steepUnder(s) <= mostUnder(s) && bumpUnder(s) <= BUMP_M && (!BOARDS.test(s.kind) || hangsBy(s) <= HANG_M);
/** Where the hill is too steep for it, a few paces aside; and where it is steep all round, nobody has put it up. */
function flatter(s: Structure, ok: (x: number, z: number) => boolean): Structure[] {
  if (s.kind === 'waystone' || s.kind === 'spring_head' || BOATS.has(s.kind) || bears(s)) return [s];
  if (!ROWS.test(s.kind) && s.kind !== 'pond') for (let r = 1; r <= (s.kind === 'duckboard' ? 1 : isLevel(s.kind) ? 9 : 5); r += 1) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + r, t = { ...s, x: s.x + sin(a) * r, z: s.z + cos(a) * r }; if (ok(t.x, t.z) && steepUnder(t) <= mostUnder(t) && (!BOARDS.test(s.kind) || hangsBy(t) <= HANG_M)) return [t]; }
  return isHouse(s.kind) ? [s] : [];
}

// ── Rivers ──────────────────────────────────────────────────────────────────────

/** Every river comes out of something: a cleft in a rock where the map only has a beginning. And where one dwindles away on dry land it goes in between stones. */
export function headsOf(region: RegionId, taken: readonly Spot[]): { springs: Structure[]; stones: (Spot & { s: number })[] } {
  const springs: Structure[] = [], stones: (Spot & { s: number })[] = [], rivers = theLand().rivers.filter((r) => r.kind === 'river' && r.points.length > 3);
  for (const r of rivers) {
    const a = r.points[0]!, b = r.points[3]!, l = hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
    if (regionAt(a.x, a.z) === region && ![3, 6, 10, 16].some((d) => waterAt(a.x - ux * d, a.z - uz * d)) && !taken.some((w) => hypot(w.x - a.x, w.z - a.z) < 8)) springs.push({ kind: 'spring_head', x: a.x - ux * 0.6, z: a.z - uz * 0.6, yaw: atan2(ux, uz), s: Math.max(0.85, Math.min(1.3, a.half / 1.7)), seed: 1 });
    const e = r.points.at(-1)!, f = r.points.at(-4)!, k = hypot(e.x - f.x, e.z - f.z) || 1, vx = (e.x - f.x) / k, vz = (e.z - f.z) / k; if (regionAt(e.x, e.z) !== region) continue;
    if (rivers.some((o) => o !== r && o.points.some((p) => hypot(p.x - e.x, p.z - e.z) < p.half + e.half + 3)) || [6, 12, 20, 30, 40].some((d) => Array.from({ length: 12 }, (_, i) => waterAt(e.x + sin(i * 0.524) * d, e.z + cos(i * 0.524) * d)).some((w) => w && w.kind !== 'river'))) continue;
    for (const [u, v, s] of [[0, 1.6, 1.3], [-1.3, 0.7, 1], [1.25, 0.9, 0.9], [-0.6, 3, 0.75], [1.1, 2.6, 1.05]] as const) stones.push({ x: e.x + (vx * v - vz * u) * e.half * 0.9, z: e.z + (vz * v + vx * u) * e.half * 0.9, s: s * Math.max(0.6, e.half / 3) });
  }
  return { springs, stones };
}

// ── Boats ───────────────────────────────────────────────────────────────────────

const BOATS: ReadonlySet<StructureKind> = new Set<StructureKind>(['rowboat', 'boat']);
/** So far one pulls a boat down to the water; and so far from it lies one that a storm has thrown up, or what is left of it. */
const HAUL_M = 18, SHORE_M = 60;
/** Where there are boats on dry land because there was a river once. */
const STRANDED: ReadonlySet<HeartName> = new Set<HeartName>(['barge_yard', 'dry_quay']);
/** Houses on legs stand where the ground is wet for half of the year. */
const DAMP_M = 40, DRY_LAND: Readonly<Partial<Record<StructureKind, StructureKind>>> = { stilt_hut: 'reed_hut', stilt_house: 'cottage' };
export function damp(x: number, z: number): boolean {
  const b = biomeAt(x, z); if (b === 'marsh' || b === 'mangrove') return true;
  for (let i = 0; i < 24; i++) { const a = i * 0.2618, d = (DAMP_M * ((i % 4) + 1)) / 4; if (waterAt(x + sin(a) * d, z + cos(a) * d)) return true; }
  return false;
}
/** What has always been called a standing stone is one, and not a churchyard cross three times as high as a man with a grave to match. */
const TALL_STONE = 1.9;
function asMeant(s: Structure): Structure {
  if (s.kind === 'gravestone' && s.s >= TALL_STONE) return { ...s, kind: 'old_stone', s: Math.round(Math.min(1.3, 0.36 * s.s) * 100) / 100 };
  const as = DRY_LAND[s.kind]; return as && !damp(s.x, s.z) ? { ...s, kind: as } : s;
}
/** A boat is on the water and in nothing else, or it is a wreck, or somebody has put a cart there and not a boat. */
function afloat(s: Structure, o: Pick<Told, 'region' | 'book' | 'places'>, boats: Structure[], others: readonly Structure[]): Structure[] {
  if (!BOATS.has(s.kind)) return [s];
  const p = plateOf(s), by = others.filter((b) => Math.abs(b.x - s.x) < HAUL_M + 16 && Math.abs(b.z - s.z) < HAUL_M + 16 && !/dock|jetty|pier|boardwalk|quay/.test(b.kind)), hold = (x: number, z: number, yaw: number): boolean => { const c = cos(yaw), n = sin(yaw); for (const u of [-1, 0, 1]) for (const v of [-1, -0.5, 0, 0.5, 1]) { const w = waterAt(x + u * p.hx * c + v * p.hz * n, z - u * p.hx * n + v * p.hz * c); if (!w || w.kind === 'lava' || w.depth < (u || v ? 0.12 : 0.3)) return false; } return regionAt(x, z) === o.region && !boats.some((b) => hypot(b.x - x, b.z - z) < 4.2 * Math.max(1, s.s)) && !by.some((b) => covers(b, x, z, 2.1 * s.s)); };
  for (let r = 0; r <= HAUL_M; r += 1.5) for (let k = 0; k < Math.max(1, r * 2); k++) { const a = (k / Math.max(1, r * 2)) * Math.PI * 2 + s.seed, x = s.x + sin(a) * r, z = s.z + cos(a) * r; if (!waterAt(x, z)) continue; for (const t of [0, 0.8, 1.6, 2.4]) if (hold(x, z, s.yaw + t)) { const b = { ...s, x, z, yaw: s.yaw + t }; boats.push(b); return [b]; } }
  if (stranded(o, s.x, s.z)) return [s];
  for (let k = 0; k < 24; k++) { const a = k * 0.2618, d = 12 + (k % 4) * (SHORE_M / 4); if (waterAt(s.x + sin(a) * d, s.z + cos(a) * d)) return [{ ...s, kind: 'f_ribs', s: Math.min(1.1, 0.75 * s.s) }]; }
  return s.seed % 3 ? [{ ...s, kind: 'cart', s: 1 }] : [];
}
/** Whether boats lie on dry land here because there was a river once. */
export const stranded = ({ region, book, places }: Pick<Told, 'region' | 'book' | 'places'>, x: number, z: number): boolean => Object.entries(book.draft.areas).some(([id, a]) => { const l = a.heart && STRANDED.has(a.heart) ? places.get(`${region}:${id}`)?.outline : undefined; return l !== undefined && hypot(l.x - x, l.z - z) < l.r * 1.5; });
