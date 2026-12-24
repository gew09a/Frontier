import type { RegionId } from '../continent/api.ts';
import { biomeAt, contRoadDistance, contSlope, regionAt } from '../continent/index.ts';
import { growthDef } from '../continent/growth.ts';
import { besideFind, findsNear } from '../finds/defs.ts';
import type { ScatterKind, Structure, StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32, type Rng } from '../rng.ts';
import { plateOf } from '../sense/tidy.ts';
import { holdOn } from '../war/defs.ts';
import { sizeOf } from './boxes.ts';
import { tilledIn } from './builtTown.ts';
import { dry, unevenness, type Spot } from './ground.ts';
import { homesOf, type Homes } from './grounds.ts';
import type { HubPlan } from './hubs.ts';
import type { Clearing, Place, Planted, RealmSpawn } from './plan.ts';
import { toLines } from './quiet.ts';
import { bears } from './sense.ts';

/**
 * What lies between the things: a house has its croft beside it behind hurdles, a woodpile at the wall, an old
 * tree or two behind it and a path to its door; a barn has an orchard; a ruin is grown over. By rule, for every
 * house of the open country alike, and only where there is room: nothing that stands already moves for it. Runs last.
 * Asked for by the owner on 2026-12-24: "The biggest problem was the empty ground between assets."
 */
export interface Between {
  region: RegionId; places: ReadonlyMap<string, Place>; /** All that lie here or reach over a border into it. */ towns: readonly HubPlan[];
  /** Everything that stands, with what belongs to others. */ standing: readonly Structure[]; /** The houses of the open country. */ own: readonly Structure[];
  planted: Planted[]; clearings: Clearing[]; worn: Clearing[];
  lanes: readonly (readonly Spot[])[]; ways: readonly (readonly Spot[])[]; /** Turf with a picture in it. */ bare: readonly Clearing[];
  spawns: readonly RealmSpawn[]; /** Everybody and everything that must stay within reach. */ feet: readonly Spot[]; hearts: readonly Spot[];
}
/** What people plant behind a house, and in rows. Where nobody plants anything any more there is nothing. */
const FRUIT: Partial<Record<RegionId, readonly ScatterKind[]>> = { hollowdown: ['appletree', 'appletree', 'rowan'], sallowfen: ['willow', 'appletree'], elderwood: ['appletree', 'rowan'], skerrow: ['rowan', 'hawthorn'], dawnreach: ['appletree', 'chestnut'], highmarch: ['rowan'], amberveldt: ['fieldelm'], jadewater: ['datepalm', 'treefern'], sunscar: ['olive', 'datepalm'], frostmere: ['rowan', 'tundrabirch'], stormcrown: ['rowan'], gloamwood: ['glowcap'] };
/** What comes up by itself where nobody lives any more. */
const WILDLING: Partial<Record<RegionId, readonly ScatterKind[]>> = { hollowdown: ['birch', 'hawthorn'], sallowfen: ['willow', 'birch'], elderwood: ['birch', 'beech'], skerrow: ['hawthorn', 'rowan'], dawnreach: ['birch', 'hawthorn'], highmarch: ['rowan', 'larch'], amberveldt: ['drythorn'], jadewater: ['treefern', 'bamboo'], sunscar: ['drythorn', 'juniper'], frostmere: ['tundrabirch', 'spruce'], stormcrown: ['rowan', 'stormpine'], gloamwood: ['glowcap', 'gloamtree'], palewaste: ['snag'], cinderlands: ['burnttree'], wyrmspine: ['burnttree'], riven: ['deadtree'] };
const GREEN: ReadonlySet<StructureKind> = new Set<StructureKind>(['garden', 'flower_bed', 'hedge', 'lavender']);
const RUIN = /^(ruin_house|burnt_house|burnt_barn|chapel_ruin|broken_tower)$/, BARN = /^(barn|stables)$/, DWELLING = /^(cottage|longhouse|lodge|townhouse|fine_house|inn|harbour_house|stilt_house|stilt_hut|reed_hut|hide_hut|mud_house|root_house|mead_hall|yurt|smithy|watch_house)$/;
const ROW = /^(hedge|fence|low_wall|wind_hurdle)$/;
/** Metres from its door somebody has trodden a path to the next road. */
const PATH_M = 26;

export function between(o: Between): Structure[] {
  const { region } = o, out: Structure[] = [], homes = homesOf(region), fruit = FRUIT[region], wild = WILDLING[region] ?? [], book = roomFor(o), cm = (v: number): number => Math.round(v * 20) / 20, turn = (v: number): number => Math.round(Math.atan2(Math.sin(v), Math.cos(v)) * 100) / 100;
  const put = (kind: StructureKind, x: number, z: number, yaw: number, rng: Rng, s = 1, gap = 0.25, over?: Structure): boolean => {
    const t: Structure = { kind, x: cm(x), z: cm(z), yaw: turn(yaw), s, seed: Math.floor(rng() * 256) }; if (!book.free(t, gap, over)) return false;
    out.push(t); book.add(t); const f = sizeOf(kind, s); o.clearings.push({ x: t.x, z: t.z, r: Math.hypot(f.hx, f.hz) + 2 }); return true;
  };
  const plant = (kinds: readonly ScatterKind[], x: number, z: number, s: number, rng: Rng, apart = 2.2): boolean => {
    const kind = kinds[Math.floor(rng() * kinds.length)]!, r = growthDef(kind).r * s; if (!book.open(x, z, r + apart, r + 1.5) || contSlope(x, z, 3) > growthDef(kind).slope) return false;
    o.planted.push({ kind, x: cm(x), z: cm(z), s: Math.round(s * 100) / 100, seed: Math.floor(rng() * 4096) }); book.tree(x, z, r); return true;
  };
  for (const h of o.own) {
    const ruin = RUIN.test(h.kind); if (!ruin && !BARN.test(h.kind) && !DWELLING.test(h.kind)) continue;
    const rng = mulberry32(hashString(`${h.kind} ${Math.round(h.x)} ${Math.round(h.z)} homestead`)), c = Math.cos(h.yaw), n = Math.sin(h.yaw), p = plateOf(h), at = (u: number, v: number): Spot => ({ x: p.cx + u * c + v * n, z: p.cz - u * n + v * c }), side = rng() < 0.5 ? 1 : -1, { hx, hz } = p;
    const lay = (kind: StructureKind, u: number, v: number, t = 0, s = 1, gap = 0.25, over?: Structure): boolean => { if (GREEN.has(kind) && !grows(h.x, h.z)) return false; const q = at(u, v); return put(kind, q.x, q.z, h.yaw + t, rng, s, gap, over); };
    if (ruin) {
      // Nobody has kept the brambles out of the doorway, and a birch asks no one.
      if (grows(h.x, h.z)) { lay('bramble', side * (hx + 1.2), -hz * 0.4, rng() * 6, 0.8, 0.1, h); if (rng() < 0.6) lay('bramble', -side * hx * 0.5, hz + 1.6, rng() * 6, 0.62, 0.1, h); }
      if (wild.length) for (const [u, v, s] of [[-side * (hx + 1.8), -hz * 0.7, 0.5], [side * (hx + 3.6), hz + 1.4, 0.4], [-side * hx * 0.5, -(hz + 2.4), 0.62]] as const) if (rng() < 0.75) { const q = at(u + (rng() - 0.5), v + (rng() - 0.5)); plant(wild, q.x, q.z, s * (0.85 + rng() * 0.35), rng, 0.6); }
      continue;
    }
    pathFrom(o, book, at(0, hz + 0.5), at(0, hz + 2.6));
    if (BARN.test(h.kind)) { if (fruit && grows(h.x, h.z)) orchard(o, book, h, homes, fruit, rng, put, plant); lay('log_pile', side * (hx + 1.2), -hz * 0.3, Math.PI / 2); continue; }
    // A barrel under the eaves, wood against the wall, and what the trade of the country leaves lying about. Hardly anybody has time for flowers.
    lay(rng() < 0.5 ? 'cord_wood' : 'log_pile', -side * (hx + 0.85), -hz * 0.2, Math.PI / 2, rng() < 0.5 ? 0.9 : 1);
    if (rng() < 0.55) lay('barrels', side * (hx + 0.2), hz + 1.05, rng() * 6, 0.85); if (rng() < 0.16) lay('flower_bed', -side * hx * 0.6, hz + 0.95, 0, 0.72, 0.02);
    // The croft: beans and cabbage on the side the wood is not, behind hurdles against hares and pigs, and not one of them square.
    const crooked = (rng() - 0.5) * 0.24;
    if (homes.yard.includes('garden') && lay('garden', side * (hx + 2.7), -0.8 + rng(), Math.PI / 2 + crooked)) {
      const e: StructureKind = homes.hedge === 'hedge' && rng() < 0.4 ? 'hedge' : 'wind_hurdle', k = e === 'hedge' ? 0.62 : 0.72, far = side * (hx + 5.2);
      for (const [u, v, t] of [[far, -2.2, Math.PI / 2], [far + side * 0.2, 1.3, Math.PI / 2], [side * (hx + 3.9), -4.1, 0], [side * (hx + 1.5), -4, 0], [side * (hx + 3.8), 3.3, 0]] as const) if (rng() < 0.78) lay(e, u, v, t + crooked + (rng() - 0.5) * 0.16, k);
      if (rng() < 0.3) for (const v of [-1.2, 0.2, 1.7]) lay('skep', far + side * 1.1, v + rng() * 0.4, rng() * 6);
    } else lay(homes.yard[Math.floor(rng() * homes.yard.length)]!, side * (hx + 2.6), -hz * 0.3 + rng(), rng() * 6);
    // Behind the house, against the wind: an old tree or two, and a hedge that was straight in the grandfather's time.
    if (fruit) for (const u of [-0.75, 0.75]) if (rng() < 0.62) { const q = at(u * hx + (rng() - 0.5) * 3, -(hz + 3.4 + rng() * 3.4)); plant(fruit, q.x, q.z, 0.72 + rng() * 0.42, rng, 1.8); }
    if (rng() < 0.6) { const lean = (rng() - 0.5) * 0.5, off = 6.6 + rng() * 2.6; for (let i = -1; i <= 2; i++) if (rng() < 0.8) lay(homes.hedge, (i - 0.5) * 3.7, -(hz + off) + (i - 0.5) * 3.7 * lean, -lean + (rng() - 0.5) * 0.2, homes.hedge === 'hedge' ? 1.1 : 0.9); }
  }
  return out;
}
/** Where nothing green comes up any more nobody keeps a garden. */
const DEAD: ReadonlySet<string> = new Set(['ashland', 'lavafield', 'saltflat', 'glacier', 'snowpeak', 'scree', 'stormrock', 'rift', 'dunes', 'blight', 'badlands']);
const grows = (x: number, z: number): boolean => !DEAD.has(biomeAt(x, z));

/** Four by five trees in rows, on level ground somewhere beside the barn, with whatever keeps the goats out. */
function orchard(o: Between, book: Book, barn: Structure, homes: Homes, fruit: readonly ScatterKind[], rng: Rng, put: (kind: StructureKind, x: number, z: number, yaw: number, rng: Rng, s?: number) => boolean, plant: (kinds: readonly ScatterKind[], x: number, z: number, s: number, rng: Rng, apart?: number) => boolean): void {
  const W = 11, L = 14;
  for (let i = 0; i < 40; i++) {
    const a = rng() * Math.PI * 2, d = 24 + rng() * 26, x = barn.x + Math.sin(a) * d, z = barn.z + Math.cos(a) * d, yaw = barn.yaw + (rng() < 0.5 ? 0 : Math.PI / 2), c = Math.cos(yaw), n = Math.sin(yaw), at = (u: number, v: number): Spot => ({ x: x + u * c + v * n, z: z - u * n + v * c });
    if (unevenness(x, z, 12) > 3.6) continue;
    let ok = true; for (let u = -W; u <= W && ok; u += 5.5) for (let v = -L; v <= L && ok; v += 5.6) { const q = at(u, v); ok = book.open(q.x, q.z, 1.6, 2.4); } if (!ok) continue;
    const kind = [fruit[0]!]; for (const u of [-7.5, -2.5, 2.5, 7.5]) for (const v of [-11, -5.5, 0, 5.5, 11]) if (rng() < 0.92) { const q = at(u + (rng() - 0.5) * 0.7, v + (rng() - 0.5) * 0.7); plant(kind, q.x, q.z, 0.8 + rng() * 0.3, rng, 1.2); }
    const hedge = homes.hedge, s = hedge === 'hedge' ? 1.2 : 1, step = (hedge === 'hedge' ? 3.4 : 4) * s;
    for (const [u0, v0, u1, v1, t] of [[-W, -L, W, -L, 0], [W, -L, W, L, Math.PI / 2], [-W, L, W, L, 0], [-W, -L, -W, L, Math.PI / 2]] as const) { const len = Math.hypot(u1 - u0, v1 - v0), k = Math.floor(len / step), gate = Math.floor(rng() * k); for (let j = 0; j < k; j++) { if (j === gate || rng() < 0.12) continue; const q = at(u0 + ((u1 - u0) * (j + 0.5)) / k, v0 + ((v1 - v0) * (j + 0.5)) / k); put(hedge, q.x, q.z, yaw + t, rng, s); } }
    if (rng() < 0.6) { const q = at(-4.9, 2.7); put('apple_ladder', q.x, q.z, rng() * 6, rng); } const b = at(0.2, -8.2); put('haystack', b.x, b.z, rng() * 6, rng, 0.9);
    return;
  }
}
/** From a door to whatever leads on from there, if it is near and nothing stands in between: trodden, and nothing grows on it. */
function pathFrom(o: Between, book: Book, door: Spot, step: Spot): void {
  const lines = [...o.ways, ...o.lanes]; if (toLines(lines, door.x, door.z, PATH_M) >= PATH_M && contRoadDistance(door.x, door.z) > PATH_M) return;
  let to: Spot | null = null, best = PATH_M;
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); for (let d = 1.5; d < best; d += 1) { const x = step.x + s * d, z = step.z + c * d; if (book.inside(x, z, 0.5)) break; if (contRoadDistance(x, z) < 0.3 || toLines(lines, x, z, 3) < 1.4) { best = d; to = { x, z }; break; } } }
  if (!to) return;
  const l = Math.hypot(to.x - step.x, to.z - step.z), n = Math.max(1, Math.round(l / 1.7)); o.worn.push({ ...door, r: 1.2 });
  for (let i = 0; i <= n; i++) { const t = i / n, bend = Math.sin(t * Math.PI) * Math.min(1.2, l * 0.06), x = step.x + (to.x - step.x) * t + ((to.z - step.z) / (l || 1)) * bend, z = step.z + (to.z - step.z) * t - ((to.x - step.x) / (l || 1)) * bend; o.worn.push({ x: Math.round(x * 20) / 20, z: Math.round(z * 20) / 20, r: 1.15 }); o.clearings.push({ x: Math.round(x * 20) / 20, z: Math.round(z * 20) / 20, r: 1.4 }); book.path(x, z); }
}

// ── What is free ────────────────────────────────────────────────────────────────

interface Book { /** `over`: this one it may grow over; and a piece of a hedge or a fence ends where the next one begins. */ free(s: Structure, gap: number, over?: Structure): boolean; open(x: number, z: number, r: number, road: number, over?: Structure): boolean; inside(x: number, z: number, spare: number, over?: Structure): boolean; add(s: Structure): void; tree(x: number, z: number, r: number): void; path(x: number, z: number): void }
function roomFor(o: Between): Book {
  const G = 14, key = (i: number, k: number): number => (i + 2048) * 8192 + k + 2048, plates = new Map<number, ReturnType<typeof plateOf>[]>(), discs = new Map<number, Clearing[]>();
  const into = <T>(m: Map<number, T[]>, x: number, z: number, r: number, v: T): void => { for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let k = Math.floor((z - r) / G); k <= Math.floor((z + r) / G); k++) { const l = m.get(key(i, k)); if (l) l.push(v); else m.set(key(i, k), [v]); } };
  const add = (s: Structure): void => { const p = plateOf(s); into(plates, p.cx, p.cz, p.r + 5, p); }, disc = (x: number, z: number, r: number): void => { into(discs, x, z, r + 6, { x, z, r }); };
  o.standing.forEach(add); for (const t of o.planted) disc(t.x, t.z, growthDef(t.kind).r * t.s + 0.3); for (const f of o.feet) disc(f.x, f.z, 1.3); for (const h of o.hearts) disc(h.x, h.z, 7); for (const s of o.spawns) for (const q of s.route ?? [s]) disc(q.x, q.z, 1.6);
  const hubs = [...o.places.values()].flatMap((p) => (p.hub ? [{ ...p.hub.square, r: p.hub.r + 9 }] : []));
  const tilled = tilledIn(o.towns);
  let row: StructureKind | null = null;
  const inside = (x: number, z: number, spare: number, over?: Structure): boolean => (plates.get(key(Math.floor(x / G), Math.floor(z / G))) ?? []).some((p) => { if (p.s === over || p.s.kind === row) return false; const dx = x - p.cx, dz = z - p.cz; return Math.abs(dx * p.c - dz * p.n) < p.hx + spare && Math.abs(dx * p.n + dz * p.c) < p.hz + spare; });
  const open = (x: number, z: number, r: number, road: number, over?: Structure): boolean => !inside(x, z, r, over) && !(discs.get(key(Math.floor(x / G), Math.floor(z / G))) ?? []).some((d) => (d.x - x) ** 2 + (d.z - z) ** 2 < (d.r + r) ** 2) && contRoadDistance(x, z) >= road && toLines(o.ways, x, z, 8) >= r * 0.5 + 1.7 && toLines(o.lanes, x, z, 8) >= r * 0.5 + 2.6
    && dry(x, z) && regionAt(x, z) === o.region && !holdOn(x, z, 14) && !hubs.some((h) => Math.hypot(h.x - x, h.z - z) < h.r) && !tilled(x, z, r) && !o.bare.some((b) => (b.x - x) ** 2 + (b.z - z) ** 2 < b.r * b.r) && findsNear(x, z, 9 + r).every((f) => f.kind === 'heart');
  return {
    inside, open, add, tree: (x, z, r) => disc(x, z, r + 0.3), path: (x, z) => disc(x, z, 0.9),
    free(s, gap, over) {
      const p = plateOf(s); if (contSlope(s.x, s.z, 3) > 0.55 || !bears(s) || besideFind(s.x, s.z)) return false;
      const nx = Math.max(1, Math.ceil(p.hx)), nz = Math.max(1, Math.ceil(p.hz));
      row = ROW.test(s.kind) ? s.kind : null; let ok = true;
      for (let i = -nx; i <= nx && ok; i++) for (let k = -nz; k <= nz && ok; k++) { const u = (i / nx) * p.hx, v = (k / nz) * p.hz; ok = open(p.cx + u * p.c + v * p.n, p.cz - u * p.n + v * p.c, gap, 0.9, over); }
      row = null; return ok;
    },
  };
}
