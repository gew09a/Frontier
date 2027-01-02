import { randomUUID } from 'node:crypto';
import { AT_HOME, CLASSES, MAX_LEVEL, NODES, applyXp, isOverHead, isUnder, layTownsAt, mulberry32, nodeAt, resolveCollisions, starterGear, townsToLay, trueX, xpToNext, type ClassId, type ZoneDef, type ZoneId } from '@frontier/shared';
import { everyTrade } from '../world/frontline/gear/hand.ts';
import { wearOnLeaving } from '../world/frontline/gear/wear.ts';
import type { LoadedCharacter } from '../db/state.ts';
import { guardArrival } from './combat/arrival.ts';
import { recalcStats } from './combat/progression.ts';
import { createPlayer, type PlayerEntity } from './entities.ts';
import { isAiGround } from '../world/events.ts';
import { createLiving, type LivingWorld } from '../world/living.ts';
import { dropCrate } from '../world/questLog.ts';
import { settleCrafts } from '../world/crafts/settle.ts';
import { settleFinds } from '../world/finds/settle.ts';
import { dropStaleQuests } from '../world/siegeQuests.ts';
import { claimRewards } from '../world/siegeRewards.ts';
import { canLeave } from '../world/reach.ts';
import { linkAldermark, settleAldermark } from '../world/aldermark/settle.ts';
import { addStones } from '../world/journeys.ts';
import { copyOf, createCopies, doorstep, doorTo, isDungeon, isFrozen, placeInCopy, rememberPlace, tendCopies, wayOut, type Copies } from '../world/instances/copies.ts';
import { addEntrances } from '../world/instances/entrances.ts';
import { createParties, leaveWorldParty, rejoinParty, tendParties, whoIs, type Parties } from '../world/party/parties.ts';
import { settleTowns } from '../world/settlements/run.ts';
import { townAt } from '../world/settlements/towns.ts';
import { settleWar } from '../world/war/run.ts';
import { settleFront } from '../world/frontline/settle.ts';
import { beginOnTheShore } from '../world/frontline/begin.ts';
import { openCaves } from '../world/caves.ts';
import { moveIn, surveyRealm } from '../world/realm/settle.ts';
import { settleVale } from '../world/vale/folk.ts';
import type { Rooms } from '../world/proving/rooms.ts';
import { refreshBuild } from '../world/talents.ts';
import { beginInVale } from '../world/vale/training.ts';
import type { WorldSnapshot, WorldStore } from '../world/types.ts';
import { isRugged, sureGround } from './footing.ts';
import { bringUnder } from '../world/frontline/near.ts';
import { respawnPoint, spawnPoint } from './spawnPoint.ts';
import { teleportPlayer } from './teleport.ts';
import { tickZone } from './tick.ts';
import { addEntity, createZone, removeEntity, type Departure, type Zone } from './zone.ts';

/** All live zones plus the counters they share. */
export interface World {
  /** By key: the id, or `id#n` for private copies. */
  zones: Map<string, Zone>;
  copies: Copies;
  parties: Parties;
  seed: number;
  tick: number;
  now: number;
  /** Zone new characters enter. */
  startZone: Zone;
  /** The frontier's node state, or null when only a sandbox runs. */
  living: LivingWorld | null;
  /** On the Proving Ground somebody has changed his class, and with it he is somebody new: whoever holds the line to him has to know. */
  onBecame?: (old: PlayerEntity, now: PlayerEntity) => void;
  /** Of the Proving Ground (world/proving/rooms.ts), and nowhere else. */
  rooms?: Rooms;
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
/** A town this near to somebody is the next to be laid out. */
const SOON_M = 400;

export function createWorld(defs: readonly ZoneDef[], seed: number, now: number, o: WorldOptions = {}): World {
  if (defs.length === 0) throw new Error('a world needs at least one zone');
  let id = 0;
  const nextId = (): number => ++id;
  const zones = new Map<string, Zone>();
  defs.forEach((def, i) => zones.set(def.id, createZone(def, mulberry32(seed + i * 7919), nextId, now)));
  const startZone = zones.get(o.start ?? defs[0]!.id), copies = createCopies();
  if (!startZone) throw new Error(`the start zone ${o.start} is not loaded`);
  const frontier = zones.get('frontier'), sandbox = zones.get('sandbox');
  let living: LivingWorld | null = null;
  if (frontier) {
    frontier.sleeps = true;
    living = createLiving(frontier, { store: o.store, snapshot: o.snapshot, dayMs: o.dayMs ?? DAY_MS, travel: startZone !== sandbox, continent: zones.has('continent'), zones: () => zones.values() });
  }
  const vale = zones.get('briarvale');
  if (vale) { settleVale(vale); settleCrafts(vale); }
  const land = zones.get('continent');
  // The hubs say where their waystones stand before these are put up, and move in afterwards. Settlements come last: they keep clear of all of them.
  if (land && !AT_HOME) settleFront(land, { store: o.store, snapshot: o.snapshot, copies });
  else if (land) {
    surveyRealm();
    // Every town is laid out once. Better now, while nobody is there, than in the tick in which somebody comes over the hill.
    // A few milliseconds at a time: those who are there already have ticks to be kept.
    const lay = townsToLay(), turn = (): void => {
      const stop = performance.now() + 5, late = (): boolean => performance.now() >= stop;
      // Those first that somebody could walk into.
      for (const p of land.players.values()) if (!layTownsAt(p.move.x, p.move.z, SOON_M, late)) break;
      while (!late()) if (lay.next().done) return;
      setTimeout(turn, 25).unref();
    };
    setTimeout(turn, 40).unref();
    settleAldermark(land);
    moveIn(land);
    openCaves(land);
    settleFinds(land);
    settleCrafts(land);
    settleTowns(land, { store: o.store, snapshot: o.snapshot, living, raids: o.raids ?? false, zones: () => zones.values() });
    settleWar(land, { store: o.store, snapshot: o.snapshot, living, zones: () => zones.values() });
    // Whose country is where: asked for the first time by somebody's first deed, and that tick would be a long one.
    if (land.towns) townAt(land.towns, land.def.spawn.x, land.def.spawn.z);
  }
  // Whoever starts on the training ground stays there: the bare sandbox is exactly that.
  if (AT_HOME && startZone !== sandbox) { addStones(zones); linkAldermark(zones); }
  if (AT_HOME) addEntrances(zones);
  return { zones, copies, parties: createParties(), seed, tick: 0, now, startZone, living };
}

/** `now` is when the tick was due, `lateMs` how much later it really runs. */
export function tickWorld(world: World, now: number, lateMs = 0): void {
  world.tick++;
  world.now = now;
  let failed: unknown = null;
  // The training ground has nothing to do with trouble at the front.
  for (const zone of world.zones.values()) {
    if (isFrozen(world, zone)) { zone.tick++; zone.now = now; continue; }
    try { tickZone(zone, now, lateMs); } catch (err) { failed ??= err; }
  }
  const stop = performance.now() + LAY_MS;
  for (const zone of [...world.zones.values()]) for (const d of zone.departures.splice(0)) {
    // Killed on the doorstep: the road is not a way out of that.
    if (d.player.state === 'dead') continue;
    if (!isPrepared(world, d, stop)) zone.departures.push(d);
    else if (movePlayer(world, d.player, d.to, d.at) && d.up && d.player.mount !== null) d.player.move.y += d.up;
  }
  for (const p of tendCopies(world)) leaveCopy(world, p);
  for (const zone of [...world.zones.values()]) zone.proving?.after();
  world.rooms?.tend();
  tendParties(world);
  if (failed) throw failed;
}

/** Longest anybody is kept waiting at a waystone. Usual: well under half a second. */
const PREPARE_MS = 4000;
/** A little longer for a whole town: laid out in one go it would cost everybody else a third of a second. */
const TOWN_MS = 8000;
/** What can be seen from where one arrives, and how much of a tick goes into laying out the town that is there. */
const ARRIVAL_M = 160, LAY_MS = 20;
/** Where they are going, the trees may still have to be planted: better a moment here than everybody else standing still. */
function isPrepared(world: World, d: Departure, stop: number): boolean {
  // Out of a dungeon is wherever they came in from.
  const { to, at } = zoneOf(world, d.player)?.dungeon && isDungeon(d.to) ? wayOut(world, d.player) : d, land = world.zones.get(to)?.land;
  if (!land || !at) return true;
  d.since ??= world.now;
  const waited = world.now - d.since, trees = land.warm(at.x, at.z, 0, 0) === 0 || waited > PREPARE_MS;
  return (layTownsAt(at.x, at.z, ARRIVAL_M, () => performance.now() >= stop) || waited > TOWN_MS) && trees;
}

/** Longest anybody waits for that at the door, before he has come in: by then it is laid out in one go. */
const AT_DOOR_MS = 3000;
const atDoor = new WeakMap<World, Promise<void>>();
/**
 * Somebody will come in there in a moment. After an update no town has been laid out yet and everybody is back at once: without
 * this each of them would make all the others stand still for as long as his takes. One after the other, or ten who come together
 * would take ten pieces out of the same tick.
 */
export function makeReady(world: World, zone: string, at: { x: number; z: number } | null, most = AT_DOOR_MS): Promise<void> {
  const until = performance.now() + most;
  if (!at || !world.zones.get(zone as ZoneId)?.land) return Promise.resolve();
  const mine = (atDoor.get(world) ?? Promise.resolve()).then(async () => {
    for (;;) {
      const now = performance.now(), stop = now + LAY_MS;
      if (now >= until || layTownsAt(trueX(at.x), at.z, ARRIVAL_M, () => performance.now() >= stop)) return;
      await new Promise((r) => { setTimeout(r, LAY_MS); });
    }
    // Whatever is wrong with one town keeps nobody out, neither him nor those who come after him.
  }).catch(() => undefined);
  atDoor.set(world, mine);
  return mine;
}

export const zoneOf = (world: World, p: PlayerEntity): Zone => world.zones.get(p.zoneKey)!;

/** Take a player to another zone (or another place in this one). Only between ticks: see Zone.departures. */
export function movePlayer(world: World, p: PlayerEntity, to: ZoneId, at: { x: number; z: number; yaw: number } | null = null): boolean {
  const from = zoneOf(world, p);
  // Out of a dungeon is wherever they came in from; into one is a copy of their own.
  if (from.dungeon && to === from.def.id) return leaveCopy(world, p);
  const door = isDungeon(to) && from.players.has(p.id) ? doorTo(world, p, to) : null, zone = door?.zone ?? world.zones.get(to);
  if (door) at = door.at;
  // Left the game in the same tick, or there is nowhere to go.
  if (!zone || !from.players.has(p.id)) return false;
  arrive(from, zone, p, at);
  return true;
}

/** Into this very zone, also into a copy of a dungeon that is not his, and to stay there. For the one who runs the game (dev/desk.ts). Only between ticks. */
export function putInto(world: World, p: PlayerEntity, zone: Zone, at: { x: number; z: number; yaw: number }): void {
  const from = zoneOf(world, p);
  if (!from.players.has(p.id)) return;
  if (zone.dungeon && isDungeon(zone.def.id)) { p.outside ??= doorstep(world, zone.def.id, p); copyOf(world, zone)?.strangers.set(whoIs(p), Infinity); }
  arrive(from, zone, p, at);
}

function arrive(from: Zone, zone: Zone, p: PlayerEntity, at: { x: number; z: number; yaw: number } | null): void {
  if (zone !== from) {
    dropCrate(p);
    p.target = null;
    p.self.auto = false;
    removeEntity(from, p.id);
    addEntity(zone, p);
  }
  const spot = at ?? spawnPoint(zone, zone.players.size - 1);
  if (!zone.dungeon) p.outside = null;
  teleportPlayer(zone, p, spot.x, spot.z, spot.yaw);
  zone.dungeon?.entered(p);
  if (from.dungeon && zone !== from) from.dungeon.left(p);
}

/** Back to the doorstep. */
export function leaveCopy(world: World, p: PlayerEntity): boolean {
  const { to, at } = wayOut(world, p);
  return movePlayer(world, p, to, at);
}

/** Before he is written down for the last time: what is counted beside him and not yet on him (second world: how long he has fought in his gear). */
export function lastWords(world: World, p: PlayerEntity): void { if (!AT_HOME) wearOnLeaving(zoneOf(world, p), p); }

/** Somebody leaves the world, for now or for good. Before `despawnPlayer`. */
export function partWith(world: World, p: PlayerEntity): void {
  const zone = zoneOf(world, p);
  if (zone.dungeon) { rememberPlace(world, zone, p); zone.dungeon.left(p); }
  leaveWorldParty(world, p);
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
  if (zone.front) beginOnTheShore(zone, p);
  addEntity(zone, p);
  return p;
}

/** Nobody arrives naked. It is worth nothing, in a fight or at a counter. */
function dressForTheRoad(p: PlayerEntity): void {
  p.inv = { ...p.inv, gear: starterGear(p.classId, randomUUID) };
}

/** How far collisions may push a returning player before the saved spot counts as blocked. */
const MAX_NUDGE = 1.5;

/** Whoever has been away for no longer than this has only lost the line, or was there when one server took over from another. */
const MOMENT_MS = 600_000;

/** So far from its mouth a cave may reach. */
const SAME_CAVE_M = 400;

/** The saved position, if someone can still stand there: the map may have changed in the meantime. */
function savedSpot(zone: Zone, at: { x: number; z: number; yaw: number }): { x: number; z: number; yaw: number } | null {
  // Down in a cave, and the cave has been dug differently since, or is not there any more: then before its mouth, or on the ground over it.
  if (isUnder(at.x) && (!zone.underland?.caveAt(at.x, at.z) || zone.collision.rock?.(at.x, at.z))) {
    const x = trueX(at.x), m = zone.underland?.mouths.filter((q) => q.from === 0).sort((a, b) => Math.hypot(a.x - x, a.z - at.z) - Math.hypot(b.x - x, b.z - at.z))[0];
    if (m && Math.hypot(m.x - x, m.z - at.z) < SAME_CAVE_M) return { x: m.x - Math.sin(m.yaw) * 4, z: m.z - Math.cos(m.yaw) * 4, yaw: m.yaw + Math.PI };
    return zone.underland ? savedSpot(zone, { ...at, x }) : null;
  }
  // Where the land is worked over between two versions, he may be in a wall now, down a crack or in a river: then the nearest place he can walk away from.
  bringUnder(zone, at.x, at.z);
  const free = isRugged(zone) ? sureGround(zone, at.x, at.z) : { ...resolveCollisions(zone.collision, at.x, at.z, 0.5) };
  if (!free) return null;
  const { x, z } = free;
  if (!isRugged(zone) && Math.hypot(x - at.x, z - at.z) > MAX_NUDGE) return null;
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
  // Still a place kept for them in a private copy?
  const kept = placeInCopy(world, c.id);
  const zone = kept?.zone ?? home ?? world.startZone;
  const spot = !kept && home && state.at && state.hp !== 0 ? savedSpot(zone, state.at) : null;
  let at = kept ? kept.at : spot ?? (home && state.at ? respawnPoint(zone, state.at.x, state.at.z, zone.players.size, state.ways, null, state.level) : spawnPoint(zone, zone.players.size));
  // A country can have become stronger than he is while he was away: then he wakes up where he has a chance. Whoever was there a moment ago
  // (another server has taken over, the line was gone) went there on his own feet, and finds himself where he was.
  if (!kept && zone.vale && state.at && (c.awayMs ?? Infinity) > MOMENT_MS && isOverHead(at.x, at.z, state.level)) at = respawnPoint(zone, at.x, at.z, zone.players.size, state.ways, null, state.level);
  // Settles experience earned under an older, steeper curve.
  const { level, xp } = !AT_HOME ? { level: Math.max(1, state.level), xp: state.xp } : applyXp(Math.min(state.level, MAX_LEVEL), state.xp, 0);
  const p = createPlayer(zone.nextId(), c.name, c.classId, level, at.x, at.z, at.yaw, zone.collision);
  p.characterId = c.id;
  if (c.awayMs) p.awayMs = c.awayMs;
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
  p.finds = state.finds;
  p.crafts = AT_HOME ? state.crafts : everyTrade(state.crafts);
  if (state.front) p.front = state.front;
  // Checked with the rules of today when it was read (see db/talents.ts).
  p.talents = state.talents;
  if (state.bar) { p.self.bar = state.bar; p.barSaved = true; }
  // The very first time, for those who begin in Briarvale.
  if (zone.vale && state.at === null && state.skills === null) { beginInVale(p); dressForTheRoad(p); } else refreshBuild(p);
  if (zone.front && state.at === null) beginOnTheShore(zone, p);
  p.hound = p.build.known.call_hound !== undefined;
  if (world.living) dropStaleQuests(world.living, p);
  recalcStats(p);
  p.hp = state.hp ? Math.min(state.hp, p.stats.maxHp) : p.stats.maxHp;
  p.self.res = Math.min(state.resource ?? CLASSES[c.classId].resource.start, p.self.mres);
  if (kept) p.outside = home && state.at ? { zone: home.def.id, ...state.at } : { zone: world.startZone.def.id, ...world.startZone.def.spawn };
  addEntity(zone, p);
  guardArrival(zone, p);
  rejoinParty(world, p);
  zone.dungeon?.entered(p);
  claimRewards(zone, p, c.rewards ?? []);
  if (c.forgot) p.outbox.push({ t: 'notice', text: 'The world has changed, and with it your talents. All your points are back: press N.', kind: 'info' });
  return { zone, player: p };
}

export function despawnPlayer(zone: Zone, p: PlayerEntity): void {
  removeEntity(zone, p.id);
}

/** Names double as chat identity, so two players never share one. */
export function uniqueName(world: World, wanted: string, among: Iterable<Zone> = world.zones.values()): string {
  const base = wanted.normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Wanderer';
  const taken = new Set<string>();
  for (const zone of among) for (const p of zone.players.values()) taken.add(p.name.toLowerCase());
  let name = base;
  for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${base} ${i}`;
  return name;
}
