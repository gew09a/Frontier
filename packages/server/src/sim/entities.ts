import {
  CLASSES, PLAYER_RADIUS, PLAYER_SPEED, createMoveState, createThreatTable, enemyStats, playerStats, xpToNext,
  type AuraMods, type ClassId, type CollisionWorld, type CombatStats, type EnemyDef, type EntityFull, type EntityState, type InventoryState,
  type ItemInstance, type MoveState, type SelfState, type ServerMsg, type ThreatTable, type WireAura, type WireCast,
} from '@frontier/shared';
import { createEnemyAi, type EnemyAi } from './ai/types.ts';
import { NEUTRAL_MODS, type ActiveAura, type EnemyCast, type PlayerCast, type QueuedCast } from './combat/model.ts';
import { createPlayerControl, type PlayerControl } from './control.ts';
import { createTrail, type Trail } from './trail.ts';
import type { SpawnSlot } from './zone.ts';

/**
 * Entities are plain data: systems own the behaviour, so any system can be tested by building
 * an entity and calling one function.
 *
 * Replace-never-mutate rule: `cast`, `auras`, `self.cds`, `self.stats` and `wire.meta` must be
 * REPLACED when they change. Snapshots detect changes by reference, which is what keeps
 * per-client diffing cheap enough to run for everyone every tick. The same goes for `inv` and
 * every item in it: a new `inv` is what makes the saver write it to the database.
 */
interface EntityBase {
  id: number;
  name: string;
  level: number;
  hp: number;
  stats: CombatStats;
  move: MoveState;
  radius: number;
  state: EntityState;
  target: number | null;
  /** Public view of the cast in progress; the working copy is `casting`. */
  cast: WireCast | null;
  auras: WireAura[];
  activeAuras: ActiveAura[];
  /** Combined aura modifiers, recomputed by combat/auras.ts whenever `activeAuras` changes. */
  mods: Readonly<AuraMods>;
  /** Next auto-attack may start at this time. */
  nextSwingAt: number;
  /** Last time it dealt or took damage, or healed someone who is fighting. */
  lastCombatAt: number;
  /** Measured ground speed over the last tick, m/s. Drives remote animation. */
  spd: number;
  /** Quantised public view, refreshed once per tick and shared by every viewer's diff. */
  wire: EntityFull;
  /** Spatial-grid bookkeeping; owned by grid.ts. */
  cell: number;
}

export interface PlayerEntity extends EntityBase {
  kind: 'player';
  classId: ClassId;
  /** Database id, or null in the sandbox. */
  characterId: string | null;
  /**
   * Set by a system to have the character saved right after this tick (quest progress, for example).
   * Inventory and level changes are noticed without it. Cleared by the saver.
   */
  saveNow: boolean;
  self: SelfState;
  inv: InventoryState;
  god: boolean;
  control: PlayerControl;
  casting: PlayerCast | null;
  /** End of the last cast. A queued spell starts from here, never from when its key was pressed. */
  busyUntil: number;
  queued: QueuedCast | null;
  /** Some enemy has this player in its threat table. Refreshed every tick. */
  engaged: boolean;
  /** Measured by the server with ws pings; what the client claims is never used. */
  oneWayMs: number;
  /** Recent positions, for judging telegraphs by what the player had done in time. */
  trail: Trail;
  /** Messages for this player only. The gateway flushes them right before the tick's snapshot. */
  outbox: ServerMsg[];
  /** Set when the client was told to drop its entities, so the next snapshot resends everything. */
  viewReset: boolean;
}

export interface EnemyEntity extends EntityBase {
  kind: 'enemy';
  def: EnemyDef;
  slot: SpawnSlot | null;
  home: { x: number; z: number };
  roam: number;
  ai: EnemyAi;
  threat: ThreatTable;
  /** Players with a share in the kill: anyone who built threat since the last reset. */
  credit: Set<number>;
  casting: EnemyCast | null;
  /** Ability id → ready time. */
  cooldowns: Map<string, number>;
  /** Once-per-fight abilities already used. */
  spent: Set<string>;
  nextAbilityAt: number;
  /** When it last started an ability, so its friends can wait their turn. */
  lastCastAt: number;
  /** Interrupted: no interruptible casts before this time. */
  lockedUntil: number;
  /** Corpse only: undistributed drops per player, and when the body disappears. */
  loot: Map<number, ItemInstance[]> | null;
  corpseUntil: number;
  /** Summoned by this enemy; such adds vanish instead of running home. */
  summoner: number | null;
}

export type Entity = PlayerEntity | EnemyEntity;

/** The one place speed modifiers plug in. Prediction gets the same number through SelfMove.spd. */
export function getMoveSpeed(e: Entity): number {
  if (e.state === 'dead') return 0;
  return (e.kind === 'player' ? PLAYER_SPEED : e.def.speed) * e.mods.speed;
}

export function createPlayer(id: number, name: string, classId: ClassId, level: number, x: number, z: number, yaw: number, world: CollisionWorld): PlayerEntity {
  const stats = playerStats(classId, level);
  const res = CLASSES[classId].resource;
  const move = createMoveState(x, z, yaw, world);
  return {
    kind: 'player', id, name, level, classId, characterId: null, saveNow: false, hp: stats.maxHp, stats, move, radius: PLAYER_RADIUS,
    ...freshCombatState(), casting: null, busyUntil: 0, queued: null, engaged: false, oneWayMs: 0, trail: createTrail(),
    wire: blankWire(id, 'player', classId),
    self: {
      res: res.start, mres: res.max, xp: 0, xpNext: xpToNext(level), gcdEnd: 0, cds: {}, auto: false, combat: false,
      stats: { power: stats.power, armor: stats.armor, crit: stats.crit }, threat: 0, queued: null,
    },
    inv: { bag: [], gear: { weapon: null, armor: null, trinket: null }, total: {} },
    god: false, control: createPlayerControl(), outbox: [], viewReset: false,
  };
}

export function createEnemy(id: number, def: EnemyDef, level: number, x: number, z: number, yaw: number, roam: number, slot: SpawnSlot | null, world: CollisionWorld): EnemyEntity {
  const stats = enemyStats(def, level);
  return {
    kind: 'enemy', id, name: def.name, level, def, slot, hp: stats.maxHp, stats, radius: def.radius,
    move: createMoveState(x, z, yaw, world), home: { x, z }, roam, ai: createEnemyAi(yaw),
    ...freshCombatState(), threat: createThreatTable(), credit: new Set(), casting: null, cooldowns: new Map(), spent: new Set(),
    nextAbilityAt: 0, lastCastAt: -Infinity, lockedUntil: 0, loot: null, corpseUntil: Infinity, summoner: null,
    wire: blankWire(id, 'enemy', def.id),
  };
}

function freshCombatState() {
  return {
    state: 'idle' as EntityState, target: null, cast: null, auras: [], activeAuras: [], mods: NEUTRAL_MODS,
    nextSwingAt: 0, lastCombatAt: -Infinity, spd: 0, cell: -1,
  };
}

function blankWire(id: number, k: 'player' | 'enemy', d: string): EntityFull {
  return { id, k, d, n: '', lvl: 1, x: 0, z: 0, h: 0, yaw: 0, hp: 0, mhp: 0, st: 'idle', tgt: null, cast: null, auras: [], spd: 0 };
}

export const round2 = (v: number): number => Math.round(v * 100) / 100;
export const round3 = (v: number): number => Math.round(v * 1000) / 1000;

export function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * Quantise once per tick so every viewer diffs the same numbers. Positions keep millimetres:
 * at walking speed centimetre rounding shows up as ~10% speed wobble after interpolation.
 */
export function refreshWire(e: Entity, world: CollisionWorld): void {
  const w = e.wire, m = e.move;
  w.n = e.name;
  w.lvl = e.level;
  w.x = round3(m.x);
  w.z = round3(m.z);
  w.h = m.grounded ? 0 : round2(Math.max(0, m.y - world.height(m.x, m.z)));
  w.yaw = round3(wrapAngle(m.yaw));
  // Alive must never look like zero.
  w.hp = e.state === 'dead' ? 0 : Math.max(1, Math.round(e.hp));
  w.mhp = Math.round(e.stats.maxHp);
  w.st = e.state;
  w.tgt = e.target;
  w.cast = e.cast;
  w.auras = e.auras;
  w.spd = Math.round(e.spd * 10) / 10;
}
