import {
  CLASSES, ENEMIES, PLAYER_RADIUS, ZONES,
  type ClassId, type EnemyDef, type EnemyId, type EntityDelta, type EntityFull, type EntityState, type InventoryState, type SelfState, type ZoneDef, type ZoneId,
} from '@frontier/shared';
import type { ClientEntity, ClientState, PredictedCast } from '../contracts.ts';
import type { FrontierCharacter } from '../render/characters/index.ts';
import { EntityTrack } from '../net/Interpolation.ts';

/** Client entity plus the bookkeeping only the game core touches. */
export interface GameEntity extends ClientEntity {
  readonly track: EntityTrack;
  /** Body radius on the ground, for picking, rings and range checks. */
  readonly radius: number;
  /** Render scale of the body. */
  readonly scale: number;
  /** Vertical speed, for jump and landing poses. */
  vy: number;
  viewFailed: boolean;
  /** What the view was last told, so poses are only set when they change. */
  shownState: EntityState | null;
  shownCast: boolean;
  shownStun: boolean;
  /** Foot touchdowns already turned into footsteps. */
  footfalls: number;
  /** serverNow at which the current swing connects, and the ability it belongs to (null = auto). */
  strikeAt: number;
  strikeAbil: string | null;
  /** Ability whose cast the body has already released, so its `fire` does not swing twice. */
  releasedCast: string | null;
  readonly rank: EnemyDef['rank'];
  /** performance.now() of the last hit flash. */
  flashedAt: number;
  /** Shove from the last hit, in metres. Drawn only; the position is untouched. */
  knockX: number; knockZ: number;
  view: FrontierCharacter | null;
}

export interface StateSources {
  serverNow(): number;
  ping(): number;
  gcdStart(): number;
  gcdEnd(): number;
  cooldownEnd(abil: string): number;
  cast(): PredictedCast | null;
  queued(): string | null;
}


export class GameState implements ClientState {
  connected = false;
  zone: ZoneId | null = null;
  zoneDef: ZoneDef | null = null;
  readonly entities = new Map<number, GameEntity>();
  selfId = -1;
  me: GameEntity | null = null;
  /** What the server last said about me. */
  truth: SelfState | null = null;
  /** The same with my own unconfirmed spending deducted: this is what the bars show. */
  self: SelfState | null = null;
  inv: InventoryState | null = null;
  targetId: number | null = null;
  hoverId: number | null = null;
  dev = false;
  ephemeral = false;

  private shownFrom: SelfState | null = null;
  private readonly src: StateSources;

  constructor(src: StateSources) { this.src = src; }

  get classId(): ClassId | null { return this.me && this.me.def in CLASSES ? (this.me.def as ClassId) : null; }
  get target(): GameEntity | null { return this.targetId === null ? null : this.entities.get(this.targetId) ?? null; }
  get gcdStart(): number { return this.src.gcdStart(); }
  get gcdEnd(): number { return this.src.gcdEnd(); }
  get cast(): PredictedCast | null { return this.src.cast(); }
  get queued(): string | null { return this.src.queued(); }
  get ping(): number { return this.src.ping(); }
  cooldownEnd(abil: string): number { return this.src.cooldownEnd(abil); }
  serverNow(): number { return this.src.serverNow(); }

  spend(pending: number): void {
    const t = this.truth;
    if (!t) { this.self = null; return; }
    const res = Math.max(0, t.res - pending);
    // Keep the object while nothing changed, so readers can compare by reference.
    if (this.shownFrom === t && this.self?.res === res) return;
    this.shownFrom = t;
    this.self = res === t.res ? t : { ...t, res };
  }

  setZone(zone: ZoneId): void {
    this.zone = zone;
    this.zoneDef = ZONES[zone] ?? null;
  }

  /** Add an entity, or refresh it when the server resends it in full. */
  enter(full: EntityFull, time: number, prevTime: number): GameEntity {
    const known = this.entities.get(full.id);
    if (known && known.kind === full.k && known.def === full.d) {
      this.apply(known, full, time, prevTime);
      return known;
    }
    const isSelf = full.id === this.selfId;
    const enemy = full.k === 'enemy' ? ENEMIES[full.d as EnemyId] : undefined;
    const e: GameEntity = {
      id: full.id, kind: full.k, def: full.d, name: full.n, level: full.lvl,
      x: full.x, y: 0, z: full.z, yaw: full.yaw, speed: 0, vx: 0, vz: 0, grounded: full.h <= 0.01,
      hp: full.hp, maxHp: full.mhp, state: full.st, target: full.tgt, cast: full.cast, auras: full.auras,
      lootable: full.loot ?? false, meta: full.meta ?? {}, isSelf, hostile: full.k === 'enemy',
      net: { ...full }, view: null,
      track: new EntityTrack(), radius: enemy?.radius ?? PLAYER_RADIUS, scale: enemy?.scale ?? 1, vy: 0, viewFailed: false, shownState: null, shownCast: false, shownStun: false, footfalls: 0,
      strikeAt: 0, strikeAbil: null, releasedCast: null, rank: enemy?.rank ?? 'normal', flashedAt: -Infinity, knockX: 0, knockZ: 0,
    };
    e.y = (this.zoneDef?.height(e.x, e.z) ?? 0) + full.h;
    e.track.push(time, prevTime, full.x, full.z, full.h, full.yaw);
    this.entities.set(full.id, e);
    if (isSelf) this.me = e;
    return e;
  }

  /**
   * Health follows the hits that explain it. While effects on an entity are still waiting for
   * their frame, its bar shows only what has been shown; otherwise it is simply the truth.
   */
  syncHealth(isHeld: (id: number) => boolean): void {
    for (const e of this.entities.values()) if (e.hp !== e.net.hp && !isHeld(e.id)) e.hp = e.net.hp;
  }

  showHealthChange(id: number, delta: number): void {
    const e = this.entities.get(id);
    if (e) e.hp = Math.max(0, Math.min(e.maxHp, e.hp + delta));
  }

  update(delta: EntityDelta, time: number, prevTime: number): void {
    const e = this.entities.get(delta.id);
    if (e) this.apply(e, delta, time, prevTime);
  }

  private apply(e: GameEntity, d: Partial<EntityFull>, time: number, prevTime: number): void {
    const n = e.net;
    const moved = d.x !== undefined || d.z !== undefined || d.h !== undefined || d.yaw !== undefined;
    Object.assign(n, d);
    if (moved && !e.isSelf) e.track.push(time, prevTime, n.x, n.z, n.h, n.yaw);
    if (d.n !== undefined) e.name = d.n;
    if (d.lvl !== undefined) e.level = d.lvl;
    if (d.mhp !== undefined) e.maxHp = d.mhp;
    if (d.st !== undefined) e.state = d.st;
    if (d.tgt !== undefined) e.target = d.tgt;
    if (d.cast !== undefined) e.cast = d.cast;
    if (d.auras !== undefined) e.auras = d.auras;
    if (d.loot !== undefined) e.lootable = d.loot;
    if (d.meta !== undefined) e.meta = d.meta;
  }
}
