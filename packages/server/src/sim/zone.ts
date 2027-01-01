import type { Proving } from '../world/proving/mode.ts';
import { type AuraDef, collisionForZone, hasWings, isUnder, onSheet, sheetOf, trueX, type CollisionWorld, type Underland, type LandCollision, type EnemySpawn, type GameEvent, type MutableCollisionWorld, type NodeSpawn, type Rng, type ZoneDef, type ZoneId } from '@frontier/shared';
import type { Fault } from './faults.ts';
import { createEntityGrid, type EntityGrid } from './grid.ts';
import type { Field, Impact, Telegraph } from './combat/model.ts';
import { bornWith } from '../world/affixes.ts';
import type { DungeonLife } from '../world/instances/life.ts';
import type { LivingWorld } from '../world/living.ts';
import type { Towns } from '../world/settlements/types.ts';
import type { War } from '../world/war/types.ts';
import type { FindLife } from '../world/finds/fights.ts';
import type { RealmLife } from '../world/realm/scenes.ts';
import type { ValeLife } from '../world/vale/folk.ts';
import { refreshWire, type EnemyEntity, type Entity, type Journey, type NpcEntity, type PlayerEntity } from './entities.ts';
import type { RegionLife } from './regions.ts';
import type { SafeCircle } from './safe.ts';

/** Enemies never step inside this radius around the player spawn, whatever they are doing. */
export const SPAWN_SAFE_RADIUS = 4;

/** One line of the spawn list: at most one living enemy at a time. */
export interface SpawnSlot {
  /** In the frontier it also says which node and which part of its forces it belongs to. */
  spawn: EnemySpawn & Partial<Pick<NodeSpawn, 'node' | 'role' | 'camp'>>;
  entityId: number | null;
  /** When entityId is null: server time to fill the slot. */
  respawnAt: number;
  /** The node changed and this spawn no longer exists: whoever is left of it goes away for good. */
  retired: boolean;
}

export const createSlot = (spawn: SpawnSlot['spawn'], respawnAt = 0): SpawnSlot => ({ spawn, entityId: null, respawnAt, retired: false });

/** A player on the way to another zone. Carried out between ticks, never in the middle of one. */
export interface Departure {
  player: PlayerEntity; to: ZoneId; at: { x: number; z: number; yaw: number } | null;
  /** Metres above the ground, for whoever arrives on wings. */
  up?: number;
  /** When they set out, if their destination was not ready for them. */
  since?: number;
}

/** One journey at a time: whoever asks for another place goes there instead, whoever asks twice does not wait twice. */
export function setOut(zone: Zone, d: Departure): void {
  const i = zone.departures.findIndex((o) => o.player === d.player), old = zone.departures[i];
  if (!old) zone.departures.push(d);
  else if (old.to !== d.to || old.at?.x !== d.at?.x || old.at?.z !== d.at?.z) zone.departures[i] = d;
}

/** An event waiting to be delivered with this tick's snapshots. */
export interface ZoneEvent {
  ev: GameEvent;
  x: number; z: number;
  /** Entity id of the only player who may see it, or null for everyone in range. */
  to: number | null;
  /** Entity ids of those in range who must not have it: they have blocked whoever says it. */
  not?: ReadonlySet<number>;
  /** `ev` as JSON, once the first listener has asked. */
  text: string | null;
}

export interface Zone {
  /** Its id, or `id#n` for a private copy (see world/instances/copies.ts). */
  key: string;
  def: ZoneDef;
  collision: MutableCollisionWorld;
  /** The same ground as enemies walk it: they scramble over every step, and a wall is one for them as for everybody. Whoever cannot be reached from there is not fought long (ai/senses.ts). */
  scramble: CollisionWorld;
  /** And as those go over it who have wings. */
  wings: CollisionWorld;
  entities: Map<number, Entity>;
  /** Kind-specific views of `entities`, so systems never filter. */
  players: Map<number, PlayerEntity>;
  enemies: Map<number, EnemyEntity>;
  npcs: Map<number, NpcEntity>;
  /**
   * The enemies, and everybody, whom a tick has to look at. In most zones that is simply all of them. In a
   * land that lives by cells, where most of what is alive has nobody near, it is those who are awake:
   * `rouse` puts somebody in, systems/sleep.ts takes them out again.
   */
  awake: Map<number, EnemyEntity>;
  lively: Map<number, Entity>;
  grid: EntityGrid;
  /** `entities` as a plain list, for those who look at everyone. Null after someone came or went. */
  roster: Entity[] | null;
  /** The step in which somebody last came into it. */
  cameAt: number;
  slots: SpawnSlot[];
  events: ZoneEvent[];
  /** Projectiles in flight and blows being wound up. */
  impacts: Impact[];
  telegraphs: Telegraph[];
  /** What players have left on the ground. */
  fields: Field[];
  /** Entity ids of the hounds (see combat/companions.ts). */
  companions: Set<number>;
  safe: SafeCircle[];
  /** Node state and everything built on it. Null in the sandbox. */
  living: LivingWorld | null;
  /** People and things of Briarvale. Null everywhere else. */
  vale: ValeLife | null;
  /** Doors, water, bosses and scripts of a dungeon. Null everywhere else. */
  dungeon: DungeonLife | null;
  /** What lies between the places of the continent, and who has been called up there (world/finds/). Null everywhere else. */
  finds: FindLife | null;
  /** What is going on in the regions of the continent: who is away from home, and which places are being held. */
  realm: RealmLife | null;
  /** What lives where, cell by cell, in a land too big to be alive all at once (see sim/regions.ts). Null everywhere else. */
  life: RegionLife | null;
  /** Settlements that people make grow. Null everywhere but on the continent. */
  towns: Towns | null;
  /** The Host's holds and whoever is on the road between them. Null everywhere but on the continent. */
  war: War | null;
  /** The second world's (world/frontline/settle.ts). Null everywhere else. */
  front: { /** Who has been told how things stand. */ here: Set<number> } | null;
  /** Players fight each other here (world/proving/). Null everywhere else: nobody ever hurts another player there. */
  duel: Duel | null;
  /** The match that is played in here (world/proving/). Every copy of the ground has its own, and everywhere else there is none. */
  proving: Proving | null;
  /** What lies under it: the caves (shared/caves). Null where there are none. */
  underland: Underland | null;
  /** `collision` of such a land, which forgets what nobody is near. Null everywhere else. */
  land: LandCollision | null;
  /** Where the coach of Carter Bram goes. Null: nowhere today. */
  coach: Journey | null;
  /** Dev servers: the same coach goes to dungeons, too (see world/instances/entrances.ts). */
  delves: boolean;
  /** Too big to simulate where nobody is (see systems/sleep.ts). */
  sleeps: boolean;
  departures: Departure[];
  /** What went wrong this tick, and the players who must leave because of it (see faults.ts). The gateway empties both. */
  faults: Fault[];
  broken: Set<number>;
  rng: Rng;
  nextId(): number;
  tick: number;
  /** Server ms of the tick being simulated: the scheduled time, so ticks are exactly 50 ms apart. */
  now: number;
  /** How long after its scheduled time this tick runs. 0 on a stepped clock. */
  lateMs: number;
}

/** What a zone has to know in which players fight each other. */
export interface Duel {
  /** Are these two players, by id, on different sides of a fight that is going on? */
  rivals(a: number, b: number): boolean;
  /** A fight is going on, and this one only watches: he has no hand in it. */
  watches(id: number): boolean;
  /** What a blow of this player (or of what he leads) is worth against that one: a factor. */
  worth(by: number, foe: number): number;
  /** What healing is worth while people fight each other: a factor. */
  readonly healing: number;
  /** How long this one really lasts on a player if a rival has put it on him, ms. 0: not at all. Called once for each that lands. */
  lasts(p: PlayerEntity, def: AuraDef, now: number): number;
}

/** Stays awake at least this long after something has happened to it, ms. */
const ROUSED_MS = 1000;
/** Entities are thin on the ground in a big land, and looked up in wide circles. */
const LAND_GRID = 36;

const withoutWalls = (c: CollisionWorld): CollisionWorld => { const { climb: _, cliff: __, cliffAt: ___, ...rest } = c; return rest; };

export function createZone(def: ZoneDef, rng: Rng, nextId: () => number, now: number, key: string = def.id): Zone {
  const collision = collisionForZone(def), entities = new Map<number, Entity>(), enemies = new Map<number, EnemyEntity>(), big = def.makeCollision !== undefined;
  return {
    // Indoors nobody scrambles anywhere: enemies take the stairs like everybody else.
    key, def, collision, scramble: def.storey !== undefined || def.floors ? collision : { ...collision, climb: Infinity }, wings: withoutWalls(collision), entities, players: new Map(), enemies, npcs: new Map(), awake: big ? new Map() : enemies, lively: big ? new Map() : entities,
    grid: createEntityGrid(def.makeCollision ? LAND_GRID : undefined), roster: null, cameAt: 0, slots: def.spawns.map((spawn) => createSlot(spawn)), events: [], impacts: [], telegraphs: [], fields: [], companions: new Set(),
    safe: [{ node: null, x: def.spawn.x, z: def.spawn.z, r: SPAWN_SAFE_RADIUS, town: false }], living: null, vale: null, dungeon: null, realm: null, finds: null, life: null, towns: null, war: null, front: null, duel: null, proving: null, land: def.makeCollision ? collision as LandCollision : null, underland: def.underland?.() ?? null, coach: null, delves: false, sleeps: false, departures: [], faults: [], broken: new Set(),
    rng, nextId, tick: 0, now, lateMs: 0,
  };
}

/** Outside they scramble over steps; the walls of a cave stop everybody. */
export const walks = (zone: Zone, x: number): CollisionWorld => (isUnder(x) ? zone.collision : zone.scramble);

/** Indoors the ways are found for a slim body (shared/dungeons/nav.ts), and whoever is wider would hang at the first pillar. So they brush against things. */
const DOORWAY_R = 0.5, /** And between the trunks of the second world, where something the size of a house goes round its country. */ TRUNKS_R = 0.8;
/** The ground as this one goes over it: with wings over everything, and in a cave everybody by its passages. */
export const terrain = (zone: Zone, e: EnemyEntity): CollisionWorld => (zone.dungeon !== null || isUnder(e.move.x) ? zone.collision : zone.def.storey === undefined && hasWings(e.def) ? zone.wings : zone.scramble);
export const girth = (zone: Zone, e: Entity): number => (zone.dungeon && e.radius > DOORWAY_R ? DOORWAY_R : zone.front && e.radius > TRUNKS_R ? TRUNKS_R : e.radius);

const over: Entity[] = [];
/** Everybody within `r` on the map, on whichever floor of a dungeon he is. Whoever asks for a distance next asks `distance`: that one knows of heights. */
export function around(zone: Zone, x: number, z: number, r: number, out: Entity[]): Entity[] {
  zone.grid.query(x, z, r, out);
  const sheets = zone.collision.floors?.sheets;
  if (sheets && sheets.length > 1) { const mine = sheetOf(x), there = trueX(x); for (const s of sheets) if (s !== mine) for (const e of zone.grid.query(onSheet(there, s), z, r, over)) out.push(e); }
  return out;
}

export function addEntity(zone: Zone, e: Entity): void {
  zone.roster = null; zone.cameAt = zone.tick;
  zone.entities.set(e.id, e);
  if (e.kind === 'player') { zone.players.set(e.id, e); e.zoneId = zone.def.id; e.zoneKey = zone.key; }
  else if (e.kind === 'enemy') { zone.enemies.set(e.id, e); bornWith(zone, e); }
  else zone.npcs.set(e.id, e);
  zone.grid.insert(e);
  rouse(zone, e);
  refreshWire(e, zone.collision, zone.tick);
}

/** Something is happening to somebody nobody may have been near a moment ago: from now on the tick looks at them. */
export function rouse(zone: Zone, e: Entity): void {
  zone.lively.set(e.id, e);
  // Long enough for somebody to come round and see that they are being looked at.
  if (zone.life && e.kind !== 'player') e.awakeUntil = Math.max(e.awakeUntil, zone.now + ROUSED_MS);
  if (e.kind === 'enemy') zone.awake.set(e.id, e);
}

export function removeEntity(zone: Zone, id: number): void {
  const e = zone.entities.get(id);
  if (!e) return;
  zone.roster = null;
  zone.entities.delete(id);
  zone.players.delete(id);
  zone.enemies.delete(id);
  zone.npcs.delete(id);
  zone.awake.delete(id);
  zone.lively.delete(id);
  zone.grid.remove(e);
  // Enemies look only at players: whatever else goes, they need not be asked, and most of the zone is enemies.
  if (e.kind === 'player') { for (const other of zone.entities.values()) if (other.target === id) other.target = null; return; }
  for (const other of zone.players.values()) if (other.target === id) other.target = null;
  for (const other of zone.npcs.values()) if (other.target === id) other.target = null;
}

/** Queue an event for everyone near (x, z), or for a single player when `to` is set. */
export function emitAt(zone: Zone, ev: GameEvent, x: number, z: number, to: number | null = null, not?: ReadonlySet<number>): void {
  // Of somebody whom nobody is to see nobody hears either.
  if (to === null) { const who = 'src' in ev ? ev.src : 'id' in ev ? ev.id : null; if (typeof who === 'number' && zone.players.get(who)?.own?.unseen) to = who; }
  zone.events.push({ ev, x, z, to, text: null, ...(not ? { not } : {}) });
}
