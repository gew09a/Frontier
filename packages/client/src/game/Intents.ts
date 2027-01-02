import { onSheet } from '@frontier/shared';
import { nodeById } from '@frontier/shared/crafts';
import { HANDLES } from '@frontier/shared/frontline';
import {
  DIVING, DUNGEONS, FINDS, GOODS, HORSES, RIDE, STEEDS, THINGS, WORLD_ABILITIES, apart, arrivalMs, chargeAt, goodOf, isSteed, hiddenFromAbove, lineOfSightBlocked,
  type FindId, type Ability, type CastFailReason, type ClientMsg, type CollisionWorld,
} from '@frontier/shared';
import type { EventBus, Intents } from '../contracts.ts';
import { bestTarget, createTabCycle, type TabCandidate, type TabView } from '../input/tabTarget.ts';
import type { Prediction } from '../net/Prediction.ts';
import { CastPredictor } from './CastPredictor.ts';
import { reachTo, useOf } from './interaction.ts';
import { levelIn } from './reach.ts';
import { WorldChannel } from './WorldChannel.ts';
import type { EventDirector } from './combat/EventDirector.ts';
import type { ImpactClock } from './combat/ImpactClock.ts';
import { standAt, standAtWork, standBeside, type Spot } from './standing.ts';
import type { LocalPlayer } from './LocalPlayer.ts';
import { LOOKS, switchLook, switchWorld, worldNow } from './looks.ts';
import { wishWeather } from '../render/env/showers.ts';
import { pinged } from './party/partyState.ts';
import { readSlash } from './slash.ts';
import type { GameEntity, GameState } from './State.ts';
import { toolFor, usedToolOn } from './tools.ts';

/** Between two pings, and between two moves of my waypoint. Slower than the server allows, so that nothing I have seen myself do is lost on the way. */
const PING_GAP_MS = 600;
/** What the server calls the wait before a thing gives way. */
const CHANNEL_OF: Readonly<Record<string, string>> = { supply_crate: 'use_crate', siege_engine: 'use_engine', war_standard: 'use_standard', ...Object.fromEntries(['lever', 'wheel', 'chest', 'shrine', 'bell', 'thing'].map((k) => [`fixture_${k}`, 'use_fixture'])), ...Object.fromEntries(Object.keys(THINGS).map((t) => [t, `use_${t}`])), ...Object.fromEntries(Object.values(HANDLES).map((h) => [h.body, h.work])) };

/** So long my own key counts without an answer: the server may say no. */
const LOW_ANSWER_MS = 900;
/** So high above the ground somebody is up on something, and not only on a step. */
const ON_TOWER_M = 2;
export interface GameIntents extends Intents {
  /** The hide of a beast I have beaten. */
  skin(id: number): void;
  targetPrevious(): void;
  /** F: whatever `state.interactId` points at. */
  interactNearest(): void;
  /** Right click: attack enemies, loot corpses, use everything else. */
  useEntity(id: number): void;
  /** Esc. Returns true when there was something to cancel. */
  cancel(): boolean;
}

export interface IntentsDeps {
  state: GameState;
  bus: EventBus;
  prediction: Prediction;
  send(msg: ClientMsg): void;
  /** Movement commands must reach the server before an action that refers to them. */
  flush(): void;
  local(): LocalPlayer;
  world(): CollisionWorld | null;
  clock: ImpactClock;
  director(): EventDirector;
  cameraYaw(): number;
}

export function createIntents(d: IntentsDeps): { intents: GameIntents; caster: CastPredictor; channel: WorldChannel } {
  const { state, bus, prediction, send } = d;
  const tabs = createTabCycle();
  const view: TabView = { x: 0, z: 0, cameraYaw: 0 };
  let nextReq = 1;

  /** Has a boss fallen, a lever been thrown? As far as this side has been told. */
  const isDone = (event: string): boolean => { const [kind, id] = event.split(':'), s = state.dungeon; return !s || (kind === 'boss' ? s.bosses[id!] === 'down' : kind === 'use' ? s.used.includes(id!) : true); };

  const canFight = (e: GameEntity): boolean => e.hostile && e.state !== 'dead' && e.state !== 'evade';
  const isLiveEnemy = (e: GameEntity | null | undefined): e is GameEntity => !!e && canFight(e);

  /** To where the hands are needed first, looking at it all the while; then the work. */
  const stepUp = (id: number, to: Spot | null, work: () => void): void => {
    const local = d.local(), now = performance.now();
    if (channel.cast) return;
    local.engage(id, now, 1100);
    if (to) local.stepTo(to.x, to.z, now, work); else work();
  };
  const distanceTo = (e: GameEntity): number => (state.me ? reachTo(e, state.me) : Infinity);

  const checkTarget = (def: Ability, id: number | null): CastFailReason | null => {
    if (def.target === 'self' || def.target === 'none') return null;
    const me = state.me;
    const t = id === null ? undefined : state.entities.get(id);
    if (!me || !t) return 'noTarget';
    if (def.target === 'enemy' ? !t.hostile || t.state === 'dead' : t.hostile || t.state === 'dead') return 'badTarget';
    if (t === me) return null;
    if (distanceTo(t) > def.range || !levelIn(state.zoneDef, def.range, me, t)) return 'range';
    const world = d.world();
    const deep = me.mode === DIVING || t.mode === DIVING;
    // Whoever stands on a tower of the Vhar sees over a fence, and is seen over it (server sim/combat/rules.ts, `canSee`).
    if (world && state.front && t.kind === 'enemy' && t.y - world.height(t.x, t.z) > ON_TOWER_M) return hiddenFromAbove(world, me.x, me.y, me.z, t.x, t.y, t.z) ? 'los' : null;
    return world && lineOfSightBlocked(world, onSheet(me.x, me.sheet), me.z, onSheet(t.x, t.sheet), t.z, deep ? me.y : undefined, deep ? t.y : undefined) ? 'los' : null;
  };

  /** The horse this character rode last: the key asks for that one again. */
  const horseKey = (): string => `frontier.horse.${state.me?.name ?? ''}`;
  const favourite = (): string | null => { try { return window.localStorage.getItem(horseKey()); } catch { return null; } };
  const favour = (id: string): void => { try { window.localStorage.setItem(horseKey(), id); } catch { /* Then it is the best one next time. */ } };

  const caster = new CastPredictor({
    now: () => state.serverNow(),
    lead: () => Math.min(250, state.ping / 2),
    self: () => state.truth,
    level: () => state.me?.level ?? 1,
    auras: () => state.me?.auras ?? [],
    alive: () => state.me !== null && state.me.state !== 'dead',
    movingFor: () => d.local().movingFor,
    busyUntil: () => channel.busyUntil,
    checkTarget,
    hasPet: () => state.truth?.pet != null,
    send(abil, target, using) {
      const req = nextReq++;
      d.flush();
      send({ t: 'cast', req, abil, target, seq: prediction.seq, ...(using.length > 0 ? { using: [...using] } : {}) });
      return req;
    },
    emit: (ev) => bus.emit(ev),
    startMovement(def, req, target) {
      for (const e of def.effects) {
        if (e.t !== 'dash') continue;
        if (e.dir === 'target') {
          const t = target === null ? undefined : state.entities.get(target);
          if (t && state.me) { const c = chargeAt(prediction.state, { x: onSheet(t.x, t.sheet), y: t.y, z: t.z, mode: t.mode }, state.me.radius + t.radius, e); prediction.dash(req, { ...c, hop: e.hop }); }
          continue;
        }
        // The heading of the newest command: the only one both sides are sure to agree on.
        const yaw = e.dir === 'heading' ? prediction.heading : prediction.state.yaw + (e.dir === 'back' ? Math.PI : 0);
        prediction.dash(req, { dx: Math.sin(yaw), dz: Math.cos(yaw), distance: e.distance, seconds: e.seconds, hop: e.hop });
      }
    },
    cancelMovement: (req) => prediction.cancelDash(req),
    confirmMovement: (req) => prediction.confirmDash(req),
    release(def, target) {
      const me = state.me;
      if (!me) return;
      if (def.using.length > 0) state.spendBoons(def.using);
      const at = def.area.k === 'aroundTarget' ? state.entities.get(target ?? -1) ?? me : me;
      const t = state.entities.get(target ?? -1);
      const run = t ? arrivalMs(def.effects, me, t, me.radius + t.radius) : null;
      const flight = run !== null ? run : def.projectileSpeed > 0 && t ? (apart(me, t) / def.projectileSpeed) * 1000 : def.impactDelayMs;
      // For a finished cast the server has told us the exact end; a key press has to travel first.
      const serverCast = def.castMs > 0 && me.cast?.abil === def.id ? me.cast.end : null;
      d.director().predictFire({
        abil: def.id, target, x: at.x, z: at.z, yaw: d.local().facing,
        tick: serverCast ?? d.clock.castTick(state.serverNow()), learn: def.castMs === 0, delayMs: flight,
      });
    },
  });

  const channel = new WorldChannel({
    now: () => state.serverNow(),
    movingFor: () => d.local().movingFor,
    free: () => caster.cast === null,
    alive: () => state.me !== null && state.me.state !== 'dead',
    use(id) { d.flush(); send({ t: 'interact', id }); },
    refuse: () => bus.emit({ e: 'local:notice', text: 'Stand still to do that.', kind: 'error' }),
  });

  const candidates = (): TabCandidate[] => {
    const out: TabCandidate[] = [];
    for (const e of state.entities.values()) {
      if (isLiveEnemy(e)) out.push({ id: e.id, x: e.x, z: e.z, engagedWithMe: e.target === state.selfId, boss: e.rank === 'boss', radius: e.radius });
    }
    return out;
  };

  const setTarget = (id: number | null) => {
    if (id !== null && !state.entities.has(id)) return;
    if (state.targetId === id) return;
    state.targetId = id;
    send({ t: 'target', id });
    bus.emit({ e: 'local:target', id });
  };

  const cycle = (dir: 'next' | 'previous') => {
    const me = state.me;
    if (!me) return;
    view.x = me.x; view.z = me.z; view.cameraYaw = d.cameraYaw();
    const id = tabs[dir](view, candidates(), isLiveEnemy(state.target) ? state.targetId : null, performance.now());
    if (id !== null) setTarget(id);
  };

  /** Pick a fight: the best enemy in view, unless one is already selected. */
  const acquire = () => {
    const me = state.me;
    if (!me || isLiveEnemy(state.target)) return;
    view.x = me.x; view.z = me.z; view.cameraYaw = d.cameraYaw();
    const id = bestTarget(view, candidates());
    if (id !== null) setTarget(id);
  };

  const setAuto = (on: boolean) => {
    if (state.truth) { state.truth = { ...state.truth, auto: on }; state.spend(caster.pendingCost); }
    send({ t: 'auto', on });
  };

  const resolveTarget = (def: Ability, override: number | null | undefined): number | null => {
    if (override !== undefined && override !== null) return override;
    if (def.target === 'enemy') {
      acquire();
      return state.targetId;
    }
    if (def.target === 'ally') {
      const t = state.target;
      return t && !t.hostile && t.kind === 'player' && t.state !== 'dead' ? t.id : state.selfId;
    }
    return null;
  };

  let pingedAt = -Infinity, waySetAt = -Infinity;
  const intents: GameIntents = {
    useSlot(slot, onSelf = false) {
      const entry = state.bar[slot] ?? null;
      if (entry === null) return;
      const good = goodOf(entry);
      // Draughts and food are not predicted; whether there is one, and why not, is for the bar to say (see ui/parts/hotbar.ts).
      if (good !== null || entry.startsWith('quick:')) { bus.emit({ e: 'local:useGood', entry }); return; }
      const def = state.ability(entry);
      // On an attack, the extra key is just a finger in the wrong place.
      if (def) intents.castAbility(entry, onSelf && def.target === 'ally' ? state.selfId : undefined);
    },
    setBar(bar) { state.layOut(bar); send({ t: 'bar', bar: [...bar] }); bus.emit({ e: 'local:bar' }); },
    learnTalents(talents) { send({ t: 'talents', talents }); },
    respec() { send({ t: 'respec' }); },
    proving: send,
    castAbility(abil, targetOverride) {
      const def = state.ability(abil);
      if (!def || !state.connected) return;
      if (prediction.flying) { bus.emit({ e: 'local:castFail', abil, reason: 'mounted' }); return; }
      // A frontal cone should hit what I am fighting even while my feet are running elsewhere.
      if (def.area.k === 'frontCone' && isLiveEnemy(state.target) && distanceTo(state.target) < def.area.r) {
        const now = performance.now();
        d.local().engage(state.target.id, now);
        d.local().stepNow(now);
      }
      caster.press(def, resolveTarget(def, targetOverride));
    },
    stopCast() {
      if (caster.stop() || channel.stop()) send({ t: 'stopCast' });
    },
    setTarget(id) { tabs.reset(); setTarget(id); },
    targetNearest() { cycle('next'); },
    targetPrevious() { cycle('previous'); },
    toggleAuto() {
      const on = !(state.self?.auto ?? false);
      if (on) acquire();
      setAuto(on);
    },
    interact(id) {
      const e = state.entities.get(id);
      if (!e) return;
      // Turn to whoever is spoken to, without waiting for an answer.
      d.local().engage(id, performance.now());
      // What it says is known on this side too; the server only has to know that it was read.
      if (e.def === 'fixture_book' && useOf(e, state) && reachTo(e, state.me!) < 4.5) { const f = state.dungeon ? DUNGEONS[state.dungeon.id].fixtures.find((x) => x.id === e.meta.fixture) : undefined; if (f?.text && !f.needs?.split('+').some((n) => !isDone(n))) bus.emit({ e: 'local:read', fixture: f.id }); }
      const ms = Number(e.meta.ms ?? 0), spot = typeof e.meta.find === 'string' ? FINDS[e.meta.find as FindId] : undefined, node = typeof e.meta.node === 'string' ? nodeById(e.meta.node) : undefined, abil = node ? `use_gather_${node.material.family}` : spot ? `use_find_${spot.kind}` : CHANNEL_OF[e.def];
      if (ms > 0 && node && useOf(e, state)) stepUp(id, standAt(node, state.me!, d.cameraYaw()), () => channel.press(id, abil!, ms));
      else if (ms > 0 && abil && useOf(e, state)) channel.press(id, abil, ms); else send({ t: 'interact', id });
    },
    loot(id) { send({ t: 'loot', id }); },
    skin(id) { const e = state.entities.get(id); stepUp(id, e ? standBeside(e, e.radius + 0.7, state.me!, d.cameraYaw()) : null, () => channel.press(id, WORLD_ABILITIES.use_gather_hide.id, WORLD_ABILITIES.use_gather_hide.castMs, () => { d.flush(); send({ t: 'skin', id }); })); },
    craft({ trade, ...what }) { const e = state.entities.get(what.npc); stepUp(what.npc, e ? standAtWork(e, trade, state.me!, d.cameraYaw()) : null, () => channel.press(what.npc, `use_craft_${trade}`, WORLD_ABILITIES[`use_craft_${trade}`].castMs, () => { d.flush(); send({ t: 'craft', do: 'make', ...what }); })); },
    takeShares(npc) { d.flush(); send({ t: 'craft', do: 'share', npc }); },
    mark(npc, uid, mark) { const e = state.entities.get(npc); stepUp(npc, e ? standAtWork(e, 'smith', state.me!, d.cameraYaw()) : null, () => channel.press(npc, 'use_craft_smith', WORLD_ABILITIES.use_craft_smith.castMs, () => { d.flush(); send(mark === null ? { t: 'craft', do: 'unmark', npc, uid } : { t: 'craft', do: 'mark', npc, uid, mark }); })); },
    takeTrade(npc, trade) { d.flush(); send({ t: 'craft', do: 'take', npc, trade }); },
    leaveTrade(trade) { send({ t: 'craft', do: 'leave', trade }); },
    equip(uid, place) { send({ t: 'equip', uid, ...(place ? { place } : {}) }); },
    unequip(slot, at) { send({ t: 'unequip', slot, ...(at === undefined ? {} : { at }) }); },
    swapWorn(a, b) { send({ t: 'swapWorn', a, b }); },
    moveItem(uid, to) { send({ t: 'moveItem', uid, to }); },
    sortBag() { send({ t: 'sortBag' }); },
    destroyItem(uid) { send({ t: 'destroyItem', uid }); },
    quest(action, questId, rewardChoice) { send({ t: 'quest', action, questId, ...(rewardChoice === undefined ? {} : { rewardChoice }) }); },
    bank(action, uid) { send({ t: 'bank', action, uid }); },
    service(npc, what) { send({ t: 'service', npc, what }); },
    answer(npc, tale, goal) { send({ t: 'answer', npc, tale, goal }); },
    buy(id, n) { send({ t: 'trade', action: 'buy', id, ...(n ? { n } : {}) }); },
    sell(id, n) { send({ t: 'trade', action: 'sell', id, ...(n ? { n } : {}) }); },
    buyBack(uid) { send({ t: 'trade', action: 'buyback', id: uid }); },
    sellJunk() { send({ t: 'sellJunk' }); },
    repair() { send({ t: 'trade', action: 'repair', id: 'gear' }); },
    train(abil) { send({ t: 'train', abil }); },
    useGood(id) {
      const use = (): void => send({ t: 'useGood', id });
      // Down at once; up after a moment, with the bar on the screen from the key press on.
      if (GOODS[id]?.kind !== 'horse' || isSteed(state.me?.mount)) return use();
      favour(id);
      if (state.selfId !== null) channel.press(state.selfId, WORLD_ABILITIES.mount_up.id, RIDE.climbMs, use);
    },
    horn() { d.flush(); send({ t: 'front', do: 'horn' }); },
    give(npc, id, n) { send({ t: 'front', do: 'give', npc, id, n }); },
    spare(npc, uid) { send({ t: 'front', do: 'spare', npc, uid }); },
    ride() {
      const { me, inv } = state; if (!me || !inv || me.state === 'dead' || !HORSES) return;
      const mine = STEEDS.filter((s) => inv.goods[s.good]), it = mine.find((s) => s.good === favourite()) ?? mine.at(-1);
      if (!it) { bus.emit({ e: 'local:notice', text: me.level < RIDE.level ? `From level ${RIDE.level} on you can have a horse` : 'You have no horse. The stables in Larkwell and in Wethercross sell them', kind: 'error' }); return; }
      if (state.self?.combat && !isSteed(me.mount)) { bus.emit({ e: 'local:notice', text: 'You can\'t do that in combat', kind: 'error' }); return; }
      intents.useGood(it.good);
    },
    crouch() {
      const { me } = state; if (!me || me.state === 'dead' || !state.deep.on || !state.front || state.zone !== 'continent' || prediction.flying || prediction.swimming || prediction.diving) return;
      const on = !state.low; if (on && state.self?.combat) { bus.emit({ e: 'local:notice', text: 'You can\'t do that in combat', kind: 'error' }); return; }
      state.lowWish = { on, until: performance.now() + LOW_ANSWER_MS }; bus.emit({ e: 'local:crouch', on }); d.flush(); send({ t: 'front', do: 'crouch', on });
    },
    respawn() { send({ t: 'respawn' }); },
    party(cmd) { send({ t: 'party', cmd }); },
    ping(x, z) {
      const me = state.party?.members[0], now = performance.now();
      if (!me || !state.zone || now - pingedAt < PING_GAP_MS) return;
      pingedAt = now;
      state.pings = pinged(state.pings, { who: me.who, x, z, at: now });
      bus.emit({ e: 'local:partyPing' });
      send({ t: 'partyMark', cmd: { k: 'ping', zone: state.zone, x, z } });
    },
    waypoint(at) {
      const me = state.party?.members[0], now = performance.now();
      if (!me || !state.zone || now - waySetAt < PING_GAP_MS) return;
      waySetAt = now;
      me.way = at ? { zone: state.zone, x: at.x, z: at.z } : undefined;
      send({ t: 'partyMark', cmd: at ? { k: 'way', zone: state.zone, x: at.x, z: at.z } : { k: 'unway' } });
    },
    friend(cmd) { if (cmd.k === 'look' && cmd.at !== 'world') state.around = null; send({ t: 'friend', cmd }); },
    barter(cmd) { send({ t: 'barter', cmd }); },
    whisper(to, text) { send({ t: 'whisper', to, text }); },
    targetMember(i) {
      const m = state.party?.members[i], id = i === 0 ? state.selfId : m?.id ?? null;
      if (id !== null && state.entities.has(id)) { intents.setTarget(id); return; }
      if (m) bus.emit({ e: 'local:notice', text: m.id === null ? `${m.name} is not here at the moment.` : `${m.name} is too far away.`, kind: 'error' });
    },
    way(to) { send({ t: 'way', to }); },
    find(npc, pick) { d.flush(); send({ t: 'find', npc, pick }); },
    civic(act) { send({ t: 'civic', act }); },
    tool(tale, target) {
      d.local().engage(target, performance.now());
      send({ t: 'tool', tale, target });
    },
    fly(on = !prediction.flying) {
      if (!state.dev || !state.connected || on === prediction.flying || !state.me || state.me.state === 'dead') return;
      if (caster.stop() || channel.stop()) send({ t: 'stopCast' });
      // Everything up to this step first: the server takes off on the very same one.
      d.flush();
      send({ t: 'dev', cmd: { k: 'fly', on, seq: prediction.ride(on) } });
    },
    chat(text) {
      const s = text.trim().slice(0, 200), slash = readSlash(s);
      if (!s) return;
      if (!slash) return send({ t: 'chat', text: s });
      if (slash.t === 'style') {
        if (slash.to === worldNow()) bus.emit({ e: 'local:chat', from: '', text: `This is the ${slash.to} world already.`, ch: 'system' });
        else if (switchWorld(slash.to, true)) bus.emit({ e: 'local:chat', from: '', text: 'The world is built anew, about ten seconds.', ch: 'system' });
        else bus.emit({ e: 'local:notice', text: 'This browser keeps nothing, so it cannot remember the other world', kind: 'error' });
      } else if (slash.t === 'look' && worldNow() === 'rich') bus.emit({ e: 'local:notice', text: 'The looks belong to the classic world: /style classic', kind: 'error' });
      else if (slash.t === 'look') { if (switchLook(slash.to, true)) bus.emit({ e: 'local:chat', from: '', text: `Look: ${LOOKS.find((l) => l.id === slash.to)!.name}`, ch: 'system' }); }
      else if (slash.t === 'weather') { wishWeather(slash.to); bus.emit({ e: 'local:chat', from: '', text: { rain: 'It draws in. Whatever falls in this country falls in a few seconds.', clear: 'It clears.', auto: 'The weather does what it likes again.' }[slash.to], ch: 'system' }); }
      else if (!state.dev) bus.emit({ e: 'local:notice', text: 'This server takes no commands', kind: 'error' });
      else if (slash.t === 'fly') intents.fly(slash.on ?? undefined);
      else if (slash.t === 'dev') send({ t: 'dev', cmd: slash.cmd });
      else bus.emit(slash.error ? { e: 'local:notice', text: slash.text, kind: 'error' } : { e: 'local:chat', from: '', text: slash.text, ch: 'system' });
    },
    dev(cmd) { if (state.dev) send({ t: 'dev', cmd }); },

    interactNearest() {
      const e = state.interactId === null ? undefined : state.entities.get(state.interactId);
      if (!e) return;
      const tool = e.kind === 'enemy' && !e.lootable && !e.hide ? toolFor(e, distanceTo(e), state.tales) : null;
      if (tool) { if (tool.goal.when === 'dead') usedToolOn(e.id); intents.tool(tool.tale, e.id); return; }
      if (e.lootable) intents.loot(e.id); else if (e.hide) intents.skin(e.id); else intents.interact(e.id);
    },
    useEntity(id) {
      const e = state.entities.get(id);
      if (!e || e.isSelf) return;
      intents.setTarget(id);
      if (e.lootable) intents.loot(id);
      else if (e.hide) intents.skin(id);
      else if (canFight(e)) setAuto(true);
      else if (e.kind === 'npc' || e.kind === 'object') intents.interact(id);
      else if (e.kind === 'player') bus.emit({ e: 'local:person', id });
    },
    cancel() {
      if (caster.stop() || channel.stop()) { send({ t: 'stopCast' }); return true; }
      if (state.targetId !== null) { intents.setTarget(null); return true; }
      return false;
    },
  };
  return { intents, caster, channel };
}
