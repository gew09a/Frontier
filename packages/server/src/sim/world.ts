import { randomUUID } from 'node:crypto';
import { CLASSES, MAX_LEVEL, NODES, applyXp, mulberry32, nodeAt, resolveCollisions, starterGear, xpToNext, type ClassId, type ZoneDef, type ZoneId } from '@frontier/shared';
import type { LoadedCharacter } from '../db/state.ts';
import { recalcStats } from './combat/progression.ts';
import { createPlayer, type PlayerEntity } from './entities.ts';
import { isAiGround } from '../world/events.ts';
import { createLiving, type LivingWorld } from '../world/living.ts';
import { dropCrate } from '../world/questLog.ts';
import { dropStaleQuests } from '../world/siegeQuests.ts';
import { claimRewards } from '../world/siegeRewards.ts';
import { canLeave } from '../world/reach.ts';
import { linkAldermark, settleAldermark } from '../world/aldermark/settle.ts';
import { addStones } from '../world/journeys.ts';
import { settleTowns } from '../world/settlements/run.ts';
import { moveIn, surveyRealm } from '../world/realm/settle.ts';
import { settleVale } from '../world/vale/folk.ts';
import { refreshBuild } from '../world/talents.ts';
import { beginInVale } from '../world/vale/training.ts';
import type { WorldSnapshot, WorldStore } from '../world/types.ts';
import { respawnPoint, spawnPoint } from './spawnPoint.ts';
import { teleportPlayer } from './teleport.ts';
import { tickZone } from './tick.ts';
import { addEntity, createZone, removeEntity, type Departure, type Zone } from './zone.ts';

/** All live zones plus the counters they share. */
export interface World {
  zones: Map<ZoneId, Zone>;
  tick: number;
  now: number;
  /** Zone new characters enter. */
  startZone: Zone;
  /** The frontier's node state, or null when only a sandbox runs. */
  living: LivingWorld | null;
}

export interface WorldOptions {
  /** Defaults to the first of `defs`. */
  start?: ZoneId;
  dayMs?: number;
  store?: WorldStore;
  snapshot?: WorldSnapshot | null;
  /** Settlements of the continent are raided from time to time. Off unless somebody wants it. */
  raids?: boolean;
}

const DAY_MS = 3_600_000;

export function createWorld(defs: readonly ZoneDef[], seed: number, now: number, o: WorldOptions = {}): World {
  if (defs.length === 0) throw new Error('a world needs at least one zone');
  let id = 0;
  const nextId = (): number => ++id;
  const zones = new Map<ZoneId, Zone>();
  defs.forEach((def, i) => zones.set(def.id, createZone(def, mulberry32(seed + i * 7919), nextId, now)));
  const startZone = zones.get(o.start ?? defs[0]!.id);
  if (!startZone) throw new Error(`the start zone ${o.start} is not loaded`);
  const frontier = zones.get('frontier'), sandbox = zones.get('sandbox');
  let living: LivingWorld | null = null;
  if (frontier) {
    frontier.sleeps = true;
    living = createLiving(frontier, { store: o.store, snapshot: o.snapshot, dayMs: o.dayMs ?? DAY_MS, travel: startZone !== sandbox, continent: zones.has('continent'), zones: () => zones.values() });
  }
  const vale = zones.get('briarvale');
  if (vale) settleVale(vale);
  const land = zones.get('continent');
  // The hubs say where their waystones stand before these are put up, and move in afterwards. Settlements come last: they keep clear of all of them.
  if (land) {
    surveyRealm();
    settleAldermark(land);
    moveIn(land);
    settleTowns(land, { store: o.store, snapshot: o.snapshot, living, raids: o.raids ?? false, zones: () => zones.values() });
  }
  // Whoever starts on the training ground stays there: the bare sandbox is exactly that.
  if (startZone !== sandbox) { addStones(zones); linkAldermark(zones); }
  return { zones, tick: 0, now, startZone, living };
}

/** `now` is when the tick was due, `lateMs` how much later it really runs. */
export function tickWorld(world: World, now: number, lateMs = 0): void {
  world.tick++;
  world.now = now;
  let failed: unknown = null;
  // The training ground has nothing to do with trouble at the front.
  for (const zone of world.zones.values()) try { tickZone(zone, now, lateMs); } catch (err) { failed ??= err; }
  for (const zone of world.zones.values()) for (const d of zone.departures.splice(0)) {
    // Killed on the doorstep: the road is not a way out of that.
    if (d.player.state === 'dead') continue;
    if (!isPrepared(world, d)) zone.departures.push(d);
    else if (movePlayer(world, d.player, d.to, d.at) && d.up && d.player.mount !== null) d.player.move.y += d.up;
  }
  if (failed) throw failed;
}

/** Longest anybody is kept waiting at a waystone. Usual: well under half a second. */
const PREPARE_MS = 4000;
/** Where they are going, the trees may still have to be planted: better a moment here than everybody else standing still. */
function isPrepared(world: World, d: Departure): boolean {
  const land = world.zones.get(d.to)?.land;
  if (!land || !d.at) return true;
  d.since ??= world.now;
  return land.warm(d.at.x, d.at.z, 0, 0) === 0 || world.now - d.since > PREPARE_MS;
}

export const zoneOf = (world: World, p: PlayerEntity): Zone => world.zones.get(p.zoneId)!;

/** Take a player to another zone (or another place in this one). Only between ticks: see Zone.departures. */
export function movePlayer(world: World, p: PlayerEntity, to: ZoneId, at: { x: number; z: number; yaw: number } | null = null): boolean {
  const from = zoneOf(world, p), zone = world.zones.get(to);
  // Left the game in the same tick, or there is nowhere to go.
  if (!zone || !from.players.has(p.id)) return false;
  if (zone !== from) {
    dropCrate(p);
    p.target = null;
    p.self.auto = false;
    removeEntity(from, p.id);
    addEntity(zone, p);
  }
  const spot = at ?? spawnPoint(zone, zone.players.size - 1);
  teleportPlayer(zone, p, spot.x, spot.z, spot.yaw);
  return true;
}

export function playerCount(world: World): number {
  let n = 0;
  for (const zone of world.zones.values()) n += zone.players.size;
  return n;
}

export function spawnPlayer(zone: Zone, name: string, classId: ClassId): PlayerEntity {
  const at = spawnPoint(zone, zone.players.size);
  const p = createPlayer(zone.nextId(), name, classId, 1, at.x, at.z, at.yaw, zone.collision);
  p.lastInputAt = zone.now;
  if (zone.vale) { beginInVale(p); dressForTheRoad(p); }
  addEntity(zone, p);
  return p;
}

/** Nobody arrives naked. It is worth nothing, in a fight or at a counter. */
function dressForTheRoad(p: PlayerEntity): void {
  p.inv = { ...p.inv, gear: starterGear(p.classId, randomUUID) };
}

/** How far collisions may push a returning player before the saved spot counts as blocked. */
const MAX_NUDGE = 1.5;

/** The saved position, if someone can still stand there: the map may have changed in the meantime. */
function savedSpot(zone: Zone, at: { x: number; z: number; yaw: number }): { x: number; z: number; yaw: number } | null {
  const free = resolveCollisions(zone.collision, at.x, at.z, 0.5);
  const x = free.x, z = free.z;
  if (Math.hypot(x - at.x, z - at.z) > MAX_NUDGE) return null;
  // Nobody wakes up inside a stronghold that was raised around them, or in a yard without an exit.
  if (isAiGround(zone, x, z)) return null;
  const node = zone.living ? nodeAt(x, z) : null;
  if (node && Math.hypot(x - NODES[node].x, z - NODES[node].z) < NODES[node].radius + 6 && !canLeave(zone.collision, node, x, z, 0.45)) return null;
  return { x, z, yaw: at.yaw };
}

/**
 * Bring a saved character back: same spot if it still exists and is free, otherwise (and after
 * dying) at the spawn. Effects, cooldowns and targets are not saved and start fresh.
 */
export function spawnCharacter(world: World, c: LoadedCharacter): { zone: Zone; player: PlayerEntity } {
  const { state } = c;
  const home = world.zones.get(state.zone as ZoneId);
  const zone = home ?? world.startZone;
  let at = home && state.at ? respawnPoint(zone, state.at.x, state.at.z, zone.players.size, state.ways) : spawnPoint(zone, zone.players.size);
  if (home && state.at && state.hp !== 0) at = savedSpot(zone, state.at) ?? at;
  // Settles experience earned under an older, steeper curve.
  const { level, xp } = applyXp(Math.min(state.level, MAX_LEVEL), state.xp, 0);
  const p = createPlayer(zone.nextId(), c.name, c.classId, level, at.x, at.z, at.yaw, zone.collision);
  p.characterId = c.id;
  p.lastInputAt = zone.now;
  p.self.xp = xp;
  p.self.xpNext = xpToNext(level);
  p.inv = state.inv;
  p.bank = state.bank;
  p.quests = state.quests;
  p.tales = state.tales;
  p.seen = state.seen;
  p.skills = state.skills;
  p.ways = state.ways;
  // Checked with the rules of today when it was read (see db/talents.ts).
  p.talents = state.talents;
  if (state.bar) { p.self.bar = state.bar; p.barSaved = true; }
  // The very first time, for those who begin in Briarvale.
  if (zone.vale && state.at === null && state.skills === null) { beginInVale(p); dressForTheRoad(p); } else refreshBuild(p);
  p.hound = p.build.known.call_hound !== undefined;
  if (world.living) dropStaleQuests(world.living, p);
  recalcStats(p);
  p.hp = state.hp ? Math.min(state.hp, p.stats.maxHp) : p.stats.maxHp;
  p.self.res = Math.min(state.resource ?? CLASSES[c.classId].resource.start, p.self.mres);
  addEntity(zone, p);
  claimRewards(zone, p, c.rewards ?? []);
  if (c.forgot) p.outbox.push({ t: 'notice', text: 'The world has changed, and with it your talents. All your points are back: press N.', kind: 'info' });
  return { zone, player: p };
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
