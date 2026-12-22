import {
  CARRY_SPEED, CLASSES, PLAYER_RADIUS, PLAYER_SPEED, createMoveState, createThreatTable, enemyStats, playerStats, xpToNext,
  type AuraMods, type ClassId, type CollisionWorld, type CombatStats, type EnemyDef, type EntityFull, type EntityKind, type EntityState, type InteractableId, type InventoryState, type MobAffix,
  type ItemInstance, type MoveState, type NodeId, type SceneryId, type SelfState, type ServerMsg, type ThreatTable, type WireAura, type WireCast, type ZoneId,
} from '@frontier/shared';
import { createEnemyAi, type EnemyAi, type March } from './ai/types.ts';
import { NEUTRAL_MODS, type ActiveAura, type EnemyCast, type PlayerCast, type QueuedCast } from './combat/model.ts';
import { createPlayerControl, type PlayerControl } from './control.ts';
import { EMPTY_QUESTS, type QuestLogState } from '../world/types.ts';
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
  /** Tick in which `wire` last became different. Viewers who are up to date skip the comparison. */
  changedAt: number;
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
  /** Zone it is in. Kept right by addEntity; the saver stores it. */
  zoneId: ZoneId;
  /** Replaced, never mutated, like `inv`. Every change goes through world/quests.ts. */
  quests: QuestLogState;
  /** Rewards from while they were away that have been paid since. Replaced, never mutated; the saver ticks them off. */
  claimedRewards: readonly string[];
  /** Id of the supply quest whose crate is on this player's back. */
  carrying: string | null;
  god: boolean;
  control: PlayerControl;
  casting: PlayerCast | null;
  /** End of the last cast. A queued spell starts from here, never from when its key was pressed. */
  busyUntil: number;
  queued: QueuedCast | null;
  /** Some enemy has this player in its threat table. Refreshed every tick. */
  engaged: boolean;
  /** Last time they pressed something: walked, jumped, cast, used a thing. Being connected is not enough (see activity.ts). */
  lastInputAt: number;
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
  /** Damage taken from town guards. Whoever lets them do the work gets nothing for it. */
  guardDamage: number;
  /** What the dungeon master has made of it (see world/affixes.ts). Its aura is in `activeAuras`. */
  affix: MobAffix | null;
  /** Still arriving until then: takes blows, but does nothing yet. */
  arrivedAt: number;
  /** World bosses: number of players the present strength is meant for, 0 before the first look around. */
  measuredFor: number;
  /** On its way to a besieged town (see world/siegeWaves.ts). */
  march: March | null;
  /** Simulated until then. Nobody is near enough to see it afterwards (see systems/sleep.ts). */
  awakeUntil: number;
}

/** People and things of the living world. Nobody can hurt them; what F does is up to world/interact.ts. */
export interface NpcEntity extends EntityBase {
  kind: 'npc' | 'object';
  role: InteractableId | SceneryId;
  /** Null outside the frontier. */
  node: NodeId | null;
  casting: null;
}

export type Entity = PlayerEntity | EnemyEntity | NpcEntity;

/** The one place speed modifiers plug in. Prediction gets the same number through SelfMove.spd. */
export function getMoveSpeed(e: Entity): number {
  if (e.state === 'dead') return 0;
  switch (e.kind) {
    case 'player': return PLAYER_SPEED * e.mods.speed * (e.carrying === null ? 1 : CARRY_SPEED);
    case 'enemy': return e.def.speed * e.mods.speed;
    default: return 0;
  }
}

export function createPlayer(id: number, name: string, classId: ClassId, level: number, x: number, z: number, yaw: number, world: CollisionWorld): PlayerEntity {
  const stats = playerStats(classId, level);
  const res = CLASSES[classId].resource;
  const move = createMoveState(x, z, yaw, world);
  return {
    kind: 'player', id, name, level, classId, characterId: null, saveNow: false, hp: stats.maxHp, stats, move, radius: PLAYER_RADIUS,
    ...freshCombatState(), casting: null, busyUntil: 0, queued: null, engaged: false, lastInputAt: -Infinity, oneWayMs: 0, trail: createTrail(),
    wire: blankWire(id, 'player', classId),
    self: {
      res: res.start, mres: res.max, xp: 0, xpNext: xpToNext(level), gcdEnd: 0, cds: {}, auto: false, combat: false,
      stats: { power: stats.power, armor: stats.armor, crit: stats.crit }, threat: 0, queued: null,
    },
    inv: { bag: [], gear: { weapon: null, armor: null, trinket: null }, total: {} },
    zoneId: 'sandbox', quests: EMPTY_QUESTS, claimedRewards: [], carrying: null, god: false, control: createPlayerControl(), outbox: [], viewReset: false,
  };
}

export function createEnemy(id: number, def: EnemyDef, level: number, x: number, z: number, yaw: number, roam: number, slot: SpawnSlot | null, world: CollisionWorld): EnemyEntity {
  const stats = enemyStats(def, level);
  return {
    kind: 'enemy', id, name: def.name, level, def, slot, hp: stats.maxHp, stats, radius: def.radius,
    move: createMoveState(x, z, yaw, world), home: { x, z }, roam, ai: createEnemyAi(yaw),
    ...freshCombatState(), threat: createThreatTable(), credit: new Set(), casting: null, cooldowns: new Map(), spent: new Set(),
    nextAbilityAt: 0, lastCastAt: -Infinity, lockedUntil: 0, loot: null, corpseUntil: Infinity, summoner: null, guardDamage: 0, affix: null, arrivedAt: 0, measuredFor: 0, march: null, awakeUntil: 0,
    wire: blankWire(id, 'enemy', def.id),
  };
}

export function createNpc(id: number, role: InteractableId | SceneryId, name: string, node: NodeId | null, x: number, z: number, yaw: number, world: CollisionWorld): NpcEntity {
  const kind = role === 'elder' || role === 'merchant' || role === 'guard' || role === 'villager' ? 'npc' : 'object';
  return {
    kind, role, node, id, name, level: 1, hp: 100, stats: { maxHp: 100, power: 0, armor: 0, crit: 0 }, radius: 0.5,
    move: createMoveState(x, z, yaw, world), ...freshCombatState(), casting: null, wire: blankWire(id, kind, role),
  };
}

function freshCombatState() {
  return {
    state: 'idle' as EntityState, target: null, cast: null, auras: [], activeAuras: [], mods: NEUTRAL_MODS,
    nextSwingAt: 0, lastCombatAt: -Infinity, spd: 0, cell: -1, changedAt: 0,
  };
}

function blankWire(id: number, k: EntityKind, d: string): EntityFull {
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
export function refreshWire(e: Entity, world: CollisionWorld, tick: number): void {
  const w = e.wire, m = e.move;
  let changed = false;
  const x = round3(m.x), z = round3(m.z), yaw = round3(wrapAngle(m.yaw)), h = m.grounded ? 0 : round2(Math.max(0, m.y - world.height(m.x, m.z)));
  if (w.x !== x || w.z !== z || w.yaw !== yaw || w.h !== h) { w.x = x; w.z = z; w.yaw = yaw; w.h = h; changed = true; }
  // Alive must never look like zero.
  const hp = e.state === 'dead' ? 0 : Math.max(1, Math.round(e.hp)), mhp = Math.round(e.stats.maxHp), spd = Math.round(e.spd * 10) / 10;
  if (w.hp !== hp || w.mhp !== mhp || w.spd !== spd) { w.hp = hp; w.mhp = mhp; w.spd = spd; changed = true; }
  if (w.st !== e.state || w.tgt !== e.target || w.cast !== e.cast || w.auras !== e.auras) { w.st = e.state; w.tgt = e.target; w.cast = e.cast; w.auras = e.auras; changed = true; }
  if (w.n !== e.name || w.lvl !== e.level) { w.n = e.name; w.lvl = e.level; changed = true; }
  const meta = metaOf(e);
  if (w.meta !== meta) { w.meta = meta; changed = true; }
  if (changed) e.changedAt = tick;
}

/** What only some have. Shared objects, because snapshots compare them by reference. */
function metaOf(e: Entity): EntityFull['meta'] {
  const old = e.wire.meta;
  if (e.kind === 'enemy') return e.affix !== null ? AFFIX_META[e.affix] : old ? NO_META : undefined;
  if (e.kind === 'player') return e.carrying !== null ? CARRYING : old ? EMPTY_HANDED : undefined;
  return old;
}

/** So others see the crate. */
const CARRYING = { carrying: true };
const EMPTY_HANDED = { carrying: false };
const AFFIX_META: Readonly<Record<MobAffix, { affix: MobAffix }>> = { swift: { affix: 'swift' }, burning: { affix: 'burning' }, armored: { affix: 'armored' }, frenzied: { affix: 'frenzied' } };
const NO_META = {};
