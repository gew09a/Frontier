import { contRoadDistance, contSlope, regionAt, waterAt } from '../continent/index.ts';
import { FIND_LIST } from '../finds/defs.ts';
import { piecesAt } from '../finds/pieces.ts';
import type { Structure, StructureKind } from '../frontier/layout.ts';
import { covers, plateOf, tidy } from '../sense/tidy.ts';
import { HOLDS } from '../war/defs.ts';
import { holdLayout } from '../war/layouts.ts';
import { dry, type Spot } from './ground.ts';
import type { HeartName } from './hearts.ts';
import type { Place, RegionPlan } from './plan.ts';
import { toLines } from './quiet.ts';
import { wondersOf } from './wonders.ts';

/**
 * Common sense for a country, last of all, when every place has been filled (sense/tidy.ts does the work): nothing in a road, on a
 * cart track or on a trodden path, nothing in anything else, boats on water. `ways`: the paths that filling.ts has trodden.
 */
type Told = Pick<RegionPlan, 'region' | 'book' | 'places' | 'structures' | 'people' | 'things' | 'wakes' | 'guards' | 'chests' | 'hearts' | 'lanes' | 'stones'>;
/** Half a cart track, and half a path between two farms: grass grows at its edges, and hedges may come nearer. */
const LANE_HALF_M = 2.1, PATH_HALF_M = 1.5, AROUND_M = 120;

export function sensible(o: Told, ways: readonly (readonly Spot[])[]): Structure[] {
  const { region, places, lanes } = o, ofTown = new Set([...places.values()].flatMap((p) => p.hub?.structures ?? [])), town = o.structures.filter((s) => ofTown.has(s)), own = o.structures.filter((s) => !ofTown.has(s));
  const box = own.reduce((b, s) => ({ x0: Math.min(b.x0, s.x), x1: Math.max(b.x1, s.x), z0: Math.min(b.z0, s.z), z1: Math.max(b.z1, s.z) }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity });
  const near = (p: Spot): boolean => p.x > box.x0 - AROUND_M && p.x < box.x1 + AROUND_M && p.z > box.z0 - AROUND_M && p.z < box.z1 + AROUND_M;
  const others = [...town, ...HOLDS.filter(near).flatMap((h) => holdLayout(h, 'host', 3).structures), ...FIND_LIST.filter((f) => f.kind !== 'heart' && near(f)).flatMap((f) => piecesAt(f)), ...wondersOf(o as RegionPlan).flatMap((w) => w.pieces)];
  const feet = new Map<string, Spot[]>(), G = 16; for (const p of [...o.people.values(), ...o.things, ...o.wakes, ...o.guards, ...o.chests, ...o.hearts, ...Object.values(o.stones)]) { const k = `${Math.floor(p.x / G)},${Math.floor(p.z / G)}`, l = feet.get(k); if (l) l.push(p); else feet.set(k, [p]); }
  const onFeet = (s: Structure): boolean => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const p of feet.get(`${Math.floor(s.x / G) + i},${Math.floor(s.z / G) + k}`) ?? []) if (covers(s, p.x, p.z, 0.7)) return true; return false; };
  return [...town, ...tidy(own.flatMap((s) => afloat(s, o)), {
    others,
    road: (x, z) => Math.min(contRoadDistance(x, z), lanes.length ? toLines(lanes, x, z, 14) - LANE_HALF_M : Infinity, ways.length ? toLines(ways, x, z, 12) - PATH_HALF_M : Infinity),
    stays: (s) => s.kind === 'waystone' || (BOATS.has(s.kind) && !dry(s.x, s.z)),
    room: (s) => (BOATS.has(s.kind) || dry(s.x, s.z)) && regionAt(s.x, s.z) === region && contSlope(s.x, s.z, 3) < 0.7 && !onFeet(s),
  })];
}

// ── Boats ───────────────────────────────────────────────────────────────────────

const BOATS: ReadonlySet<StructureKind> = new Set<StructureKind>(['rowboat', 'boat']);
/** So far one pulls a boat down to the water; and so far from it lies one that a storm has thrown up, or what is left of it. */
const HAUL_M = 18, SHORE_M = 60;
/** Where there are boats on dry land because there was a river once. */
const STRANDED: ReadonlySet<HeartName> = new Set<HeartName>(['barge_yard', 'dry_quay']);
/** A boat is on the water, or it is a wreck, or somebody has put a cart there and not a boat. */
function afloat(s: Structure, o: Pick<Told, 'region' | 'book' | 'places'>): Structure[] {
  if (!BOATS.has(s.kind)) return [s];
  const p = plateOf(s), hold = (x: number, z: number, yaw: number): boolean => { const c = Math.cos(yaw), n = Math.sin(yaw); for (const u of [-1, 0, 1]) for (const v of [-1, -0.5, 0, 0.5, 1]) { const w = waterAt(x + u * p.hx * c + v * p.hz * n, z - u * p.hx * n + v * p.hz * c); if (!w || w.kind === 'lava' || w.depth < (u || v ? 0.12 : 0.3)) return false; } return regionAt(x, z) === o.region; };
  for (let r = 0; r <= HAUL_M; r += 1.5) for (let k = 0; k < Math.max(1, r * 2); k++) { const a = (k / Math.max(1, r * 2)) * Math.PI * 2 + s.seed, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; if (!waterAt(x, z)) continue; for (const t of [0, 0.8, 1.6, 2.4]) if (hold(x, z, s.yaw + t)) return [{ ...s, x, z, yaw: s.yaw + t }]; }
  if (inStory(s, o)) return [s];
  for (let k = 0; k < 24; k++) { const a = k * 0.2618, d = 12 + (k % 4) * (SHORE_M / 4); if (waterAt(s.x + Math.sin(a) * d, s.z + Math.cos(a) * d)) return [{ ...s, kind: 'f_ribs', s: Math.min(1.1, 0.75 * s.s) }]; }
  return s.seed % 3 ? [{ ...s, kind: 'cart', s: 1 }] : [];
}
const inStory = (s: Spot, { region, book, places }: Pick<Told, 'region' | 'book' | 'places'>): boolean => Object.entries(book.draft.areas).some(([id, a]) => { const l = a.heart && STRANDED.has(a.heart) ? places.get(`${region}:${id}`)?.outline as Place['outline'] | undefined : undefined; return l !== undefined && Math.hypot(l.x - s.x, l.z - s.z) < l.r * 1.5; });
