import type { EnemyId } from '../data/enemies.ts';
import { mulberry32, type Rng } from '../rng.ts';
import { collisionOf } from './collision.ts';
import type { EnemySpawn } from '../zones.ts';
import { PEOPLE, PERSON_IDS, VALE_RESPAWNS } from './people.ts';
import { AREAS, areaAt, KEEP, NORTHWATCH_SAFE, QUARRY, TOWN, VALE_BOUNDS, lakeAt, valeRoadDistance, type AreaId } from './terrain.ts';

/** What roams Briarvale, and the things quests send people to. Seeded: the same on every start. */

interface Where {
  area: AreaId;
  /** Distance from the middle of the area, in metres. */
  from: number; to: number;
  /** Closer to the next group than this and one fight becomes two. */
  gap?: number;
  road?: number;
  /** Further conditions. */
  only?(x: number, z: number): boolean;
}
type Spot = { x: number; z: number };

const quarryAt = (x: number, z: number) => Math.hypot(x - QUARRY.x, z - QUARRY.z);
const shore = (x: number, z: number) => { const l = lakeAt(x, z); return l > 0.93 && l < 1.42; };
const pit = (x: number, z: number) => quarryAt(x, z) < QUARRY.floor - 6;
const above = (x: number, z: number) => quarryAt(x, z) > QUARRY.rim + 6;
const yard = (x: number, z: number) => Math.hypot(x - KEEP.x, z - KEEP.z) < 23;
const slope = (x: number, z: number) => Math.hypot(x - KEEP.x, z - KEEP.z) > 36;

/** Nobody hostile within earshot of a person, or of where people wake up. */
const PEACE = 19;
const peaceful = (x: number, z: number): boolean => Math.hypot(x - TOWN.x, z - TOWN.z) > TOWN.safe + 14 && Math.hypot(x - AREAS.northwatch.x, z - AREAS.northwatch.z) > NORTHWATCH_SAFE + 13
  && PERSON_IDS.every((id) => Math.hypot(x - PEOPLE[id].x, z - PEOPLE[id].z) > PEACE) && VALE_RESPAWNS.every((r) => Math.hypot(x - r.x, z - r.z) > PEACE);

function find(rng: Rng, w: Where, taken: readonly (Spot & { gap: number })[], body: number, calm = true): Spot | null {
  const a = AREAS[w.area], b = VALE_BOUNDS;
  for (let i = 0; i < 400; i++) {
    const t = rng() * Math.PI * 2, d = Math.sqrt(w.from ** 2 + rng() * (w.to ** 2 - w.from ** 2)), x = a.x + Math.sin(t) * d, z = a.z + Math.cos(t) * d;
    if (x < b.minX + 14 || x > b.maxX - 14 || z < b.minZ + 14 || z > b.maxZ - 14) continue;
    if (w.only ? !w.only(x, z) : lakeAt(x, z) < 1.12 || (quarryAt(x, z) < QUARRY.rim + 5)) continue;
    if (valeRoadDistance(x, z) < (w.road ?? 5) || (calm && !peaceful(x, z)) || taken.some((o) => Math.hypot(o.x - x, o.z - z) < Math.max(o.gap, w.gap ?? 15))) continue;
    if (!collisionOf().free(x, z, body)) continue;
    return { x, z };
  }
  return null;
}

// ── Enemies ─────────────────────────────────────────────────────────────────────

/** A spawn with the area it belongs to, and which group it stands in. */
export interface ValeSpawn extends EnemySpawn { /** Null: open country between the areas. */ area: AreaId | null; camp: number }
interface Pack extends Where { who: readonly EnemyId[]; n: number; level: number; roam?: number }

const PACKS: readonly Pack[] = [
  { area: 'goldmeadow', from: 26, to: 50, who: ['boar'], n: 10, level: 1, roam: 5, gap: 13 },
  { area: 'goldmeadow', from: 48, to: 82, who: ['boar'], n: 10, level: 2, roam: 5, gap: 14 },
  { area: 'southwood', from: 0, to: 48, who: ['wolf', 'wolf'], n: 7, level: 2, roam: 4, gap: 17 },
  { area: 'southwood', from: 30, to: 76, who: ['wolf'], n: 12, level: 1, roam: 5, gap: 14 },
  { area: 'southwood', from: 20, to: 66, who: ['bear'], n: 3, level: 3, roam: 5, gap: 22 },
  { area: 'crossways', from: 6, to: 74, who: ['boar'], n: 7, level: 2, roam: 5, gap: 15 },
  { area: 'crossways', from: 10, to: 74, who: ['wolf'], n: 8, level: 2, roam: 5, gap: 15 },
  { area: 'crossways', from: 34, to: 84, who: ['wolf', 'wolf'], n: 5, level: 3, roam: 4, gap: 18, only: (_x, z) => z < 8 },
  { area: 'stillmere', from: 20, to: 92, who: ['bogling'], n: 9, level: 3, roam: 4, gap: 14, only: shore },
  { area: 'stillmere', from: 20, to: 92, who: ['bogling', 'bogling_caller'], n: 7, level: 3, roam: 3, gap: 16, only: shore },
  { area: 'stillmere', from: 20, to: 92, who: ['bogling', 'bogling'], n: 5, level: 4, roam: 3, gap: 16, only: shore },
  { area: 'candlepit', from: 40, to: 78, who: ['burrowkin'], n: 7, level: 3, roam: 4, gap: 15, only: above },
  { area: 'candlepit', from: 0, to: 40, who: ['burrowkin', 'fusetosser'], n: 6, level: 4, roam: 2.5, gap: 11.5, road: 0, only: pit },
  { area: 'candlepit', from: 0, to: 40, who: ['burrowkin', 'burrowkin'], n: 4, level: 4, roam: 2.5, gap: 11.5, road: 0, only: pit },
  { area: 'webwood', from: 40, to: 86, who: ['spinner'], n: 13, level: 4, roam: 4, gap: 15 },
  { area: 'webwood', from: 0, to: 60, who: ['spinner', 'spinner'], n: 9, level: 5, roam: 3, gap: 17 },
  { area: 'redsash', from: 34, to: 74, who: ['cutthroat'], n: 6, level: 5, roam: 4, gap: 16 },
  { area: 'redsash', from: 34, to: 70, who: ['poacher'], n: 5, level: 5, roam: 3, gap: 16 },
  { area: 'redsash', from: 10, to: 42, who: ['cutthroat', 'poacher'], n: 7, level: 6, roam: 2.5, gap: 14, road: 2 },
  { area: 'redsash', from: 10, to: 40, who: ['cutthroat', 'cutthroat'], n: 4, level: 6, roam: 2.5, gap: 14, road: 2 },
  { area: 'barrowfield', from: 14, to: 78, who: ['skeleton'], n: 11, level: 6, roam: 4, gap: 14 },
  { area: 'barrowfield', from: 10, to: 70, who: ['skeleton', 'wight'], n: 8, level: 6, roam: 3, gap: 16 },
  { area: 'barrowfield', from: 26, to: 70, who: ['barrow_guard'], n: 4, level: 7, roam: 3, gap: 18 },
  { area: 'thornkeep', from: 38, to: 68, who: ['skeleton', 'skeleton'], n: 5, level: 7, roam: 3, gap: 16, only: slope },
  { area: 'thornkeep', from: 38, to: 66, who: ['skeleton', 'wight'], n: 4, level: 7, roam: 3, gap: 16, only: slope },
  { area: 'thornkeep', from: 0, to: 26, who: ['barrow_guard'], n: 2, level: 7, roam: 2, gap: 13, road: 1, only: yard },
];
/** Those with a name, each in their own place. */
const NAMED: readonly { enemy: EnemyId; area: AreaId; x: number; z: number; level: number }[] = [
  { enemy: 'greymaw', area: 'southwood', x: 172, z: 268, level: 3 },
  { enemy: 'mudwallow', area: 'stillmere', x: 252, z: -14, level: 4 },
  { enemy: 'tallowick', area: 'candlepit', x: -238, z: 16, level: 5 },
  { enemy: 'silkmother', area: 'webwood', x: -224, z: -170, level: 6 },
  { enemy: 'rusk', area: 'redsash', x: 104, z: -183, level: 7 },
  { enemy: 'hollow_king', area: 'thornkeep', x: -36, z: -275, level: 8 },
];

let spawns: readonly ValeSpawn[] | null = null;
export function valeSpawns(): readonly ValeSpawn[] {
  if (spawns) return spawns;
  const rng = mulberry32(5150), out: ValeSpawn[] = [], taken = NAMED.map((n) => ({ x: n.x, z: n.z, gap: 17 }));
  let camp = 0;
  for (const n of NAMED) { const p = collisionOf().settle(n.x, n.z, 1.6); out.push({ enemy: n.enemy, x: p.x, z: p.z, roam: 1.5, level: n.level, area: n.area, camp: camp++ }); }
  for (const p of PACKS) for (let i = 0; i < p.n; i++) {
    const at = find(rng, p, taken, 1.4);
    if (!at) continue;
    taken.push({ ...at, gap: p.gap ?? 15 });
    const turn = rng() * Math.PI * 2;
    p.who.forEach((enemy, k) => {
      const a = turn + (k / p.who.length) * Math.PI * 2, d = p.who.length === 1 ? 0 : 1.9, s = collisionOf().settle(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d, 0.8);
      out.push({ enemy, x: s.x, z: s.z, roam: p.roam ?? 3, level: p.level, area: p.area, camp });
    });
    camp++;
  }
  // Open country: something to meet on the way, one at a time, and tougher the further north.
  for (let i = 0; i < 1600 && taken.length < WILD_UNTIL; i++) {
    const b = VALE_BOUNDS, x = b.minX + 40 + rng() * (b.maxX - b.minX - 80), z = b.minZ + 40 + rng() * (b.maxZ - b.minZ - 80), pick = rng();
    if (areaAt(x, z) || !peaceful(x, z) || valeRoadDistance(x, z) < 9 || lakeAt(x, z) < 1.5 || quarryAt(x, z) < 62 || taken.some((o) => Math.hypot(o.x - x, o.z - z) < 24) || !collisionOf().free(x, z, 1.4)) continue;
    const home = Math.hypot(x - TOWN.x, z - TOWN.z), level = home < 100 ? 1 : z > 30 ? 2 : z > -70 ? 3 : 4;
    taken.push({ x, z, gap: 24 });
    out.push({ enemy: level <= 2 ? (pick < 0.6 ? 'boar' : 'wolf') : pick < 0.25 ? 'bear' : pick < 0.6 ? 'boar' : 'wolf', x, z, roam: 7, level, area: null, camp: camp++ });
  }
  return spawns = out;
}
/** Groups in all, wild ones included. */
const WILD_UNTIL = 224;

// ── Things for quests ───────────────────────────────────────────────────────────

export type ThingId = 'seed_sack' | 'lost_hen' | 'wolf_snare' | 'fishing_net' | 'powder_keg' | 'moonpetal' | 'egg_sac' | 'stolen_crate' | 'restless_grave';
export interface ThingDef {
  id: ThingId;
  name: string;
  /** On the key prompt. */
  verb: string;
  ms: number;
  /** Until it is there again for the next one. */
  backMs: number;
}
const thing = (id: ThingId, name: string, verb: string, ms = 1500, backMs = 25_000): ThingDef => ({ id, name, verb, ms, backMs });
export const THINGS: Readonly<Record<ThingId, ThingDef>> = {
  seed_sack: thing('seed_sack', 'Seed Sack', 'Pick up the seed sack'), lost_hen: thing('lost_hen', 'Runaway Hen', 'Catch the hen', 1200), wolf_snare: thing('wolf_snare', 'Sprung Snare', 'Reset the snare', 2000),
  fishing_net: thing('fishing_net', 'Tangled Net', 'Haul in the net', 2000), powder_keg: thing('powder_keg', 'Powder Keg', 'Soak the powder', 2200), moonpetal: thing('moonpetal', 'Moonpetal', 'Gather the moonpetal', 1500),
  egg_sac: thing('egg_sac', 'Spider Eggs', 'Burn the eggs', 1800), stolen_crate: thing('stolen_crate', 'Stolen Crate', 'Take back the goods', 1800), restless_grave: thing('restless_grave', 'Restless Grave', 'Say the words', 2500),
};
const PLACED: readonly (Where & { id: ThingId; n: number })[] = [
  { id: 'seed_sack', n: 10, area: 'goldmeadow', from: 20, to: 58, gap: 9, road: 2 }, { id: 'lost_hen', n: 7, area: 'goldmeadow', from: 12, to: 46, gap: 10, road: 1 },
  { id: 'wolf_snare', n: 8, area: 'southwood', from: 6, to: 58, gap: 12 }, { id: 'fishing_net', n: 9, area: 'stillmere', from: 20, to: 88, gap: 12, only: (x, z) => { const l = lakeAt(x, z); return l > 0.9 && l < 1.08; } },
  { id: 'powder_keg', n: 8, area: 'candlepit', from: 0, to: 40, gap: 8, road: 0, only: pit }, { id: 'moonpetal', n: 11, area: 'webwood', from: 34, to: 84, gap: 12 },
  { id: 'egg_sac', n: 10, area: 'webwood', from: 0, to: 58, gap: 11 }, { id: 'stolen_crate', n: 9, area: 'redsash', from: 6, to: 46, gap: 9, road: 1 }, { id: 'restless_grave', n: 9, area: 'barrowfield', from: 8, to: 62, gap: 11, road: 2 },
];
export interface PlacedThing { id: ThingId; x: number; z: number; yaw: number }
let things: readonly PlacedThing[] | null = null;
export function valeThings(): readonly PlacedThing[] {
  if (things) return things;
  const rng = mulberry32(9091), out: PlacedThing[] = [], taken: (Spot & { gap: number })[] = [];
  for (const p of PLACED) for (let i = 0; i < p.n; i++) {
    const at = find(rng, p, taken, 0.9, false);
    if (at) { taken.push({ ...at, gap: 5 }); out.push({ id: p.id, ...at, yaw: rng() * Math.PI * 2 }); }
  }
  return things = out;
}
