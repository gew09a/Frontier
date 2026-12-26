import { DROWNED_ABBEY } from './abbey/index.ts';
import type { ZoneDef } from '../zones.ts';
import { solidOf } from './fixtures.ts';
import { buildGround, gateCollider, type DungeonGround } from './ground.ts';
import type { DungeonDef } from './types.ts';

export * from './types.ts';
export * from './scaling.ts';
export { WALL_M, gateCollider, buildGround, ngon, rect, strip, type DungeonGround, type LedgeSeg, type LintelSeg, type WallSeg } from './ground.ts';
export * from './nav.ts';
export * from './hazards.ts';
export * from './packs.ts';
export * from './spoils.ts';
export { SOLID, solidOf } from './fixtures.ts';
export { ABBEY_ABILITIES, type AbbeyEnemyId } from './abbey/people.ts';

/** One line here, one in DUNGEONS, and there is another dungeon. The id is a ZoneId as well. */
export type DungeonId = 'drowned_abbey';
export const DUNGEONS: Readonly<Record<DungeonId, DungeonDef>> = { drowned_abbey: DROWNED_ABBEY };
export const DUNGEON_IDS = Object.keys(DUNGEONS) as DungeonId[];
export const isDungeon = (zone: string): zone is DungeonId => Object.hasOwn(DUNGEONS, zone);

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
/** Which pool covers a place, whether or not its surface is above the floor there. */
export const poolAt = (def: DungeonDef, x: number, z: number): string | null => def.pools.find((p) => p.look !== 'film' && p.shapes.some((s) => inConvex(s, x, z)))?.id ?? null;
