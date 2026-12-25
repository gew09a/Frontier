import { atan2, cos, hypot, sin, sq } from '../exact.ts';
import { aggroReach } from '../aggro.ts';
import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import type { Doing } from '../data/pastimes.ts';
import type { ValeRareId } from '../data/valeRares.ts';
import { mulberry32, type Rng } from '../rng.ts';
import { collisionOf } from './collision.ts';
import type { EnemySpawn } from '../zones.ts';
import { VALE_PEOPLE, VALE_PERSON_IDS, VALE_RESPAWNS } from './people.ts';
import type { ValeThingId } from './things.ts';
import { VALE_STRUCTURES } from './layout.ts';
import { valeHeight, valeSlope } from './relief.ts';
import { roomOf } from './rooms.ts';
import type { StructureKind } from '../frontier/layout.ts';
import { brookAt } from './brook.ts';
import { AREAS, NORTHWATCH_SAFE, QUARRY, TOWN, VALE_BOUNDS, VALE_ROADS, areaAt, areaEdge, keepDistance, lakeAt, quarryDistance, townDistance, valeRoadDistance, type AreaId } from './terrain.ts';

/** What roams Briarvale, and the things quests send people to. Seeded: the same on every start. */

interface Where {
  area: AreaId;
  /** Distance from the middle of the area, in metres, stretched to the outline it has in that direction. */
  from: number; to: number;
  /** Closer to the next group than this and one fight becomes two. */
  gap?: number;
  /** On a narrow strip: each as near the last as the gap allows, or the gaps between them are too short for anybody and too long for the walk. */
  snug?: true;
  road?: number;
  /** Further conditions. */
  only?(x: number, z: number): boolean;
}
type Spot = { x: number; z: number };

const shore = (x: number, z: number) => { const l = lakeAt(x, z); return l > 0.93 && l < 1.42; };
const pit = (x: number, z: number) => quarryDistance(x, z) < -5;
const fromRamp = (x: number, z: number) => hypot(x - QUARRY.x - QUARRY.mouth[0], z - QUARRY.z - QUARRY.mouth[1]);
const foot = (x: number, z: number) => pit(x, z) && fromRamp(x, z) < 30, back = (x: number, z: number) => pit(x, z) && fromRamp(x, z) >= 32;
const above = (x: number, z: number) => quarryDistance(x, z) > QUARRY.rim + 6;
const yard = (x: number, z: number) => keepDistance(x, z) < -6;
const slope = (x: number, z: number) => keepDistance(x, z) > 7;

/** Nobody hostile within earshot of a person, or of where people wake up. */
const PEACE = 19;
const peaceful = (x: number, z: number): boolean => hypot(x - TOWN.x, z - TOWN.z) > TOWN.safe + 11 && townDistance(x, z) > 16 && hypot(x - AREAS.northwatch.x, z - AREAS.northwatch.z) > NORTHWATCH_SAFE + 13
  && VALE_PERSON_IDS.every((id) => hypot(x - VALE_PEOPLE[id].x, z - VALE_PEOPLE[id].z) > PEACE) && VALE_RESPAWNS.every((r) => hypot(x - r.x, z - r.z) > PEACE);

/** Metres outside the outline of an area; below 0 inside. */
const outside = (id: AreaId, x: number, z: number): number => hypot(x - AREAS[id].x, z - AREAS[id].z) - areaEdge(id, atan2(x - AREAS[id].x, z - AREAS[id].z));
/**
 * Where people learn to fight nobody stands who is beyond them, whichever place he belongs to: a mage of level two died seven
 * times on her way over the farm, of diggers from the quarry (the scripted first hour: tests/bots/valeHour.ts).
 */
const GENTLE: readonly AreaId[] = ['goldmeadow', 'sowhollow', 'orchard', 'hives'];
/** Whoever is of this level or above it stays so many metres outside. */
const KEEPS_OFF: readonly (readonly [area: AreaId, level: number, m: number])[] = [['goldmeadow', 3, 6], ['goldmeadow', 4, 34], ['sowhollow', 4, 34], ['orchard', 4, 34], ['hives', 4, 22]];
export const beyondBeginners = (x: number, z: number, level: number, n: number): boolean => KEEPS_OFF.some(([id, from, m]) => level >= from && outside(id, x, z) < m) || (n > 1 && outside('hives', x, z) < 14) || (level >= 3 && hypot(x - TOWN.x, z - TOWN.z) < 96);

function find(rng: Rng, w: Where, taken: readonly (Spot & { gap: number })[], body: number, calm = true, fits: (x: number, z: number) => boolean = () => true): Spot | null {
  const a = AREAS[w.area], b = VALE_BOUNDS;
  let best: Spot | null = null, room = Infinity;
  for (let i = w.snug ? -3600 : 0; i < 400; i++) {
    const t = rng() * Math.PI * 2, d = Math.sqrt(sq(w.from) + rng() * (sq(w.to) - sq(w.from))) * (w.only ? 1 : areaEdge(w.area, t) / a.r), x = a.x + sin(t) * d, z = a.z + cos(t) * d;
    if (x < b.minX + 14 || x > b.maxX - 14 || z < b.minZ + 14 || z > b.maxZ - 14) continue;
    if (brookAt(x, z).d < 4 || (w.only ? !w.only(x, z) : lakeAt(x, z) < 1.12 || quarryDistance(x, z) < QUARRY.rim + 5)) continue;
    if (valeRoadDistance(x, z) < (w.road ?? 5) || (calm && !peaceful(x, z)) || taken.some((o) => hypot(o.x - x, o.z - z) < Math.max(o.gap, w.gap ?? 15))) continue;
    if (!fits(x, z) || !collisionOf().free(x, z, body)) continue;
    if (!w.snug) return { x, z };
    const next = Math.min(...taken.map((o) => hypot(o.x - x, o.z - z) - o.gap));
    if (next < room) { room = next; best = { x, z }; }
  }
  return best;
}

// ── Enemies ─────────────────────────────────────────────────────────────────────

/** A spawn with the area it belongs to, and which group it stands in. */
export interface ValeSpawn extends EnemySpawn { /** Null: open country between the areas. */ area: AreaId | null; camp: number }
interface Pack extends Where { who: readonly EnemyId[]; n: number; level: number; roam?: number; /** Starts nothing. */ mild?: true }

/** The water's edge, but not on Old Hesk's side of it. */
const beyondWater = (x: number, z: number): boolean => shore(x, z) && (x > 246 || (z < 6 && x > 234));
/** Nobody lies in wait where one can only stand in a row: on the docks one is shot at from the bank and cannot get there. */
const byDock = (x: number, z: number): boolean => VALE_STRUCTURES.some((q) => (q.kind === 'dock' || q.kind === 'jetty' || q.kind === 'stilt_house') && hypot(q.x - x, q.z - z) < 13);
const hither = (x: number, z: number): boolean => { const l = lakeAt(x, z); return l > 0.93 && l < (z < 8 || z > 100 ? 1.62 : 1.42) && !beyondWater(x, z) && !(z < 6 && x > 234) && x < 247 && !byDock(x, z); };

const PACKS: readonly Pack[] = [
  // Every place has the level at which the bounds lead through it (data/tales.ts): the south from 1 to 5, the west from 6 to 8, the north from 8 to 10.
  // Few on the farm itself. They come from the hollow, and that is where they have to be stopped.
  { area: 'goldmeadow', from: 44, to: 84, who: ['boar'], n: 11, level: 1, roam: 5, gap: 18 },
  { area: 'sowhollow', from: 7, to: 55, who: ['boar'], n: 16, level: 2, roam: 5, gap: 13 },
  { area: 'sowhollow', from: 5, to: 58, who: ['boar'], n: 10, level: 3, roam: 4, gap: 13 },
  // After the wax, one at a time.
  { area: 'hives', from: 20, to: 64, who: ['burrowkin'], n: 9, level: 3, roam: 4, gap: 15 },
  { area: 'orchard', from: 24, to: 93, who: ['boar'], n: 15, level: 3, roam: 5, gap: 15 },
  { area: 'southwood', from: 0, to: 64, who: ['wolf', 'wolf'], n: 6, level: 4, roam: 4, gap: 18 },
  { area: 'southwood', from: 31, to: 102, who: ['wolf'], n: 22, level: 4, roam: 5, gap: 16 },
  // Berries this time of year. Whoever is new here walks past them, and comes back when he has grown.
  { area: 'southwood', from: 24, to: 89, who: ['bear'], n: 5, level: 4, roam: 5, gap: 22, mild: true },
  { area: 'smoulder', from: 30, to: 68, who: ['bear'], n: 3, level: 4, roam: 5, gap: 24 },
  { area: 'smoulder', from: 25, to: 62, who: ['wolf', 'wolf'], n: 3, level: 4, roam: 4, gap: 18 },
  { area: 'smoulder', from: 25, to: 66, who: ['wolf'], n: 6, level: 4, roam: 4, gap: 16 },
  { area: 'crossways', from: 11, to: 84, who: ['boar'], n: 5, level: 6, roam: 5, gap: 16 },
  { area: 'crossways', from: 11, to: 84, who: ['road_wolf'], n: 18, level: 6, roam: 5, gap: 15 },
  { area: 'crossways', from: 32, to: 96, who: ['road_wolf', 'road_wolf'], n: 3, level: 6, roam: 4, gap: 18, only: (_x, z) => z < 8 },
  // The hamlet has the shore between its docks, so they have what is left of it on either side: first those Hesk wants silenced.
  { area: 'farshore', from: 0, to: 84, who: ['bogling'], n: 3, level: 5, roam: 2.5, gap: 16, road: 3, only: beyondWater, snug: true },
  { area: 'farshore', from: 0, to: 84, who: ['bogling_caller'], n: 3, level: 5, roam: 2.5, gap: 16, road: 3, only: beyondWater, snug: true },
  { area: 'farshore', from: 0, to: 84, who: ['bogling'], n: 3, level: 5, roam: 2.5, gap: 16, road: 3, only: beyondWater, snug: true },
  { area: 'stillmere', from: 21, to: 100, who: ['bogling_caller'], n: 6, level: 5, roam: 3, gap: 16, road: 4, only: hither },
  { area: 'stillmere', from: 21, to: 100, who: ['bogling', 'bogling_caller'], n: 1, level: 5, roam: 3, gap: 16, road: 4, only: hither },
  { area: 'stillmere', from: 21, to: 100, who: ['bogling'], n: 7, level: 5, roam: 3, gap: 16, road: 4, only: hither },
  { area: 'candlepit', from: 46, to: 98, who: ['burrowkin'], n: 11, level: 6, roam: 4, gap: 15, only: (x, z) => above(x, z) && z < 88 },
  // One at a time at the foot of the ramp; those who stand in twos stand at the back.
  { area: 'candlepit', from: 0, to: 60, who: ['fusetosser'], n: 5, level: 7, roam: 2.5, gap: 17, road: 0, only: back },
  { area: 'candlepit', from: 0, to: 60, who: ['burrowkin'], n: 9, level: 7, roam: 2.5, gap: 12, road: 0, only: foot },
  { area: 'candlepit', from: 0, to: 60, who: ['burrowkin', 'fusetosser'], n: 2, level: 7, roam: 2.5, gap: 16, road: 0, only: back },
  { area: 'candlepit', from: 0, to: 60, who: ['burrowkin', 'burrowkin'], n: 1, level: 7, roam: 2.5, gap: 16, road: 0, only: back },
  { area: 'tithepost', from: 31, to: 61, who: ['levyman'], n: 11, level: 6, roam: 4, gap: 16 },
  { area: 'tithepost', from: 7, to: 40, who: ['levyman', 'levy_bow'], n: 3, level: 6, roam: 2, gap: 13, road: 2 },
  { area: 'tithepost', from: 9, to: 52, who: ['levy_bow'], n: 5, level: 6, roam: 3, gap: 15, road: 2 },
  { area: 'tithepost', from: 5, to: 34, who: ['levyman', 'levyman'], n: 1, level: 7, roam: 2, gap: 13, road: 2 },
  { area: 'lookout', from: 16, to: 57, who: ['levyman'], n: 10, level: 8, roam: 4, gap: 16 },
  { area: 'lookout', from: 9, to: 51, who: ['levyman', 'levy_bow'], n: 1, level: 8, roam: 2.5, gap: 15 },
  { area: 'lookout', from: 14, to: 55, who: ['levy_bow'], n: 4, level: 8, roam: 3, gap: 16 },
  { area: 'webwood', from: 44, to: 101, who: ['spinner'], n: 24, level: 7, roam: 4, gap: 16 },
  { area: 'webwood', from: 0, to: 70, who: ['spinner', 'spinner'], n: 3, level: 7, roam: 3, gap: 17 },
  { area: 'highfold', from: 17, to: 64, who: ['spinner'], n: 15, level: 8, roam: 4, gap: 15 },
  { area: 'highfold', from: 17, to: 61, who: ['spinner', 'spinner'], n: 1, level: 8, roam: 3, gap: 17 },
  // One at a time all round outside the wall; those who stand in twos stand behind it.
  { area: 'redsash', from: 46, to: 92, who: ['cutthroat'], n: 13, level: 8, roam: 4, gap: 16 },
  { area: 'redsash', from: 46, to: 88, who: ['poacher'], n: 9, level: 8, roam: 3, gap: 16 },
  { area: 'redsash', from: 12, to: 40, who: ['cutthroat'], n: 3, level: 8, roam: 3, gap: 19, road: 2 },
  { area: 'redsash', from: 8, to: 38, who: ['cutthroat', 'poacher'], n: 1, level: 8, roam: 2.5, gap: 25, road: 2 },
  { area: 'wagonroad', from: 29, to: 61, who: ['levyman'], n: 13, level: 9, roam: 4, gap: 15 },
  { area: 'wagonroad', from: 7, to: 45, who: ['levyman', 'levy_bow'], n: 2, level: 9, roam: 2.5, gap: 14, road: 2 },
  { area: 'wagonroad', from: 12, to: 58, who: ['levy_bow'], n: 5, level: 9, roam: 3, gap: 15, road: 2 },
  { area: 'wagonroad', from: 7, to: 43, who: ['levyman', 'levyman'], n: 1, level: 9, roam: 2.5, gap: 14, road: 2 },
  { area: 'barrowfield', from: 16, to: 93, who: ['skeleton'], n: 20, level: 9, roam: 4, gap: 14 },
  { area: 'barrowfield', from: 11, to: 83, who: ['skeleton', 'wight'], n: 2, level: 9, roam: 3, gap: 16 },
  { area: 'barrowfield', from: 16, to: 88, who: ['wight'], n: 6, level: 9, roam: 3, gap: 16 },
  { area: 'barrowfield', from: 29, to: 83, who: ['barrow_guard'], n: 3, level: 9, roam: 3, gap: 18 },
  { area: 'thornkeep', from: 45, to: 94, who: ['skeleton', 'nailed_captain'], n: 3, level: 9, roam: 3, gap: 15, only: slope },
  { area: 'thornkeep', from: 45, to: 94, who: ['nailed_captain'], n: 11, level: 9, roam: 3, gap: 16, only: slope },
  { area: 'thornkeep', from: 45, to: 94, who: ['skeleton'], n: 6, level: 9, roam: 3, gap: 16, only: slope },
  { area: 'thornkeep', from: 45, to: 86, who: ['skeleton', 'wight'], n: 1, level: 10, roam: 3, gap: 16, only: slope },
  { area: 'thornkeep', from: 0, to: 34, who: ['barrow_guard'], n: 2, level: 10, roam: 2, gap: 25, road: 1, only: yard },
];
/** Those with a name, each in their own place. */
const NAMED: readonly { enemy: EnemyId; area: AreaId; x: number; z: number; level: number }[] = [
  { enemy: 'greymaw', area: 'southwood', x: 172, z: 268, level: 5 },
  { enemy: 'mudwallow', area: 'stillmere', x: 252, z: -14, level: 6 },
  { enemy: 'tallowick', area: 'candlepit', x: -238, z: 16, level: 7 },
  // By his tent and the cages, and not beside the fire: whoever comes about the smoke has not come about him.
  { enemy: 'grole', area: 'lookout', x: 216, z: -112, level: 8 },
  { enemy: 'dole', area: 'wagonroad', x: 141, z: -259, level: 9 },
  { enemy: 'silkmother', area: 'webwood', x: -224, z: -170, level: 8 },
  { enemy: 'rusk', area: 'redsash', x: 104, z: -183, level: 9 },
  { enemy: 'hollow_king', area: 'thornkeep', x: -36, z: -275, level: 9 },
];

/** The rare ones: at one of these places each time (data/valeRares.ts). Off the roads, near something one would walk up to. */
const RARES: readonly { enemy: ValeRareId; level: number; mild?: true; haunts: readonly (readonly [x: number, z: number])[] }[] = [
  // Those of the beginners' country start nothing. Nor does Long Tom, whose shore one wades along for the nets a level below him.
  { enemy: 'pudding', level: 3, mild: true, haunts: [[-196, 236], [-232, 288], [-104, 220], [-66, 176]] }, { enemy: 'harold', level: 4, mild: true, haunts: [[-40, 274], [26, 272], [-62, 246], [64, 232]] },
  { enemy: 'reeves_stag', level: 5, mild: true, haunts: [[100, 270], [200, 216], [66, 196], [208, 290]] }, { enemy: 'long_tom', level: 6, mild: true, haunts: [[172, 6], [262, -22], [216, -34], [178, 142]] },
  { enemy: 'second_shift', level: 8, haunts: [[-262, -26], [-206, 106], [-140, 10], [-276, 100]] }, { enemy: 'widow_lace', level: 8, haunts: [[-252, -96], [-140, -186], [-262, -226], [-112, -150]] },
  { enemy: 'magistrate', level: 9, haunts: [[52, 6], [64, -200], [-90, -224], [272, -230]] }, { enemy: 'sergeant_nobody', level: 10, haunts: [[190, -214], [288, -168], [28, -226], [226, -122]] },
];
/** The nearest spot to where a hand has pointed that is dry, level, open and away from people. */
function near(x: number, z: number, ear = 0): Spot {
  for (let r = 0; r < 44; r += 1.5) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + r, p = { x: x + sin(a) * r, z: z + cos(a) * r }; if (open(p.x, p.z) && valeSlope(p.x, p.z) < 0.42 && valeRoadDistance(p.x, p.z) > 8 && (ear === 0 || roadRoom(p.x, p.z, ear) >= 0) && collisionOf().free(p.x, p.z, 1.9)) return p; }
  return { x, z };
}
/** Those who are on their way: along these points and back, two abreast. */
const ROUNDS: readonly { who: readonly EnemyId[]; level: number; area: AreaId; way: readonly (readonly [x: number, z: number])[] }[] = [
  // The Host walks along the back of its post, and what it pays along the back of the Hold. The roads belong to whoever travels.
  { who: ['levyman', 'levyman'], level: 6, area: 'tithepost', way: [[-118, -88], [-94, -94], [-68, -88]] },
  { who: ['cutthroat'], level: 8, area: 'redsash', way: [[66, -206], [88, -214], [110, -206]] },
];

/** Those who are at a place for a reason: what stands there means something to them. `ring`: singles all round it, so far off; without it, a pair side by side. */
const PLACES: readonly { who: EnemyId; n: number; level: number; area: AreaId | null; x: number; z: number; ring?: number; /** They have no time for anybody. */ mild?: true; roam: number; doing: Doing; to?: readonly [x: number, z: number] }[] = [
  { who: 'scarecrow', n: 5, level: 2, area: 'goldmeadow', x: -85, z: 209, ring: 14, roam: 0, doing: 'sway' },
  { who: 'burrowkin', n: 4, level: 5, mild: true, area: null, x: -153, z: 101, ring: 11, roam: 1.5, doing: 'warm' },
  { who: 'skeleton', n: 2, level: 10, area: 'thornkeep', x: -23.6, z: -166, roam: 0, doing: 'watch', to: [-23, -130] },
  { who: 'skeleton', n: 2, level: 10, area: 'thornkeep', x: -25.2, z: -206.6, roam: 0, doing: 'watch', to: [-24, -180] },
];
/** And those behind a door, so that it is worth opening one. A place in the room as the house sees it, or in the open as the map does. */
const WITHIN: readonly { kind: StructureKind; who: readonly EnemyId[]; level: number; area: AreaId; doing: Doing; at: readonly (readonly [u: number, v: number])[]; to: readonly [u: number, v: number] }[] = [
  // Every crypt in the Barrowfield has somebody at home, beside his own box and not quite sure about it. With a sword: a wight would shoot out of the door.
  { kind: 'crypt', who: ['skeleton'], level: 9, area: 'barrowfield', doing: 'sway', at: [[-1.3, -1.4]], to: [0, 0] },
  // The king's hall still has a court. It has been waiting for the first course for some time.
  { kind: 'keep', who: ['skeleton', 'skeleton'], level: 10, area: 'thornkeep', doing: 'sway', at: [[1.4, 3.2], [6.2, 3.4]], to: [0.2, 0] },
];
/** The Wax Mother's chamber: the only two in the pit who are not shouting. */
const CHAMBER = { who: 'burrowkin', level: 7, at: [[-287, 16], [-284, 18]], to: { x: -285, z: 12 } } as const;

/**
 * Those who stand in twos keep this far from everybody else: a fight with two is what one can win at that level, and in the
 * scripted hour (tests/bots/valeHour.ts) not one death out of eighteen came from less than two groups at once. The pit is small.
 */
/** So far from any road the rare ones lie about. */
const RARE_ROOM_M = 20;
const PAIRS_APART = 21, PAIRS_APART_PIT = 18, /** Where one meets them at one's own level and not from two above it, as in the north: out of each other's earshot. */ PAIRS_APART_NORTH = 27, NORTH_FROM = 6;
/** Whoever has a name has half a minute of fight in him, and mostly somebody of his own to call. Nobody else needs to join in. */
const NAMED_APART = 30;
let spawns: readonly ValeSpawn[] | null = null;
export function valeSpawns(): readonly ValeSpawn[] {
  if (spawns) return spawns;
  const rng = mulberry32(5150), out: ValeSpawn[] = [], taken = NAMED.map((n) => ({ x: n.x, z: n.z, gap: NAMED_APART }));
  let camp = 0;
  for (const n of NAMED) { const p = collisionOf().settle(n.x, n.z, 1.6); out.push({ enemy: n.enemy, x: p.x, z: p.z, roam: 1.5, level: n.level, area: n.area, camp: camp++ }); }
  for (const r of RARES) {
    const haunts = r.haunts.map(([x, z]) => near(x, z, r.mild ? 0 : aggroReach(ENEMIES[r.enemy], r.level, r.level - BELOW) + 5)).filter((h, i, all) => r.mild || nearestOpenRoad(h.x, h.z) >= RARE_ROOM_M || all.every((o) => nearestOpenRoad(o.x, o.z) < RARE_ROOM_M)), at = haunts[0]!;
    for (const h of haunts) taken.push({ ...h, gap: r.mild ? 15 : 24 });
    out.push({ enemy: r.enemy, ...at, roam: 5, level: r.level, area: null, camp: camp++, haunts, ...(r.mild ? { mild: true } : {}) });
  }
  for (const r of ROUNDS) {
    const route = r.way.map(([x, z]) => ({ x, z })), [x, z] = r.way[0]!;
    for (const p of route) taken.push({ ...p, gap: 15 });
    r.who.forEach((enemy, k) => { const s = collisionOf().settle(x + k * 1.6, z, 0.6); out.push({ enemy, x: s.x, z: s.z, roam: 0, level: r.level, area: r.area, camp, route }); });
    camp++;
  }
  for (const p of PLACES) for (let i = 0; i < p.n; i++) {
    const a = (i / p.n) * Math.PI * 2 + 0.5, to = p.to ? { x: p.to[0], z: p.to[1] } : { x: p.x, z: p.z }, s = p.ring ? collisionOf().settle(p.x + sin(a) * p.ring, p.z + cos(a) * p.ring, 0.8) : collisionOf().settle(p.x + (i ? 4 : -4), p.z, 0.6);
    taken.push({ x: s.x, z: s.z, gap: 15 });
    out.push({ enemy: p.who, x: s.x, z: s.z, roam: p.roam, level: p.level, area: p.area, camp, habit: { doing: p.doing, ...to }, ...(p.mild ? { mild: true } : {}) });
    if (p.ring || i === p.n - 1) camp++;
  }
  for (const p of PACKS) for (let i = 0; i < p.n; i++) {
    const gap = p.who.length > 1 ? Math.max(p.gap ?? 15, p.only === back ? PAIRS_APART_PIT : p.level >= NORTH_FROM ? PAIRS_APART_NORTH : PAIRS_APART) : p.gap ?? 15;
    const at = find(rng, { ...p, gap }, taken, 1.4, true, (x, z) => !beyondBeginners(x, z, p.level, p.who.length));
    if (!at) continue;
    taken.push({ ...at, gap });
    const turn = rng() * Math.PI * 2;
    p.who.forEach((enemy, k) => {
      const a = turn + (k / p.who.length) * Math.PI * 2, d = p.who.length === 1 ? 0 : 1.9, s = collisionOf().settle(at.x + sin(a) * d, at.z + cos(a) * d, 0.8);
      out.push({ enemy, x: s.x, z: s.z, roam: p.roam ?? 3, level: p.level, area: p.area, camp, ...(p.mild ? { mild: true } : {}) });
    });
    camp++;
  }
  const doors = new Set<number>();
  for (const p of WITHIN) for (const s of VALE_STRUCTURES) {
    if (s.kind !== p.kind || !roomOf(s)) continue;
    const at = (u: number, v: number): Spot => { const c = cos(s.yaw), n = sin(s.yaw); return { x: s.x + u * c + v * n, z: s.z - u * n + v * c }; }, spots = p.at.map(([u, v]) => at(u, v)), to = at(p.to[0], p.to[1]);
    // Whoever happens to stand right behind the wall was there first; but from a crypt one steps back (see stepBack).
    if (areaAt(s.x, s.z) !== p.area || (p.kind !== 'crypt' && out.some((o) => spots.some((q) => hypot(o.x - q.x, o.z - q.z) < 7)))) continue;
    for (const [i, q] of spots.entries()) { taken.push({ ...q, gap: 9 }); out.push({ enemy: p.who[i]!, ...collisionOf().settle(q.x, q.z, 0.5), roam: 0, level: p.level, area: p.area, camp, habit: { doing: p.doing, ...to } }); }
    if (p.kind === 'crypt') doors.add(camp);
    camp++;
  }
  if (!out.some((o) => CHAMBER.at.some(([x, z]) => hypot(o.x - x, o.z - z) < 7))) { for (const [x, z] of CHAMBER.at) { taken.push({ x, z, gap: 12 }); out.push({ enemy: CHAMBER.who, ...collisionOf().settle(x, z, 0.5), roam: 0, level: CHAMBER.level, area: 'candlepit', camp, habit: { doing: 'warm', ...CHAMBER.to } }); } camp++; }
  // Along the roads: nobody walks far without somebody to fight, and one sees them before they see him. Now on this side, now on that.
  for (const [r, road] of VALE_ROADS.entries()) for (let i = 1, gone = 0, next = ROADSIDE.every * 0.5, side = r % 2 ? 1 : -1; i < road.points.length; i++) {
    const a = road.points[i - 1]!, b = road.points[i]!, len = hypot(b.x - a.x, b.z - a.z);
    for (; next <= gone + len; next += ROADSIDE.every) {
      const t = (next - gone) / len, nx = (b.z - a.z) / len, nz = (a.x - b.x) / len;
      for (let k = 0; k < 10; k++) {
        // Ten tries: this side first, then the other, a little further up or down the road each time.
        const s = side * (k % 2 ? -1 : 1), off = road.half + ROADSIDE.from + rng() * (ROADSIDE.to - ROADSIDE.from), slip = (rng() - 0.5) * 10, x = a.x + (b.x - a.x) * t + nx * s * off + nz * -slip, z = a.z + (b.z - a.z) * t + nz * s * off + nx * slip;
        if (!open(x, z) || valeRoadDistance(x, z) < ROADSIDE.from || taken.some((o) => hypot(o.x - x, o.z - z) < Math.max(o.gap - 1, ROADSIDE.gap))) continue;
        const dice = rng(), there = wayside(x, z, dice);
        // In the north half as many: they step back from the road (offTheRoads), and behind it is where the others stand.
        if (there.level >= NORTH_FROM && Math.round(next / ROADSIDE.every) % 2) break;
        const easy = beyondBeginners(x, z, there.level, there.who.length), who = easy ? { who: [dice < 0.7 ? 'boar' : 'wolf'] as const, level: Math.min(2, wildLevel(x, z)) } : there;
        taken.push({ x, z, gap: ROADSIDE.gap });
        who.who.forEach((enemy, m) => { const p = collisionOf().settle(x + m * 2.1, z + m * 0.8, 0.8); out.push({ enemy, x: p.x, z: p.z, roam: 5, level: who.level, area: easy ? null : placeWithEnemies(x, z), camp, ...(GRAZES.has(enemy) ? { mild: true } : {}) }); });
        camp++; side = -side;
        break;
      }
    }
    gone += len;
  }
  // And nearer than that only who minds his own business: something to look at, on this side and on that.
  for (const [r, road] of VALE_ROADS.entries()) for (let i = 9, side = r % 2 ? 1 : -1; i < road.points.length - 3; i += 9, side = -side) {
    const p = road.points[i]!, q = road.points[i + 1]!, l = hypot(q.x - p.x, q.z - p.z) || 1, off = road.half + 9 + rng() * 6;
    for (const s of [side, -side]) {
      const x = p.x - ((q.z - p.z) / l) * s * off, z = p.z + ((q.x - p.x) / l) * s * off;
      if (!open(x, z) || taken.some((o) => hypot(o.x - x, o.z - z) < 12)) continue;
      const beasts = z > -60 ? ['boar', 'boar'] as const : ['bear'] as const, wild = Math.max(beasts[0] === 'bear' ? 4 : 1, wildLevel(x, z)), /** They look like those of the first quest, and somebody of level 2 takes them for those. */ level = beyondBeginners(x, z, wild, 1) || outside('goldmeadow', x, z) < 62 ? Math.min(2, wild) : wild;
      beasts.forEach((enemy, m) => { const w = collisionOf().settle(x + m * 2.4, z + m * 1.1, 0.8); out.push({ enemy, x: w.x, z: w.z, roam: 4, level, area: null, camp, mild: true }); });
      taken.push({ x, z, gap: 12 }); camp++;
      break;
    }
  }
  // After dark somebody walks along the roads, out in the fields, each his own stretch, up and down: one sees a light go by. Not where beginners are.
  for (const road of VALE_ROADS) for (const side of [-1, 1]) {
    const pts = road.points.flatMap((p, i, all) => {
      const q = all[Math.min(i + 1, all.length - 1)]!, o = all[Math.max(i - 1, 0)]!, l = hypot(q.x - o.x, q.z - o.z) || 1, w = { x: p.x - ((q.z - o.z) / l) * side * WALKS_M, z: p.z + ((q.x - o.x) / l) * side * WALKS_M };
      return open(w.x, w.z, 0.8) && roadRoom(w.x, w.z, 18) >= 0 && !GENTLE.some((id) => outside(id, w.x, w.z) < 14) && townDistance(w.x, w.z) > 30 ? [w] : [];
    });
    for (let i = side < 0 ? 0 : NIGHT_STRETCH; i + NIGHT_STRETCH < pts.length; i += NIGHT_STRETCH * 2) {
      const route = pts.slice(i, i + NIGHT_STRETCH).filter((p, k, all) => (k % 3 === 0 || k === all.length - 1) && hypot(p.x - pts[i]!.x, p.z - pts[i]!.z) < 90);
      if (route.length < 3) continue;
      // As strong as its stretch is where it is easiest.
      const level = Math.max(2, Math.min(...route.map((p) => { const l = wildLevel(p.x, p.z); return beyondBeginners(p.x, p.z, l, 1) ? 2 : l; })));
      // He has his eyes on the ground before him, and joins nobody else's fight from the other side of the field.
      out.push({ enemy: 'late_walker', ...route[0]!, roam: 0, level, area: null, camp: camp++, route, night: true, ear: 9, respawnMs: 240_000 });
    }
  }
  // Open country: something to meet on the way, one at a time, and tougher the further north.
  for (let i = 0; i < 5000 && taken.length < WILD_UNTIL; i++) {
    const b = VALE_BOUNDS, x = b.minX + 40 + rng() * (b.maxX - b.minX - 80), z = b.minZ + 40 + rng() * (b.maxZ - b.minZ - 80), pick = rng();
    if (areaAt(x, z) || !peaceful(x, z) || valeRoadDistance(x, z) < 9 || lakeAt(x, z) < 1.5 || brookAt(x, z).d < 6 || quarryDistance(x, z) < 26 || taken.some((o) => hypot(o.x - x, o.z - z) < 24) || !collisionOf().free(x, z, 1.4)) continue;
    const level = beyondBeginners(x, z, wildLevel(x, z), 1) ? 2 : wildLevel(x, z);
    taken.push({ x, z, gap: 24 });
    out.push({ enemy: level <= 2 ? (pick < 0.6 ? 'boar' : 'wolf') : pick < 0.25 ? 'bear' : pick < 0.6 ? 'boar' : 'wolf', x, z, roam: 7, level, area: null, camp: camp++ });
  }
  stepBack(out, doors);
  thinOut(out, doors);
  offTheRoads(out);
  ownGround(out);
  goats(out);
  hauntsForGrown(out);
  offTheCliff(out);
  callersBehind(out);
  return spawns = out;
}
/**
 * Who goes from haunt to haunt stays away from the beginners, too: Second Shift, of level eight, stood beside the beehives and on the farm,
 * among the diggers and the boars somebody of three has been sent to. Those who start nothing may lie wherever they like.
 */
function hauntsForGrown(out: ValeSpawn[]): void {
  out.forEach((o, i) => {
    if (!o.haunts || o.mild) return;
    const haunts = o.haunts.filter((h) => !beyondBeginners(h.x, h.z, o.level ?? 1, 1)), at = haunts[0];
    if (at && haunts.length < o.haunts.length) out[i] = { ...o, haunts, ...(haunts.some((h) => h.x === o.x && h.z === o.z) ? {} : { x: at.x, z: at.z }) };
  });
}
/**
 * The far shore is a strip under a cliff, and by its distance from the water the top of the cliff belongs to it as well: one of them stood
 * up there, thirty metres above the others, and Moll wants nearly all of them. Down with him, to where there is most room between the rest.
 */
const SHINGLE_M = 3;
function offTheCliff(out: ValeSpawn[]): void {
  const all = out.filter((o) => o.area === 'farshore');
  for (const o of all) {
    if (valeHeight(o.x, o.z) <= SHINGLE_M + 1) continue;
    let best: Spot | null = null, room = 0;
    for (let x = 250; x < 300; x++) for (let z = 0; z < 90; z++) {
      if (!beyondWater(x, z) || valeHeight(x, z) > SHINGLE_M || !peaceful(x, z) || !collisionOf().free(x, z, 1.4)) continue;
      const next = Math.min(...all.map((q) => (q === o ? Infinity : hypot(q.x - x, q.z - z))));
      if (next > room) { room = next; best = { x, z }; }
    }
    if (best) { o.x = best.x; o.z = best.z; }
  }
}
/**
 * On the far shore everybody has to pass along the water. Whoever throws from twelve metres away stands back at the cliff there, and
 * not beside another one: somebody with a sword went after the first and stood between the second and the third. The places stay, only
 * who has which one changes.
 */
const CALLERS_APART_M = 20;
function callersBehind(out: ValeSpawn[]): void {
  const all = out.filter((o) => o.area === 'farshore' && (o.enemy === 'bogling' || o.enemy === 'bogling_caller')), back: ValeSpawn[] = [], n = all.filter((o) => o.enemy === 'bogling_caller').length;
  for (const o of [...all].sort((a, b) => lakeAt(b.x, b.z) - lakeAt(a.x, a.z))) if (back.length < n && back.every((q) => hypot(q.x - o.x, q.z - o.z) > CALLERS_APART_M)) back.push(o);
  if (back.length === n) for (const o of all) o.enemy = back.includes(o) ? 'bogling_caller' : 'bogling';
}
/** Until the orchard one has fought nothing but boars. Every third one there is a goat; without dice, so that nobody else stands anywhere else because of it. */
function goats(out: ValeSpawn[]): void {
  let n = 0;
  for (const o of out) if (o.enemy === 'boar' && o.area === 'orchard' && n++ % 3 === 1) o.enemy = 'orchard_goat';
}
/** Rock, houses and roads have pushed some of them about. Where two groups ended up in each other's lap, the one that came last is not there. */
const LAP_M = 7;
function ownGround(out: ValeSpawn[]): void {
  const gone = new Set<number>();
  for (const [i, a] of out.entries()) for (const b of out.slice(i + 1)) { if (a.camp === b.camp || a.night || b.night || gone.has(a.camp) || gone.has(b.camp) || hypot(a.x - b.x, a.z - b.z) >= LAP_M) continue; const goes = b.route || b.habit ? a : b; if (!goes.route && !goes.habit) gone.add(goes.camp); }
  for (let i = out.length - 1; i >= 0; i--) if (gone.has(out[i]!.camp)) out.splice(i, 1);
}
/**
 * Whoever comes out of a crypt is not to come out into somebody else's fight. A group that stands too near to one
 * steps back, as far as it must. Last of all and without dice, so that nobody else moves because of it.
 */
const DOORSTEP_M = 15;
function stepBack(out: ValeSpawn[], doors: ReadonlySet<number>): void {
  const inside = out.filter((o) => doors.has(o.camp)), late = new Set([...new Set(out.map((o) => o.camp))].filter((c) => !doors.has(c) && out.some((o) => o.camp === c && !o.route && inside.some((d) => hypot(o.x - d.x, o.z - d.z) < DOORSTEP_M))));
  for (const c of late) {
    const own = out.filter((o) => o.camp === c), rest = out.filter((o) => o.camp !== c);
    const good = (dx: number, dz: number): boolean => own.every((o) => open(o.x + dx, o.z + dz) && areaAt(o.x + dx, o.z + dz) === o.area && rest.every((r) => hypot(r.x - o.x - dx, r.z - o.z - dz) >= (doors.has(r.camp) ? DOORSTEP_M : 14)));
    let to: Spot | null = null;
    for (let r = 2; r < 26 && !to; r += 1.5) for (let k = 0; k < 20 && !to; k++) { const a = (k / 20) * Math.PI * 2, dx = sin(a) * r, dz = cos(a) * r; if (good(dx, dz)) to = { x: dx, z: dz }; }
    if (to) for (const o of own) out[out.indexOf(o)] = { ...o, x: o.x + to.x, z: o.z + to.z };
  }
}
/**
 * The one place in the north where the next group stood within reach of nearly every fight: half of a mage's deaths in the
 * first hour. Groups leave, those with the most neighbours first, until the next one is as far as it is elsewhere. And a
 * guardian stays with the graves: one of them stood among people two levels below him, on the way from the Hold to the Lookout.
 */
const ROOM_M = 18, GRAVES_X = 190;
function thinOut(out: ValeSpawn[], doors: ReadonlySet<number>): void {
  const camps = new Map<number, ValeSpawn[]>(); for (const o of out) if (!o.route) camps.set(o.camp, [...(camps.get(o.camp) ?? []), o]);
  const gone = new Set<number>(), near = (a: readonly ValeSpawn[], b: readonly ValeSpawn[]): boolean => a.some((m) => b.some((o) => hypot(m.x - o.x, m.z - o.z) < ROOM_M));
  for (const [c, g] of camps) if (g.some((o) => o.enemy === 'barrow_guard' && o.area === 'barrowfield' && o.x < GRAVES_X)) gone.add(c);
  for (;;) {
    let worst: number | null = null, most = 0.99;
    for (const [c, g] of camps) if (!gone.has(c) && !doors.has(c) && g[0]!.area === 'barrowfield') {
      let n = g.length > 1 ? 0.5 : 0; for (const [d, o] of camps) if (d !== c && !gone.has(d) && near(g, o)) n++;
      if (n > most) { most = n; worst = c; }
    }
    if (worst === null) break;
    gone.add(worst);
  }
  for (let i = out.length - 1; i >= 0; i--) if (gone.has(out[i]!.camp)) out.splice(i, 1);
}
// ── Roads are for travelling ────────────────────────────────────────────────────

/**
 * Asked for by the owner on 2026-12-24: whoever keeps to a road is left alone. Nobody hostile stands within so many metres
 * of the middle of anything a cart can use, and nobody at all where he would notice somebody on a road or a path who is two
 * levels below him. They do not become fewer: they stand behind that line, on both sides, where one sees them.
 */
const CART = 1.7, ROAD_ROOM_M = 28, BELOW = 2;
/** The last stretch of a road belongs to whoever lives where it ends: how many metres of it. */
const GATES: readonly { x: number; z: number; tail: number }[] = [
  { x: -36, z: -243, tail: 60 }, { x: 98, z: -160, tail: 22 }, { x: 216, z: -172, tail: 24 }, { x: -88, z: -51, tail: 30 }, { x: 186, z: -91, tail: 30 },
  { x: -214, z: -152, tail: 40 }, { x: -211, z: -241, tail: 30 }, { x: 44, z: -181, tail: 18 }, { x: 164, z: -311, tail: 84 }, { x: -198, z: 46, tail: 14 }, { x: -226, z: 253, tail: 26 },
];
interface Stretch { ax: number; az: number; dx: number; dz: number; l2: number; half: number }
/** Every piece of every road that belongs to nobody. */
export const OPEN_ROAD: readonly Stretch[] = VALE_ROADS.flatMap((r) => {
  const end = r.points.at(-1)!, tail = GATES.find((g) => hypot(g.x - end.x, g.z - end.z) < 4)?.tail ?? 0, out: Stretch[] = [];
  for (let i = r.points.length - 1, left = tail; i > 0; i--) {
    const a = r.points[i - 1]!, b = r.points[i]!, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
    if (left > 0) { left -= Math.sqrt(l2); continue; }
    out.push({ ax: a.x, az: a.z, dx, dz, l2, half: r.half });
  }
  return out;
});
/** Metres to spare, for somebody who notices what comes within `ear`. Below 0 he stands too near to a road. */
export function roadRoom(x: number, z: number, ear: number): number {
  let best = Infinity;
  for (const s of OPEN_ROAD) {
    const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l2)), need = Math.max(s.half >= CART ? ROAD_ROOM_M : 0, ear + s.half + 1), d = hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) - need;
    if (d < best) best = d;
  }
  return best;
}
/** How far off somebody is noticed who is a little too weak to be here, wherever this one happens to have wandered. */
export const earOf = (o: Pick<ValeSpawn, 'enemy' | 'level' | 'roam' | 'ear'>): number => Math.min(o.ear ?? Infinity, aggroReach(ENEMIES[o.enemy], o.level!, o.level! - BELOW)) + o.roam;

/** Last of all: whoever stands too near goes to the nearest free place behind the line, in his own country, by himself or with his friends. */
function offTheRoads(out: ValeSpawn[]): void {
  const camps = new Map<number, ValeSpawn[]>(); for (const o of out) if (!o.route) camps.set(o.camp, [...(camps.get(o.camp) ?? []), o]);
  const rounds = out.flatMap((o) => (o.route && !o.night ? o.route : []));
  const put = (g: readonly ValeSpawn[], by: (o: ValeSpawn) => Partial<ValeSpawn>): void => { const next = g.map((o) => { const n = { ...o, ...by(o) }; out[out.indexOf(o)] = n; return n; }); camps.set(g[0]!.camp, next); };
  for (const [c, was] of camps) {
    let g = was;
    if (g[0]!.mild || g.every((o) => roadRoom(o.x, o.z, earOf(o)) >= 0)) continue;
    // Whoever has a place of his own keeps it, and is too busy there to hear a traveller; so is whoever stands down in the pit.
    if (g.some((o) => o.habit || o.haunts || NAMED.some((n) => n.enemy === o.enemy) || quarryDistance(o.x, o.z) < -4)) {
      put(g, (o) => ({ ear: Math.max(5, Math.floor(nearestOpenRoad(o.x, o.z) - o.roam - 1)) }));
      if (camps.get(c)!.every((o) => nearestOpenRoad(o.x, o.z) >= o.ear! + o.roam)) continue;
      g = camps.get(c)!;
    }
    const lake = g.some((o) => lakeAt(o.x, o.z) < 1.42), rest = [...camps].filter(([d]) => d !== c).flatMap(([, x]) => x);
    let to: Spot | null = null;
    // In the north two of them need more room than one, on whichever side the two are.
    const north = g[0]!.level! >= NORTH_FROM, more = (q: ValeSpawn): number => (north && (g.length > 1 || camps.get(q.camp)!.length > 1) ? 5 : 0);
    for (const gap of north ? [20, 18, 16, 14.5] : [15, 14, 12.5, 11]) {
      for (let r = 3; r < 78 && !to; r += 2.5) for (let k = 0; k < 24 && !to; k++) {
        const a = ((k + (c % 24)) / 24) * Math.PI * 2, dx = sin(a) * r, dz = cos(a) * r;
        if (g.every((o) => { const x = o.x + dx, z = o.z + dz, at = areaAt(x, z); return (at === o.area || (r > 30 && at === null)) && open(x, z) && (!lake || lakeAt(x, z) < 1.5) && !beyondBeginners(x, z, o.level!, g.length) && roadRoom(x, z, earOf(o)) >= 0 && rest.every((q) => hypot(q.x - x, q.z - z) >= (NAMED.some((n) => n.enemy === q.enemy) ? 27 : gap + more(q))) && rounds.every((q) => hypot(q.x - x, q.z - z) >= 13); })) to = { x: dx, z: dz };
      }
      if (to) break;
    }
    if (to) { const { x, z } = to; put(g, (o) => ({ x: o.x + x, z: o.z + z })); continue; }
    // No room behind the line: then he stays, as long as it is not by the wayside, and has something better to do than to listen.
    if (g.every((o) => nearestOpenRoad(o.x, o.z) - o.roam >= 9)) { put(g, (o) => ({ ear: Math.floor(nearestOpenRoad(o.x, o.z) - o.roam - 1) })); continue; }
    for (const o of g) out.splice(out.indexOf(o), 1); camps.delete(c); lost.push(g);
  }
}
/** Those for whom there was no room (for the table in docs/vale-hour.md). */
export const lost: ValeSpawn[][] = [];
/** Metres to the edge of the nearest piece of road that belongs to nobody. */
export function nearestOpenRoad(x: number, z: number): number {
  let best = Infinity;
  for (const s of OPEN_ROAD) { const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l2)); best = Math.min(best, hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) - s.half); }
  return best;
}
/** By the road these mind their own business until somebody else does not. */
const GRAZES: ReadonlySet<EnemyId> = new Set<EnemyId>(['boar']);
/** Every so many metres of road somebody, this far from its edge: out of earshot of whoever stays on it. */
/** Points of a road (some two metres each) one of them has to himself. */
const NIGHT_STRETCH = 9, WALKS_M = 32;
const ROADSIDE = { every: 24, from: 8.5, to: 15, gap: 14 } as const;
const open = (x: number, z: number, body = 1.4): boolean => x > VALE_BOUNDS.minX + 14 && x < VALE_BOUNDS.maxX - 14 && z > VALE_BOUNDS.minZ + 14 && z < VALE_BOUNDS.maxZ - 14 && peaceful(x, z) && lakeAt(x, z) > 1.12 && brookAt(x, z).d > 4 && quarryDistance(x, z) > QUARRY.rim + 5 && keepDistance(x, z) > 7 && (body === 0 || collisionOf().free(x, z, body));
/** How strong something is that belongs to no place. */
const wildLevel = (x: number, z: number): number => (hypot(x - TOWN.x, z - TOWN.z) < 100 ? 1
  // The way the bounds go: round the south from west to east, to the lake; then the west; then the north.
  : z > 150 ? (x < -60 ? 2 : x < 60 ? 3 : 4) : x > 110 ? (z > -40 ? 5 : 8) : x < -90 ? (z > 90 ? 3 : z > -10 ? 6 : z > -150 ? 7 : 8) : z > -70 ? 6 : z > -190 ? 8 : 9);
/** Areas where nobody is meant to be fought do not count whoever strays there by the road as their own. */
const placeWithEnemies = (x: number, z: number): AreaId | null => { const a = areaAt(x, z); return a && AREAS[a].levels ? a : null; };
/** Who stands by the road there: the people of the place it leads through, at their weakest; elsewhere what lives in the open. */
function wayside(x: number, z: number, dice: number): { who: readonly EnemyId[]; level: number } {
  const area = areaAt(x, z), here = area === null ? [] : PACKS.filter((p) => p.area === area && p.who.length < 3);
  // One of them, whatever they stand in elsewhere: nobody can choose his fight on a road.
  if (here.length > 0) { const p = here[Math.floor(dice * Math.min(2, here.length))]!; return { who: [p.who[Math.floor(dice * 97) % p.who.length]!], level: p.level }; }
  const [lo, hi] = (area && AREAS[area].levels) || [1, 9], level = Math.max(lo, Math.min(hi, wildLevel(x, z)));
  return { who: level <= 2 ? [dice < 0.65 ? 'boar' : 'wolf'] : dice < 0.4 ? ['boar'] : ['road_wolf'], level };
}
/** Groups in all, wild ones included. */
const WILD_UNTIL = 520;

// ── Things for quests ───────────────────────────────────────────────────────────

const PLACED: readonly (Where & { id: ValeThingId; n: number })[] = [
  { id: 'seed_sack', n: 10, area: 'goldmeadow', from: 24, to: 100, gap: 12, road: 2 }, { id: 'lost_hen', n: 7, area: 'goldmeadow', from: 12, to: 84, gap: 13, road: 1 },
  { id: 'wolf_snare', n: 9, area: 'southwood', from: 0, to: 99, gap: 16, only: (x, z) => hypot(x - 118, z - 186) > 52 && valeRoadDistance(x, z) > 5 && lakeAt(x, z) > 1.3 }, { id: 'fishing_net', n: 9, area: 'farshore', from: 0, to: 158, gap: 10, only: (x, z) => { const l = lakeAt(x, z); return l > 0.9 && l < 1.13 && (x > 240 || z < 4); } },
  { id: 'powder_keg', n: 8, area: 'candlepit', from: 0, to: 50, gap: 8, road: 0, only: pit }, { id: 'moonpetal', n: 11, area: 'webwood', from: 34, to: 98, gap: 12 },
  { id: 'egg_sac', n: 9, area: 'highfold', from: 8, to: 61, gap: 11 }, { id: 'stolen_crate', n: 10, area: 'wagonroad', from: 6, to: 56, gap: 9, road: 1 },
  { id: 'buried_sack', n: 8, area: 'sowhollow', from: 6, to: 53, gap: 12 },
  // Outside the rows, all round them: nobody carried them far.
  { id: 'restless_grave', n: 10, area: 'barrowfield', from: 24, to: 92, gap: 22, road: 3 },
];
/** Those there is one of, or that stand in a row: put where they are by hand. */
const SET: readonly (readonly [id: ValeThingId, x: number, z: number, yaw: number])[] = [
  ['tithe_roll', -94, -58.4, 0], ['signal_fire', 194, -84.5, 0], ['strongbox', 142.4, -253.6, 1.2], ['carters_coat', 5.2, -12.6, 0.7], ['supper_pot', 239.6, -163, 0],
  ['heavy_net', 262.9, 104.9, 0.6], ['pay_bag', 184.3, -149.1, 0.4], ['damp_bracken', 186, -75, 0.3], ['damp_bracken', 183, -78, 1.9], ['damp_bracken', 189.5, -73, 4], ['damp_bracken', 185.5, -86, 2.6],
  // Elsbeth's six: wherever the thread got too heavy, one after the other on the way from the Webwood to a window in Larkwell.
  ['fallen_bird', -158, -34, 0], ['fallen_bird', -132, -12, 1], ['fallen_bird', -106, 34, 2], ['fallen_bird', -88, 60, 3], ['fallen_bird', -78, 92, 4], ['fallen_bird', -60, 78, 5],
  // Along the south shore, from the landing on the far side to Hesk's hamlet: the way home, and not by the north shore, where somebody lies in wait.
  ['shore_lamp', 183.5, 84, 0], ['shore_lamp', 202, 108.5, 0], ['shore_lamp', 219.5, 113, 0], ['shore_lamp', 235, 115.5, 0], ['shore_lamp', 252, 113.5, 0], ['shore_lamp', 267, 101.5, 0], ['shore_lamp', 272.6, 62, 0],
];
const FOR_BEGINNERS: ReadonlySet<ValeThingId> = new Set(['seed_sack', 'lost_hen']), EARSHOT = 10.5;
export interface ValePlacedThing { id: ValeThingId; x: number; z: number; yaw: number }
let things: readonly ValePlacedThing[] | null = null;
export function valeThings(): readonly ValePlacedThing[] {
  if (things) return things;
  const rng = mulberry32(9091), out: ValePlacedThing[] = SET.map(([id, x, z, yaw]) => ({ id, ...collisionOf().settle(x, z, 0.7), yaw })), taken: (Spot & { gap: number })[] = out.map((t) => ({ x: t.x, z: t.z, gap: 6 }));
  // What beginners pick up lies where nobody minds: out of earshot of whoever roams there.
  const all = valeSpawns(), roamers = all.map((e) => ({ x: e.x, z: e.z, gap: EARSHOT }));
  // Nets lie between the boglings, not at the feet of two of them, and nowhere near the old one.
  const size = new Map<number, number>(); for (const e of all) size.set(e.camp, (size.get(e.camp) ?? 0) + 1);
  const pairs = all.filter((e) => size.get(e.camp)! > 1 || e.enemy === 'mudwallow').map((e) => ({ x: e.x, z: e.z, gap: e.enemy === 'mudwallow' ? 31 : 14.5 }));
  for (const p of PLACED) for (let i = 0; i < p.n; i++) {
    const at = find(rng, p, FOR_BEGINNERS.has(p.id) ? [...taken, ...roamers] : p.id === 'fishing_net' ? [...taken, ...pairs] : taken, 0.9, false);
    if (at) { taken.push({ ...at, gap: 5 }); out.push({ id: p.id, ...at, yaw: rng() * Math.PI * 2 }); }
  }
  return things = out;
}
