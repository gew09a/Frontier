import type { ItemInstance } from './items/types.ts';
import type { GearClientMsg, GearDevCommand, InventoryState } from './protocol/gear.ts';
import type { Air } from './diving.ts';
import type { CombatStats } from './combat.ts';
import type { ClassId, School, TelegraphShape } from './data/types.ts';
import type { NodeId, NodeOwner, NodeTier, StrongholdLevel } from './data/nodes.ts';
import type { QuestDef } from './data/quests.ts';
import type { SiegeOutcome, SiegeStage } from './data/siege.ts';
import type { ZoneId } from './zones.ts';
import type { Goods } from './data/goods.ts';
import type { Known } from './data/training.ts';
import type { VendorId } from './data/vendors.ts';
import type { ContentClientMsg, ContentServerMsg } from './protocol/content.ts';
import type { PlaceId } from './realm/tale.ts';
import type { Look, PersonId, Service } from './vale/people.ts';
import type { ThingId } from './vale/things.ts';
import type { BarterClientMsg, BarterServerMsg } from './protocol/barter.ts';
import type { FriendClientMsg, FriendServerMsg } from './protocol/friends.ts';
import type { PartyClientMsg, PartyDevCommand, PartyServerMsg } from './protocol/party.ts';
import type { CivicClientMsg, CivicDevCommand, CivicServerMsg } from './protocol/cities.ts';
import type { WarDevCommand, WarServerMsg } from './protocol/war.ts';
import type { AwayServerMsg, DeepServerMsg, FrontClientMsg, FrontDevCommand, FrontServerMsg, CouncilServerMsg, HallServerMsg, TroubleServerMsg } from './protocol/front.ts';
import type { OwnerDevCommand, OwnerServerMsg } from './protocol/dev.ts';
import type { WorldClientMsg, WorldDevCommand, WorldServerMsg } from './protocol/worldserver.ts';
import type { FindClientMsg, FindDevCommand, FindEvent, FindServerMsg } from './protocol/finds.ts';
import type { CraftClientMsg, CraftDevCommand, CraftEvent, CraftServerMsg } from './protocol/crafts.ts';
import type { ProvingClientMsg, ProvingServerMsg } from './protocol/proving.ts';
import type { TalentClientMsg, TalentDevCommand, TalentEvent, TalentSelf } from './protocol/talents.ts';

/**
 * Wire protocol. JSON text frames, one message per frame.
 * All times are server milliseconds (performance clock of the server process); the client maps
 * them through its clock sync. Entity ids are server-assigned integers, unique per process.
 */

// ── Client → server: intents only ───────────────────────────────────────────────

/** [seq, mx, mz, yaw, flags, my]; flags bit 0 = jump, bit 1 = hurry (flying). mx/mz world-space, |m| <= 1. my: up and down, sent only in the air and in deep water. */
export type WireCommand = [number, number, number, number, number, number?];

export type ClientMsg =
  | WorldClientMsg
  | CivicClientMsg
  | { t: 'join'; token?: string; characterId?: string; /** Ephemeral sandbox only. */ name?: string; classId?: ClassId; /** Which room of the Proving Ground. */ room?: string }
  | { t: 'input'; c: WireCommand[] }
  | { t: 'target'; id: number | null }
  /** `seq` = last movement command issued before the key press, so dashes start on the same step on both sides. */
  | { t: 'cast'; req: number; abil: string; target: number | null; seq: number; /** Auras this cast counts on because they change its bar, price or cooldown (see Empowerment). */ using?: string[] }
  | { t: 'stopCast' }
  | { t: 'auto'; on: boolean }
  | { t: 'interact'; id: number }
  | { t: 'loot'; id: number }
  | GearClientMsg
  /** Only while standing at an open storehouse (see ServerMsg 'bank'). */
  | { t: 'bank'; action: 'deposit' | 'withdraw'; uid: string }
  /** Also for tales: their ids begin with 'tale:'. */
  | { t: 'quest'; action: 'accept' | 'abandon' | 'turnin'; questId: string; /** Handing in: which of the things offered, from 0. Left out: the first. */ rewardChoice?: number }
  /** Something other than a quest from the person one is talking to (see ServerMsg 'talk'). */
  | { t: 'service'; npc: number; what: Service }
  /** Something a quest gives one to say to them: `goal` is its place in the list. */
  | { t: 'answer'; npc: number; tale: string; goal: number }
  /** Only while a merchant's shop is open (see ServerMsg 'shop'). `id`: a good, or the uid of a piece of gear on sale, in the bag, or sold a moment ago. */
  | { t: 'trade'; action: 'buy' | 'sell' | 'buyback' | /** Everything he wears, whatever `id` says (the second world). */ 'repair'; id: string; n?: number }
  /** Sell everything that is good for nothing else. */
  | { t: 'sellJunk' }
  /** The next rank of an ability. Only while a trainer is open (see ServerMsg 'trainer'). */
  | { t: 'train'; abil: string }
  /** Eat, drink. */
  | { t: 'useGood'; id: string }
  | { t: 'respawn' }
  | { t: 'chat'; text: string }
  | PartyClientMsg
  | FriendClientMsg
  | BarterClientMsg
  | { t: 'ping'; c: number }
  /** Refused unless the server runs with dev commands enabled. */
  | { t: 'dev'; cmd: DevCommand }
  | ContentClientMsg | TalentClientMsg
  | FindClientMsg | CraftClientMsg | FrontClientMsg
  /** Only where the Proving Ground is (see world/proving/ of the server). */
  | ProvingClientMsg;

export type SceneId = 'briarvale' | 'combat_sandbox' | 'player_town' | 'frontier_skirmish' | 'active_siege' | 'ai_stronghold';

export type DevCommand =
  | PartyDevCommand
  | WorldDevCommand
  | CivicDevCommand
  | WarDevCommand
  | FrontDevCommand
  | { k: 'scene'; id: SceneId }
  | { k: 'teleport'; x: number; z: number }
  | { k: 'level'; level: number }
  | { k: 'heal' }
  | { k: 'resetZone' }
  | { k: 'god'; on: boolean }
  | GearDevCommand
  | { k: 'giveGood'; id: string; n: number }
  | { k: 'coins'; amount: number }
  /** Every lesson of one's class up to this rank. */
  | { k: 'learnAll'; rank: number }
  /** As if it had been handed in, with all that came before it. No rewards. */
  | { k: 'tale'; id: string; state: 'done' | 'ready' | 'active'; /** Under way: how far each goal has come. */ parts?: number[] }
  | { k: 'kill'; id: number }
  /** Reshape the living world. Impossible combinations are corrected; the Heartland never changes hands. */
  | { k: 'setNode'; node: NodeId; tier?: NodeTier; owner?: NodeOwner; stronghold?: StrongholdLevel; ruined?: boolean; xp?: number }
  /** Through the real growth rules: suppression, caps, tier-ups. */
  | { k: 'addNodeXp'; node: NodeId; amount: number }
  | { k: 'advanceDays'; days: number }
  /** Puts a node quest in the log if it is not there yet, and sets its progress. */
  | { k: 'quest'; id: string; progress: number }
  /** From the nearest stronghold, however far away. Real declarations need one within two steps on the map. */
  | { k: 'siegeDeclare'; node: NodeId; intensity: 1 | 2 | 3 }
  /** `day` first: every stage in between really happens. Then `meter`. */
  | { k: 'siegeSet'; node: NodeId; meter?: number; day?: number }
  | { k: 'siegeEnd'; node: NodeId; outcome: SiegeOutcome }
  /** Game days per real hour, from now on and across restarts. */
  | { k: 'clock'; scale: number }
  | TalentDevCommand
  | FindDevCommand | CraftDevCommand
  | OwnerDevCommand;

// ── Server → client ─────────────────────────────────────────────────────────────

export type EntityKind = 'player' | 'enemy' | 'npc' | 'object';

export interface WireAura { id: string; src: number; end: number; /** Total duration, for the sweep. */ dur: number; n: number; /** Wards: how much more it can take. */ left?: number }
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
  /** Height above the sea of whoever flies or swims: not carried by the ground, so not drawn by it either. Null: back on their feet. */
  alt?: number | null;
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
  /** This viewer can take its hide, and has shown an interest in such things. */
  hide?: boolean;
  /** What somebody wears and is seen, replaced as a whole when any of it changes. Players: slot → look. Whoever fights in the second world: `kit` (frontline/worn.ts). */
  gear?: Readonly<Record<string, string>>;
  /** Object/NPC extras: interactable for this viewer, quest marker, structure level... Enemies: `affix` (MobAffix) while they have one. */
  meta?: Record<string, string | number | boolean | null>;
}
/** What one sees of somebody a long way off. No health, no cast, no target: whoever wants to know that has to come nearer. */
export type EntityAfar = Pick<EntityFull, 'id' | 'k' | 'd' | 'n' | 'lvl' | 'x' | 'z' | 'h' | 'yaw' | 'st' | 'alt' | 'gear' | 'meta'>;
/** [id, x, z, yaw, h, alt]: the last ones left out where they are nothing. */
export type PoseAfar = [id: number, x: number, z: number, yaw: number, h?: number, alt?: number];
/** Whoever is too far away to have to do with: somebody is always in `enter`..`leave` of the snapshot or in here, never in both. */
export interface AfarNews {
  /** These have just left the snapshot (they are in its `leave`), but are still in sight. */
  keep?: number[];
  enter?: EntityAfar[];
  /** Where whoever has moved is now: those one hears of every AFAR_EVERY_TICKS ticks, and those one hears of half as often. */
  at?: PoseAfar[]; rare?: PoseAfar[];
  /** Anything else about their looks. */
  upd?: (Pick<EntityAfar, 'id'> & Partial<EntityAfar>)[];
  leave?: number[];
}
export type EntityDelta = { id: number } & Partial<Omit<EntityFull, 'id' | 'k' | 'd'>>;

/** Authoritative movement for reconciliation, taken right after command `ack`. */
export interface SelfMove { ack: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: boolean; dT: number; dx: number; dz: number; /** Speed right after command `ack`. */ spd: number; /** Announced change: from command [0] on the speed is [1]. See pace.ts. */ nx?: readonly [number, number]; /** Swimming or flying (see MoveMode). Left out: on foot. */ m?: 1 | 2 | 3; /** What the feet are up to (see packFeet). Left out: nothing. */ f?: number }

export interface SelfState extends TalentSelf {
  res: number; mres: number;
  xp: number; xpNext: number;
  gcdEnd: number;
  /** abilityId → server time it is ready. Only entries still cooling down. */
  cds: Record<string, number>;
  auto: boolean;
  combat: boolean;
  /** Shares, not ratings: what gear, level and class come to (see CombatStats). */
  stats: Omit<CombatStats, 'maxHp'>;
  /** Threat on the current target, 0–130 (see threatPercent). */
  threat: number;
  /** Breath, while one is under water or getting it back (diving.ts). */
  air?: Air | null;
  /** Ability queued by the server's spell queue. */
  queued: string | null;
  /** Abilities learned or given by a talent, and in which rank. What is missing cannot be used, whatever the level. */
  known: Known;
}

export type CastFailReason =
  | 'cooldown' | 'gcd' | 'range' | 'los' | 'resource' | 'noTarget' | 'badTarget' | 'dead' | 'stunned' | 'moving' | 'casting' | 'level' | 'untrained' | 'mounted' | 'unknown'
  /** Something the cast counted on is gone (see `using`), or there is no companion. */
  | 'changed' | 'noPet';
export type CastStopReason = 'interrupted' | 'moved' | 'cancelled' | 'dead' | 'invalid' | 'stunned';

/** Discrete things that happened this tick, in order. */
/** Its enemy stands on safe ground; it has run too far from its place; or there is no way for it to get to him. */
export type EvadeWhy = 'safe' | 'far' | 'way';

export type GameEvent =
  | { e: 'dmg'; src: number; dst: number; abil: string | null; amt: number; crit: boolean; school: School; kind: 'direct' | 'dot' | 'auto'; /** Hit for zero because of immunity/evade. */ immune?: boolean; /** Part of the blow that a ward swallowed; `amt` is what was left. */ absorbed?: number; /** Caught on a shield, or stepped out of. */ how?: 'block' | 'dodge' }
  | { e: 'heal'; src: number; dst: number; abil: string | null; amt: number; over: number; crit: boolean; kind: 'direct' | 'hot' }
  | { e: 'castStart'; src: number; abil: string; target: number | null; start: number; end: number }
  | { e: 'castStop'; src: number; abil: string; reason: CastStopReason; by?: number }
  /** An ability or auto-attack (abil null) went off. Impact lands at `hitAt`. */
  | { e: 'fire'; src: number; abil: string | null; target: number | null; x: number; z: number; yaw: number; at: number; hitAt: number }
  | { e: 'tele'; id: number; src: number; abil: string; shape: TelegraphShape; x: number; z: number; yaw: number; start: number; end: number }
  | { e: 'teleStop'; id: number }
  | { e: 'aura'; dst: number; src: number; aura: string; on: boolean }
  | { e: 'aggro'; id: number; target: number }
  /** It gives the fight up and goes home. `why`, if whoever fought it could wonder. */
  | { e: 'evade'; id: number; why?: EvadeWhy }
  | { e: 'death'; id: number; by: number | null }
  | { e: 'respawn'; id: number }
  | { e: 'level'; id: number; lvl: number }
  | { e: 'xp'; amt: number; reason: 'kill' | 'quest' | 'objective' | 'discovery' }
  /** `from`: where it came from. Only what is there is listed. */
  | { e: 'loot'; items: ItemInstance[]; coins?: number; goods?: Goods; from?: 'corpse' | 'quest' | 'shop' | /** A vein, a trunk, a bed of nettles; a beast. */ 'node' | 'hide' | /** Another player, who wanted something for it. */ 'barter' }
  /** Somebody has eaten or drunk something. */
  | { e: 'consume'; id: number; good: string }
  /** Learned from a trainer. For the one who learned it. */
  | { e: 'learned'; abil: string; rank: number }
  /** The second world: something done for the first time that one tells of (frontline/gear/firsts.ts). `point`: it is worth a point for talents. */
  | { e: 'first'; id: string; point: boolean }
  /** First time in a place. */
  | { e: 'discovered'; area: PlaceId }
  /** First time inside, or on top of, something of the vale (vale/nooks.ts). */
  | { e: 'nook'; id: string }
  | FindEvent | CraftEvent
  /** `leap`: a wind-up that ends in this leap. It lands when the warning does, so it starts before the `fire`. */
  | { e: 'dash'; id: number; leap?: { abil: string; x: number; z: number; yaw: number } }
  /** Something moves across a room (see HazardDef). Where it is follows from the time alone. */
  | { e: 'haz'; id: number; hazard: string; x: number; z: number; yaw: number; x2: number; z2: number; yaw2: number; /** When it is announced, when it sets off, when it is over. */ at: number; start: number; end: number }
  | { e: 'hazStop'; id: number }
  | { e: 'say'; id: number; text: string; /** Called after me while I walk away: I want to read it although nobody is in sight. */ after?: true; /** Said in passing: over the head, not in the chat. */ aside?: true }
  /** Somebody has blown the war horn. */
  | { e: 'horn'; id: number }
  | TalentEvent;

export type { InventoryState } from './protocol/gear.ts';

// ── World state (the living map) ────────────────────────────────────────────────

/** Public view of one node. Both sides rebuild its buildings and colliders from (owner, tier, stronghold, ruined). */
export interface WireNode {
  id: NodeId;
  owner: NodeOwner;
  tier: NodeTier;
  xp: number;
  /** XP for the next tier (or to clear the ruins); 0 at the top. */
  need: number;
  stronghold: StrongholdLevel;
  growth: number;
  pressure: number;
  ruined: boolean;
  /** Highest tier allowed right now, and the larger node responsible when it is held down. */
  cap: NodeTier;
  capBy: NodeId | null;
  /** 0–1 share of normal XP this node currently earns. */
  rate: number;
  /** 0 intact … 3 breached. Set by a siege, and for its aftermath. */
  damage: 0 | 1 | 2 | 3;
}

/** One running siege campaign, or its aftermath. */
export interface WireSiege {
  id: string;
  node: NodeId;
  from: NodeId;
  stage: SiegeStage;
  /** -100 the town falls … +100 the siege breaks. */
  meter: number;
  intensity: 1 | 2 | 3;
  /** Elapsed / total game days, and real ms until the next stage at the current clock. */
  days: number;
  totalDays: number;
  nextStageMs: number | null;
  /** Meter drift per real hour if nobody helps. Lets the UI say how urgent it is. */
  driftPerHour: number;
  boss: { name: string; alive: boolean; hp: number; x: number; z: number } | null;
  outcome: SiegeOutcome | null;
  /** What everyone, and this player, have pushed the meter by so far. */
  contributed: { kills: number; quests: number; boss: number; mine: number; /** This player's effort points in the current game day; beyond DAILY_EFFORT deeds count a quarter. */ today: number };
}
/** Temporary effects on a node or on everyone: counter-offensive, DM affixes, loot bonuses. */
export interface WireModifier { id: string; node: NodeId | null; kind: 'counter_offensive' | 'affix' | 'loot'; label: string; untilDay: number }

export interface WireQuest {
  def: QuestDef;
  progress: number;
  /** ready = go and turn it in. */
  status: 'active' | 'ready';
  /** Where to go now, for the map and tracker arrow. Null = anywhere in the node. */
  goal: { x: number; z: number; r: number } | null;
}
export interface QuestOffer { def: QuestDef; status: 'available' | 'active' | 'ready' | 'cooldown' | 'level' | 'full'; /** Seconds until offered again. */ waitSec?: number }

export interface TaleAnswer { tale: string; goal: number; say: string }
/** A tale in the log. Everything else about it is shared data: TALES[id]. */
export interface WireTale {
  id: string;
  /** ready = go and tell whoever wants to hear it. */
  status: 'active' | 'ready';
  /** Progress on each of its goals. */
  parts: readonly number[];
  /** Where to go now, nearest first, for the map and the arrow. */
  goals: readonly { x: number; z: number; r: number; /** Which of its goals that is, counted from 0. Left out when it is only about seeing somebody at the end. */ g?: number; /** Put there by the browser when it takes x to its true place: the sheet of the cave it lies in. */ under?: number }[];
}
/** `full`: MAX_ACTIVE_TALES reached. Tales whose time has not come are not offered at all, except for want of a level. */
export interface TaleOffer { id: string; status: 'available' | 'active' | 'ready' | 'level' | 'full' | /** There to be had, for somebody smaller than me. */ 'past' | /** Work from a board that has just been done. */ 'resting'; /** Seconds until it is posted again. */ waitSec?: number }

/** Things the client can press F on. Sent as entities of kind 'npc' or 'object'; `d` is one of these. */
export type InteractableId = /** A lever, a chest, a book or a way out in a dungeon: `meta.fixture` says which kind. `d` is `fixture_<kind>`. */ 'fixture' | 'elder' | 'merchant' | 'guard' | 'villager' | 'supply_crate' | 'storehouse_chest' | 'siege_engine' | 'war_standard'
  /** Travels to another zone. In the frontier and in Briarvale it stands on the waystone building. */
  | 'waystone'
  /** Somebody with a name, in Briarvale: `meta.who` says who. `d` on the wire is their Look. */
  | 'person'
  /** Something a tale needs: `meta.thing` says what. `d` on the wire is its ThingId. */
  | 'thing'
  /** One of the finds between the places: `meta.find` says which. `d` is a Look where somebody stands there, else 'find', and there is nothing to draw. */
  | 'find'
  /** Where a material is taken: `meta.node` says which (crafts/nodes.ts). Nothing to draw. */
  | 'node'
  /** An anvil, a bench: `meta.station` says of which trade. Nothing to draw, it belongs to the house. */
  | 'station';
/** What `EntityFull.d` can be for people and things of Briarvale. */
export type ValeBody = Look | ThingId;

/** Also sent as objects, but only to look at. */
export type SceneryId = 'war_tent' | 'ember_brazier';

/** `EntityFull.meta` of npcs and objects, as this viewer sees them. */
export interface InteractMeta {
  /** What F does here, or null when it does nothing for this player right now. */
  use: /** A lever, a chest, a page to read. */ 'fixture' | 'talk' | 'take' | 'deliver' | 'travel' | /** Set fire to a siege engine. */ 'burn' | /** Open the storehouse. */ 'bank' | /** Work on something a tale needs. */ 'work' | /** A find: what comes of it is in FINDS. */ 'find' | /** Take what grows or lies there. */ 'gather' | /** Work at it: opens the window of the trade. */ 'craft' | null;
  /** This viewer can do something with it right now. No prompt and no marker otherwise. */
  usable: boolean;
  /** Channel length; 0 = at once. */
  ms: number;
  /** Quest givers: the most urgent thing they have for this viewer. */
  quest: 'ready' | 'available' | 'active' | null;
  /** The same as a marker over the head: ? = ready, ! = available. */
  mark: '!' | '?' | null;
  /** People with names. */
  who?: PersonId;
  /** Shown under the name: what they are. */
  title?: string;
  /** What else they are there for, for a sign over the head: most useful first, separated by commas. */
  services?: string;
  /** Words for the key prompt, where the general ones will not do. */
  prompt?: string;
  /** Dungeons: what it is. Its state is in WireDungeon.used. */
  fixture?: string;
  /** Finds: which one. `ghost`: only there to be pressed F on. */
  find?: string; ghost?: boolean;
  /** Crafts: which node, or which trade is worked here. */
  node?: string; station?: string;
}

export interface SnapMsg {
  t: 'snap';
  tick: number;
  time: number;
  move: SelfMove;
  self?: Partial<SelfState>;
  enter?: EntityFull[];
  upd?: EntityDelta[];
  /** Only in a crowd: where those are who have moved, eighteen letters each (poses.ts). One string for each of BEATS: those one hears of in every step, in every second, fourth and eighth. Then `upd` says nothing of anybody's place. */
  mv?: readonly string[];
  leave?: number[];
  /** Only in every few snapshots. Somebody who comes near is in `enter` and thereby no longer in here. */
  afar?: AfarNews;
  ev?: GameEvent[];
}

export type ServerMsg =
  | WorldServerMsg
  | CivicServerMsg
  | { t: 'welcome'; id: number; zone: ZoneId; time: number; /** The clock on the server's wall, in ms: the hour of the day and the weather go by it. */ wall: number; tick: number; self: SelfState; you: EntityFull; inv: InventoryState; /** May give dev commands. Left out for everybody else. */ dev?: true; ephemeral: boolean }
  /** Moved to another zone or teleported: drop all entities and prediction history. */
  | { t: 'zone'; zone: ZoneId; x: number; z: number; yaw: number }
  | SnapMsg
  | { t: 'castResult'; req: number; ok: boolean; reason?: CastFailReason; queued?: boolean }
  | { t: 'inv'; inv: InventoryState }
  /** The character's bank, sent when a storehouse is opened and after every change. null = closed (walked away). */
  | { t: 'bank'; items: ItemInstance[] | null; size: number }
  | { t: 'pong'; c: number; s: number }
  /** Whole map on join, then only what changed. */
  | { t: 'world'; full: boolean; day: number; dayMs: number; nodes: WireNode[] }
  /** All sieges whenever one changes (meter at most ~1/s). Empty when the world is at peace. */
  | { t: 'sieges'; sieges: WireSiege[]; modifiers: WireModifier[] }
  /** The whole quest log whenever any part of it changes. */
  | { t: 'quests'; log: WireQuest[]; /** Carrying a supply crate for this quest: slower, dropped on death. */ carrying: string | null }
  /** Somebody with a name answers. The client closes the dialog by itself when one walks away. */
  | { t: 'talk'; npc: number; who: PersonId; text: string; /** It is an answer, or about what I have come for, and not small talk: to be read before anything else. */ said?: true; tales: TaleOffer[]; services: Service[]; /** What one can say to that. */ answers?: TaleAnswer[] }
  /** A merchant's counter. Stock and prices are shared data (VENDORS, vendorGear). null = closed (walked away). */
  | { t: 'shop'; npc: number; vendor: VendorId | null; /** What they ask, against the usual; left out: the usual. Things sold a moment ago are not part of it. */ rate?: number; /** Sold a moment ago, newest first; costs what was paid for it. */ buyback: ItemInstance[] }
  /** Lessons are shared data (LESSONS), what is known is in `self`. */
  | { t: 'trainer'; npc: number; open: boolean }
  /** Places seen so far. On joining, and when one is added. */
  | { t: 'places'; seen: PlaceId[] }
  /** The whole log of tales whenever any part of it changes, and the ids of those that are done. */
  | { t: 'tales'; log: WireTale[]; done: string[]; /** Work from boards done lately: seconds until it is posted again. */ resting?: Readonly<Record<string, number>> }
  /** Answer to interacting with a quest giver. */
  | { t: 'offers'; npc: number; node: NodeId; quests: QuestOffer[] }
  | PartyServerMsg
  | FriendServerMsg
  | BarterServerMsg
  | WarServerMsg
  | FrontServerMsg | ProvingServerMsg
  | TroubleServerMsg | CouncilServerMsg | HallServerMsg | AwayServerMsg | DeepServerMsg
  | { t: 'chat'; from: string; text: string; ch: 'say' | 'system' | 'crier' | 'party' }
  | { t: 'notice'; text: string; kind: 'info' | 'error' | 'zone' | 'quest' | 'siege' | /** Somebody or something says it whom one does not see. */ 'heard' }
  | { t: 'error'; code: string; message: string }
  | ContentServerMsg
  | FindServerMsg | CraftServerMsg
  | OwnerServerMsg;

export * from './protocol/content.ts';
export type * from './protocol/finds.ts';
export * from './protocol/dev.ts';
export type * from './protocol/crafts.ts';
export type * from './protocol/proving.ts';
export * from './protocol/talents.ts';
