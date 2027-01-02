import { farLights } from '../render/env/continent/farLight.ts';
import {
  AFAR_EVERY_TICKS, BEATS, TICK_MS, WORLD_ABILITIES, collisionForZone, isDungeon, isUnder, sheetOf, trueX,
  type AfarNews, type ClassId, type ClientMsg, type CollisionWorld, type EntityFull, type NodeId, type SceneId, type ServerMsg, type SnapMsg, type WireNode, type ZoneDef, type ZoneId,
} from '@frontier/shared';
import type { EventBus } from '../contracts.ts';
import { PASSING, createConnection, type Connection, type ConnectionStatus } from '../net/Connection.ts';
import type { ClockSync } from '../net/ClockSync.ts';
import type { InterpolationClock } from '../net/Interpolation.ts';
import type { Prediction } from '../net/Prediction.ts';
import type { CastPredictor } from './CastPredictor.ts';
import type { EventDirector } from './combat/EventDirector.ts';
import type { ImpactClock } from './combat/ImpactClock.ts';
import type { WorldChannel } from './WorldChannel.ts';
import { landCollision, onLandBuilt } from './landCollision.ts';
import { valeCollision } from './valeCollision.ts';
import { createNodeCollision, type NodeCollision } from './nodeCollision.ts';
import { createDungeonCollision, type DungeonCollision } from './party/dungeonCollision.ts';
import { applyVitals, partyView, pinged } from './party/partyState.ts';
import { createArenaBack, showRoom } from './arenaBack.ts';
import { createGates, pitGates } from './proving.ts';
import type { GameEntity, GameState } from './State.ts';
import { holdGround } from './holdGround.ts';
import { setDeep, tellLines, tellOfHalls, tellOfTrouble } from '@frontier/shared/frontline';
import { frontGround } from './frontGround.ts';
import { hallGround } from './hallGround.ts';
import { warYards } from './warYards.ts';
import { lineGround } from './lineGround.ts';
import { outposts } from './outpostGround.ts';
import { troubleGround } from './troubleGround.ts';
import { craftStore } from './craftStore.ts';
import { findStore } from './findStore.ts';
import { townGround } from './townGround.ts';
import { setWall } from '../wallClock.ts';
import { decreeWeather } from '../render/env/showers.ts';

/** A character of a logged-in account, or a throwaway one where nothing is saved. */
export type JoinRequest = { scene: SceneId | null } & ({ token: string; characterId: string } | { name: string; classId: ClassId; /** Of the Proving Ground. */ room?: string });

/** Said to someone already playing, these end the session: joining again would only be refused, or throw out whoever took over. */
const FINAL: ReadonlySet<string> = new Set(['replaced', 'unauthorized', 'not_found', 'sent_out']);

export interface SessionDeps {
  url: string;
  state: GameState;
  bus: EventBus;
  clock: ClockSync;
  interp: InterpolationClock;
  prediction: Prediction;
  director: EventDirector;
  impacts: ImpactClock;
  caster: CastPredictor;
  channel: WorldChannel;
  /** The world around the player changed: build scenery, place the camera, forget old visuals. */
  onWorld(world: CollisionWorld, yaw: number): void;
  /** Nodes changed: the buildings on screen must follow the ones we already collide with, in this same frame. */
  onNodes(nodes: ReadonlyMap<NodeId, WireNode>): void;
  /** state.dungeon has been replaced: doors and water on screen must follow what we collide with. */
  onDungeon(): void;
  /** What has to be there before a zone can be entered at all, and at that spot: the ground of a continent, the town one arrives in. Null: nothing. */
  ready?(zone: ZoneId, at: { x: number; z: number }): Promise<unknown> | null;
  /** Its body goes. `softly`: it was in sight, and must not be gone from one picture to the next. */
  onRemove(e: GameEntity, softly: boolean): void;
  /** It goes on out of reach: what only somebody near can have (a light round it, a cast, a mark) comes off. */
  onStepBack(e: GameEntity): void;
  onStatus(status: ConnectionStatus, attempt: number, renewing: boolean): void;
  /** The server refused to let us in, or ended the session; retrying will not help. */
  onRefused(message: string, code: string): void;
}

export interface Session {
  join(req: JoinRequest): void;
  /** Disconnect and forget the world. */
  leave(): void;
  send(msg: ClientMsg): void;
  /** Send every command simulated since the last call. */
  flushInput(): void;
  update(nowMs: number): void;
  /** Debugging: keep incoming messages back while the picture is frozen, then catch up in order. */
  hold(on: boolean): void;
  /** We have been moved to a zone that is still on its way to us: nobody can take a step meanwhile. */
  readonly waiting: boolean;
  readonly world: CollisionWorld | null;
  readonly connection: Connection;
  /** Position in the last authoritative state, for debugging. */
  readonly confirmed: { x: number; y: number; z: number; /** On which floor, where one lies over another. */ sheet: number };
}

const PING_MS = 1000;
/** Right after joining, a quick burst settles the clock before the first fight. */
const BURST_PINGS = 6;
const BURST_MS = 120;

/** Turns server messages into client state. The only place that interprets the wire protocol. */
export function createSession(d: SessionDeps): Session {
  const { state, bus, clock, interp, prediction, director, impacts, caster, channel } = d;
  let who: JoinRequest | null = null;
  /** Has been in the world with this request. */
  let been = false;
  let world: CollisionWorld | null = null;
  /** Kept for good: it takes a moment to build and follows the map from then on. */
  let nodeCollision: NodeCollision | null = null;
  /** Of the dungeon I am in. A new one for every visit, and for every jump inside. */
  let halls: DungeonCollision | null = null;
  /** Of the pit, while I am in it. */
  let gates: ReturnType<typeof createGates> | null = null;
  let sceneSent = false;
  const arena = createArenaBack({ shelf: () => sessionStorage, send: (m) => send(m), now: () => performance.now() });
  const confirmed = { x: 0, y: 0, z: 0, sheet: 0 };
  let nextPing = 0;
  let pings = 0;

  const send = (msg: ClientMsg) => connection.send(msg);

  /** Nobody one could point at any more. */
  const letGo = (e: GameEntity) => {
    if (state.hoverId === e.id) state.hoverId = null;
    if (state.targetId === e.id) {
      state.targetId = null;
      bus.emit({ e: 'local:target', id: null });
    }
  };
  const removeEntity = (e: GameEntity, softly = false) => {
    d.onRemove(e, softly);
    state.entities.delete(e.id);
    letGo(e);
  };
  const forgetAfar = () => { for (const e of state.afar.values()) d.onRemove(e, false); state.afar.clear(); };
  state.onStale = (e) => d.onRemove(e, false);

  const onAfar = (m: AfarNews, time: number) => {
    const beat = AFAR_EVERY_TICKS * TICK_MS;
    for (const e of m.enter ?? []) state.enterAfar(e, time, beat);
    for (const p of m.at ?? []) state.moveAfar(p, time, beat);
    for (const p of m.rare ?? []) state.moveAfar(p, time, beat * 2);
    for (const u of m.upd ?? []) state.dressAfar(u);
    for (const id of m.leave ?? []) {
      const e = state.afar.get(id);
      if (e) { state.afar.delete(id); d.onRemove(e, true); }
    }
  };

  const collisionOf = (zone: ZoneDef): CollisionWorld => {
    halls = isDungeon(zone.id) ? createDungeonCollision(zone, () => state.serverNow(), () => state.selfId) : null;
    // Put somewhere else inside the same one (released, fallen, hauled): no word of its doors, lifts and clocks comes with that, for nothing about them has changed.
    if (halls && state.dungeon?.id === zone.id) halls.apply(state.dungeon);
    return halls ? halls.world : zone.id === 'frontier' ? (nodeCollision ??= createNodeCollision()).world : zone.id === 'continent' ? landCollision() : zone.id === 'briarvale' ? valeCollision() : collisionForZone(zone);
  };

  /** Right after `zone` or `welcome`, and again whenever a door moves: always before the positions that go with it. */
  const onDungeon = (m: Extract<ServerMsg, { t: 'dungeon' }>) => {
    const was = state.dungeon;
    state.dungeon = m.state;
    if (m.state && halls?.apply(m.state)) prediction.collisionChanged();
    d.onDungeon();
    bus.emit({ e: 'local:dungeon', was });
  };
  onLandBuilt(() => { if (world === landCollision()) prediction.collisionChanged(); });

  /** The full map comes before `welcome`, so the first frame already shows the right towns. */
  const onNodes = (m: Extract<ServerMsg, { t: 'world' }>) => {
    const changed = state.setWorld(m);
    nodeCollision ??= createNodeCollision();
    let rebuilt = false;
    for (const n of m.nodes) rebuilt = nodeCollision.setNode(n.id, n) || rebuilt;
    if (rebuilt && world === nodeCollision.world) prediction.collisionChanged();
    if (!state.world) return;
    d.onNodes(state.world.nodes);
    bus.emit({ e: 'local:world', changed });
  };

  const enterWorld = (zone: ZoneId, x: number, z: number, yaw: number, freshSession: boolean) => {
    state.setZone(zone);
    // Whoever hears of the move asks where I am: there already, and not at the same numbers of the place I come from.
    if (state.me) { state.me.x = trueX(x); state.me.z = z; state.me.sheet = sheetOf(x); }
    if (!isDungeon(zone)) state.dungeon = null;
    if (!state.zoneDef) { d.onRefused(`This client does not know the zone "${zone}".`, 'unknown_zone'); return; }
    world = collisionOf(state.zoneDef);
    gates = zone === 'proving_pit' ? createGates(world) : null;
    gates?.set(state.proving?.s.shut ?? true);
    director.clear();
    interp.reset();
    impacts.reset();
    if (freshSession) caster.reset(); else caster.displaced();
    channel.stop();
    prediction.reset(world, x, z, yaw, freshSession);
    d.onWorld(world, yaw);
    if (state.world) d.onNodes(state.world.nodes);
    bus.emit({ e: 'local:zone', zone });
    if (state.world) bus.emit({ e: 'local:world', changed: [...state.world.nodes.keys()] });
  };

  const onWelcome = (m: Extract<ServerMsg, { t: 'welcome' }>) => {
    for (const e of [...state.entities.values()]) removeEntity(e);
    forgetAfar();
    state.selfId = m.id;
    state.me = null;
    state.truth = m.self;
    state.inv = m.inv;
    state.dev = m.dev === true;
    state.desk = null;
    state.ephemeral = m.ephemeral;
    state.connected = true;
    clock.reset();
    clock.seed(m.time, performance.now());
    setWall(m.wall);
    decreeWeather(null);
    pings = 0; nextPing = 0;
    state.spend(0);
    enterWorld(m.zone, m.you.x, m.you.z, m.you.yaw, true);
    state.enter(m.you, m.time, m.time);
    caster.onSelf(m.self);
    bus.emit({ e: 'local:inventory' });
    bus.emit({ e: 'local:build' });
    bus.emit({ e: 'local:bar' });
    if (who?.scene && m.dev && !sceneSent) {
      sceneSent = true;
      send({ t: 'dev', cmd: { k: 'scene', id: who.scene } });
    }
  };

  const onZone = (m: Extract<ServerMsg, { t: 'zone' }>) => {
    for (const e of [...state.entities.values()]) if (!e.isSelf) removeEntity(e);
    forgetAfar();
    enterWorld(m.zone, m.x, m.z, m.yaw, false);
  };

  const enter = (full: EntityFull, time: number, prev: number) => {
    const known = state.entities.get(full.id);
    // An id can come back as something else only after a server restart; do not reuse the body.
    if (known && (known.kind !== full.k || known.def !== full.d)) removeEntity(known);
    state.enter(full, time, prev);
  };

  const onSnap = (m: SnapMsg) => {
    if (!state.connected) return;
    interp.onSnapshot(m.time, m.tick, clock.serverNow(performance.now()));
    impacts.onSnapshot(m.time);
    const prev = interp.previousSnap;
    if (m.enter) for (const e of m.enter) enter(e, m.time, prev);
    // Feet first: whatever else is said of somebody in the same step says nothing of them.
    if (m.mv) for (let i = 0; i < m.mv.length; i++) if (m.mv[i]) state.moveMany(m.mv[i]!, m.time, prev, BEATS[i]! * TICK_MS);
    if (m.upd) for (const u of m.upd) state.update(u, m.time, prev);
    if (m.self) {
      state.truth = state.truth ? { ...state.truth, ...m.self } : null;
      caster.onSelf(m.self);
      if (m.self.known || m.self.talents) bus.emit({ e: 'local:build' });
      if (m.self.bar) bus.emit({ e: 'local:bar' });
    }
    prediction.reconcile(m.move);
    confirmed.x = trueX(m.move.x); confirmed.y = m.move.y; confirmed.z = m.move.z; confirmed.sheet = sheetOf(m.move.x);
    if (m.ev) {
      for (const ev of m.ev) {
        // Things happen where they truly are, for whoever draws and plays them.
        if ('x' in ev) ev.x = trueX(ev.x);
        if ('x2' in ev) ev.x2 = trueX(ev.x2);
        if (ev.e === 'dash' && ev.leap) ev.leap.x = trueX(ev.leap.x);
        if (ev.e === 'fire' && ev.src === state.selfId && ev.abil) caster.onFired(ev.abil);
        else if (ev.e === 'castStart' && ev.src === state.selfId) { if (ev.abil in WORLD_ABILITIES) channel.onCastStart(ev.abil, ev.start, ev.end); else caster.onCastStart(ev.abil); }
        else if (ev.e === 'castStop' && ev.src === state.selfId) { if (ev.abil in WORLD_ABILITIES) channel.onCastStop(ev.abil); else caster.onCastStop(ev.abil, ev.reason); }
        director.push(ev, m.time);
      }
    }
    state.spend(caster.pendingCost);
    // Last, so events of this tick can still name whoever just left.
    if (m.leave) {
      for (const id of m.leave) {
        const e = state.entities.get(id);
        if (!e || e.isSelf) continue;
        if (m.afar?.keep?.includes(id)) { d.onStepBack(e); state.stepBack(id); letGo(e); } else removeEntity(e, true);
      }
    }
    // The rounds follow from the tick: whoever is not mentioned in his has not moved.
    if ((m.tick + state.selfId) % AFAR_EVERY_TICKS === 0) state.afarAt = m.time;
    if (m.afar) onAfar(m.afar, m.time);
  };

  const onMessage = (m: ServerMsg) => {
    switch (m.t) {
      case 'snap': onSnap(m); break;
      case 'welcome': been = true; onWelcome(m); break;
      case 'zone': onZone(m); break;
      case 'castResult': caster.onCastResult(m.req, m.ok, m.reason, m.queued); break;
      case 'pong': clock.onPong(m.c, m.s, performance.now()); break;
      case 'inv': state.inv = m.inv; bus.emit({ e: 'local:inventory' }); break;
      case 'world': onNodes(m); break;
      case 'quests': state.setQuests(m); bus.emit({ e: 'local:quests' }); break;
      case 'bank': state.bank = m.items ? { items: m.items, size: m.size } : null; bus.emit({ e: 'local:bank' }); break;
      case 'talk': bus.emit({ e: 'local:talk', npc: m.npc, who: m.who, text: m.text, ...(m.said ? { said: true as const } : {}), tales: m.tales, services: m.services, ...(m.answers ? { answers: m.answers } : {}) }); break;
      case 'tales':
        state.tales = { log: m.log.map((t) => ({ ...t, goals: t.goals.map((g) => (isUnder(g.x) ? { ...g, x: trueX(g.x), under: sheetOf(g.x) } : g)) })), done: new Set(m.done), ...(m.resting ? { resting: Object.fromEntries(Object.entries(m.resting).map(([id, s]) => [id, performance.now() + s * 1000])) } : {}) };
        farLights.done = state.tales.done;
        bus.emit({ e: 'local:tales' });
        break;
      case 'scene': {
        const scenes = new Map(state.scenes);
        if (m.text === null || m.end) scenes.delete(m.tale); else scenes.set(m.tale, { text: m.text, at: m.at ?? null, event: m.title ? { title: m.title, done: m.done ?? 0, of: m.of ?? 0 } : null });
        state.scenes = scenes;
        bus.emit({ e: 'local:scene', tale: m.tale, text: m.text, ...(m.end ? { end: { title: m.title ?? '', how: m.end } } : {}) });
        break;
      }
      case 'places': state.seen = new Set(m.seen); bus.emit({ e: 'local:places' }); break;
      case 'towns': { const changes = state.setTowns(m); townGround.set(state.towns.all.values()); holdGround.set(state.war.holds.values(), state.towns.all.values()); bus.emit({ e: 'local:towns', changes }); break; }
      case 'war': { const changes = state.setWar(m, performance.now()); holdGround.set(state.war.holds.values(), state.towns.all.values()); bus.emit({ e: 'local:war', changes }); break; }
      case 'front': case 'convoys': case 'share': state.setFront(m, performance.now()); if (m.t === 'front') { frontGround.set(m.nodes); warYards.set(m.nodes, m.pickets); lineGround.places((id) => state.front?.nodes.get(id)); outposts.places((id) => state.front?.nodes.get(id)); } bus.emit({ e: 'local:front', nodes: m.t === 'front' }); break;
      case 'council': state.council = { list: m.list, at: performance.now() }; break;
      case 'outposts': outposts.take(m, performance.now()); bus.emit({ e: 'local:front', nodes: true }); break;
      case 'line': lineGround.set(m.list); tellLines(m.list); bus.emit({ e: 'local:front', nodes: true }); break;
      case 'deep': setDeep(m.on); state.deep = { on: m.on, runs: m.runs, hunts: m.hunts }; bus.emit({ e: 'local:deep' }); break;
      case 'sneak': state.sneak = m.seen === null ? null : { seen: m.seen, cover: m.cover }; break;
      case 'trip': bus.emit({ e: 'local:trip' }); break;
      case 'lost': state.lost = { text: m.text, at: performance.now() }; bus.emit({ e: 'local:notice', text: m.text, kind: 'info' }); break;
      case 'trouble': tellOfTrouble(m.list); state.trouble = m.list; troubleGround.set(m.list); bus.emit({ e: 'local:trouble' }); break;
      case 'own_camp': state.ownCamp = m.camp; bus.emit({ e: 'local:trouble' }); break;
      case 'great': state.great = m.list; bus.emit({ e: 'local:trouble' }); break;
      case 'proving': case 'provingReport': case 'provingRooms':
        state.setProving(m);
        // Whoever loses his line comes back into the room in which he is now, not into the one he first came to.
        if (m.t === 'proving') { if (who && 'name' in who && m.s.room !== '') { who = { ...who, room: m.s.room }; showRoom(m.s.room); } arena.heard(m.s, state.selfId); }
        if (m.t === 'proving') { pitGates.shut = m.s.shut; if (gates?.set(m.s.shut)) prediction.collisionChanged(); }
        bus.emit({ e: 'local:proving', report: m.t === 'provingReport' });
        break;
      case 'halls': tellOfHalls(m.list); hallGround.set(m.list); state.halls = { list: m.list, at: performance.now() }; bus.emit({ e: 'local:halls' }); break;
      case 'squad': state.squad = { squad: m.squad, again: m.again, at: performance.now() }; break;
      case 'away': bus.emit({ e: 'local:away', ms: m.ms, lines: m.lines, front: m.front }); break;
      case 'depot': bus.emit({ e: 'local:depot', npc: m.npc, node: m.node }); break;
      case 'marches': state.war = { ...state.war, marches: m.list, marchesAt: performance.now() }; bus.emit({ e: 'local:marches' }); break;
      case 'townbook': state.towns = { ...state.towns, book: m.book }; bus.emit({ e: 'local:townbook', page: m.page ?? null }); break;
      case 'townwork': state.towns = { ...state.towns, work: m.log }; bus.emit({ e: 'local:townwork' }); break;
      case 'townfolk': bus.emit({ e: 'local:townfolk', npc: m.npc, town: m.town, name: m.name, title: m.title, text: m.text, services: m.services, fares: m.fares ?? [] }); break;
      case 'finds': state.finds = new Map([...(m.full ? [] : state.finds), ...Object.entries(m.known)]); findStore.set(state.finds, m.full ? {} : m.known); bus.emit({ e: 'local:finds' }); break;
      case 'meet': bus.emit({ e: 'local:meet', m }); break;
      case 'crafts': craftStore.set(m, m.taken); state.crafts = craftStore.state; bus.emit({ e: 'local:crafts' }); break;
      case 'workshop': bus.emit({ e: 'local:workshop', npc: m.npc, trade: m.trade }); break;
      case 'ways': state.ways = new Set(m.known); bus.emit({ e: 'local:ways', open: m.open ?? null }); break;
      case 'shop': state.shop = m.vendor ? { npc: m.npc, vendor: m.vendor, buyback: m.buyback, rate: m.rate ?? 1 } : null; bus.emit({ e: 'local:shop' }); break;
      case 'trainer': state.trainer = m.open ? m.npc : null; bus.emit({ e: 'local:trainer' }); break;
      case 'sieges': state.sieges = m.sieges; state.modifiers = m.modifiers; bus.emit({ e: 'local:sieges' }); break;
      case 'party': state.party = partyView(m.party, state.party, state.vitals); if (!m.party) state.mateTales = []; bus.emit({ e: 'local:party' }); break;
      case 'partyVitals': state.vitals = m.v; applyVitals(state.party, m); break;
      case 'partyTales': state.mateTales = m.tales; break;
      case 'partyPing': state.pings = pinged(state.pings, { who: m.who, x: m.x, z: m.z, at: performance.now() }); bus.emit({ e: 'local:partyPing' }); break;
      case 'seekers': state.seekers = m.list; bus.emit({ e: 'local:seekers' }); break;
      case 'partyInvite': state.invite = m.from === null ? null : { from: m.from, until: m.until }; bus.emit({ e: 'local:invite' }); break;
      case 'barterAsk': state.barterAsk = m.from === null ? null : { from: m.from, until: m.until }; bus.emit({ e: 'local:barterAsk' }); break;
      case 'barter': state.barter = m.barter; bus.emit({ e: 'local:barter' }); break;
      case 'friends': { const { t: _t, ...rest } = m; state.friends = { ...rest, at: performance.now() }; bus.emit({ e: 'local:friends' }); break; }
      case 'around': state.around = m.people; bus.emit({ e: 'local:around' }); break;
      case 'friendWord': bus.emit({ e: 'local:friendWord', ok: m.ok, text: m.text }); break;
      case 'sky': setWall(m.wall); decreeWeather(m.weather); bus.emit({ e: 'local:sky', held: m.held }); break;
      case 'devHealth': bus.emit({ e: 'local:devHealth', health: m.health }); break;
      case 'devAccounts': bus.emit({ e: 'local:devAccounts', to: m.to, list: m.list }); break;
      case 'devLetters': bus.emit({ e: 'local:devLetters', letters: m.letters }); break;
      case 'devSelf': state.desk = { self: m, people: state.desk?.people ?? [] }; bus.emit({ e: 'local:desk' }); break;
      case 'devPeople': if (state.desk) { state.desk = { ...state.desk, people: m.people }; bus.emit({ e: 'local:deskPeople' }); } break;
      case 'whisper': bus.emit({ e: 'local:whisper', name: m.name, text: m.text, out: m.out }); break;
      case 'dungeon': onDungeon(m); break;
      case 'offers': bus.emit({ e: 'local:offers', npc: m.npc, node: m.node, quests: m.quests }); break;
      case 'chat': bus.emit({ e: 'local:chat', from: m.from, text: m.text, ch: m.ch }); break;
      case 'notice': bus.emit({ e: 'local:notice', text: m.text, kind: m.kind }); break;
      case 'error':
        // Thrown out, or not let in again, by a server that is just going or just coming: that passes. The connection goes on knocking.
        if (been && PASSING.has(m.code)) break;
        if (state.connected && !FINAL.has(m.code)) bus.emit({ e: 'local:notice', text: m.message, kind: 'error' });
        else { connection.close(); d.onRefused(m.message, m.code); }
        break;
    }
  };

  let held: ServerMsg[] | null = null, waiting = 0, entry = 0;
  const release = () => { const backlog = held; held = null; if (backlog) for (const m of backlog) receive(m); };
  /** Everything after the move is about a place we cannot stand on yet, so it waits in line. The clock does not. */
  const receive = (m: ServerMsg): void => {
    if (m.t === 'pong') return onMessage(m);
    if (held) { held.push(m); return; }
    const coming = m.t === 'welcome' ? d.ready?.(m.zone, m.you) ?? null : m.t === 'zone' ? d.ready?.(m.zone, m) ?? null : null;
    if (!coming) return onMessage(m);
    held = [m];
    waiting++;
    const mine = entry;
    coming.then(() => { waiting--; if (mine === entry) release(); }, (err: unknown) => {
      waiting--;
      if (mine !== entry) return;
      console.error(err);
      connection.close();
      d.onRefused('Parts of the game could not be downloaded. Check your connection and try again.', 'download');
    });
  };

  const connection = createConnection(d.url, {
    onOpen() {
      // Whatever was waiting belongs to the last connection.
      entry++; held = null;
      if (!who) return;
      state.forgetWorld();
      // Also after a dropped line: the same request brings the same character back.
      send('token' in who ? { t: 'join', token: who.token, characterId: who.characterId } : { t: 'join', name: who.name, classId: who.classId, ...(who.room === undefined ? {} : { room: who.room }) });
      if ('name' in who) arena.knocked(who.name);
    },
    onMessage: receive,
    onStatus(status, attempt, _wait, renewing) {
      if (status !== 'open') state.connected = false;
      d.onStatus(status, attempt, renewing);
    },
  });

  return {
    join(req) { who = req; been = false; sceneSent = false; connection.open(); },
    leave() {
      connection.close();
      who = null;
      entry++;
      held = null;
      state.connected = false;
      for (const e of [...state.entities.values()]) removeEntity(e);
      forgetAfar();
      state.selfId = -1;
      state.me = null;
      state.truth = null;
      state.inv = null;
      state.forgetWorld();
      state.spend(0);
      director.clear();
    },
    send,
    flushInput() {
      while (prediction.unsent > 0) {
        const c = prediction.takeBatch();
        if (state.connected) send({ t: 'input', c });
      }
    },
    update(nowMs) {
      if (!state.connected || nowMs < nextPing) return;
      nextPing = nowMs + (pings < BURST_PINGS ? BURST_MS : PING_MS);
      pings++;
      send({ t: 'ping', c: nowMs });
    },
    hold(on) {
      if (on) { held ??= []; return; }
      if (waiting === 0) release();
    },
    get waiting() { return waiting > 0; },
    get world() { return world; },
    connection,
    confirmed,
  };
}
