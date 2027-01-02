import { sheetOf, trueX } from '@frontier/shared';
import { NO_DEEP, tellFront, tellPickets, type DeepView, withKnack, withMarks, type WireHall, type WireGreat, type WireOwnCamp, type WireTrouble, type WireWarning, SNEAK_AURA } from '@frontier/shared/frontline';
import { NO_CRAFTS, type CraftState } from '@frontier/shared/crafts';
import {
  readPoses, AFAR_EVERY_TICKS, AT_HOME, AREAS, AURAS, CLASSES, ENEMIES, HOLDS, NODES, PLACES, PLAYER_RADIUS, ZONES, areaAt, startOf, defaultBar, empowering, nodeAt, placeAt, placeReach, plainBuild, resolveAbility, sameBar,
  ON_FOOT, TICK_MS, type Doing, type Ability, type ActionBar, type Build, type WireAura, type AreaId, type MoveMode, type PlaceId, type ClassId, type EnemyDef, type EnemyId, type EntityAfar, type EntityDelta, type EntityFull, type EntityKind, type ProvingServerMsg, type PoseAfar, type EntityState, type InventoryState, type NodeId, type SelfState, type ServerMsg, type WireModifier, type WireNode, type WireSiege, type WireDungeon, type WireBarter, type WirePerson, type WireMateTale, type WireSeeker, type WireVitals, type FindState, type ZoneDef, type ZoneId,
} from '@frontier/shared';
import type { BankView, ClientEntity, ClientState, DeskView, FriendsView, PredictedCast, QuestView, SceneView, ShopView, TaleView, TownsView, FrontView, SquadView, WarView, WorldView } from '../contracts.ts';
import type { FrontierCharacter } from '../render/characters/index.ts';
import { townRadius } from './townGround.ts';
import { EntityTrack } from '../net/Interpolation.ts';
import type { InviteView, PartyView, PingView } from './party/partyState.ts';
import type { RoomLine } from '@frontier/shared/proving';
import { areRivals, heard, type ProvingView } from './proving.ts';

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
  mode: MoveMode;
  mount: string | null;
  /** What the view was last told, so poses are only set when they change. */
  shownState: EntityState | null;
  shownCast: boolean;
  shownStun: boolean;
  /** Fixtures: used up, as far as I am concerned. */
  spent: boolean;
  shownCarry: boolean;
  shownLow: boolean;
  /** The tool in its hand, and when it may be put away. */
  shownTool?: string | null; toolUntil?: number;
  shownDoing: Doing | null;
  /** The outfit the view has been told about; compared by reference. */
  shownGear: EntityFull['gear'];
  /** Foot touchdowns already turned into footsteps. */
  footfalls: number;
  /** Seconds of animation not yet played; see Actors. */
  poseDebt: number;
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
  /** The mount its view sits on already; see Actors.seat. */
  seatedOn: string | null;
  /** In a room of a dungeon that cannot be seen from where one is: not drawn. */
  unseen: boolean;
  /** Too far away to have to do with: it is in `GameState.afar`, and only drawn. */
  isAfar: boolean;
  /** So much further in the past than the others it is drawn, ms: one hears less often of whoever is far away. */
  lag: number;
  /** Ms between two words about it. */
  beat: number;
  /** How much of its body has been woven into the picture, 0 to 1; see Actors. */
  there: number;
  /** Its body has to be put in its place again, whether it has moved or not: a new one, or another that carries it. */
  moved: boolean;
  /** It has stood on the ground of this world at least once. */
  placed: boolean;
}

/** The server is believed again after this long, whatever became of my own change. */
const BAR_WAIT_MS = 2500, SPENT_WAIT_MS = 1200;
const EMPTY_BAR: ActionBar = defaultBar({});
const NO_QUESTS: QuestView = { log: [], carrying: null };
const NO_TOWNS: TownsView = { all: new Map(), book: null, work: [] };
const NO_TALES: TaleView = { log: [], done: new Set() };
const NO_SCENES: ReadonlyMap<string, SceneView> = new Map();
const NOTHING_ON: WireAura[] = [];
/** Drawn far enough in the past that the next word about him is there before it is needed; the first tick of that is in the delay everybody has. */
export const lagOf = (beat: number): number => Math.max(0, beat - TICK_MS);
/** How far past a node's border you go before it lets go of you, and how much nearer another one must be to take over. */
const BORDER_M = 6;

export interface StateSources {
  serverNow(): number;
  ping(): number;
  gcdStart(): number;
  gcdEnd(): number;
  cooldownEnd(abil: string): number;
  cast(): PredictedCast | null;
  queued(): string | null;
}

/** Somebody's companion: it follows, bites, and is never in the way of a click. */
export const isHound = (def: string): boolean => def === 'hound' || def === 'hound_pale';
const HOUND_SCALE = 0.86;
/** One of the lake's, and not a big one. */
const isSmall = (def: string): boolean => def === 'bogling_netted' || def === 'bogling_boots', SMALL_SCALE = 0.72;

/** The world begins with every hold in the Host's hands. */
const PEACE: WarView = { holds: new Map(HOLDS.map((h) => [h.id, { id: h.id, owner: 'host', strength: startOf(h), at: 0 }])), marches: [], marchesAt: 0 };

export class GameState implements ClientState {
  connected = false;
  zone: ZoneId | null = null;
  zoneDef: ZoneDef | null = null;
  readonly entities = new Map<number, GameEntity>();
  /**
   * Those further off than the server's snapshot reaches. They have a place, a body and nothing else. A list of its own, so that
   * nothing that looks for a target, a name or a sound among `entities` has to know that they exist.
   */
  readonly afar = new Map<number, GameEntity>();
  /** Server time of the last word about them. */
  afarAt = 0;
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
  desk: DeskView | null = null;
  proving: ProvingView | null = null;
  /** All the rooms of the Proving Ground, mine too. */
  rooms: readonly RoomLine[] = [];
  ephemeral = false;
  quests: QuestView = NO_QUESTS;
  bank: BankView | null = null;
  tales: TaleView = NO_TALES;
  seen: ReadonlySet<PlaceId> = new Set();
  scenes: ReadonlyMap<string, SceneView> = NO_SCENES;
  ways: ReadonlySet<string> = new Set();
  finds: ReadonlyMap<string, FindState> = new Map();
  crafts: CraftState = NO_CRAFTS;
  towns: TownsView = NO_TOWNS;
  war: WarView = PEACE;
  front: FrontView | null = null;
  squad: SquadView = { squad: null, again: 0, at: 0 };
  trouble: readonly WireTrouble[] = [];
  deep: DeepView = NO_DEEP;
  sneak: { readonly seen: number; readonly cover: 0 | 1 | 2 } | null = null;
  lost: { readonly text: string; readonly at: number } | null = null;
  /** My own key, until the server has answered or the time for it is over. */ lowWish: { readonly on: boolean; readonly until: number } | null = null;
  get low(): boolean { const is = this.me?.auras.some((a) => a.id === SNEAK_AURA) ?? false, w = this.lowWish; if (w && (w.on === is || performance.now() > w.until)) this.lowWish = null; return this.lowWish?.on ?? is; }
  /** The great ones that are about, and roughly where. */ great: readonly WireGreat[] = [];
  ownCamp: WireOwnCamp | null = null;
  halls: { readonly list: readonly WireHall[]; readonly at: number } = { list: [], at: 0 };
  council: { readonly list: readonly WireWarning[]; readonly at: number } = { list: [], at: 0 };
  town: string | null = null;
  shop: ShopView | null = null;
  trainer: number | null = null;
  area: PlaceId | null = null;
  sieges: readonly WireSiege[] = [];
  modifiers: readonly WireModifier[] = [];
  currentNode: NodeId | null = null;
  interactId: number | null = null;
  party: PartyView | null = null;
  pings: readonly PingView[] = [];
  invite: InviteView | null = null;
  barterAsk: InviteView | null = null;
  barter: WireBarter | null = null;
  friends: FriendsView | null = null;
  around: readonly WirePerson[] | null = null;
  dungeon: WireDungeon | null = null;
  /** How far the others of my party are with what I have in my log too. */
  mateTales: readonly WireMateTale[] = [];
  seekers: readonly WireSeeker[] = [];
  /** The newest vitals, for a roster that comes after them. */
  vitals: readonly WireVitals[] = [];
  /** The map outlives a visit to the sandbox: after joining, the server only sends what changes. */
  private map: WorldView | null = null;

  private shownFrom: SelfState | null = null;
  private made: Build | null = null;
  /** My own layout until the server has said the same, and when I sent it. */
  private laid: { bar: ActionBar; at: number } | null = null;
  /** Boons I have used up that the server still lists: with how many stacks at that time, and when. */
  private readonly spent = new Map<string, { n: number; at: number }>();
  private worn: { from: readonly WireAura[] | null; ids: readonly string[]; dirty: boolean } = { from: null, ids: [], dirty: false };
  private readonly src: StateSources;

  constructor(src: StateSources) { this.src = src; }

  get classId(): ClassId | null { return this.me && this.me.def in CLASSES ? (this.me.def as ClassId) : null; }
  get build(): Build | null {
    const t = this.truth, classId = this.classId;
    if (!t || !classId) return null;
    const talents = AT_HOME ? t.talents : withMarks(classId, withKnack(classId, t.known, t.talents, t.mastery), t.marks);
    if (!this.made || this.made.known !== t.known || this.made.talents !== talents || this.made.classId !== classId) this.made = plainBuild(classId, t.known, talents);
    return this.made;
  }
  get bar(): ActionBar {
    const truth = this.truth?.bar ?? EMPTY_BAR;
    if (!this.laid) return truth;
    if (sameBar(this.laid.bar, truth) || performance.now() - this.laid.at > BAR_WAIT_MS) { this.laid = null; return truth; }
    return this.laid.bar;
  }
  layOut(bar: ActionBar): void { this.laid = { bar, at: performance.now() }; }
  ability(id: string): Ability | null { const b = this.build; return b && resolveAbility(id, b, empowering(id, this.boons())); }
  /** Ids of what I wear that changes abilities, without what I have just used up. */
  private boons(): readonly string[] {
    const auras = this.me?.auras ?? null, w = this.worn;
    if (auras === w.from && !w.dirty) return w.ids;
    const now = performance.now();
    w.from = auras;
    w.dirty = false;
    w.ids = (auras ?? []).filter((a) => {
      if (!AURAS[a.id]?.empowers) return false;
      const s = this.spent.get(a.id);
      if (!s) return true;
      if (s.n !== a.n || now - s.at > SPENT_WAIT_MS) { this.spent.delete(a.id); return true; }
      return a.n > 1;
    }).map((a) => a.id);
    return w.ids;
  }
  /** An ability of mine went off with these. The server says so a trip later; until then I must not count on them again. */
  spendBoons(ids: readonly string[]): void {
    for (const id of ids) {
      const a = AURAS[id]?.empowers?.spent ? this.me?.auras.find((x) => x.id === id) : undefined;
      if (a) this.spent.set(id, { n: a.n, at: performance.now() });
    }
    this.worn.dirty = true;
  }
  /** It never happened: they are still there. */
  unspend(): void { this.spent.clear(); this.worn.dirty = true; }
  get target(): GameEntity | null { return this.targetId === null ? null : this.entities.get(this.targetId) ?? null; }
  get gcdStart(): number { return this.src.gcdStart(); }
  get gcdEnd(): number { return this.src.gcdEnd(); }
  get cast(): PredictedCast | null { return this.src.cast(); }
  get queued(): string | null { return this.src.queued(); }
  get ping(): number { return this.src.ping(); }
  cooldownEnd(abil: string): number { return this.src.cooldownEnd(abil); }
  serverNow(): number { return this.src.serverNow(); }

  get world(): WorldView | null { return this.zone === 'frontier' ? this.map : null; }

  /** Returns the nodes the message was about. */
  setWorld(m: Extract<ServerMsg, { t: 'world' }>): NodeId[] {
    const nodes = new Map<NodeId, WireNode>(m.full ? undefined : this.map?.nodes);
    for (const n of m.nodes) nodes.set(n.id, n);
    this.map = { day: m.day, dayMs: m.dayMs, nodes };
    return m.nodes.map((n) => n.id);
  }

  setQuests(m: Extract<ServerMsg, { t: 'quests' }>): void { this.quests = { log: m.log, carrying: m.carrying }; }

  /** A new connection: nothing of the last character may show through on the next one. */
  forgetWorld(): void {
    this.map = null;
    this.quests = NO_QUESTS;
    this.bank = null;
    this.tales = NO_TALES;
    this.seen = new Set();
    this.scenes = NO_SCENES;
    this.ways = new Set();
    this.finds = new Map();
    this.towns = NO_TOWNS;
    this.war = PEACE;
    this.proving = null;
    this.front = null; this.trouble = []; this.great = []; this.ownCamp = null; this.halls = { list: [], at: 0 }; this.council = { list: [], at: 0 };
    this.town = null;
    this.shop = null;
    this.trainer = null;
    this.area = null;
    this.sieges = [];
    this.modifiers = [];
    this.currentNode = null;
    this.interactId = null;
    this.party = null;
    this.mateTales = [];
    this.seekers = [];
    this.pings = [];
    this.invite = null;
    this.barterAsk = null;
    this.barter = null;
    this.friends = null;
    this.around = null;
    this.dungeon = null;
    this.vitals = [];
    this.made = null;
    this.laid = null;
    this.unspend();
  }

  /** Which node am I in? Sticky, or a banner would flicker for someone fighting on the border. */
  locate(): void {
    const me = this.me;
    this.town = me && this.zone === 'continent' ? this.townNow(me.x, me.z) : null;
    this.area = !me ? null : this.zone === 'briarvale' ? this.areaNow(me.x, me.z) : this.zone === 'continent' ? this.placeNow(me.x, me.z) : null;
    if (!me || this.zone !== 'frontier') { this.currentNode = null; return; }
    const here = nodeAt(me.x, me.z), cur = this.currentNode;
    if (here === cur) return;
    if (cur) {
      const away = Math.hypot(NODES[cur].x - me.x, NODES[cur].z - me.z);
      const other = here ? Math.hypot(NODES[here].x - me.x, NODES[here].z - me.z) : Infinity;
      if (away < NODES[cur].influence + BORDER_M && other > away - BORDER_M) return;
    }
    this.currentNode = here;
  }

  private townNow(x: number, z: number): string | null {
    for (const t of this.towns.all.values()) {
      const r = townRadius(t) + (t.id === this.town ? BORDER_M : 0), dx = t.x - x, dz = t.z - z;
      if (dx * dx + dz * dz < r * r) return t.id;
    }
    return null;
  }

  setFront(m: Extract<ServerMsg, { t: 'front' | 'convoys' | 'share' }>, now: number): void {
    const was = this.front;
    if (m.t === 'share') { if (was) this.front = { ...was, mine: new Map([...was.mine, [m.node, { men: m.men, goods: m.goods }]]) }; return; }
    if (m.t === 'convoys') { if (was) this.front = { ...was, convoys: m.list, convoysAt: now }; tellFront([], m.list); return; }
    tellPickets(m.pickets ?? []); tellFront(m.nodes);
    this.front = { nodes: new Map([...(m.full || !was ? [] : was.nodes), ...m.nodes.map((n) => [n.id, { ...n, at: now }] as const)]), lands: m.lands, convoys: was?.convoys ?? [], convoysAt: was?.convoysAt ?? now, mine: was?.mine ?? new Map(), pickets: m.pickets ? new Map([...(m.full || !was ? [] : was.pickets), ...m.pickets.map((p) => [p.id, p] as const)]) : was?.pickets ?? new Map() };
  }
  setWar(m: Extract<ServerMsg, { t: 'war' }>, now: number): { id: string; from: 'host' | 'free'; to: 'host' | 'free' }[] {
    const holds = new Map(m.full ? PEACE.holds : this.war.holds), changes: { id: string; from: 'host' | 'free'; to: 'host' | 'free' }[] = [];
    for (const h of m.holds) { const old = this.war.holds.get(h.id); if (!old) continue; changes.push({ id: h.id, from: old.owner, to: h.owner }); holds.set(h.id, { ...h, at: now }); }
    this.war = { ...this.war, holds };
    return m.full ? [] : changes;
  }

  setTowns(m: Extract<ServerMsg, { t: 'towns' }>): { id: string; from: number | null; to: number }[] {
    const all = new Map(m.full ? undefined : this.towns.all), changes: { id: string; from: number | null; to: number }[] = [];
    for (const t of m.towns) { const old = this.towns.all.get(t.id); changes.push({ id: t.id, from: old?.stage ?? null, to: t.stage }); all.set(t.id, t); }
    for (const id of m.gone ?? []) if (all.delete(id)) changes.push({ id, from: this.towns.all.get(id)?.stage ?? null, to: 0 });
    this.towns = { ...this.towns, all };
    // Everything there is, when I arrive: what I had never heard of is no news.
    return m.full ? changes.filter((c) => c.from !== null) : changes;
  }

  private areaNow(x: number, z: number): AreaId | null {
    const here = areaAt(x, z), cur = this.area as AreaId | null;
    if (here === cur || !cur) return here;
    const a = AREAS[cur], away = Math.hypot(a.x - x, a.z - z);
    return here === null && away < a.r + BORDER_M ? cur : here;
  }

  private lookedX = NaN;
  private lookedZ = NaN;
  /** The same on the continent, where asking costs more: not before I have taken a step. */
  private placeNow(x: number, z: number): PlaceId | null {
    const cur = this.area;
    if (Math.abs(x - this.lookedX) + Math.abs(z - this.lookedZ) < 0.7) return cur;
    this.lookedX = x; this.lookedZ = z;
    const here = placeAt('continent', x, z);
    return here === null && cur && placeReach(cur, x, z) < 1 + BORDER_M / PLACES[cur].r ? cur : here;
  }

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
    // What was going on back there goes on without me, and nobody will tell me here how it came out.
    if (zone !== this.zone) { this.scenes = NO_SCENES; this.area = null; this.lookedX = this.lookedZ = NaN; }
    this.zone = zone;
    this.pings = [];
    this.zoneDef = ZONES[zone] ?? null;
  }

  /** Add an entity, or refresh it when the server resends it in full. */
  enter(full: EntityFull, time: number, prevTime: number): GameEntity {
    const known = this.entities.get(full.id);
    if (known && known.kind === full.k && known.def === full.d) {
      this.apply(known, full, time, prevTime);
      return known;
    }
    // I have watched him come: the same body, only now with everything there is to know about him.
    const came = this.afar.get(full.id);
    if (came) {
      this.afar.delete(full.id);
      if (came.kind === full.k && came.def === full.d) {
        came.isAfar = false;
        this.entities.set(full.id, came);
        // The last word about him is older than the last snapshot.
        this.apply(came, full, time, time - came.beat);
        came.beat = TICK_MS; came.hp = full.hp;
        return came;
      }
      this.onStale?.(came);
    }
    const e = this.make(full, time, prevTime);
    this.entities.set(full.id, e);
    if (e.isSelf) this.me = e;
    return e;
  }
  /** Somebody I may fight: an enemy, or on the Proving Ground whoever is on the other side. */
  private against(kind: EntityKind, id: number, meta: EntityFull['meta']): boolean {
    if (kind === 'enemy') return meta?.friend !== true;
    return kind === 'player' && areRivals(this.proving, this.selfId, id);
  }
  setProving(m: ProvingServerMsg): void {
    if (m.t === 'provingRooms') { this.rooms = m.rooms; return; }
    this.proving = heard(this.proving, m);
    for (const e of this.entities.values()) if (e.kind === 'player') e.hostile = this.against(e.kind, e.id, e.meta);
  }

  /** Told of a body whose place somebody else has taken. */
  onStale: ((e: GameEntity) => void) | null = null;

  private make(full: EntityFull, time: number, prevTime: number): GameEntity {
    const isSelf = full.id === this.selfId;
    const enemy = full.k === 'enemy' ? ENEMIES[full.d as EnemyId] : undefined;
    const e: GameEntity = {
      id: full.id, kind: full.k, def: full.d, name: full.n, level: full.lvl,
      x: trueX(full.x), y: 0, z: full.z, sheet: sheetOf(full.x), yaw: full.yaw, speed: 0, vx: 0, vz: 0, grounded: full.h <= 0.01, mode: ON_FOOT, mount: null,
      hp: full.hp, maxHp: full.mhp, state: full.st, target: full.tgt, cast: full.cast, auras: full.auras,
      lootable: full.loot ?? false, hide: full.hide ?? false, meta: full.meta ?? {}, isSelf, hostile: this.against(full.k, full.id, full.meta),
      net: { ...full }, view: null, seatedOn: null, unseen: false,
      track: new EntityTrack(), radius: enemy?.radius ?? PLAYER_RADIUS, scale: enemy?.scale ?? (isHound(full.d) ? HOUND_SCALE : isSmall(full.d) ? SMALL_SCALE : 1), vy: 0, viewFailed: false, shownState: null, shownCast: false, shownStun: false, spent: false, shownCarry: false, shownLow: false, shownDoing: null, shownGear: undefined, footfalls: 0, poseDebt: 0,
      strikeAt: 0, strikeAbil: null, releasedCast: null, rank: enemy?.rank ?? 'normal', flashedAt: -Infinity, knockX: 0, knockZ: 0, isAfar: false, lag: 0, beat: TICK_MS, there: 0, moved: true, placed: false,
    };
    e.y = full.alt ?? (this.zoneDef?.height(full.x, e.z) ?? 0) + full.h;
    e.track.push(time, prevTime, e.x, full.z, full.h, full.yaw, full.alt ?? NaN);
    return e;
  }

  // ── Far away ──────────────────────────────────────────────────────────────────

  /** He has gone too far off to have to do with, and is still in sight. */
  stepBack(id: number): GameEntity | null {
    const e = this.entities.get(id);
    if (!e || e.isSelf) return null;
    this.entities.delete(id);
    e.isAfar = true; e.beat = AFAR_EVERY_TICKS * TICK_MS; e.cast = null; e.auras = NOTHING_ON; e.target = null; e.lootable = false;
    this.afar.set(id, e);
    return e;
  }

  enterAfar(w: EntityAfar, time: number, beat: number): void {
    const known = this.afar.get(w.id);
    if (known) { if (known.kind === w.k && known.def === w.d) { this.dressAfar(w); this.moveAfar([w.id, w.x, w.z, w.yaw, w.h, w.alt ?? undefined], time, beat); return; } this.afar.delete(w.id); this.onStale?.(known); }
    if (this.entities.has(w.id)) return;
    const e = this.make({ ...w, hp: w.st === 'dead' ? 0 : 1, mhp: 1, tgt: null, cast: null, auras: NOTHING_ON, spd: 0 }, time, time);
    e.isAfar = true; e.beat = beat; e.lag = lagOf(beat);
    this.afar.set(w.id, e);
  }

  /** `beat`: ms between two words about somebody at this distance. Whoever was not mentioned in between has not moved. */
  moveAfar([id, x, z, yaw, h = 0, alt]: PoseAfar, time: number, beat: number): void {
    const e = this.afar.get(id);
    if (!e) return;
    e.beat = beat;
    Object.assign(e.net, { x, z, yaw, h, alt: alt ?? null }); e.sheet = sheetOf(x);
    e.track.push(time, time - beat, trueX(x), z, h, yaw, alt ?? NaN);
  }

  dressAfar(w: Pick<EntityAfar, 'id'> & Partial<EntityAfar>): void {
    const e = this.afar.get(w.id);
    if (!e) return;
    Object.assign(e.net, w);
    if (w.n !== undefined) e.name = w.n;
    if (w.lvl !== undefined) e.level = w.lvl;
    if (w.st !== undefined) e.state = w.st;
    if (w.meta !== undefined) { e.meta = w.meta; if (e.kind === 'enemy') e.hostile = w.meta.friend !== true; }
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

  /** In a crowd: everybody of whom one hears every `beat` ms, and who has moved since. */
  moveMany(text: string, time: number, prevTime: number, beat: number): void {
    this.manyAt = time; this.manyBefore = beat > TICK_MS ? time - beat : prevTime; this.manyBeat = beat;
    readPoses(text, this.moveOne);
  }
  private manyAt = 0; private manyBefore = 0; private manyBeat = TICK_MS;
  private readonly moveOne = (id: number, x: number, z: number, h: number, yaw: number): void => {
    const e = this.entities.get(id);
    if (!e || e.isSelf) return;
    const n = e.net, beat = this.manyBeat;
    n.x = x; n.z = z; n.h = h; n.yaw = yaw; n.alt = null; e.sheet = sheetOf(x);
    // He has come nearer or gone further off since the last word: the longer of the two silences may lie behind him.
    e.track.push(this.manyAt, e.beat > beat ? Math.min(this.manyBefore, this.manyAt - e.beat) : this.manyBefore, trueX(x), z, h, yaw, NaN);
    e.beat = beat;
  };

  private apply(e: GameEntity, d: Partial<EntityFull>, time: number, prevTime: number): void {
    const n = e.net;
    const moved = d.x !== undefined || d.z !== undefined || d.h !== undefined || d.yaw !== undefined || d.alt !== undefined;
    Object.assign(n, d);
    if (d.x !== undefined) e.sheet = sheetOf(n.x);
    if (moved && !e.isSelf) { e.track.push(time, Math.min(prevTime, time - (e.beat > TICK_MS ? e.beat : 0)), trueX(n.x), n.z, n.h, n.yaw, n.alt ?? NaN); if (!e.isAfar) e.beat = TICK_MS; }
    if (d.n !== undefined) e.name = d.n;
    if (d.lvl !== undefined) e.level = d.lvl;
    if (d.mhp !== undefined) e.maxHp = d.mhp;
    if (d.st !== undefined) e.state = d.st;
    if (d.tgt !== undefined) e.target = d.tgt;
    if (d.cast !== undefined) e.cast = d.cast;
    if (d.auras !== undefined) e.auras = d.auras;
    if (d.loot !== undefined) e.lootable = d.loot;
    if (d.hide !== undefined) e.hide = d.hide;
    if (d.meta !== undefined) { e.meta = d.meta; if (e.kind === 'enemy') e.hostile = d.meta.friend !== true; }
  }
}
