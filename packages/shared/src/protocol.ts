import type { ItemInstance, GearSlot, ItemStats } from './data/items.ts';
import type { ClassId, School, TelegraphShape } from './data/types.ts';
import type { ZoneId } from './zones.ts';

/**
 * Wire protocol. JSON text frames, one message per frame.
 * All times are server milliseconds (performance clock of the server process); the client maps
 * them through its clock sync. Entity ids are server-assigned integers, unique per process.
 */

// ── Client → server: intents only ───────────────────────────────────────────────

/** [seq, mx, mz, yaw, flags]; flags bit 0 = jump. mx/mz world-space, |m| <= 1. */
export type WireCommand = [number, number, number, number, number];

export type ClientMsg =
  | { t: 'join'; token?: string; characterId?: string; /** Ephemeral sandbox only. */ name?: string; classId?: ClassId }
  | { t: 'input'; c: WireCommand[] }
  | { t: 'target'; id: number | null }
  /** `seq` = last movement command issued before the key press, so dashes start on the same step on both sides. */
  | { t: 'cast'; req: number; abil: string; target: number | null; seq: number }
  | { t: 'stopCast' }
  | { t: 'auto'; on: boolean }
  | { t: 'interact'; id: number }
  | { t: 'loot'; id: number }
  | { t: 'equip'; uid: string }
  | { t: 'unequip'; slot: GearSlot }
  | { t: 'destroyItem'; uid: string }
  | { t: 'quest'; action: 'accept' | 'abandon' | 'turnin'; questId: string }
  | { t: 'respawn' }
  | { t: 'chat'; text: string }
  | { t: 'ping'; c: number }
  /** Refused unless the server runs with dev commands enabled. */
  | { t: 'dev'; cmd: DevCommand };

export type SceneId = 'combat_sandbox' | 'player_town' | 'frontier_skirmish' | 'active_siege' | 'ai_stronghold';

export type DevCommand =
  | { k: 'scene'; id: SceneId }
  | { k: 'teleport'; x: number; z: number }
  | { k: 'level'; level: number }
  | { k: 'heal' }
  | { k: 'resetZone' }
  | { k: 'god'; on: boolean }
  | { k: 'giveItem'; base: string; ilvl: number }
  | { k: 'kill'; id: number };

// ── Server → client ─────────────────────────────────────────────────────────────

export type EntityKind = 'player' | 'enemy' | 'npc' | 'object';

export interface WireAura { id: string; src: number; end: number; /** Total duration, for the sweep. */ dur: number; n: number }
export interface WireCast { abil: string; start: number; end: number; target: number | null; interruptible: boolean }

/** Animation/behaviour state. */
export type EntityState = 'idle' | 'combat' | 'evade' | 'dead';

/** Everything the client may know about an entity. Deltas carry only changed fields. */
export interface EntityFull {
  id: number;
  k: EntityKind;
  /** Class id, enemy id, or object/npc def id. */
  d: string;
  n: string;
  lvl: number;
  x: number; z: number;
  /** Height above ground (jumping, leaping). */
  h: number;
  yaw: number;
  hp: number; mhp: number;
  st: EntityState;
  tgt: number | null;
  cast: WireCast | null;
  auras: WireAura[];
  /** Movement speed in m/s, for animation. */
  spd: number;
  /** This viewer can loot it. */
  loot?: boolean;
  /** Object/NPC extras: interactable for this viewer, quest marker, structure level... */
  meta?: Record<string, string | number | boolean | null>;
}
export type EntityDelta = { id: number } & Partial<Omit<EntityFull, 'id' | 'k' | 'd'>>;

/** Authoritative movement for reconciliation, taken right after command `ack`. */
export interface SelfMove { ack: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: boolean; dT: number; dx: number; dz: number; /** Max speed used by the server for these steps. */ spd: number }

export interface SelfState {
  res: number; mres: number;
  xp: number; xpNext: number;
  gcdEnd: number;
  /** abilityId → server time it is ready. Only entries still cooling down. */
  cds: Record<string, number>;
  auto: boolean;
  combat: boolean;
  stats: { power: number; armor: number; crit: number };
  /** Threat on the current target, 0–130 (see threatPercent). */
  threat: number;
  /** Ability queued by the server's spell queue. */
  queued: string | null;
}

export type CastFailReason =
  | 'cooldown' | 'gcd' | 'range' | 'los' | 'resource' | 'noTarget' | 'badTarget' | 'dead' | 'stunned' | 'moving' | 'casting' | 'level' | 'unknown';
export type CastStopReason = 'interrupted' | 'moved' | 'cancelled' | 'dead' | 'invalid' | 'stunned';

/** Discrete things that happened this tick, in order. */
export type GameEvent =
  | { e: 'dmg'; src: number; dst: number; abil: string | null; amt: number; crit: boolean; school: School; kind: 'direct' | 'dot' | 'auto'; /** Hit for zero because of immunity/evade. */ immune?: boolean }
  | { e: 'heal'; src: number; dst: number; abil: string | null; amt: number; over: number; crit: boolean; kind: 'direct' | 'hot' }
  | { e: 'castStart'; src: number; abil: string; target: number | null; start: number; end: number }
  | { e: 'castStop'; src: number; abil: string; reason: CastStopReason; by?: number }
  /** An ability or auto-attack (abil null) went off. Impact lands at `hitAt`. */
  | { e: 'fire'; src: number; abil: string | null; target: number | null; x: number; z: number; yaw: number; at: number; hitAt: number }
  | { e: 'tele'; id: number; src: number; abil: string; shape: TelegraphShape; x: number; z: number; yaw: number; start: number; end: number }
  | { e: 'teleStop'; id: number }
  | { e: 'aura'; dst: number; src: number; aura: string; on: boolean }
  | { e: 'aggro'; id: number; target: number }
  | { e: 'evade'; id: number }
  | { e: 'death'; id: number; by: number | null }
  | { e: 'respawn'; id: number }
  | { e: 'level'; id: number; lvl: number }
  | { e: 'xp'; amt: number; reason: 'kill' | 'quest' | 'objective' }
  | { e: 'loot'; items: ItemInstance[] }
  | { e: 'dash'; id: number }
  | { e: 'say'; id: number; text: string };

export interface InventoryState { bag: ItemInstance[]; gear: Record<GearSlot, ItemInstance | null>; total: ItemStats }

export interface SnapMsg {
  t: 'snap';
  tick: number;
  time: number;
  move: SelfMove;
  self?: Partial<SelfState>;
  enter?: EntityFull[];
  upd?: EntityDelta[];
  leave?: number[];
  ev?: GameEvent[];
}

export type ServerMsg =
  | { t: 'welcome'; id: number; zone: ZoneId; time: number; tick: number; self: SelfState; you: EntityFull; inv: InventoryState; dev: boolean; ephemeral: boolean }
  /** Moved to another zone or teleported: drop all entities and prediction history. */
  | { t: 'zone'; zone: ZoneId; x: number; z: number; yaw: number }
  | SnapMsg
  | { t: 'castResult'; req: number; ok: boolean; reason?: CastFailReason; queued?: boolean }
  | { t: 'inv'; inv: InventoryState }
  | { t: 'pong'; c: number; s: number }
  | { t: 'chat'; from: string; text: string; ch: 'say' | 'system' | 'crier' }
  | { t: 'notice'; text: string; kind: 'info' | 'error' | 'zone' | 'quest' | 'siege' }
  | { t: 'error'; code: string; message: string };
