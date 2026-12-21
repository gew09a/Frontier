import type { DevCommand, EntityKind, EntityState, InventoryState, SceneId, WireCast } from '@frontier/shared';
import type { ClientEvent, PredictedCast } from '../contracts.ts';

// Types only, so the end-to-end tests can use them without pulling in the client.

export interface DebugEntity {
  id: number; kind: EntityKind; def: string; name: string;
  x: number; y: number; z: number; yaw: number; speed: number;
  hp: number; maxHp: number; state: EntityState; target: number | null; cast: WireCast | null;
  hostile: boolean; hasView: boolean; lootable: boolean;
  auras: string[];
  /** Metres from the player. */
  distance: number;
}

export interface DebugNet {
  connected: boolean;
  ping: number; jitter: number; tick: number; tickRate: number;
  /** Metres between prediction and server, over the last 100 snapshots (5 s). */
  reconError: { last: number; avg: number; max: number };
  corrections: number; correctionsPerSec: number;
  pendingCommands: number; interpDelay: number; bufferDepth: number;
  bytesIn: number; bytesPerSec: number;
}

/** What `window.__GAME_DEBUG__` offers. Reads are live getters; actions go through the normal intents. */
export interface GameDebug {
  readonly ready: boolean;
  readonly player: {
    id: number; name: string; classId: string | null; level: number;
    x: number; y: number; z: number; yaw: number; hp: number; maxHp: number; resource: number; state: EntityState;
    auras: string[]; combat: boolean; auto: boolean; xp: number; stats: { power: number; armor: number; crit: number } | null;
    /** Position the server last confirmed. */
    server: { x: number; z: number };
  } | null;
  readonly target: DebugEntity | null;
  readonly inventory: InventoryState | null;
  /** Milliseconds left per ability, only those still cooling down. */
  readonly cooldowns: Record<string, number>;
  readonly gcdRemaining: number;
  readonly cast: PredictedCast | null;
  readonly queued: string | null;
  /** World node the player stands in (M4). */
  readonly node: null;
  /** Active siege (M5). */
  readonly siege: null;
  readonly entities: DebugEntity[];
  readonly camera: { yaw: number; pitch: number; distance: number };
  readonly fps: number;
  readonly frameMs: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly pixelRatio: number;
  readonly net: DebugNet;
  /** Casts the server refused, with its reason. */
  readonly refusals: readonly { at: number; req: number; reason: string; rolledBack: string | null }[];
  readonly events: readonly { at: number; ev: ClientEvent }[];
  scene(id: SceneId): void;
  dev(cmd: DevCommand): void;
  castAbility(id: string): void;
  setTarget(id: number | null): void;
  targetNearest(): void;
  loot(id: number): void;
  equip(uid: string): void;
  respawn(): void;
  look(yaw: number, pitch?: number): void;
  /** World-space direction that replaces the keyboard; (0, 0) hands control back. */
  setMove(dx: number, dz: number): void;
  readonly frozen: boolean;
  /**
   * Hold the picture on the frame that shows the next event of this kind that involves me
   * (optionally of one ability, optionally some ms later), so a test can photograph an impact.
   * null resumes.
   */
  freezeOn(event: ClientEvent['e'] | null, abil?: string, afterMs?: number): void;
  quality(q: 'auto' | 'low' | 'high'): void;
  resetNetStats(): void;
  /** Where an entity's chest is on screen, in CSS pixels; null when off screen. */
  screenPos(id: number): { x: number; y: number } | null;
}

declare global { interface Window { __GAME_DEBUG__?: GameDebug } }
