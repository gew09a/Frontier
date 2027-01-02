import type { CraftState, TradeId } from '@frontier/shared/crafts';
/**
 * Seams between client modules. Each module implements or consumes these and nothing else of
 * its neighbours, so rendering, UI, audio and netcode can evolve independently.
 */
import type * as THREE from 'three';
import type { Graphics } from './render/graphics.ts';
import type { HudId } from './input/bindings.ts';
import type { CollisionWorld, Ability, ActionBar, Build, Talents, MobAffix, PlaceId, MoveMode, PersonId, Service, TaleAnswer, TaleOffer, VendorId, WireTale,
  CastFailReason, ClassId, EntityFull, EntityKind, EntityState, GameEvent, GearSlot, InventoryState, ItemInstance, NodeId, QuestOffer, SelfState, WireAura, WireCast, WireModifier, WireNode, WireQuest, WireSiege, ZoneDef, ZoneId, BarterCommand, WireBarter, FriendCommand, FriendServerMsg, WirePerson, PartyCommand, WireDungeon,
  FeedbackKind, ProvingClientMsg, FindServerMsg, FindState, FrameTimes, CivicAct, Fare, TownBook, TownService, WireTask, WireTown, WireHold, WireMarch, WireMateTale, WireSeeker,
} from '@frontier/shared';
import type { NodeId as FrontNodeId, WireConvoy, WirePicket, WireLand, WireNode as WireFrontNode, WireSquad, WireHall, WireTrouble, WireWarning } from '@frontier/shared/frontline';
import type { AccountQuestion, DevAccounts, DevHealth, DevLetter, DevPerson, OwnerServerMsg } from '@frontier/shared';
import type { ProvingView } from './game/proving.ts';
import type { RoomLine } from '@frontier/shared/proving';
import type { InviteView, PartyView, PingView } from './game/party/partyState.ts';

/** See ClientState.desk. */
export interface DeskView { readonly self: Extract<OwnerServerMsg, { t: 'devSelf' }>; readonly people: readonly DevPerson[] }

// ── State the presentation layer reads (never writes) ───────────────────────────

export interface ClientEntity {
  readonly id: number;
  readonly kind: EntityKind;
  /** Class id, enemy id, object def id. */
  readonly def: string;
  name: string;
  level: number;
  /** Rendered transform: interpolated for remotes, predicted + smoothed for self. y is world height. */
  x: number; y: number; z: number; yaw: number;
  /** 0 on the land, 1 and more in a cave below it. x is where he truly is, either way (shared/caves/under.ts); on the wire and for the collision world it is `onSheet`. */
  sheet?: number;
  /** Rendered horizontal speed (m/s) and velocity direction, for locomotion. */
  speed: number; vx: number; vz: number;
  grounded: boolean;
  /** On foot, swimming, diving or flying. Left out: on foot. */
  readonly mode?: MoveMode;
  /** Body of what it rides, or null. */
  readonly mount?: string | null;
  hp: number; maxHp: number;
  state: EntityState;
  target: number | null;
  cast: WireCast | null;
  auras: WireAura[];
  lootable: boolean;
  /** I can take its hide. */
  hide?: boolean;
  meta: Record<string, string | number | boolean | null>;
  isSelf: boolean;
  hostile: boolean;
  /** Last raw server record, for debugging. */
  net: EntityFull;
  /** Character visual, once built. */
  view: CharacterView | null;
}

/** Locally predicted cast/GCD so the UI reacts on key-down. Times are in server-clock ms. */
export interface PredictedCast { abil: string; start: number; end: number; confirmed: boolean }

/** The living map. A new object, with new WireNodes for whatever changed, after every 'world' message: compare by reference. */
export interface WorldView { readonly day: number; readonly dayMs: number; readonly nodes: ReadonlyMap<NodeId, WireNode> }
export interface QuestView { readonly log: readonly WireQuest[]; /** Quest whose supply crate I am carrying. */ readonly carrying: string | null }

/** Tales in my log, and those already told. A new object after every change. */
export interface TaleView { readonly log: readonly WireTale[]; readonly done: ReadonlySet<string>; /** Work from a board I have just done: when it is posted again, in performance.now(). */ readonly resting?: Readonly<Record<string, number>> }
/** Something under way: one line about how it stands, and where. */
export interface SceneView {
  readonly text: string; readonly at: { readonly x: number; readonly z: number; readonly r: number } | null;
  /** Something that happens to everybody here and is no quest: what it is called, and how far along (`of` 0: there is nothing to count). */
  readonly event: { readonly title: string; readonly done: number; readonly of: number } | null;
}
/** The counter I am standing at. Stock and prices are shared data. A new object after every change. */
export interface ShopView { readonly npc: number; readonly vendor: VendorId; readonly buyback: readonly ItemInstance[]; /** What they ask, against the usual. */ readonly rate: number }

/** What lies in my storehouse. A new object after every change. */
export interface BankView { readonly items: readonly ItemInstance[]; readonly size: number }

/** Settlements of the continent. A new object after every change. */
export interface TownsView {
  readonly all: ReadonlyMap<string, WireTown>;
  /** The book of the one I am asking about; null while I am not. */
  readonly book: TownBook | null;
  /** What I have taken off their notice boards. */
  readonly work: readonly WireTask[];
}

/** The Host's holds: all of them, as they are now, and the war parties on the road. */
export interface HoldNow extends WireHold { /** Client ms at which `ago` was true. */ at: number }
export interface WarView { readonly holds: ReadonlyMap<string, HoldNow>; readonly marches: readonly WireMarch[]; /** Client ms of the last word about them. */ readonly marchesAt: number }

/** The war for the Far Shore (docs/FRONTLINE.md): every node of every land, each land as a whole, and everybody on the road. */
export interface NodeNow extends WireFrontNode { /** Client ms at which its times were true. */ at: number }
export interface FrontView { readonly nodes: ReadonlyMap<FrontNodeId, NodeNow>; readonly lands: readonly WireLand[]; readonly convoys: readonly WireConvoy[]; /** Client ms of the last word about them. */ readonly convoysAt: number; /** The pickets by the roads, by id. */ readonly pickets: ReadonlyMap<string, WirePicket>; /** What I have done for a place of theirs since we came to it. */ readonly mine: ReadonlyMap<FrontNodeId, { readonly men: number; readonly goods: number }> }

/** Those who march with me, and until when I cannot blow the horn again; `at`: client ms at which its times were true. */
export interface SquadView { readonly squad: WireSquad; readonly again: number; readonly at: number }

/** My friends, requests and blocks, as last heard. `at`: performance.now() of that. A new object after every change. */
export type FriendsView = Omit<Extract<FriendServerMsg, { t: 'friends' }>, 't'> & { readonly at: number };

export interface ClientState {
  readonly connected: boolean;
  readonly zone: ZoneId | null;
  readonly zoneDef: ZoneDef | null;
  readonly entities: ReadonlyMap<number, ClientEntity>;
  readonly me: ClientEntity | null;
  readonly classId: ClassId | null;
  readonly self: SelfState | null;
  readonly inv: InventoryState | null;
  /** Class, abilities and talents in one: what the shared rules ask for. The same object until one of them changes. */
  readonly build: Build | null;
  /** An ability as I would use it this moment: rank, talents, and whatever I wear that it gets something out of. Null: not my class's. */
  ability(id: string): Ability | null;
  /** What lies where on my bar. My own changes show at once, before the server has answered. The same object until something moves. */
  readonly bar: ActionBar;
  readonly targetId: number | null;
  readonly target: ClientEntity | null;
  readonly hoverId: number | null;
  /** Prediction-aware view of the bar: use these, not `self`, for sweeps. */
  readonly gcdEnd: number;
  readonly gcdStart: number;
  cooldownEnd(abil: string): number;
  readonly cast: PredictedCast | null;
  readonly queued: string | null;
  /** Estimated server time right now (ms). */
  serverNow(): number;
  readonly ping: number;
  readonly dev: boolean;
  /** The match of the Proving Ground, and what came of its rounds. Null everywhere else. */
  readonly proving: ProvingView | null;
  /** All the rooms of the Proving Ground, mine too. */
  readonly rooms: readonly RoomLine[];
  /** For the one who runs the game: what he has switched on, and everybody who is playing. Null: I am not he, and the server has not said a word about it. */
  readonly desk: DeskView | null;
  readonly ephemeral: boolean;
  /** Null in zones without nodes, and until the server has sent the map. */
  readonly world: WorldView | null;
  readonly quests: QuestView;
  /** null while I am not standing at an open storehouse. */
  readonly bank: BankView | null;
  readonly tales: TaleView;
  /** The place I am in, in Briarvale or on the continent; null elsewhere and in open country. Sticky at the border. */
  readonly area: PlaceId | null;
  /** Places I have been to. */
  readonly seen: ReadonlySet<PlaceId>;
  /** What is going on that I am part of, by the quest it belongs to: a place to hold, somebody to walk with. */
  readonly scenes: ReadonlyMap<string, SceneView>;
  /** Waystones of the continent I have touched, by site id. */
  readonly ways: ReadonlySet<string>;
  /** Finds of the continent I have been told of (0), found (1), done with (2), or brought word of (3), by id. */
  readonly finds: ReadonlyMap<string, FindState>;
  /** What I know of making things. The same object until it changes. */
  readonly crafts: CraftState;
  readonly towns: TownsView;
  readonly war: WarView;
  /** Null anywhere but on the Far Shore. */
  readonly front: FrontView | null;
  readonly squad: SquadView;
  /** What goes on behind the lines over there; elsewhere nothing. */
  readonly trouble: readonly WireTrouble[];
  /** "Behind the lines" (shared frontline/deep): whether it is on, and who of theirs is after help or after us. */ readonly deep: import('@frontier/shared/frontline').DeepView;
  /** I go crouched: my own key at once, then what the server says. */ readonly low: boolean;
  /** Somebody near could see me: how much he does, in tenths, and how well I am hidden where I am. Null: nobody is near, or I walk upright. */ readonly sneak: { readonly seen: number; readonly cover: 0 | 1 | 2 } | null;
  /** What I have lost by falling behind their line, in words, and when (performance.now). */ readonly lost: { readonly text: string; readonly at: number } | null;
  /** The great ones that are about, and roughly where. */ readonly great: readonly import('@frontier/shared/frontline').WireGreat[];
  /** My own camp, if there is one. */ readonly ownCamp: import('@frontier/shared/frontline').WireOwnCamp | null;
  /** How it stands with the halls over there, and when that was said (performance.now): their cold runs on. */
  readonly halls: { readonly list: readonly WireHall[]; readonly at: number };
  /** What is announced and what is paid for over there, and when I heard of it (performance.now). */
  readonly council: { readonly list: readonly WireWarning[]; readonly at: number };
  /** Id of the settlement I am in: between its houses, not only in its country. Sticky at the edge. */
  readonly town: string | null;
  /** null while no merchant is serving me. */
  readonly shop: ShopView | null;
  /** Entity id of the trainer who is teaching me; null while none is. Lessons are shared data, what I know is self.known. */
  readonly trainer: number | null;
  /** Every siege in the world, also while I am elsewhere. New arrays after every 'sieges' message; empty in peace. */
  readonly sieges: readonly WireSiege[];
  readonly modifiers: readonly WireModifier[];
  /** Node whose influence I am standing in. Sticky at the border, so a banner cannot flicker. */
  readonly currentNode: NodeId | null;
  /** null while I am on my own. */
  readonly party: PartyView | null;
  /** How far the others of it are with what I have in my log too. */
  readonly mateTales: readonly WireMateTale[];
  /** Who is looking for company, me among them (party/seek.ts of the server). */
  readonly seekers: readonly WireSeeker[];
  /** Where we have just pointed on the map of the land I am in. A new array with every ping; whether one is over is for its `at` to say. */
  readonly pings: readonly PingView[];
  /** Somebody wants me in theirs. */
  readonly invite: InviteView | null;
  /** Somebody would like to trade with me. */
  readonly barterAsk: InviteView | null;
  /** What lies on the table between me and another player. A new object after every change. */
  readonly barter: WireBarter | null;
  /** null until the server has said. */
  readonly friends: FriendsView | null;
  /** Who else is playing; null while I am not looking. */
  readonly around: readonly WirePerson[] | null;
  /** Doors, water, bosses of the dungeon I am in; null outside. A new object after every change. */
  readonly dungeon: WireDungeon | null;
  /** What F would use or loot right now, or null. Show the prompt for this and it can never disagree with the key. */
  readonly interactId: number | null;
}

// ── Things the UI/input layer can ask for ───────────────────────────────────────

export interface Intents {
  /** Whatever lies in this place of the bar, 0 to 23. `onSelf`: on myself, where that makes sense. */
  useSlot(slot: number, onSelf?: boolean): void;
  setBar(bar: ActionBar): void;
  /** The whole set as it should be. The answer is a new state.build. */
  learnTalents(talents: Talents): void;
  /** Forget all of them, at a trainer. */
  respec(): void;
  /** Something about the match of the Proving Ground. */
  proving(m: ProvingClientMsg): void;
  castAbility(abil: string, targetOverride?: number | null): void;
  stopCast(): void;
  setTarget(id: number | null): void;
  targetNearest(): void;
  toggleAuto(): void;
  interact(id: number): void;
  loot(id: number): void;
  /** `place`: which finger; left out, wherever it makes most sense. */
  equip(uid: string, place?: GearSlot): void;
  /** `at`: which square of the bag. */
  unequip(slot: GearSlot, at?: number): void;
  swapWorn(a: GearSlot, b: GearSlot): void;
  destroyItem(uid: string): void;
  moveItem(uid: string, to: number): void;
  sortBag(): void;
  /** `rewardChoice`: handing in, which of the things offered. */
  quest(action: 'accept' | 'abandon' | 'turnin', questId: string, rewardChoice?: number): void;
  /** Between bag and storehouse; the answer is a new state.bank and state.inv. */
  bank(action: 'deposit' | 'withdraw', uid: string): void;
  /** Something other than a quest from the person I am talking to. Answers: state.shop, state.trainer, or an aura. */
  service(npc: number, what: Service): void;
  /** What a quest gives me to say to them: `goal` is its place in the list. The answer is another word from them. */
  answer(npc: number, tale: string, goal: number): void;
  /** A good, or the uid of a piece on sale. */
  buy(id: string, n?: number): void;
  /** A good, or the uid of something in the bag. */
  sell(id: string, n?: number): void;
  buyBack(uid: string): void;
  sellJunk(): void;
  /** A smith mends everything I wear. */
  repair(): void;
  train(abil: string): void;
  /** Eat or drink, or get on a horse. */
  useGood(id: string): void;
  /** The war horn: calls some of the nearest garrison, or sends them home. */
  horn(): void;
  /** Brought to somebody of a place of ours: so many pieces of a material, or a piece of gear out of the bag. */
  give(npc: number, id: string, n: number): void;
  spare(npc: number, uid: string): void;
  /** Down from the horse I sit on, or up on the one I rode last. */
  ride(): void;
  /** On foot: crouch, or stand up again. The Crossing only, with "behind the lines" on. */
  crouch(): void;
  /** What a quest gave me, on an enemy that is nearly beaten or on its body. */
  tool(tale: string, target: number): void;
  /** From the waystone I stand at to another one I know. */
  way(to: string): void;
  /** At an anvil or bench: have this made of that. `tale`: for whoever asks for it in a quest. */
  craft(what: { npc: number; trade: TradeId; pattern: string; of: string; cut: string; tale?: string }): void;
  takeTrade(npc: number, trade: TradeId): void;
  /** The second world: what our places have put by for me, at this bench. */
  takeShares(npc: number): void;
  /** The second world: a mark onto a thing of mine at this bench; null: the one that is on it comes off. */
  mark(npc: number, uid: string, mark: string | null): void;
  leaveTrade(trade: TradeId): void;
  /** At a find: do the nth thing one may do there. The answer is 'local:meet'. */
  find(npc: number, pick: number): void;
  /** Everything about settlements. Answers come as state.towns. */
  civic(act: CivicAct): void;
  /** Dev: up on a mount, or down from it; without `on` the other way round from now. */
  fly(on?: boolean): void;
  respawn(): void;
  chat(text: string): void;
  party(cmd: PartyCommand): void;
  /** Show my party a place in the land I am in: for a moment, or as the way to go. `null` takes my waypoint away. */
  ping(x: number, z: number): void;
  waypoint(at: { x: number; z: number } | null): void;
  /** Answers: 'local:friendWord', state.friends, state.around. */
  friend(cmd: FriendCommand): void;
  /** Trading with another player. Answers: state.barter, state.barterAsk. */
  barter(cmd: BarterCommand): void;
  /** `to` null: the text begins with the name. */
  whisper(to: string | null, text: string): void;
  /** Me is 0, the others follow as state.party lists them. Somebody out of sight cannot be targeted. */
  targetMember(index: number): void;
  dev(cmd: import('@frontier/shared').DevCommand): void;
}

// ── Events ──────────────────────────────────────────────────────────────────────

/** Server events plus things only this client knows. UI, VFX and audio subscribe to these. */
export type ClientEvent =
  | GameEvent
  /** Key-down on an ability that passed local checks: play feedback NOW, before the server answers. */
  | { e: 'local:cast'; abil: string; target: number | null; instant: boolean }
  | { e: 'local:castFail'; abil: string; reason: CastFailReason }
  /** Server refused something we predicted: undo it quietly. */
  | { e: 'local:rollback'; abil: string }
  | { e: 'local:castEnd'; abil: string; completed: boolean }
  | { e: 'local:target'; id: number | null }
  | { e: 'local:footstep'; id: number; x: number; y: number; z: number }
  /** The hammer has landed, the axe has gone in: whoever is busy with something is at the loud part of it. */
  | { e: 'local:work'; id: number }
  /** A wing has come down once. `def` names the flyer, mount or not; `size` is its height in metres. */
  | { e: 'local:wingbeat'; id: number; def: string; size: number; x: number; y: number; z: number }
  /** Somebody has made a stroke, on the water or below it. */
  | { e: 'local:stroke'; id: number; x: number; y: number; z: number; under: boolean }
  /** Into deep water with a splash, under, up again, or a breath let go down there. */
  | { e: 'local:water'; id: number; what: 'plunge' | 'stroke' | 'under' | 'up' | 'breath'; x: number; y: number; z: number }
  | { e: 'local:jump' }
  | { e: 'local:land'; speed: number }
  | { e: 'local:zone'; zone: ZoneId }
  /** The curtain has lifted: the zone I am in can be seen now. */
  | { e: 'local:arrived' }
  | { e: 'local:inventory' }
  /** state.world has been replaced; `changed` lists every node on the first message after joining. */
  | { e: 'local:world'; changed: readonly NodeId[] }
  | { e: 'local:quests' }
  /** state.bank has been replaced: opened, changed, or closed. */
  | { e: 'local:bank' }
  /** state.sieges and state.modifiers have been replaced. */
  | { e: 'local:sieges' }
  /** A quest giver answered: open the dialog. */
  | { e: 'local:offers'; npc: number; node: NodeId; quests: readonly QuestOffer[] }
  /** Somebody with a name answered: open the dialog. */
  | { e: 'local:talk'; npc: number; who: PersonId; text: string; said?: true; tales: readonly TaleOffer[]; services: readonly Service[]; answers?: readonly TaleAnswer[] }
  /** state.tales has been replaced. */
  | { e: 'local:tales' }
  /** state.shop has been replaced: opened, changed, or closed. */
  | { e: 'local:shop' }
  /** state.trainer has changed. */
  | { e: 'local:trainer' }
  /** state.seen has been replaced. */
  | { e: 'local:places' }
  /** state.party has been replaced. */
  | { e: 'local:party' }
  | { e: 'local:seekers' }
  /** One of us has pointed at something: see state.pings. */
  | { e: 'local:partyPing' }
  /** state.invite has been replaced. */
  | { e: 'local:invite' }
  /** state.barterAsk has been replaced. */
  | { e: 'local:barterAsk' }
  /** state.barter has been replaced. */
  | { e: 'local:barter' }
  /** state.friends has been replaced. */
  | { e: 'local:friends' }
  /** state.around has been replaced. */
  | { e: 'local:around' }
  /** What became of something I wanted from somebody. */
  | { e: 'local:friendWord'; ok: boolean; text: string }
  /** Said to me alone; `out`: said by me. */
  /** The desk of the one who runs the game: something on it was switched, or everybody who is playing has been told anew. */
  | { e: 'local:desk' } | { e: 'local:deskPeople' } | { e: 'local:devHealth'; health: DevHealth } | { e: 'local:devLetters'; letters: readonly DevLetter[] } | { e: 'local:devAccounts'; to: AccountQuestion; list: DevAccounts | null }
  /** The hour or the weather over everybody has been set, or given back. */
  | { e: 'local:sky'; held: boolean }
  | { e: 'local:whisper'; name: string; text: string; out: boolean }
  /** state.dungeon has been replaced. */
  | { e: 'local:dungeon'; was: WireDungeon | null }
  /** I am reading something that is written down in a dungeon: id of a FixtureDef. */
  | { e: 'local:read'; fixture: string }
  /** Right click on a player: what can be done with them. */
  | { e: 'local:person'; id: number }
  /** state.scenes has been replaced; `text` is the news, null when it is over. */
  | { e: 'local:scene'; tale: string; text: string | null; /** An event is over, and this is how it came out. */ end?: { title: string; how: 'good' | 'bad' } }
  /** state.ways has been replaced. `open`: I am asking a waystone to take me somewhere. */
  /** state.towns has been replaced. `from`: the stage it had, null when I hear of it for the first time; `to` 0: it is gone. */
  | { e: 'local:towns'; changes: readonly { id: string; from: number | null; to: number }[] }
  /** state.war.holds has been replaced. `from`: who had it before; the same as now if only its strength has changed. */
  | { e: 'local:war'; changes: readonly { id: string; from: 'host' | 'free'; to: 'host' | 'free' }[] }
  /** state.front has been replaced: nodes, or who is on the road. */
  | { e: 'local:front'; nodes: boolean }
  /** state.trouble has been replaced. */
  | { e: 'local:trouble' }
  | { e: 'local:deep' }
  /** I have crossed their line, and a trip begins (shared frontline/deep/trip.ts). */
  | { e: 'local:trip' }
  /** Down on my knees, or up again: my own key, before the server has said anything. */
  | { e: 'local:crouch'; on: boolean }
  /** state.proving has been replaced. `report`: because a round is over and everybody's deeds have come. */
  | { e: 'local:proving'; report: boolean }
  /** state.halls has been replaced. */
  | { e: 'local:halls' }
  /** Somebody at a node of ours takes what I have brought. */
  | { e: 'local:depot'; npc: number; node: string }
  /** I have been away, and this has happened in the war meanwhile. */
  | { e: 'local:away'; ms: number; lines: readonly { readonly text: string; readonly ago: number; readonly bad?: true }[]; front: string }
  /** state.war.marches has been replaced. */
  | { e: 'local:marches' }
  /** state.towns.book has been replaced. `page`: I have asked for it, so open it there. */
  | { e: 'local:townbook'; page: 'town' | 'work' | null }
  /** state.towns.work has been replaced. */
  | { e: 'local:townwork' }
  /** Somebody in a settlement answered: open the dialog. */
  | { e: 'local:townfolk'; npc: number; town: string; name: string; title: string; text: string; services: readonly TownService[]; fares: readonly Fare[] }
  /** state.finds has been replaced. */
  | { e: 'local:finds' }
  /** I stand at a find and read, or something came of what I did there. */
  | { e: 'local:meet'; m: Extract<FindServerMsg, { t: 'meet' }> }
  | { e: 'local:ways'; open: { npc: number; here: string } | null }
  /** A place on the bar with something to eat or drink in it was used. */
  | { e: 'local:useGood'; entry: string }
  /** Something of the HUD's own was asked for with the mouse (its keys it hears itself, see ui/keys.ts). */
  | { e: 'local:hud'; id: HudId }
  /** state.build has been replaced: something learned, forgotten or grown. */
  | { e: 'local:build' }
  /** state.bar has been replaced. */
  | { e: 'local:bar' }
  /** state.crafts has been replaced. */
  | { e: 'local:crafts' }
  /** I stand at an anvil, or have asked whoever it belongs to. */
  | { e: 'local:workshop'; npc: number; trade: TradeId }
  /** Look at this mark (the second world, windows/marks.ts). */
  | { e: 'local:mark'; id: string }
  /** Somebody's work has landed a blow: the nth of three. `node`: on what lies there to be taken. */
  | { e: 'local:beat'; id: number; abil: string; n: number; x: number; y: number; z: number; node?: string }
  | { e: 'local:notice'; text: string; kind: 'info' | 'error' | 'zone' | 'quest' | 'siege' | 'heard' }
  | { e: 'local:chat'; from: string; text: string; ch: 'say' | 'system' | 'crier' | 'party' };

export type ClientEventOf<E extends ClientEvent['e']> = Extract<ClientEvent, { e: E }>;

export interface EventBus {
  on<E extends ClientEvent['e']>(type: E, fn: (ev: ClientEventOf<E>) => void): () => void;
  emit(ev: ClientEvent): void;
}

// ── Characters ──────────────────────────────────────────────────────────────────

export type CharacterAction =
  | 'attack' | 'attack2' | 'cut' | 'swing' | 'bash' | 'slam' | 'shout' | 'throw' | 'shoot' | 'nova' | 'dash' | 'bless' | 'hit' | 'jump' | 'loot';

export type AnchorName = 'head' | 'chest' | 'handR' | 'handL' | 'muzzle' | 'feet';

export interface CharacterView {
  readonly object: THREE.Object3D;
  /** World-space height of the top of the head incl. scale; nameplates sit above it. */
  readonly height: number;
  readonly radius: number;
  /** One-shot upper-body action. Must read clearly within ~120 ms of the call. */
  play(action: CharacterAction, durationMs?: number): void;
  /** Looping cast pose with school-coloured hand glow, or null to stop. progress 0..1. */
  setCasting(cast: { school: import('@frontier/shared').School; kind: string } | null, progress?: number): void;
  setCombat(inCombat: boolean): void;
  setDead(dead: boolean, instant?: boolean): void;
  /** Brief white-hot flash; strength 0..1. */
  flash(strength?: number): void;
  setStealthTint(color: number | null): void;
  setHighlight(on: boolean): void;
  /** A dungeon master's affix on this enemy; `roused` while its frenzy is up. Cheap to call every frame. */
  setAffix?(affix: MobAffix | null, roused?: boolean): void;
  /** A tool in the hand instead of whatever is worn there, or null: a look of the wardrobe's own, `mainhand/tool_pick/iron`. */
  setTool?(look: string | null): void;
  /** Show or hide a supply crate in the arms. */
  setCarrying?(on: boolean): void;
  /** Goes and stands crouched. */
  setLow?(on: boolean): void;
  /** Players: change clothes. What is worn stays on until the new things are ready. `now`: no waiting. */
  setGear?(gear: Readonly<Partial<Record<string, string>>> | null, now?: boolean): void;
  /** Called every frame by the renderer. speed m/s; moveAngle = movement direction relative to facing (radians). */
  update(dt: number, motion: { speed: number; moveAngle: number; grounded: boolean; vy: number; /** On its wings, for bodies that have some: beats, banks and glides by itself. */ flying?: boolean; /** 1 on the surface of deep water, 2 below it. */ swim?: number }): void;
  getAnchor(name: AnchorName, out: THREE.Vector3): THREE.Vector3;
  dispose(): void;
}

export interface CharacterDesc {
  kind: EntityKind; def: string; seed: number; scale: number; level: number;
  /** Townspeople: what he is called. Whoever has a name looks the same tomorrow (render/models/cast/town.ts). */
  name?: string;
  /** As in `EntityFull.gear`. Players: slot → look; missing or null: the class as everybody knows it. */
  gear?: Readonly<Partial<Record<string, string>>> | null;
  /** Players: do not make the clothes on the spot. Nobody is seen until they are done, a few frames later. */
  later?: boolean;
  /** If a better body is on its way (render/models), nobody is made in its place: he comes into sight with that one, a moment later. */
  wait?: boolean;
  /** Players: a tool instead of what is in their hands, a look of the wardrobe's own. */
  tool?: string | null;
  /** Players: a crate on the back. */
  pack?: boolean;
  /** Stands on a stage of its own, not in the world: drawn in full however far away the player is. */
  close?: boolean;
  /** Colour laid over the body; left out, the one of the enemy's definition. */
  tint?: readonly [hex: string, k: number];
}
/** render/characters/index.ts exports `createCharacter: CreateCharacter`. */
export type CreateCharacter = (desc: CharacterDesc) => CharacterView;

/** What is round somebody, for the camera (render/env/closed.ts): one of these. */
export interface Closed {
  /** Rock and vaults, which stay where they are, and so the camera stays inside: how low and how high a lens of this thickness may be over a place. lo > hi: rock, wall. */
  air?(world: CollisionWorld, x: number, z: number, thick: number, out: { lo: number; hi: number }): void;
  /** A passage that climbs and sinks: so much may the line to the lens lie under level, or steeper than the hand holds it, before the lens comes nearer (metres up per metre back). Left out: not at all; then the picture never tilts of itself except under a low roof. */
  leans?: number;
  /** A house, whose walls make way: how high the ceiling hangs over a place, minus infinity beyond the walls. The camera comes nearer as far as it helps. */
  ceiling?(x: number, z: number): number;
  /** The open sky, but a cliff stands right beside one. The lens hangs where it hangs outside, only it does not cut into the rock, not for one picture. */
  firm?: true;
}

// ── Environment ─────────────────────────────────────────────────────────────────

export interface EnvironmentView {
  readonly object: THREE.Object3D;
  readonly sun: THREE.DirectionalLight;
  /** Fog/background/ambient mood; may be sampled by the renderer each frame. */
  readonly mood: { sky: THREE.Color; fog: THREE.Color; fogNear: number; fogFar: number; exposure: number; /** How far the camera sees, metres. Left out: 900. */ viewFar?: number; /** And from where on. Left out: 0.1. */ viewNear?: number; /** Metres from the ground up to the eye: from above one sees further, also where sight is short (render/graphics.ts). */ viewHigh?: number };
  /** Zones with nodes: build or rebuild what changed. Called with the full map every time it changes. */
  setNodes?(nodes: ReadonlyMap<NodeId, WireNode>): void;
  /** Running sieges: sky, haze and camp smoke. Call whenever the list changes. */
  setSieges?(sieges: readonly WireSiege[]): void;
  /** Dungeons: doors, water and bosses as they are now. `now` is the server's clock. */
  setDungeon?(state: WireDungeon | null, now: () => number): void;
  /** What somebody who is only drawn has just said to himself beside me, once. */
  said?(): string | null;
  /** Under a roof, in a cave: what is round somebody who stands there, for the camera. Null: the open sky. The same room is the same object every time. */
  closed?(x: number, z: number): Closed | null;
  /** Dungeons: can somebody at this place be seen at all from the room one is in? Left out: always. */
  sees?(x: number, z: number, /** Which sheet of the map it is on (shared/src/caves/under.ts). */ sheet?: number): boolean;
  /** Which sheet one is on oneself: 0 the land, above that a cave. Every picture, before `closed` is asked. */
  setSheet?(sheet: number): void;
  /** `focus` is where the player stands; `camera` what the picture is taken with, already in place for this frame. */
  update(dt: number, timeSec: number, focus: THREE.Vector3, camera?: THREE.PerspectiveCamera): void;
  /** Lands too big to be there as a whole: how much of them to draw, 0 as little as a slow machine needs, 2 all of it, 3 more than that. */
  setDetail?(level: 0 | 1 | 2 | 3): void;
  /** The same lands, when somebody turns up far from where they were a moment ago: how much of the place is there. Below 1 a cover should hide it. */
  readonly arrived?: number;
  /** For tests and tools: how many things that somebody has built stand within r of a place and are drawn. */
  standsWithin?(x: number, z: number, r: number): number;
  dispose(): void;
}
/** render/env/index.ts and render/env/frontier/index.ts each export one. */
export type CreateEnvironment = (zone: ZoneDef) => EnvironmentView;

// ── Plug-ins mounted by Game (M2+) ──────────────────────────────────────────────

export interface GameContext {
  state: ClientState;
  intents: Intents;
  bus: EventBus;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  uiRoot: HTMLElement;
  /** Add camera trauma 0..1 (screen shake). */
  shake(amount: number): void;
  /** Freeze only the two characters' animation for `ms`. Never pauses sim or input. */
  hitStop(ids: readonly number[], ms: number): void;
  groundHeight(x: number, z: number): number;
  /** World → CSS pixels. Returns false when behind the camera. */
  project(x: number, y: number, z: number, out: { x: number; y: number; depth: number }): boolean;
  /** Disconnect and go back to character select. Disposes every module, the caller included. Absent in previews. */
  leaveWorld?(): void;
  /** Sends a few words to the developer. Null: they have arrived; else a sentence that says why not. Absent in previews. */
  tellDeveloper?(note: FeedbackNote): Promise<string | null>;
  settings: ClientSettings;
}
/** `about`: what the HUD knows and the server does not. Null when nothing is to go along. */
export interface FeedbackNote { kind: FeedbackKind; text: string; about: { quest: string | null; frame: FrameTimes | null } | null }

export interface ClientSettings { master: number; sfx: number; shake: boolean; reduceFlashing: boolean; shadows: boolean; /** The last pass over the picture: soft shade in corners, glow around fire. */ effects: boolean; /** Showers, snow and dust that come and go. */ weather: boolean; mouseSensitivity: number; /** How much of the picture this machine is asked for (render/graphics.ts). */ graphics: Graphics; /** How fine the world is painted: a share of the screen's own points to each side, 0 or nothing for "find it out" (render/size.ts). */ resolution?: number; /** He has chosen one of the levels himself, "auto" included. */ picked?: boolean }

export interface GameModule {
  update(dt: number, nowMs: number): void;
  dispose(): void;
}
/** Each of ui/index.ts, render/vfx/index.ts, audio/index.ts exports a `create…: CreateModule`. */
export type CreateModule = (ctx: GameContext) => GameModule;
