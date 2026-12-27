import type { ZoneDef } from '../zones.ts';
import { solidOf } from './fixtures.ts';
import { buildGround, gateCollider, type DungeonGround } from './ground.ts';
import { BUILT, DUNGEON_IDS, isDungeon, type DungeonId } from './list.ts';
import { DUNGEON_MAX_PLAYERS } from './scaling.ts';
import type { DungeonDef, PoolDef } from './types.ts';

export * from './types.ts';
export * from './scaling.ts';
export { WALL_M, gateCollider, buildGround, ngon, rect, strip, type DungeonGround, type LedgeSeg, type LintelSeg, type WallSeg } from './ground.ts';
export * from './nav.ts';
export * from './hazards.ts';
export * from './packs.ts';
export * from './spoils.ts';
export * from './turns.ts';
export * from './lifts.ts';
export { SOLID, solidOf } from './fixtures.ts';
export { FRONTS, frontOf, type Front, type FrontWall } from './fronts.ts';
export { ABBEY_ABILITIES, type AbbeyEnemyId } from './abbey/people.ts';
export { HEART_ABILITIES, type HeartEnemyId } from './hollow_heart/people.ts';
export { SHAFT_ABILITIES, type ShaftEnemyId } from './griffon_shaft/people.ts';
export { UNDERCROFT_ABILITIES, type UndercroftEnemyId } from './undercroft/people.ts';
export { MILL_ABILITIES } from './sunken_mill/people.ts';
export { GALE_ABILITIES } from './stormglass_light/people.ts';

export { DUNGEON_IDS, isDungeon, type DungeonEnemyId, type DungeonId } from './list.ts';
/** What there is stands in list.ts, one line each. */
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
  return `Levels ${low} to ${high}, for ${NUMBER[few]}${many > few ? ` to ${NUMBER[many]}` : ''}`;
}

const grounds = new Map<DungeonId, DungeonGround>();
/** Worked out when somebody first asks. */
export function groundOf(id: DungeonId): DungeonGround {
  let g = grounds.get(id);
  if (!g) grounds.set(id, g = buildGround(DUNGEONS[id], solidOf));
  return g;
}

/** Steepest rise over run one can walk up indoors: stairs, but no ledge. */
export const DUNGEON_CLIMB = 1.1;
/** Two people whose floors are further apart than this cannot reach each other, whatever the map says. */
export const DUNGEON_STOREY = 3.6;

/** A dungeon as a zone. The colliders are those of everything that never moves; the gates come on top (see gatesShut). */
export function dungeonZone(def: DungeonDef): ZoneDef {
  const { x, z, yaw } = def.checkpoints[0]!;
  return {
    id: def.id, name: def.name, spawn: { x, z, yaw }, spawns: [], climb: DUNGEON_CLIMB, storey: DUNGEON_STOREY,
    get bounds() { return groundOf(def.id).bounds; },
    get colliders() { return [...groundOf(def.id).colliders]; },
    height: (px, pz) => groundOf(def.id).height(px, pz),
  };
}

const gates = new Map<string, ReturnType<typeof gateCollider>>();
/** The same object every time, as `swap` wants it. */
export function gateColliderOf(id: DungeonId, gate: string): ReturnType<typeof gateCollider> {
  const key = `${id}/${gate}`;
  let c = gates.get(key);
  if (!c) { const def = DUNGEONS[id].gates.find((g) => g.id === gate); if (!def) throw new Error(`unknown gate ${key}`); gates.set(key, c = gateCollider(def)); }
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
/** Something one stands in. A film only shines on the floor, and flour is as dry as it is deep, and gas as well. */
export const isWet = (p: Pick<PoolDef, 'look'>): boolean => p.look !== 'film' && p.look !== 'flour' && p.look !== 'dust' && p.look !== 'gas';
/** Which pool covers a place, whether or not its surface is above the floor there. */
export const poolAt = (def: DungeonDef, x: number, z: number): string | null => def.pools.find((p) => isWet(p) && p.shapes.some((s) => inConvex(s, x, z)))?.id ?? null;
