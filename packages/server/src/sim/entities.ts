import {
  AT_HOME, CARRY_SPEED, CLASSES, FLYING, ON_FOOT, PLAYER_RADIUS, PLAYER_SPEED, createMoveState, createThreatTable, emptyGear, enemyStats, playerStats, plainBuild, untaughtKnown, talentMods, visibleGear, xpToNext, NO_TALENTS, defaultBar,
  type AuraMods, type Doing, type ClassId, type CollisionWorld, type CombatStats, type EnemyDef, type EntityFull, type EntityKind, type EntityState, type FindDef, type FixtureDef, type InteractableId, type InventoryState, type MobAffix,
  type PlaceId, type Build, type ItemInstance, type Talents, type Known, type MoveState, type PersonDef, type ThingDef, type NodeId, type SceneryId, type SelfState, type ServerMsg, type ThreatTable, type WireAura, type WireCast, type WornGear, type ZoneId, RIDE, isSteed,
} from '@frontier/shared';
import { createEnemyAi, type EnemyAi, type March, type Stand } from './ai/types.ts';
import { NEUTRAL_MODS, type ActiveAura, type EnemyCast, type PlayerCast, type QueuedCast } from './combat/model.ts';
import { armsIn, marksWorn } from '@frontier/shared/frontline';
import { createPlayerControl, type PlayerControl } from './control.ts';
import { EMPTY_QUESTS, type QuestLogState } from '../world/types.ts';
import { NO_CRAFTS, type CraftNode, type CraftState, type Station } from '@frontier/shared/crafts';
import { NO_FINDS, type FindLog } from '../world/finds/log.ts';
import { everyTrade } from '../world/frontline/gear/hand.ts';
import { NOBODY_YET, type FrontPerson } from '../world/frontline/types.ts';
import type { OwnTools } from '../dev/desk.ts';
import type { TownRole } from '../world/settlements/people.ts';
import type { HoldRole } from '../world/war/types.ts';
import { NO_TALES, type TaleLog } from '../world/vale/tales.ts';
import type { OpenShop } from '../world/vale/trade.ts';
import type { Party } from '../world/party/parties.ts';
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
export interface WireNews { tick: number; delta: Partial<EntityFull> | null; /** `delta` with the id as JSON, once somebody has asked for it. */ text: string | null; /** Where it is as eighteen letters, and the change without its feet, for those who see it in a crowd (net/crowd.ts); the ticks they are of. */ feet: string | null; feetAt: number; besides: string | null; besidesAt: number; /** The last ticks in which it moved, and in which something else changed that one sees from afar (its clothes counted apart: they are long). */ moved: number; looks: number; dressed: number }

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
  /** What somebody who does not dress himself has on, if anybody has said so. Replaced, never changed. */
  worn?: Readonly<Record<string, string>>;
  /** Quantised public view, refreshed once per tick and shared by every viewer's diff. */
  wire: EntityFull;
  /** What became different in `wire` this tick. One object and one text for everyone who saw the tick before. */
  news: WireNews;
  /** Spatial-grid bookkeeping; owned by grid.ts. */
  cell: number; nook: number;
  /** Somebody is near enough to see it until then (see systems/sleep.ts). Means nothing for players. */
  awakeUntil: number;
}

export interface PlayerEntity extends EntityBase {
  kind: 'player';
  classId: ClassId;
  /** Database id, or null in the sandbox. */
  characterId: string | null;
  /** How long he had been away when he came in, until he has been told what has happened meanwhile (world/frontline/war/away.ts). */ awayMs?: number;
  /**
   * Set by a system to have the character saved right after this tick (quest progress, for example).
   * Inventory and level changes are noticed without it. Cleared by the saver.
   */
  saveNow: boolean;
  self: SelfState;
  inv: InventoryState;
  /** What lies in the bank, in order. Replaced, never mutated, like `inv`; moving something replaces both in one tick. */
  bank: readonly ItemInstance[];
  /** Id of the storehouse this player has open (see world/bank.ts). */
  bankOpen: number | null;
  /** Zone it is in. Kept right by addEntity; the saver stores it. */
  zoneId: ZoneId;
  /** The same, down to the private copy: `Zone.key`. */
  zoneKey: string;
  /** Inside a private copy: where they stand as far as the rest of the world, and the database, is concerned. */
  outside: { zone: ZoneId; x: number; z: number; yaw: number } | null;
  /** Shared by all its members, see world/party/. */
  party: Party | null;
  /** Replaced, never mutated, like `inv`. Every change goes through world/quests.ts. */
  quests: QuestLogState;
  /** The quests of Briarvale. Replaced, never mutated (see world/vale/tales.ts). */
  tales: TaleLog;
  /** What they know of the finds of the continent. Replaced, never mutated; saved (see world/finds/log.ts). */
  finds: FindLog;
  /** Their trades, what they have made, and what they have emptied. The same (see world/crafts/). */
  crafts: CraftState;
  /** What a trainer has taught them; null for those who never met one (see world/vale/training.ts). Replaced, never mutated. */
  skills: Known | null;
  /** Points put into talents (see world/talents.ts). Replaced, never mutated. */
  /** Second world only: deeds and what he has woken. Null everywhere else. Replaced as a whole, never changed. */
  front: FrontPerson | null;
  talents: Talents;
  /** Class, abilities and talents in one: what resolveAbility asks for. Made anew whenever any of them changes. */
  build: Build;
  /** Has arranged the bar themselves, or been given one before: it is worth saving. */
  barSaved: boolean;
  /** Has called the hound: it comes along through every gate. */
  hound: boolean;
  /** Talents that may not act again before this time. */
  procReady: Map<string, number>;
  /** Areas they have been to. Replaced, never mutated. */
  seen: readonly PlaceId[];
  /** The counter they are standing at, and the trainer who is teaching them. */
  shop: OpenShop | null;
  trainerOpen: number | null;
  /** Share of full health the meal in progress gives in all. */
  meal: number;
  /** Rewards from while they were away that have been paid since. Replaced, never mutated; the saver ticks them off. */
  claimedRewards: readonly string[];
  /** Id of the supply quest whose crate is on this player's back. */
  carrying: string | null;
  /** Body of what they are riding; null on foot. Kept together with `move.mode` by world/riding.ts: wings fly, a horse runs on the feet one has. */
  mount: string | null;
  /** Dev: walks and flies this many times as fast. */
  haste: number;
  /** Waystones of the continent they have touched, by site id. Replaced, never mutated; saved. */
  ways: readonly string[];
  god: boolean;
  /** Being carried somewhere (world/instances/rides.ts): his keys do nothing, and nobody strikes him. */
  aboard: boolean;
  /** The desk of the one who runs the game (dev/desk.ts), while he is here. Null in everybody else. Never saved. */
  own: OwnTools | null;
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

/** What one player may take from a corpse. */
export interface Drops { items: ItemInstance[]; coins: number; goods: Record<string, number> }

export interface EnemyEntity extends EntityBase {
  kind: 'enemy';
  def: EnemyDef;
  slot: SpawnSlot | null;
  home: { x: number; z: number };
  roam: number;
  /** Starts nothing, and helps nobody: see EnemySpawn. */
  mild: boolean;
  /** Dungeons: nobody's enemy, and nobody can hurt it (PackDef.friend, or peace has been made). */
  friend: boolean;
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
  loot: Map<number, Drops> | null;
  /** Corpse only: who may still take its hide. Everybody has one of his own. */
  hides: Set<number> | null;
  corpseUntil: number;
  /** Summoned by this enemy; such adds vanish instead of running home. */
  summoner: number | null;
  /** Has killed somebody who fought it. If it goes home after that, the fight was lost. */
  victorious: boolean;
  /** Damage taken from town guards. Whoever lets them do the work gets nothing for it. */
  guardDamage: number;
  /** What the dungeon master has made of it (see world/affixes.ts). Its aura is in `activeAuras`. */
  affix: MobAffix | null;
  /** Still arriving until then: takes blows, but does nothing yet. */
  arrivedAt: number;
  /** World bosses: number of players the present strength is meant for, 0 before the first look around. */
  measuredFor: number;
  /** In a dungeon: whom those it is measured for have to do without, somebody who holds it or somebody who mends (shared/src/dungeons/scaling.ts). */
  without: number;
  /** Metres to the nearest player when somebody last looked (systems/sleep.ts), and when that was. Only kept in a land that lives by cells; 0 elsewhere. */
  nearest: number;
  nearestAt: number;
  /** Dungeons: how far off it notices somebody, metres, when that is not what its kind does; how much further than usual it follows, because it has been called; and whether it goes on a round, and nobody else has to move it (world/instances/rounds.ts). */
  notice: number | null; far: number; led: boolean;
  /** Which way its neighbours push it; worked out less often while it stands about. */
  pushX: number; pushZ: number;
  /** On its way to a besieged town (see world/siegeWaves.ts). */
  march: March | null;
  /** He keeps to a place while there is fighting, and goes for nobody beyond it (sim/ai/stand.ts). */ stand?: Stand;
  /** Stands on something and stays there: how high his feet are, whatever the ground does (world/frontline/war/streets.ts). */
  perch?: number;
  /** The soldier who holds him up, or has done so last, and until when (ai/scuffle.ts). */
  duel?: { by: number; until: number; reach?: number };
  /** Dungeons: the pack or the boss it is, or the boss who called it up (see world/instances/). */
  post: { pack?: string; boss?: string; of?: string; /** The other one of two who are one boss. */ twin?: true } | null;
}

export interface Journey { zone: ZoneId; at: { x: number; z: number; yaw: number } | null; /** On the key prompt. */ prompt: string }

/** People and things of the living world. Nobody can hurt them; what F does is up to world/interact.ts. */
export interface NpcEntity extends EntityBase {
  kind: 'npc' | 'object';
  role: InteractableId | SceneryId | 'companion';
  /** Companions: whose, and since when they are here (see combat/companions.ts). */
  pack: Pack | null;
  /** Null outside the frontier. */
  node: NodeId | null;
  /** Briarvale: who this is, or what a tale needs it for, and when a used thing is there again. */
  person: PersonDef | null;
  thing: ThingDef | null;
  /** The continent: which find one meets here. */
  find: FindDef | null;
  /** Where a material is taken, or a trade is worked (see world/crafts/). */
  craft: { node?: CraftNode; station?: Station } | null;
  /** Dungeons: a lever, a chest, a page. */
  fixture: FixtureDef | null;
  backAt: number;
  /** Waystones and coaches: where they take people. */
  to: Journey | null;
  /** Waystones of the continent: which site this one stands at. */
  way: string | null;
  /** What they are busy with while nobody talks to them (see shared/data/pastimes.ts). */
  doing: Doing | null;
  /** Settlements: whose they are, and what they are there for (see world/settlements/people.ts). */
  town: TownRole | null;
  /** Holds of the Host: which one they belong to, and what they are there for (see world/war/life.ts). */
  hold: HoldRole | null;
  casting: null;
}

/** What a companion knows. */
export interface Pack {
  owner: number;
  /** One of several that came for a while: the time they leave. Infinity for the hound itself. */
  until: number;
  /** Which side of the owner it walks on. */
  side: number;
  /** In the middle of a leap somebody ordered; it bites again after that. */
  busyUntil: number;
}

export type Entity = PlayerEntity | EnemyEntity | NpcEntity;

/** What decides how somebody fights, as one set: his talents, and in the second world what a weapon has taught him and what is marked on his gear. */
export const traitsOf = (p: Pick<PlayerEntity, 'talents' | 'build'>): PlayerEntity['talents'] => (AT_HOME ? p.talents : p.build.talents);
/** The one place speed modifiers plug in. Prediction gets the same number through SelfMove.spd. */
export function getMoveSpeed(e: Entity): number {
  if (e.state === 'dead') return 0;
  switch (e.kind) {
    // On a horse it is the horse that runs: what makes one's own feet quicker does not help it. What slows both does.
    case 'player': return PLAYER_SPEED * (isSteed(e.mount) ? RIDE.pace * Math.min(1, e.mods.speed) : e.mods.speed * (1 + talentMods(traitsOf(e)).self.speed)) * (e.carrying === null ? 1 : CARRY_SPEED) * e.haste;
    // What cannot walk cannot run either.
    case 'enemy': return e.def.speed === 0 ? 0 : (e.def.speed + (e.def.chaseSpeed - e.def.speed) * e.ai.rush) * e.mods.speed;
    default: return 0;
  }
}

export function createPlayer(id: number, name: string, classId: ClassId, level: number, x: number, z: number, yaw: number, world: CollisionWorld): PlayerEntity {
  const stats = playerStats(classId, level);
  const res = CLASSES[classId].resource;
  const move = createMoveState(x, z, yaw, world), known = untaughtKnown(classId, level);
  return {
    kind: 'player', id, name, level, classId, characterId: null, saveNow: false, hp: stats.maxHp, stats, move, radius: PLAYER_RADIUS,
    ...freshCombatState(), casting: null, busyUntil: 0, queued: null, engaged: false, lastInputAt: -Infinity, oneWayMs: 0, trail: createTrail(),
    wire: blankWire(id, 'player', classId),
    self: {
      res: res.start, mres: res.max, xp: 0, xpNext: xpToNext(level), gcdEnd: 0, cds: {}, auto: false, combat: false,
      stats: shownStats(stats), threat: 0, queued: null, known, talents: NO_TALENTS, bar: defaultBar(known), pet: null,
    },
    inv: { bag: [], gear: emptyGear(), total: {}, coins: 0, goods: {} },
    bank: [], bankOpen: null, tales: NO_TALES, finds: NO_FINDS, crafts: AT_HOME ? NO_CRAFTS : everyTrade(NO_CRAFTS), front: AT_HOME ? null : NOBODY_YET, skills: null, talents: NO_TALENTS, build: plainBuild(classId, known), barSaved: false, hound: false, procReady: new Map(), seen: [], shop: null, trainerOpen: null, meal: 0,
    zoneId: 'sandbox', zoneKey: 'sandbox', outside: null, party: null, quests: EMPTY_QUESTS, claimedRewards: [], carrying: null, mount: null, haste: 1, ways: [], god: false, aboard: false, own: null, control: createPlayerControl(), outbox: [], viewReset: false,
  };
}

export function createEnemy(id: number, def: EnemyDef, level: number, x: number, z: number, yaw: number, roam: number, slot: SpawnSlot | null, world: CollisionWorld): EnemyEntity {
  const stats = enemyStats(def, level);
  return {
    kind: 'enemy', id, name: def.name, level, def, slot, hp: stats.maxHp, stats, radius: def.radius,
    move: createMoveState(x, z, yaw, world), home: { x, z }, roam, mild: slot?.spawn.mild === true, friend: false, ai: createEnemyAi(yaw),
    ...freshCombatState(), threat: createThreatTable(), credit: new Set(), casting: null, cooldowns: new Map(), spent: new Set(),
    nextAbilityAt: 0, lastCastAt: -Infinity, lockedUntil: 0, loot: null, hides: null, corpseUntil: Infinity, summoner: null, victorious: false, guardDamage: 0, affix: null, arrivedAt: 0, measuredFor: 0, without: 0, notice: null, far: 0, led: false, nearest: 0, nearestAt: -Infinity, pushX: 0, pushZ: 0, march: null, post: null,
    ...(slot?.spawn.worn ? { worn: slot.spawn.worn } : {}), wire: blankWire(id, 'enemy', def.id),
  };
}

export function createNpc(id: number, role: NpcEntity['role'], name: string, node: NodeId | null, x: number, z: number, yaw: number, world: CollisionWorld, o: Partial<Pick<NpcEntity, 'person' | 'thing' | 'find' | 'craft' | 'to' | 'pack' | 'way' | 'fixture'>> & { body?: string } = {}): NpcEntity {
  const kind = role === 'person' || o.body !== undefined || role === 'elder' || role === 'merchant' || role === 'guard' || role === 'villager' ? 'npc' : 'object';
  return {
    kind, role, node, pack: o.pack ?? null, person: o.person ?? null, thing: o.thing ?? null, find: o.find ?? null, craft: o.craft ?? null, fixture: o.fixture ?? null, backAt: 0, to: o.to ?? null, way: o.way ?? null, doing: null, town: null, hold: null, id, name, level: 1, hp: 100, stats: { maxHp: 100, power: 0, armor: 0, crit: 0, haste: 0, guard: 0, spirit: 0 }, radius: 0.5,
    move: createMoveState(x, z, yaw, world), ...freshCombatState(), casting: null, wire: blankWire(id, kind, o.body ?? o.person?.look ?? o.thing?.id ?? (o.fixture ? `fixture_${o.fixture.kind}` : role)),
  };
}

function freshCombatState() {
  return {
    state: 'idle' as EntityState, target: null, cast: null, auras: [], activeAuras: [], mods: NEUTRAL_MODS,
    nextSwingAt: 0, lastCombatAt: -Infinity, spd: 0, cell: -1, nook: -1, awakeUntil: 0, news: { tick: -1, delta: null, text: null, feet: null, feetAt: -2, besides: null, besidesAt: -2, moved: -1, looks: -1, dressed: -1 } as WireNews,
  };
}

function blankWire(id: number, k: EntityKind, d: string): EntityFull {
  return { id, k, d, n: '', lvl: 1, x: 0, z: 0, h: 0, yaw: 0, hp: 0, mhp: 0, st: 'idle', tgt: null, cast: null, auras: [], spd: 0 };
}

/** Metres above the ground at which nobody down there bothers with a rider any more, nor the other way round. */
export const OUT_OF_REACH = 14;
/** Somebody flying well above everything that has claws. */
/** Nobody but himself is told that he is there: neither he, nor the hound at his heels. */
export const isVeiled = (e: Entity, me: PlayerEntity, players: ReadonlyMap<number, PlayerEntity>): boolean => (e.kind === 'player' ? e.own !== null && e.own.unseen && e !== me : e.kind === 'npc' && e.pack !== null && e.pack.owner !== me.id && players.get(e.pack.owner)?.own?.unseen === true);
export const isAloft = (e: Entity): boolean => e.kind === 'player' && e.move.mode === FLYING && e.wire.h > OUT_OF_REACH;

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
  const x = round3(m.x), z = round3(m.z), yaw = round3(m.yaw >= -Math.PI && m.yaw <= Math.PI ? m.yaw : wrapAngle(m.yaw)), h = m.grounded && !m.on ? 0 : round2(Math.max(0, m.y - world.height(m.x, m.z))), alt = m.mode === ON_FOOT ? null : round2(m.y);
  // Alive must never look like zero.
  const hp = e.state === 'dead' ? 0 : Math.max(1, Math.round(e.hp)), mhp = Math.round(e.stats.maxHp), spd = Math.round(e.spd * 10) / 10, meta = metaOf(e), gear = e.kind === 'player' ? inHands(e, looksOf(e.inv.gear)) : e.worn;
  // Most of the world stands still.
  if (w.x === x && w.z === z && w.yaw === yaw && w.h === h && (w.alt ?? null) === alt && w.hp === hp && w.mhp === mhp && w.spd === spd && w.st === e.state && w.tgt === e.target
    && w.cast === e.cast && w.auras === e.auras && w.n === e.name && w.lvl === e.level && w.meta === meta && w.gear === gear) return;
  const { news } = e;
  // Refreshed twice for the same tick (it has just come back to life, or changed hands): both changes are news.
  const d: Partial<EntityFull> = news.tick === tick && news.delta ? news.delta : {};
  if (w.x !== x) d.x = w.x = x;
  if (w.z !== z) d.z = w.z = z;
  if (w.h !== h) d.h = w.h = h;
  if ((w.alt ?? null) !== alt) d.alt = w.alt = alt;
  if (w.yaw !== yaw) d.yaw = w.yaw = yaw;
  if (w.spd !== spd) d.spd = w.spd = spd;
  if (w.hp !== hp) d.hp = w.hp = hp;
  if (w.mhp !== mhp) d.mhp = w.mhp = mhp;
  if (w.st !== e.state) d.st = w.st = e.state;
  if (w.tgt !== e.target) d.tgt = w.tgt = e.target;
  if (w.cast !== e.cast) d.cast = w.cast = e.cast;
  if (w.auras !== e.auras) d.auras = w.auras = e.auras;
  if (w.lvl !== e.level) d.lvl = w.lvl = e.level;
  if (w.n !== e.name) d.n = w.n = e.name;
  if (w.meta !== meta) { w.meta = meta; if (meta) d.meta = meta; }
  if (gear && w.gear !== gear) { d.gear = w.gear = gear; news.dressed = tick; }
  if (d.x !== undefined || d.z !== undefined || d.yaw !== undefined || d.h !== undefined || d.alt !== undefined) news.moved = tick;
  if (d.st !== undefined || d.meta !== undefined || d.lvl !== undefined || d.n !== undefined || d.alt !== undefined) news.looks = tick;
  news.tick = tick;
  news.delta = d;
  news.text = null; news.feetAt = news.besidesAt = -2;
}

/** What a player wears, as others see it. Worked out once per outfit: `gear` is replaced whenever any of it changes, so it can be the key. */
const looks = new WeakMap<WornGear, Readonly<Record<string, string>>>();
function looksOf(gear: WornGear): Readonly<Record<string, string>> {
  let l = looks.get(gear);
  // What is marked on it goes along: others see that, too.
  if (!l) { l = visibleGear(gear); const marks = AT_HOME ? [] : Object.keys(marksWorn(gear)); if (marks.length > 0) l = { ...l, marks: marks.join(' ') }; looks.set(gear, l); }
  return l;
}

/** Whoever has taken something up from the battlefield has that in his hands, and nothing else. The same object for the same answer. */
const taken = new WeakMap<Readonly<Record<string, string>>, Map<string, Readonly<Record<string, string>>>>();
function inHands(p: PlayerEntity, worn: Readonly<Record<string, string>>): Readonly<Record<string, string>> {
  const held = AT_HOME || p.activeAuras.length === 0 ? null : armsIn(p.activeAuras.map((a) => a.def));
  if (!held) return worn;
  let all = taken.get(worn); if (!all) taken.set(worn, all = new Map());
  let l = all.get(held.id);
  if (!l) { const { offhand: _, ...rest } = worn; all.set(held.id, l = { ...rest, mainhand: held.look }); }
  return l;
}

/** The part of the stats the client is told, tidied. It shows them, and works out cast times with haste. */
export const shownStats = (s: CombatStats): SelfState['stats'] => ({ power: Math.round(s.power * 10) / 10, armor: Math.round(s.armor), crit: tidy(s.crit), haste: s.haste, guard: tidy(s.guard), spirit: tidy(s.spirit) });
const tidy = (v: number): number => Math.round(v * 10_000) / 10_000;

/** What only some have. Shared objects, because snapshots compare them by reference. */
function metaOf(e: Entity): EntityFull['meta'] {
  const old = e.wire.meta;
  if (e.kind === 'enemy') { const doing = e.state === 'idle' ? e.ai.doing : null; return e.affix !== null || doing !== null || e.mild || e.friend ? enemyMeta(e.affix, doing, e.mild, e.friend) : old ? NO_META : undefined; }
  if (e.kind === 'player') return e.mount !== null ? riding(e.mount) : e.carrying !== null ? CARRYING : old ? EMPTY_HANDED : undefined;
  return old;
}

/** So others see the crate. */
const CARRYING = { carrying: true };
const EMPTY_HANDED = { carrying: false };
/** And what they sit on. Nobody carries a crate up there. */
const RIDING = new Map<string, { mount: string }>();
function riding(mount: string): { mount: string } {
  let m = RIDING.get(mount);
  if (!m) RIDING.set(mount, m = { mount });
  return m;
}
/** `mild`: the client draws their names in another colour. */
type EnemyMeta = { affix?: MobAffix; doing?: Doing; mild?: boolean; friend?: boolean };
const ENEMY_META = new Map<string, EnemyMeta>();
function enemyMeta(affix: MobAffix | null, doing: Doing | null, mild: boolean, friend: boolean): EnemyMeta {
  const key = `${affix}:${doing}:${mild}:${friend}`;
  let m = ENEMY_META.get(key);
  if (!m) ENEMY_META.set(key, m = { ...(affix ? { affix } : {}), ...(doing ? { doing } : {}), ...(mild ? { mild } : {}), ...(friend ? { friend } : {}) });
  return m;
}
const NO_META = {};
