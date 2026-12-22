import * as THREE from 'three';
import {
  ABILITIES, abilitiesForClass, CLASSES, ENEMIES, ENEMY_ABILITIES, GCD_MS, playerStats, rollItem, SANDBOX, xpToNext,
  type CastFailReason, type ClassId, type EnemyId, type EntityFull, type InventoryState, type Rarity, type SelfState, type WireAura,
} from '@frontier/shared';
import type { ClientEntity, ClientSettings, ClientState, EventBus, GameContext, Intents, PredictedCast } from '../../contracts.ts';
import { createEventBus } from '../../game/EventBus.ts';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** A world with no server: just enough state, clock and cast prediction to drive the HUD by hand. */
export interface Fake {
  state: Mutable<ClientState> & { entities: Map<number, ClientEntity>; self: SelfState; inv: InventoryState; me: ClientEntity };
  bus: EventBus;
  ctx: GameContext;
  camera: THREE.PerspectiveCamera;
  now(): number;
  player(classId: ClassId, level: number): void;
  enemy(def: EnemyId, x: number, z: number, o?: Partial<ClientEntity>): ClientEntity;
  ally(classId: ClassId, name: string, x: number, z: number, o?: Partial<ClientEntity>): ClientEntity;
  aura(e: ClientEntity, id: string, dur: number, left: number, src?: number, n?: number): void;
  cast(e: ClientEntity, abil: string, progress: number): void;
  target(e: ClientEntity | null): void;
  cooldown(abil: string, left: number): void;
  item(base: string, rarity: Rarity, ilvl: number): ReturnType<typeof rollItem>;
}

export function createFake(uiRoot: HTMLElement): Fake {
  const bus = createEventBus();
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 300);
  camera.position.set(0, 5.4, 9.6);
  camera.lookAt(0, 1.2, -2.5);
  camera.updateMatrixWorld();
  const cds = new Map<string, number>();
  let gcd = { start: 0, end: 0 };
  let cast: PredictedCast | null = null;
  let nextId = 1;
  let rnd = 7;
  const rng = () => ((rnd = (rnd * 16807) % 2147483647) - 1) / 2147483646;
  const T0 = 5_000_000;
  const now = () => T0 + performance.now();

  const entity = (kind: ClientEntity['kind'], def: string, name: string, level: number, hp: number, x: number, z: number, height: number): ClientEntity => {
    const id = nextId++;
    const net: EntityFull = { id, k: kind, d: def, n: name, lvl: level, x, z, h: 0, yaw: 0, hp, mhp: hp, st: 'idle', tgt: null, cast: null, auras: [], spd: 0 };
    return {
      id, kind, def, name, level, x, y: 0, z, yaw: 0, speed: 0, vx: 0, vz: 0, grounded: true, hp, maxHp: hp, state: 'idle', target: null, cast: null, auras: [],
      lootable: false, meta: {}, isSelf: false, hostile: kind === 'enemy', net, view: { height } as ClientEntity['view'],
    };
  };

  const empty: InventoryState = { bag: [], gear: { weapon: null, armor: null, trinket: null }, total: {} };
  const state: Fake['state'] = {
    connected: true, zone: 'sandbox', zoneDef: SANDBOX, entities: new Map<number, ClientEntity>(), me: null!, classId: null, self: null!, inv: empty,
    targetId: null, hoverId: null, ping: 38, dev: true, ephemeral: true,
    get target(): ClientEntity | null { return state.targetId === null ? null : state.entities.get(state.targetId) ?? null; },
    get gcdStart() { return gcd.start; }, get gcdEnd() { return gcd.end; },
    cooldownEnd: (a: string) => cds.get(a) ?? 0,
    get cast() { return cast; }, queued: null as string | null,
    serverNow: now,
  } as unknown as Fake['state'];

  const finish = (completed: boolean) => {
    const c = cast;
    if (!c) return;
    cast = null;
    if (!completed) gcd = { start: 0, end: 0 };
    bus.emit({ e: 'local:castEnd', abil: c.abil, completed });
  };
  const intents: Intents = {
    castSlot(slot) { const a = abilitiesForClass(state.classId!).find((d) => d.slot === slot); if (a) intents.castAbility(a.id); },
    castAbility(abil) {
      const def = ABILITIES[abil]!;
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
    equip(uid) {
      const i = state.inv.bag.findIndex((b) => b.uid === uid);
      if (i < 0) return;
      const item = state.inv.bag[i]!, old = state.inv.gear[item.slot];
      state.inv.gear[item.slot] = item;
      if (old) state.inv.bag[i] = old; else state.inv.bag.splice(i, 1);
      bus.emit({ e: 'local:inventory' });
    },
    unequip(slot) { const it = state.inv.gear[slot]; if (it) { state.inv.gear[slot] = null; state.inv.bag.push(it); bus.emit({ e: 'local:inventory' }); } },
    destroyItem(uid) { state.inv.bag = state.inv.bag.filter((b) => b.uid !== uid); bus.emit({ e: 'local:inventory' }); },
    quest() {}, respawn() { state.me.state = 'idle'; state.me.hp = state.me.maxHp; }, chat(text) { bus.emit({ e: 'local:chat', from: state.me.name, text, ch: 'say' }); }, dev() {},
  };

  const v = new THREE.Vector3();
  const q = new URLSearchParams(location.search);
  const settings: ClientSettings = { master: 0.8, sfx: 1, shake: true, reduceFlashing: q.get('calm') === '1', shadows: true, mouseSensitivity: 1 };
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

  return {
    state, bus, ctx, camera, now, aura,
    player(classId, level) {
      const s = playerStats(classId, level);
      const me = entity('player', classId, 'Rowan', level, s.maxHp, 0, 0, 1.9);
      me.isSelf = true;
      state.me = me;
      (state as { classId: ClassId }).classId = classId;
      state.entities.set(me.id, me);
      state.self = {
        res: CLASSES[classId].resource.max * 0.55, mres: CLASSES[classId].resource.max, xp: xpToNext(level) * 0.42, xpNext: xpToNext(level), gcdEnd: 0, cds: {}, auto: true, combat: true,
        stats: { power: s.power, armor: s.armor, crit: s.crit }, threat: 0, queued: null,
      };
    },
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
    item: (base, rarity, ilvl) => rollItem(base, ilvl, rarity, rng, `i${nextId++}`),
  };
}
