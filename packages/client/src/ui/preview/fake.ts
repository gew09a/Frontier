import { NO_DEEP } from '@frontier/shared/frontline';
import * as THREE from 'three';
import { NO_CRAFTS } from '@frontier/shared/crafts';
import {
  ABILITIES, abilitiesForClass, barAfter, CLASSES, defaultBar, emptyGear, empowering, ENEMIES, ENEMY_ABILITIES, equip, GCD_MS, gearStats, INVENTORY_SIZE, knownWith, moveInBag, NO_TALENTS, plainBuild, playerStats, resolveAbility, rollItem, SANDBOX, sortBag, swapPlaces, unequip, xpToNext,
  areaAt, BRIARVALE, FRONTIER, initialNodeStates, NODE_IDS, nodeAt, RUIN_RECLAIM_XP, TIER_XP, tierCap, xpRate,
  type CastFailReason, type ClassId, type EnemyId, type EntityFull, type InventoryState, type NodeId, type NodeState, type NodeStates, type Rarity, type SelfState, type WireAura, type WireModifier, type WireNode, type WireQuest, type WireSiege, untaughtKnown, startingKnown, type AreaId, type Build, type Goods, type Known, type Talents,
} from '@frontier/shared';
import type { ClientEntity, ClientSettings, ClientState, EventBus, GameContext, Intents, PredictedCast } from '../../contracts.ts';
import { createEventBus } from '../../game/EventBus.ts';
import { pinged } from '../../game/party/partyState.ts';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** A world with no server: just enough state, clock and cast prediction to drive the HUD by hand. */
export interface Fake {
  state: Mutable<ClientState> & { entities: Map<number, ClientEntity>; self: SelfState; inv: InventoryState; me: ClientEntity };
  bus: EventBus;
  ctx: GameContext;
  camera: THREE.PerspectiveCamera;
  now(): number;
  player(classId: ClassId, level: number): void;
  /** Learn all of it at once. */
  talents(t: Talents): void;
  teach(known: Known): void;
  enemy(def: EnemyId, x: number, z: number, o?: Partial<ClientEntity>): ClientEntity;
  ally(classId: ClassId, name: string, x: number, z: number, o?: Partial<ClientEntity>): ClientEntity;
  aura(e: ClientEntity, id: string, dur: number, left: number, src?: number, n?: number): void;
  cast(e: ClientEntity, abil: string, progress: number): void;
  target(e: ClientEntity | null): void;
  cooldown(abil: string, left: number): void;
  /** Replaced by scenes that play the server. */
  readonly intents: Intents;
  /** To Briarvale, at this place. `known`: what the player has learned; by default what one starts with. */
  vale(x: number, z: number, o?: { yaw?: number; known?: Known; seen?: AreaId[]; coins?: number; goods?: Goods }): void;
  /** Move the player and the camera to a place in the real world. */
  readonly base: { x: number; z: number };
  stand(x: number, z: number, yaw?: number): void;
  /** Open world with these nodes changed from their starting state. Later calls are updates, with the event. */
  world(changes: Partial<Record<NodeId, Partial<NodeState>>>): void;
  person(kind: 'npc' | 'object', def: string, name: string, dx: number, dz: number, meta?: ClientEntity['meta']): ClientEntity;
  quests(log: WireQuest[], carrying?: string | null): void;
  /** Replaces the sieges and says so, like a 'sieges' message. */
  sieges(list: WireSiege[], modifiers?: WireModifier[]): void;
  /** Wear these, keep those. */
  dress(bag: InventoryState['bag'], gear: InventoryState['gear']): void;
  item(base: string, rarity: Rarity, ilvl: number): ReturnType<typeof rollItem>;
}

export function createFake(uiRoot: HTMLElement): Fake {
  const bus = createEventBus();
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 300);
  const base = { x: 0, z: 0 };
  const aim = () => { camera.position.set(base.x, 5.4, base.z + 9.6); camera.lookAt(base.x, 1.2, base.z - 2.5); camera.updateMatrixWorld(); };
  aim();
  const cds = new Map<string, number>();
  let gcd = { start: 0, end: 0 };
  let cast: PredictedCast | null = null;
  let nextId = 1;
  let rnd = 7;
  const rng = () => ((rnd = (rnd * 16807) % 2147483647) - 1) / 2147483646;
  const T0 = 5_000_000;
  const now = () => T0 + performance.now();
  /** What was taught, without what comes from talents. */
  let taught: Known = {};
  const learn = (talents: Talents) => {
    const before = state.self.known, known = knownWith(taught, state.me.level, talents), classId = state.classId!;
    Object.assign(state.self, { known, talents, bar: state.self.bar.length ? barAfter(state.self.bar, before, known) : barAfter(defaultBar(taught), taught, known) });
    Object.assign(state, { build: plainBuild(classId, known, talents), bar: state.self.bar });
  };

  const entity = (kind: ClientEntity['kind'], def: string, name: string, level: number, hp: number, x: number, z: number, height: number): ClientEntity => {
    const id = nextId++;
    const net: EntityFull = { id, k: kind, d: def, n: name, lvl: level, x, z, h: 0, yaw: 0, hp, mhp: hp, st: 'idle', tgt: null, cast: null, auras: [], spd: 0 };
    return {
      id, kind, def, name, level, x, y: 0, z, yaw: 0, speed: 0, vx: 0, vz: 0, grounded: true, hp, maxHp: hp, state: 'idle', target: null, cast: null, auras: [],
      lootable: false, meta: {}, isSelf: false, hostile: kind === 'enemy', net, view: { height } as ClientEntity['view'],
    };
  };

  const empty: InventoryState = { bag: [], gear: emptyGear(), total: {}, coins: 0, goods: {} };
  const state: Fake['state'] = {
    connected: true, zone: 'sandbox', zoneDef: SANDBOX, entities: new Map<number, ClientEntity>(), me: null!, classId: null, self: null!, inv: empty,
    targetId: null, hoverId: null, ping: 38, dev: true, ephemeral: true,
    get target(): ClientEntity | null { return state.targetId === null ? null : state.entities.get(state.targetId) ?? null; },
    get gcdStart() { return gcd.start; }, get gcdEnd() { return gcd.end; },
    cooldownEnd: (a: string) => cds.get(a) ?? 0,
    get cast() { return cast; }, queued: null as string | null,
    build: null as Build | null, bar: [],
    ability(id: string) { return state.build && resolveAbility(id, state.build, empowering(id, state.me.auras.map((a) => a.id))); },
    serverNow: now, world: null, quests: { log: [], carrying: null }, mateTales: [], seekers: [], sieges: [], modifiers: [], bank: null, crafts: NO_CRAFTS, currentNode: null, interactId: null, tales: { log: [], done: new Set() }, area: null, seen: new Set(), scenes: new Map(), ways: new Set(), towns: { all: new Map(), book: null, work: [] }, town: null, shop: null, trainer: null, party: null, pings: [], invite: null, barterAsk: null, barter: null, friends: null, around: null, dungeon: null,
    front: null, proving: null, squad: { squad: null, again: 0, at: 0 }, trouble: [], deep: NO_DEEP, low: false, sneak: null, lost: null, halls: { list: [], at: 0 }, council: { list: [], at: 0 },
  } as unknown as Fake['state'];

  const finish = (completed: boolean) => {
    const c = cast;
    if (!c) return;
    cast = null;
    if (!completed) gcd = { start: 0, end: 0 };
    bus.emit({ e: 'local:castEnd', abil: c.abil, completed });
  };
  /** What is worn changes what I can take and give, as it does in the game. */
  const dress = (bag: InventoryState['bag'], gear: InventoryState['gear']): void => {
    state.inv = { ...state.inv, bag, gear, total: gearStats(Object.values(gear)) };
    const { me, self, classId } = state, share = me.hp / me.maxHp, s = playerStats(classId!, me.level, { gear: Object.values(gear) });
    me.maxHp = Math.round(s.maxHp); me.hp = Math.round(share * me.maxHp);
    const { maxHp: _hp, ...shown } = s;
    state.self = { ...self, stats: shown };
    bus.emit({ e: 'local:inventory' });
  };
  const intents: Intents = {
    service() {}, craft() {}, takeTrade() {}, mark() {}, takeShares() {}, leaveTrade() {}, answer() {}, buy() {}, sell() {}, buyBack() {}, sellJunk() {}, repair() {}, train() {}, useGood() {}, way() {}, tool() {}, fly() {}, ride() {}, crouch() {}, horn() {}, give() {}, spare() {}, civic() {}, find() {}, party() {}, friend() {}, whisper() {}, barter() {}, targetMember(i) { state.targetId = state.party?.members[i]?.id ?? null; },
    useSlot(slot) { const x = state.bar[slot]; if (!x) return; if (x in ABILITIES) intents.castAbility(x); else bus.emit({ e: 'local:useGood', entry: x }); },
    setBar(bar) { state.self.bar = bar; (state as { bar: typeof bar }).bar = bar; bus.emit({ e: 'local:bar' }); },
    learnTalents(t) { setTimeout(() => { learn(t); bus.emit({ e: 'local:build' }); bus.emit({ e: 'local:bar' }); }, 60); },
    proving() {},
    respec() { intents.learnTalents(NO_TALENTS); },
    castAbility(abil) {
      const def = state.ability(abil) ?? { ...ABILITIES[abil]! };
      const fail = (reason: CastFailReason) => bus.emit({ e: 'local:castFail', abil, reason });
      if (state.me.level < def.levelReq) return fail('level');
      if ((cds.get(abil) ?? 0) > now()) return fail('cooldown');
      if (def.gcd && gcd.end > now()) return fail('gcd');
      if (def.cost > state.self.res) return fail('resource');
      if (def.target === 'enemy' && !state.target) return fail('noTarget');
      if (def.gcd) gcd = { start: now(), end: now() + GCD_MS };
      state.self.res -= def.cost;
      if (def.castMs) { cast = { abil, start: now(), end: now() + def.castMs, confirmed: true }; setTimeout(() => finish(true), def.castMs); } else if (def.cooldownMs) cds.set(abil, now() + def.cooldownMs);
      bus.emit({ e: 'local:cast', abil, target: state.targetId, instant: def.castMs === 0 });
    },
    stopCast: () => finish(false),
    setTarget(id) { state.targetId = id; },
    targetNearest() {}, toggleAuto() { state.self.auto = !state.self.auto; },
    interact() {}, loot() {},
    // The server's own rules, without the server.
    equip(uid, place) { const r = equip(state.inv, uid, { classId: state.classId!, level: state.me.level }, INVENTORY_SIZE, place); if (r.ok) dress(r.bag, r.gear); else bus.emit({ e: 'local:notice', text: `No: ${r.why}`, kind: 'error' }); },
    unequip(slot, at) { const r = unequip(state.inv, slot, INVENTORY_SIZE, at); if (r.ok) dress(r.bag, r.gear); },
    swapWorn(a, b) { const gear = swapPlaces(state.inv.gear, a, b); if (gear) dress(state.inv.bag, gear); },
    moveItem(uid, to) { dress(moveInBag(state.inv.bag, uid, to), state.inv.gear); },
    sortBag() { dress(sortBag(state.inv.bag, state.classId!), state.inv.gear); },
    bank(action, uid) {
      setTimeout(() => {
        const b = state.bank, from = action === 'deposit' ? state.inv.bag : b?.items ?? [], item = from.find((x) => x.uid === uid);
        if (!b || !item) return;
        state.bank = { size: b.size, items: action === 'deposit' ? [...b.items, item] : b.items.filter((x) => x !== item) };
        state.inv = { ...state.inv, bag: action === 'deposit' ? state.inv.bag.filter((x) => x !== item) : [...state.inv.bag, item] };
        bus.emit({ e: 'local:inventory' });
        bus.emit({ e: 'local:bank' });
      }, 60);
    },
    destroyItem(uid) { state.inv.bag = state.inv.bag.filter((b) => b.uid !== uid); bus.emit({ e: 'local:inventory' }); },
    quest(action, id) { bus.emit({ e: 'local:notice', text: `${action} ${id}`, kind: 'info' }); }, ping(x, z) { const m = state.party?.members[0]; if (m) state.pings = pinged(state.pings, { who: m.who, x, z, at: performance.now() }); }, waypoint(at) { const m = state.party?.members[0]; if (m && state.zone) m.way = at ? { zone: state.zone, ...at } : undefined; }, respawn() { state.me.state = 'idle'; state.me.hp = state.me.maxHp; }, chat(text) { bus.emit({ e: 'local:chat', from: state.me.name, text, ch: 'say' }); }, dev() {},
  };

  const v = new THREE.Vector3();
  const q = new URLSearchParams(location.search);
  const settings: ClientSettings = { master: 0.8, sfx: 1, shake: true, reduceFlashing: q.get('calm') === '1', shadows: true, effects: true, weather: false, mouseSensitivity: 1, graphics: 'auto' };
  const ctx: GameContext = {
    state, intents, bus, scene: new THREE.Scene(), camera, uiRoot, settings, shake() {}, hitStop() {}, leaveWorld() {}, groundHeight: () => 0,
    project(x, y, z, out) {
      v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      const depth = -v.z;
      if (depth <= camera.near) return false;
      v.applyMatrix4(camera.projectionMatrix);
      out.x = (v.x * 0.5 + 0.5) * innerWidth; out.y = (0.5 - v.y * 0.5) * innerHeight; out.depth = depth;
      return true;
    },
  };

  const aura: Fake['aura'] = (e, id, dur, left, src = state.me.id, n = 1) => {
    const a: WireAura = { id, src, end: dur ? now() + left : 0, dur, n };
    e.auras = [...e.auras, a];
  };

  let nodes: NodeStates | null = null;
  const wire = (s: NodeStates, id: NodeId): WireNode => {
    const n = s[id], cap = tierCap(s, id);
    return { id, owner: n.owner, tier: n.tier, xp: n.xp, need: n.ruined ? RUIN_RECLAIM_XP : n.tier >= 4 ? 0 : TIER_XP[n.tier]!, stronghold: n.stronghold, growth: n.strongholdGrowth, pressure: n.pressure, ruined: n.ruined, cap: cap.cap, capBy: cap.by, rate: xpRate(s, id), damage: 0 };
  };

  return {
    state, bus, ctx, camera, now, aura, base, intents,
    vale(x, z, o = {}) {
      Object.assign(state, { zone: 'briarvale', zoneDef: BRIARVALE, world: null, seen: new Set(o.seen ?? ['larkwell']) });
      this.stand(x, z, o.yaw);
      Object.assign(state.self, { combat: false, auto: false, known: {}, bar: [] });
      taught = o.known ?? startingKnown(state.classId!);
      learn(NO_TALENTS);
      state.inv = { ...state.inv, coins: o.coins ?? 0, goods: o.goods ?? {} };
    },
    stand(x, z, yaw = Math.PI) {
      base.x = x; base.z = z;
      Object.assign(state.me, { x, z, yaw });
      aim();
      if (state.zone === 'briarvale') Object.assign(state, { area: areaAt(x, z), currentNode: null }); else state.currentNode = nodeAt(x, z);
    },
    world(changes) {
      const first = nodes === null;
      nodes ??= initialNodeStates();
      for (const [id, c] of Object.entries(changes)) Object.assign(nodes[id as NodeId], c);
      const s = nodes;
      Object.assign(state, { zone: 'frontier', zoneDef: FRONTIER, world: { day: 11.4, dayMs: 3_600_000, nodes: new Map(NODE_IDS.map((id) => [id, wire(s, id)])) } });
      if (!first) bus.emit({ e: 'local:world', changed: NODE_IDS });
    },
    person(kind, def, name, dx, dz, meta = {}) {
      const e = entity(kind, def, name, 1, 100, base.x + dx, base.z + dz, kind === 'npc' ? 1.9 : 1);
      e.meta = meta;
      state.entities.set(e.id, e);
      return e;
    },
    sieges(list, modifiers = []) { state.sieges = list; state.modifiers = modifiers; bus.emit({ e: 'local:sieges' }); },
    quests(log, carrying = null) { state.quests = { log, carrying }; bus.emit({ e: 'local:quests' }); },
    player(classId, level) {
      const s = playerStats(classId, level);
      const me = entity('player', classId, 'Rowan', level, s.maxHp, 0, 0, 1.9);
      me.isSelf = true;
      state.me = me;
      (state as { classId: ClassId }).classId = classId;
      state.entities.set(me.id, me);
      state.self = {
        res: CLASSES[classId].resource.max * 0.55, mres: CLASSES[classId].resource.max, xp: xpToNext(level) * 0.42, xpNext: xpToNext(level), gcdEnd: 0, cds: {}, auto: true, combat: true,
        stats: { power: s.power, armor: s.armor, crit: s.crit, haste: s.haste, guard: s.guard, spirit: s.spirit }, threat: 0, queued: null, known: {}, talents: NO_TALENTS, bar: [], pet: null,
      };
      taught = untaughtKnown(classId, level);
      learn(NO_TALENTS);
    },
    talents: learn,
    teach(known) { taught = { ...taught, ...known }; learn(state.self.talents); bus.emit({ e: 'local:build' }); bus.emit({ e: 'local:bar' }); },
    enemy(def, x, z, o = {}) {
      const d = ENEMIES[def];
      const level = o.level ?? d.level;
      const e = entity('enemy', def, d.name, level, d.hp + d.hpPerLevel * (level - d.level), x, z, 1.85 * d.scale);
      Object.assign(e, o);
      state.entities.set(e.id, e);
      return e;
    },
    ally(classId, name, x, z, o = {}) {
      const e = entity('player', classId, name, 5, playerStats(classId, 5).maxHp, x, z, 1.9);
      Object.assign(e, { state: 'combat' }, o);
      state.entities.set(e.id, e);
      return e;
    },
    cast(e, abil, progress) {
      const def = ENEMY_ABILITIES[abil] ?? ABILITIES[abil]!;
      const start = now() - def.castMs * progress;
      if (e.isSelf) { cast = { abil, start, end: start + def.castMs, confirmed: true }; gcd = { start, end: start + GCD_MS }; setTimeout(() => finish(true), Math.max(0, start + def.castMs - now())); return; }
      e.cast = { abil, start, end: start + def.castMs, target: e.target, interruptible: 'interruptible' in def && !!def.interruptible };
    },
    target(e) { state.targetId = e?.id ?? null; },
    cooldown(abil, left) { cds.set(abil, now() + left); },
    dress,
    item: (base, rarity, ilvl) => rollItem(base, ilvl, rarity, rng, `i${nextId++}`),
  };
}
