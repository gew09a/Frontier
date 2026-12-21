import { collisionForZone, type CollisionWorld, type EnemySpawn, type GameEvent, type Rng, type ZoneDef } from '@frontier/shared';
import { createEntityGrid, type EntityGrid } from './grid.ts';
import type { Impact, Telegraph } from './combat/model.ts';
import { refreshWire, type EnemyEntity, type Entity, type PlayerEntity } from './entities.ts';

/** Enemies never step inside this radius around the player spawn, whatever they are doing. */
export const SPAWN_SAFE_RADIUS = 4;

/** One line of zone.spawns: at most one living (or lootable) enemy at a time. */
export interface SpawnSlot {
  spawn: EnemySpawn;
  entityId: number | null;
  /** When entityId is null: server time to fill the slot. M2 sets it when a corpse is removed. */
  respawnAt: number;
}

/** An event waiting to be delivered with this tick's snapshots. */
export interface ZoneEvent {
  ev: GameEvent;
  x: number; z: number;
  /** Entity id of the only player who may see it, or null for everyone in range. */
  to: number | null;
}

export interface Zone {
  def: ZoneDef;
  collision: CollisionWorld;
  entities: Map<number, Entity>;
  /** Kind-specific views of `entities`, so systems never filter. */
  players: Map<number, PlayerEntity>;
  enemies: Map<number, EnemyEntity>;
  grid: EntityGrid;
  slots: SpawnSlot[];
  events: ZoneEvent[];
  /** Projectiles in flight and blows being wound up. */
  impacts: Impact[];
  telegraphs: Telegraph[];
  keepOut: { x: number; z: number; r: number };
  rng: Rng;
  nextId(): number;
  tick: number;
  /** Server ms of the tick being simulated: the scheduled time, so ticks are exactly 50 ms apart. */
  now: number;
}

export function createZone(def: ZoneDef, rng: Rng, nextId: () => number, now: number): Zone {
  return {
    def, collision: collisionForZone(def), entities: new Map(), players: new Map(), enemies: new Map(),
    grid: createEntityGrid(), slots: def.spawns.map((spawn) => ({ spawn, entityId: null, respawnAt: 0 })), events: [], impacts: [], telegraphs: [],
    keepOut: { x: def.spawn.x, z: def.spawn.z, r: SPAWN_SAFE_RADIUS },
    rng, nextId, tick: 0, now,
  };
}

export function addEntity(zone: Zone, e: Entity): void {
  zone.entities.set(e.id, e);
  if (e.kind === 'player') zone.players.set(e.id, e); else zone.enemies.set(e.id, e);
  zone.grid.insert(e);
  refreshWire(e, zone.collision);
}

export function removeEntity(zone: Zone, id: number): void {
  const e = zone.entities.get(id);
  if (!e) return;
  zone.entities.delete(id);
  zone.players.delete(id);
  zone.enemies.delete(id);
  zone.grid.remove(e);
  for (const other of zone.entities.values()) if (other.target === id) other.target = null;
}

/** Queue an event for everyone near (x, z), or for a single player when `to` is set. */
export function emitAt(zone: Zone, ev: GameEvent, x: number, z: number, to: number | null = null): void {
  zone.events.push({ ev, x, z, to });
}
