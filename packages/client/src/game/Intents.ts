import {
  ABILITIES, abilitiesForClass, lineOfSightBlocked,
  type CastFailReason, type ClientMsg, type CollisionWorld, type PlayerAbilityDef,
} from '@frontier/shared';
import type { EventBus, Intents } from '../contracts.ts';
import { createTabCycle, type TabCandidate, type TabView } from '../input/tabTarget.ts';
import type { Prediction } from '../net/Prediction.ts';
import { CastPredictor } from './CastPredictor.ts';
import type { LocalPlayer } from './LocalPlayer.ts';
import type { GameEntity, GameState } from './State.ts';

/** How close you must stand to loot or talk. The server decides; this only picks what F means. */
const INTERACT_RANGE = 4.5;

export interface GameIntents extends Intents {
  targetPrevious(): void;
  /** F: loot the nearest corpse, else use the nearest object or person. */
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
  cameraYaw(): number;
}

export function createIntents(d: IntentsDeps): { intents: GameIntents; caster: CastPredictor } {
  const { state, bus, prediction, send } = d;
  const tabs = createTabCycle();
  const view: TabView = { x: 0, z: 0, cameraYaw: 0 };
  let nextReq = 1;

  const canFight = (e: GameEntity): boolean => e.hostile && e.state !== 'dead' && e.state !== 'evade';
  const isLiveEnemy = (e: GameEntity | null | undefined): e is GameEntity => !!e && canFight(e);

  /** Closest of what is drawn and what the server last said: being generous here only costs a refusal. */
  const distanceTo = (e: GameEntity): number => {
    const me = state.me;
    if (!me) return Infinity;
    return Math.min(Math.hypot(e.x - me.x, e.z - me.z), Math.hypot(e.net.x - me.x, e.net.z - me.z)) - e.radius;
  };

  const checkTarget = (def: PlayerAbilityDef, id: number | null): CastFailReason | null => {
    if (def.target === 'self' || def.target === 'none') return null;
    const me = state.me;
    const t = id === null ? undefined : state.entities.get(id);
    if (!me || !t) return 'noTarget';
    if (def.target === 'enemy' ? !t.hostile || t.state === 'dead' : t.hostile || t.state === 'dead') return 'badTarget';
    if (t === me) return null;
    if (distanceTo(t) > def.range) return 'range';
    const world = d.world();
    return world && lineOfSightBlocked(world, me.x, me.z, t.x, t.z) ? 'los' : null;
  };

  const caster = new CastPredictor({
    now: () => state.serverNow(),
    lead: () => Math.min(250, state.ping / 2),
    self: () => state.self,
    level: () => state.me?.level ?? 1,
    auras: () => state.me?.auras ?? [],
    alive: () => state.me !== null && state.me.state !== 'dead',
    moving: () => d.local().moving,
    checkTarget,
    send(abil, target) {
      const req = nextReq++;
      d.flush();
      send({ t: 'cast', req, abil, target, seq: prediction.seq });
      return req;
    },
    emit: (ev) => bus.emit(ev),
    startMovement(def, req) {
      for (const e of def.effects) {
        if (e.t !== 'dash') continue;
        // The heading of the newest command: the only one both sides are sure to agree on.
        const yaw = prediction.state.yaw + (e.dir === 'back' ? Math.PI : 0);
        prediction.dash(req, { dx: Math.sin(yaw), dz: Math.cos(yaw), distance: e.distance, seconds: e.seconds, hop: e.hop });
      }
    },
    cancelMovement: (req) => prediction.cancelDash(req),
    confirmMovement: (req) => prediction.confirmDash(req),
  });

  const candidates = (): TabCandidate[] => {
    const out: TabCandidate[] = [];
    for (const e of state.entities.values()) {
      if (isLiveEnemy(e)) out.push({ id: e.id, x: e.x, z: e.z, engagedWithMe: e.target === state.selfId });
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

  const setAuto = (on: boolean) => {
    if (state.self) state.self = { ...state.self, auto: on };
    send({ t: 'auto', on });
  };

  const resolveTarget = (def: PlayerAbilityDef, override: number | null | undefined): number | null => {
    if (override !== undefined && override !== null) return override;
    if (def.target === 'enemy') {
      if (!isLiveEnemy(state.target)) cycle('next');
      return state.targetId;
    }
    if (def.target === 'ally') {
      const t = state.target;
      return t && !t.hostile && t.kind === 'player' && t.state !== 'dead' ? t.id : state.selfId;
    }
    return null;
  };

  const intents: GameIntents = {
    castSlot(slot) {
      if (!state.classId) return;
      const def = abilitiesForClass(state.classId).find((a) => a.slot === slot);
      if (def) intents.castAbility(def.id);
    },
    castAbility(abil, targetOverride) {
      const def = ABILITIES[abil];
      if (!def || def.classId !== state.classId || !state.connected) return;
      // A frontal cone should hit what I am fighting even while my feet are running elsewhere.
      if (def.area.k === 'frontCone' && isLiveEnemy(state.target) && distanceTo(state.target) < def.area.r) {
        const now = performance.now();
        d.local().engage(state.target.id, now);
        d.local().stepNow(now);
      }
      caster.press(def, resolveTarget(def, targetOverride));
    },
    stopCast() {
      if (caster.stop()) send({ t: 'stopCast' });
    },
    setTarget(id) { tabs.reset(); setTarget(id); },
    targetNearest() { cycle('next'); },
    targetPrevious() { cycle('previous'); },
    toggleAuto() {
      const on = !(state.self?.auto ?? false);
      if (on && !isLiveEnemy(state.target)) cycle('next');
      setAuto(on);
    },
    interact(id) { send({ t: 'interact', id }); },
    loot(id) { send({ t: 'loot', id }); },
    equip(uid) { send({ t: 'equip', uid }); },
    unequip(slot) { send({ t: 'unequip', slot }); },
    destroyItem(uid) { send({ t: 'destroyItem', uid }); },
    quest(action, questId) { send({ t: 'quest', action, questId }); },
    respawn() { send({ t: 'respawn' }); },
    chat(text) { const s = text.trim().slice(0, 200); if (s) send({ t: 'chat', text: s }); },
    dev(cmd) { if (state.dev) send({ t: 'dev', cmd }); },

    interactNearest() {
      let best: GameEntity | null = null;
      let bestD = INTERACT_RANGE;
      for (const e of state.entities.values()) {
        if (e.isSelf || !(e.lootable || e.kind === 'npc' || e.kind === 'object')) continue;
        // Loot first: it despawns, people do not.
        const dist = distanceTo(e) - (e.lootable ? 2 : 0);
        if (dist < bestD) { best = e; bestD = dist; }
      }
      if (!best) return;
      if (best.lootable) intents.loot(best.id); else intents.interact(best.id);
    },
    useEntity(id) {
      const e = state.entities.get(id);
      if (!e || e.isSelf) return;
      intents.setTarget(id);
      if (e.lootable) intents.loot(id);
      else if (canFight(e)) setAuto(true);
      else if (e.kind === 'npc' || e.kind === 'object') intents.interact(id);
    },
    cancel() {
      if (caster.stop()) { send({ t: 'stopCast' }); return true; }
      if (state.targetId !== null) { intents.setTarget(null); return true; }
      return false;
    },
  };
  return { intents, caster };
}
