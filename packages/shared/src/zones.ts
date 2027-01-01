import { WALL, createCollisionWorld, type Bounds, type Collider, type CollisionWorld, type MutableCollisionWorld } from './world.ts';
import type { EnemyId } from './data/enemies.ts';
import type { Doing } from './data/pastimes.ts';
import { wallIn } from './continent/walls.ts';
import { WORLD } from './which.ts';
import { CONTINENT_BOUNDS, CONTINENT_CLIMB, contHeight, createLandCollision, siteById, waterAt } from './continent/index.ts';
import { NODES } from './data/nodes.ts';
import { FRONTIER_BOUNDS, frontierHeight } from './frontier/terrain.ts';
import { valeColliders } from './vale/layout.ts';
import { VALE_SPAWN } from './vale/people.ts';
import { VALE_BOUNDS } from './vale/terrain.ts';
import { VALE_CLIMB, VALE_UNDER, valeHeight, valeWall, valeWater } from './vale/relief.ts';
import { VALE_STRAW } from './vale/straw.ts';
import { valeSpawns } from './vale/wild.ts';
import { joinUnderland, type Underland } from './caves/index.ts';
import { underlandOf } from './caves/list.ts';
import { FIELD, PIT } from './proving/grounds.ts';
import { DUNGEONS, DUNGEON_IDS, dungeonZone, type DungeonId } from './dungeons/index.ts';

export type ZoneId = 'sandbox' | 'frontier' | 'briarvale' | 'continent' | ProvingZoneId | DungeonId;
/** The Proving Ground's (proving/grounds.ts): a server of its own has these and nothing else. */
export type ProvingZoneId = 'proving_pit' | 'proving_field';

export interface EnemySpawn {
  enemy: EnemyId;
  x: number; z: number;
  /** Wander radius around the spawn point. */
  roam: number;
  level?: number;
  respawnMs?: number;
  /** Starts nothing: it fights when it is attacked, and alone. */
  mild?: boolean;
  /** Notices nothing further off than this, whatever it is: busy, and close to a road. */
  ear?: number;
  /** Briarvale: only about while it is dark (server world/vale/night.ts). */
  night?: true;
  /** Back and forth along this, instead of round the spawn point. */
  route?: readonly { x: number; z: number }[];
  /** He starts here and runs to his spot: somebody new in a place of the second world that is being stormed. */
  comes?: { readonly x: number; readonly z: number };
  /** A rare one: each time at one of these. */
  haunts?: readonly { x: number; z: number }[];
  /** What this one does here most of the time, turned towards this point: guards a gate, warms his hands at an idol. */
  habit?: { doing: Doing; x: number; z: number };
  /** What it has on, where that is not the same for all of its kind: goes over the wire as `EntityFull.gear`. */
  worn?: Readonly<Record<string, string>>;
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  bounds: Bounds;
  colliders: Collider[];
  /** Safe spot for spawning and respawning. */
  spawn: { x: number; z: number; yaw: number };
  spawns: EnemySpawn[];
  height(x: number, z: number): number;
  /** Its packs stand as close together as somebody meant them to be pulled: they notice what comes near, whatever its level. */
  closePacks?: true;
  /** Rise over run a player can walk up. Left out: every slope there is. */
  climb?: number;
  /** Rise over run from which on ground is a wall (see CollisionWorld). */
  cliff?: number; cliffAt?: CollisionWorld['cliffAt'];
  /** Indoors: floors further apart than this are different storeys. Nobody sees, hits or notices anybody across. */
  storey?: number;
  /** Lakes and rivers one swims in, and what lies under their jetties (see CollisionWorld). */
  water?: CollisionWorld['water']; under?: CollisionWorld['under'];
  /** See CollisionWorld. */
  floors?: CollisionWorld['floors']; deep?: Bounds;
  /** The caves under it. */
  underland?(): Underland | null;
  /** Zones too big to list make their own world, cell by cell. `colliders` is empty there. */
  makeCollision?(): MutableCollisionWorld;
}

/** Soft rolling ground, flattened near the spawn so the first steps feel clean. */
function sandboxHeight(x: number, z: number): number {
  const n = Math.sin(x * 0.33 + 1.3) * Math.cos(z * 0.27 - 0.4) * 0.28 + Math.sin((x + z) * 0.19) * 0.22;
  const fromSpawn = Math.min(1, Math.max(0, (Math.hypot(x, z - 13) - 2) / 6));
  return n * fromSpawn;
}

const HALF = 16;

/** The ~1,000 m² combat field. +z is the safe south edge; the Champion holds the north. */
export const SANDBOX: ZoneDef = {
  id: 'sandbox',
  name: 'Proving Field',
  closePacks: true,
  bounds: { minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF },
  colliders: [
    { k: 'circle', x: -6.5, z: 3.5, r: 1.15, h: 2.6, tag: 'boulder' },
    { k: 'circle', x: 7.2, z: 1.0, r: 0.95, h: 2.2, tag: 'boulder' },
    { k: 'circle', x: -11.5, z: -4.5, r: 1.3, h: 3.0, tag: 'boulder' },
    { k: 'circle', x: 3.4, z: -5.6, r: 0.8, h: 3.4, tag: 'pillar' },
    { k: 'circle', x: -3.4, z: -5.6, r: 0.8, h: 3.4, tag: 'pillar' },
    { k: 'circle', x: 12.6, z: 8.4, r: 0.55, h: 5, tag: 'tree' },
    { k: 'circle', x: -13, z: 9.2, r: 0.55, h: 5, tag: 'tree' },
    { k: 'circle', x: 13.4, z: -9.6, r: 0.5, h: 4, tag: 'deadtree' },
    { k: 'box', x: 10.6, z: -3.4, hx: 1.6, hz: 0.35, yaw: 0.5, h: 1.1, tag: 'fence' },
    { k: 'box', x: -9.4, z: 11.2, hx: 1.8, hz: 0.35, yaw: -0.35, h: 1.1, tag: 'fence' },
  ],
  spawn: { x: 0, z: 13.2, yaw: Math.PI },
  spawns: [
    { enemy: 'skirmisher', x: -5.5, z: -0.5, roam: 2.6 },
    { enemy: 'skirmisher', x: 5.2, z: 4.0, roam: 2.6 },
    { enemy: 'skirmisher', x: -11.5, z: 0.5, roam: 2.2 },
    { enemy: 'cultist', x: 11.2, z: 1.6, roam: 1.8 },
    { enemy: 'cultist', x: -9.5, z: -9.5, roam: 1.8 },
    { enemy: 'brute', x: 9.5, z: -8.0, roam: 2.2 },
    { enemy: 'champion', x: 0, z: -12, roam: 0.8 },
  ],
  height: sandboxHeight,
};

/**
 * The contiguous 9-node world. Colliders and spawns depend on live node state, so they are not
 * listed here: build them with frontierColliders(states) and frontierSpawns(states).
 */
export const FRONTIER: ZoneDef = {
  id: 'frontier',
  name: 'The Frontier',
  bounds: FRONTIER_BOUNDS,
  colliders: [],
  spawn: { x: NODES.dawnhold.x, z: NODES.dawnhold.z + 4.5, yaw: Math.PI },
  spawns: [],
  height: frontierHeight,
};

const valeBelow = (): Underland | null => underlandOf('briarvale', valeHeight), landBelow = (): Underland | null => underlandOf('continent', contHeight);

/** Where characters begin. Trees, camps and walls are worked out when somebody first asks: it takes a moment. */
export const BRIARVALE: ZoneDef = {
  id: 'briarvale',
  name: 'Briarvale',
  bounds: VALE_BOUNDS,
  get colliders() { return valeColliders(); },
  spawn: VALE_SPAWN,
  get spawns() { return [...valeSpawns(), ...VALE_STRAW]; },
  height: (x, z) => valeBelow()?.height(x, z) ?? valeHeight(x, z),
  underland: valeBelow,
  climb: VALE_CLIMB,
  cliff: WALL,
  cliffAt: valeWall,
  water: valeWater,
  under: VALE_UNDER,
};

/** The Aldermark. Far too big to list: what stands and lives there is worked out per cell when somebody comes near. */
export const CONTINENT: ZoneDef = {
  id: 'continent',
  name: WORLD.land,
  bounds: CONTINENT_BOUNDS,
  colliders: [],
  get spawn() { if (WORLD.at) return WORLD.at; const s = WORLD.start.map(siteById).find((q) => q)!; return { x: s.x, z: s.z, yaw: s.yaw }; },
  spawns: [],
  height: (x, z) => landBelow()?.height(x, z) ?? contHeight(x, z),
  underland: landBelow,
  climb: CONTINENT_CLIMB,
  cliff: WALL,
  water: waterAt,
  under: { height: contHeight, water: waterAt },
  makeCollision: () => createLandCollision({ bounds: CONTINENT_BOUNDS, height: contHeight, water: waterAt, climb: CONTINENT_CLIMB, cliff: WALL, cliffAt: wallIn }),
};

export const ZONES: Readonly<Record<ZoneId, ZoneDef>> = { sandbox: SANDBOX, frontier: FRONTIER, briarvale: BRIARVALE, continent: CONTINENT, proving_pit: PIT, proving_field: FIELD, ...Object.fromEntries(DUNGEON_IDS.map((id) => [id, dungeonZone(DUNGEONS[id])])) as Record<DungeonId, ZoneDef> };

export function collisionForZone(zone: ZoneDef, extra: readonly Collider[] = []): MutableCollisionWorld {
  const below = zone.underland?.() ?? null, joined = (w: MutableCollisionWorld): MutableCollisionWorld => (below ? joinUnderland(w, below) : w);
  if (zone.makeCollision) { const w = zone.makeCollision(); if (extra.length > 0) w.swap([], extra); return joined(w); }
  return joined(createCollisionWorld(zone.bounds, extra.length ? [...zone.colliders, ...extra] : zone.colliders, zone.id === 'briarvale' ? valeHeight : zone.height, zone.climb, zone.storey, { ...(zone.water ? { water: zone.water } : {}), ...(zone.under ? { under: zone.under } : {}), ...(zone.cliff !== undefined ? { cliff: zone.cliff } : {}), ...(zone.cliffAt ? { cliffAt: zone.cliffAt } : {}), ...(zone.floors ? { floors: zone.floors } : {}), ...(zone.deep ? { deep: zone.deep } : {}) }));
}
