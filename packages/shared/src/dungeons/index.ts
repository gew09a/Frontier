import { TIER_SHEET, onSheet } from '../caves/under.ts';
import { WALL, type Collider } from '../world.ts';
import { AT_HOME } from '../which.ts';
import type { ZoneDef } from '../zones.ts';
import { solidOf } from './fixtures.ts';
import { buildGround, gateCollider, placed, sheetOfTier, type DungeonGround } from './ground.ts';
import { liftSheet } from './lifts.ts';
import { BUILT, DUNGEON_IDS, isDungeon, type DungeonId } from './list.ts';
import { DUNGEON_MAX_PLAYERS } from './scaling.ts';
import type { DungeonDef, PoolDef, Pt, RoundDef } from './types.ts';

export * from './types.ts';
export * from './scaling.ts';
export { LEFT_OF_WAY, RIGHT_OF_WAY, WALL_M, band, buildGround, gateCollider, ngon, placed, rect, sheetOfTier, strip, wind, type DropSeg, type DungeonGround, type LedgeSeg, type LintelSeg, type Spot as DungeonSpot, type Tier, type WallSeg } from './ground.ts';
export type { Land as DungeonLand } from './land.ts';
export { areaOf as areaWithin, depthOf as placeWithin } from './land.ts';
export * from './nav.ts';
export * from './hazards.ts';
export * from './packs.ts';
export * from './spoils.ts';
export * from './turns.ts';
export * from './clocks.ts';
export * from './rounds.ts';
export * from './rides.ts';
export * from './lifts.ts';
export { countryIsThere } from './country.ts';
export { SOLID, solidOf } from './fixtures.ts';
export { FRONTS, frontOf, type Front, type FrontWall } from './fronts.ts';
export { ABBEY_ABILITIES, type AbbeyEnemyId } from './abbey/people.ts';
export { ROPE_POSTS } from './abbey/dress.ts';
export { ABBEY_OUTLINES, ABBEY_WALLS, ARCADE } from './abbey/layout.ts';
export { MILL_ABILITIES } from './sunken_mill/people.ts';
export { GALE_ABILITIES } from './stormglass_light/people.ts';

export { DUNGEON_IDS, isDungeon, type DungeonEnemyId, type DungeonId } from './list.ts';
/** What there is stands in list.ts, one line each. */
/** What somebody can remember of a dungeon he has been in (DungeonDef.leaves). */
export const DUNGEON_MARKS: ReadonlySet<string> = new Set(DUNGEON_IDS.flatMap((id) => { const { leaves } = BUILT[id].def as DungeonDef; return leaves ? [leaves.mark] : []; }));
export const DUNGEONS = Object.fromEntries(DUNGEON_IDS.map((id) => [id, BUILT[id].def])) as Readonly<Record<DungeonId, DungeonDef>>;

/** The one somebody of this level is best sent to: made for him, and of several the one he has just grown into. Where none is, the nearest. */
export function dungeonFor(level: number): DungeonId {
  const off = (id: DungeonId): number => { const [a, b] = DUNGEONS[id].levels; return level < a ? a - level : level > b ? level - b : 0; };
  return DUNGEON_IDS.reduce((best, id) => (off(id) < off(best) || (off(id) === off(best) && DUNGEONS[id].levels[0] > DUNGEONS[best].levels[0]) ? id : best));
}
/** What somebody typed: an id, or a part of one that fits only one. Nothing: the one for his level. */
export function dungeonCalled(word: string, level: number): DungeonId | null {
  const w = word.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!w) return dungeonFor(level);
  if (isDungeon(w)) return w;
  const fit = DUNGEON_IDS.filter((id) => id.includes(w));
  return fit.length === 1 ? fit[0]! : null;
}
/** For how many it is meant, as advice at the door and in the hand. Nobody is turned away, and strength goes by who is inside anyway. */
export const partyOf = (id: DungeonId): readonly [min: number, max: number] => DUNGEONS[id].party ?? [1, DUNGEON_MAX_PLAYERS];
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five'] as const;
export function meantFor(id: DungeonId): string {
  const [few, many] = partyOf(id), [low, high] = DUNGEONS[id].levels;
  return `${AT_HOME ? 'Levels' : 'Strength'} ${low} to ${high}, for ${NUMBER[few]}${many > few ? ` to ${NUMBER[many]}` : ''}`;
}

const grounds = new WeakMap<DungeonDef, DungeonGround>();
/** Worked out when somebody first asks. */
export function groundFor(def: DungeonDef): DungeonGround {
  let g = grounds.get(def);
  if (!g) grounds.set(def, g = buildGround(def, solidOf));
  return g;
}
export const groundOf = (id: DungeonId): DungeonGround => groundFor(DUNGEONS[id]);

const asPlayed = new WeakMap<DungeonDef, DungeonDef>();
/** As the server plays it: whatever people, blows and scripts have to do with on another tier stands where the game has that tier. Floors, land, gates and furniture stay as they are written. A dungeon without tiers is the same in both. */
export function playedOf(def: DungeonDef): DungeonDef {
  if (!def.floors.some((f) => f.tier) && !def.lands?.some((l) => l.tier)) return def;
  let q = asPlayed.get(def); if (q) return q;
  const by = (tier: string | undefined): number => (tier ? onSheet(0, sheetOfTier(def, tier)) : 0), at = <T extends { x: number; tier?: string }>(o: T): T => (o.tier ? { ...o, x: o.x + by(o.tier) } : o);
  const all = <T extends { x: number; tier?: string }>(l: readonly T[]): T[] => l.map(at), line = (l: readonly Pt[], tier?: string): Pt[] => l.map(([x, z]) => [x + by(tier), z]);
  const round = <T extends { round?: RoundDef; tier?: string }>(o: T): T => (o.round ? { ...o, round: { ...o.round, line: o.round.line.map(([x, z, t]): Pt => [x + by(t ?? o.tier), z]) } } : o);
  q = {
    ...def, fixtures: all(def.fixtures).map((f) => (f.rides && f.tier ? { ...f, rides: { ...f.rides, line: f.rides.line.map(([x, z, y]) => [x + by(f.tier), z, y] as const) } } : f)), checkpoints: all(def.checkpoints), traps: all(def.traps), marks: Object.fromEntries(Object.entries(def.marks).map(([k, m]) => [k, at(m)])),
    packs: def.packs.map((p) => ({ ...round(at(p)), ...(p.path ? { path: line(p.path, p.tier) } : {}) })), bosses: def.bosses.map((b) => ({ ...at(b), ...(b.twin ? { twin: { ...b.twin, x: b.twin.x + by(b.tier) } } : {}) })),
    pools: def.pools.map((p) => (p.tier ? { ...p, shapes: p.shapes.map((h) => line(h, p.tier)) } : p)), ...(def.turns ? { turns: all(def.turns) } : {}), ...(def.pans ? { pans: all(def.pans) } : {}),
    ...(def.lines ? { lines: def.lines.map((l) => ({ ...l, from: line([l.from], l.tier)[0]!, to: line([l.to], l.tier)[0]! })) } : {}), ...(def.folk ? { folk: def.folk.map((f) => round(at(f))) } : {}),
  };
  asPlayed.set(def, q); asPlayed.set(q, q); grounds.set(q, groundFor(def));
  return q;
}

/** Steepest rise over run one can walk up indoors: stairs, but no ledge. */
export const DUNGEON_CLIMB = 1.1;
/** Two people whose floors are further apart than this cannot reach each other, whatever the map says. */
export const DUNGEON_STOREY = 3.6;

/** Is it a place with land in it, or one floor over another? There sight and reach go by height, not by storeys. */
export const isWide = (def: Pick<DungeonDef, 'lands' | 'floors'>): boolean => (def.lands?.length ?? 0) > 0 || def.floors.some((f) => f.tier);
/** Is it a piece of the country? Then that has to be there before anybody asks for its ground. */
export const isOfCountry = (def: Pick<DungeonDef, 'lands'>): boolean => def.lands?.some((l) => l.country) === true;
/** What the ground of one asks of a collision world beyond its height. */
export function rulesOf(def: DungeonDef): Pick<ZoneDef, 'climb' | 'storey' | 'cliff' | 'under' | 'floors' | 'deep'> {
  if (!isWide(def)) return { climb: DUNGEON_CLIMB, storey: DUNGEON_STOREY };
  const ground = (): DungeonGround => groundFor(def);
  return {
    climb: DUNGEON_CLIMB, cliff: WALL, under: { height: (x, z) => ground().soil(x, z), water: () => null }, get floors() { return ground().floors; },
    get deep() { const { tiers, bounds: b } = ground(), lifts = def.lifts?.length ?? 0; return tiers.length + lifts < 2 ? undefined : { minX: onSheet(b.minX, TIER_SHEET), maxX: onSheet(b.maxX, liftSheet(def, lifts - 1)), minZ: b.minZ, maxZ: b.maxZ }; },
  };
}
/** A dungeon as a zone. The colliders are those of everything that never moves; the gates come on top (see gatesShut). */
export function dungeonZone(def: DungeonDef): ZoneDef {
  const { z, yaw } = def.checkpoints[0]!, ground = (): DungeonGround => groundFor(def);
  return Object.defineProperties({ id: def.id, name: def.name, spawn: { x: placed(def, def.checkpoints[0]!), z, yaw }, spawns: [], height: (x: number, z: number) => ground().height(x, z) } as unknown as ZoneDef, {
    // Worked out when somebody first goes there, and not when the game starts.
    ...Object.getOwnPropertyDescriptors(rulesOf(def)), bounds: { get: () => ground().bounds, enumerable: true }, colliders: { get: () => [...ground().colliders], enumerable: true },
  });
}

const gates = new WeakMap<DungeonDef, Map<string, Collider>>();
/** The same object every time, as `swap` wants it. */
export const gateColliderOf = (id: DungeonId, gate: string): Collider => gateColliderFor(DUNGEONS[id], gate);
export function gateColliderFor(def: DungeonDef, gate: string): Collider {
  let all = gates.get(def); if (!all) gates.set(def, all = new Map());
  let c = all.get(gate);
  if (!c) { const g = def.gates.find((q) => q.id === gate); if (!g) throw new Error(`unknown gate ${def.id}/${gate}`); all.set(gate, c = gateCollider(g, sheetOfTier(def, g.tier), isWide(def) ? groundFor(def).height(placed(def, g), g.z) : undefined)); }
  return c;
}

/** Height of a pool's surface at a server time. */
export function poolLevel(p: { from: number; to: number; start: number; end: number }, now: number): number {
  if (now >= p.end) return p.to;
  if (now <= p.start) return p.from;
  const t = (now - p.start) / (p.end - p.start);
  return p.from + (p.to - p.from) * (t * t * (3 - 2 * t));
}

/** Is (x, z) in this convex shape? */
export function inConvex(shape: readonly (readonly [number, number])[], x: number, z: number): boolean {
  let side = 0;
  for (let i = 0; i < shape.length; i++) {
    const [ax, az] = shape[i]!, [bx, bz] = shape[(i + 1) % shape.length]!, c = (bx - ax) * (z - az) - (bz - az) * (x - ax);
    if (Math.abs(c) < 1e-9) continue;
    if (side === 0) side = Math.sign(c); else if (Math.sign(c) !== side) return false;
  }
  return true;
}
/** Something one stands in. A film only shines on the floor, and flour is as dry as it is deep. */
export const isWet = (p: Pick<PoolDef, 'look'>): boolean => p.look !== 'film' && p.look !== 'flour';
/** Which pool covers a place, whether or not its surface is above the floor there. */
export const poolAt = (def: DungeonDef, x: number, z: number): string | null => def.pools.find((p) => isWet(p) && p.shapes.some((s) => inConvex(s, x, z)))?.id ?? null;
