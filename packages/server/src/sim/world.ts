import { mulberry32, resolveCollisions, type ClassId, type ZoneDef, type ZoneId } from '@frontier/shared';
import { createPlayer, type PlayerEntity } from './entities.ts';
import { tickZone } from './tick.ts';
import { addEntity, createZone, removeEntity, type Zone } from './zone.ts';

/** All live zones plus the counters they share. */
export interface World {
  zones: Map<ZoneId, Zone>;
  tick: number;
  now: number;
  /** Zone new characters enter. */
  startZone: Zone;
}

export function createWorld(defs: readonly ZoneDef[], seed: number, now: number): World {
  if (defs.length === 0) throw new Error('a world needs at least one zone');
  let id = 0;
  const nextId = (): number => ++id;
  const zones = new Map<ZoneId, Zone>();
  defs.forEach((def, i) => zones.set(def.id, createZone(def, mulberry32(seed + i * 7919), nextId, now)));
  return { zones, tick: 0, now, startZone: zones.get(defs[0]!.id)! };
}

export function tickWorld(world: World, now: number): void {
  world.tick++;
  world.now = now;
  for (const zone of world.zones.values()) tickZone(zone, now);
}

export function playerCount(world: World): number {
  let n = 0;
  for (const zone of world.zones.values()) n += zone.players.size;
  return n;
}

const GOLDEN_ANGLE = 2.399963;

/** A free-ish spot around the zone spawn: successive arrivals fan out instead of stacking. */
export function spawnPoint(zone: Zone, n: number): { x: number; z: number; yaw: number } {
  const { x, z, yaw } = zone.def.spawn;
  const a = n * GOLDEN_ANGLE, r = n === 0 ? 0 : 0.7 + 0.25 * (n % 4);
  const p = resolveCollisions(zone.collision, x + Math.sin(a) * r, z + Math.cos(a) * r, 0.5);
  return { x: p.x, z: p.z, yaw };
}

export function spawnPlayer(zone: Zone, name: string, classId: ClassId): PlayerEntity {
  const at = spawnPoint(zone, zone.players.size);
  const p = createPlayer(zone.nextId(), name, classId, 1, at.x, at.z, at.yaw, zone.collision);
  addEntity(zone, p);
  return p;
}

export function despawnPlayer(zone: Zone, p: PlayerEntity): void {
  removeEntity(zone, p.id);
}

/** Names double as chat identity, so two players never share one. */
export function uniqueName(world: World, wanted: string): string {
  const base = wanted.normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Wanderer';
  const taken = new Set<string>();
  for (const zone of world.zones.values()) for (const p of zone.players.values()) taken.add(p.name.toLowerCase());
  let name = base;
  for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${base} ${i}`;
  return name;
}
