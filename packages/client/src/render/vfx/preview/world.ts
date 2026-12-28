import * as THREE from 'three';
import {
  ABILITIES, AURAS, CLASSES, ENEMIES, ENEMY_ABILITIES, FIELDS, SANDBOX, collisionForZone, insideShape,
  type AbilityDef, type ClassId, type Effect, type EnemyAbilityDef, type EnemyId, type EntityFull, type EntityState, type GameEvent, type School, type WireAura, type WireCast,
} from '@frontier/shared';
import type { CharacterAction, ClientEntity, ClientSettings, ClientState, GameContext, GameModule, Intents, PredictedCast } from '../../../contracts.ts';
import { createEventBus } from '../../../game/EventBus.ts';
import { createOrbitCamera } from '../../camera.ts';
import { createCharacter, type FrontierCharacter } from '../../characters/index.ts';

/**
 * A server made of a timer. Emits the same events, in the same order and in presentation time, as
 * the game core does for the people on screen, so effects can be judged without a server.
 */
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
export type Actor = Mutable<Omit<ClientEntity, 'view'>> & { view: FrontierCharacter; lift: number };

/** Pretend round trip: how long a predicted attack hangs before its damage is confirmed. */
const RTT_MS = 70;
const STEP = 1 / 60;

export interface CastOptions { crit?: boolean; miss?: boolean; rollback?: boolean }

export interface FakeWorld {
  readonly ctx: GameContext;
  readonly settings: ClientSettings;
  spawn(def: string, x: number, z: number, yaw?: number): Actor;
  /** Something a tale asks for, usable by me. */
  prop(def: string, x: number, z: number): Actor;
  me(a: Actor): void;
  readonly hero: Actor;
  face(a: Actor, b: Actor): void;
  after(ms: number, fn: () => void): void;
  emit(ev: GameEvent): void;
  /** Player presses a button. */
  press(a: Actor, abil: string, target: Actor | null, o?: CastOptions): void;
  /** Enemy uses an ability on a target. */
  enemyCast(a: Actor, abil: string, target: Actor, o?: { stopAt?: number; by?: Actor; interrupted?: boolean }): void;
  auto(a: Actor, target: Actor, crit?: boolean): void;
  aura(dst: Actor, src: Actor, id: string, dur: number): void;
  hurt(src: Actor, dst: Actor, abil: string | null, school: School, crit?: boolean, kind?: 'direct' | 'dot' | 'auto'): void;
  kill(a: Actor, by: Actor, lootable?: boolean): void;
  step(module: GameModule, untilSec: number): void;
  /** Orbit camera as in the game, behind the hero, settled. */
  frame(yawOffset?: number, pitch?: number, zoom?: number): void;
}

export function createFakeWorld(scene: THREE.Scene, camera: THREE.PerspectiveCamera): FakeWorld {
  const bus = createEventBus();
  const entities = new Map<number, Actor>();
  const settings: ClientSettings = { master: 1, sfx: 1, shake: true, reduceFlashing: false, shadows: true, effects: true, weather: false, mouseSensitivity: 1, graphics: 'auto' };
  const orbit = createOrbitCamera(camera, settings);
  orbit.setWorld(collisionForZone(SANDBOX));
  const T0 = 100_000;
  let now = T0, nextId = 1, teleId = 1;
  let self: Actor | null = null;
  let cast: PredictedCast | null = null;
  const jobs: { at: number; fn: () => void }[] = [];
  const dashes: { a: Actor; vx: number; vz: number; left: number; vy: number }[] = [];

  const state = {
    connected: true, zone: 'sandbox', zoneDef: SANDBOX, entities, get me() { return self; }, classId: null, self: null, inv: null, targetId: null, target: null, hoverId: null,
    gcdEnd: 0, gcdStart: 0, cooldownEnd: () => 0, get cast() { return cast; }, queued: null, serverNow: () => now, ping: RTT_MS, dev: true, ephemeral: true,
  } as unknown as ClientState;

  const ctx: GameContext = {
    state, intents: {} as Intents, bus, scene, camera, uiRoot: document.body, settings,
    shake: (v) => orbit.shake(v), hitStop: () => {}, groundHeight: (x, z) => SANDBOX.height(x, z), project: () => false,
  };

  const after = (ms: number, fn: () => void) => { jobs.push({ at: now + ms, fn }); jobs.sort((a, b) => a.at - b.at); };
  const emit = (ev: GameEvent) => bus.emit(ev);
  const dist = (a: Actor, b: Actor) => Math.hypot(a.x - b.x, a.z - b.z);

  const spawn = (def: string, x: number, z: number, yaw = 0, as?: 'object'): Actor => {
    const id = nextId++, enemy = ENEMIES[def as EnemyId], kind = as ?? (enemy ? 'enemy' : 'player');
    const view = createCharacter({ kind, def, seed: id * 7 + 3, scale: enemy?.scale ?? 1, level: 1 });
    const a: Actor = {
      id, kind, def, name: def, level: 1, x, y: SANDBOX.height(x, z), z, yaw, speed: 0, vx: 0, vz: 0, grounded: true, hp: 100, maxHp: 100, state: 'combat' as EntityState,
      target: null, cast: null, auras: [], lootable: false, meta: {}, isSelf: false, hostile: kind === 'enemy', net: {} as EntityFull, view, lift: 0,
    };
    view.setCombat(true);
    scene.add(view.object);
    entities.set(id, a);
    return a;
  };

  const hurt = (src: Actor, dst: Actor, abil: string | null, school: School, crit = false, kind: 'direct' | 'dot' | 'auto' = abil ? 'direct' : 'auto') => {
    if (kind !== 'dot') { dst.view.play('hit'); dst.view.flash(crit ? 1 : 0.7); }
    emit({ e: 'dmg', src: src.id, dst: dst.id, abil, amt: crit ? 61 : 24, crit, school, kind });
  };
  const act = (a: Actor, kind: string, ms: number) => a.view.play(kind as CharacterAction, Math.max(200, ms / 0.35));
  const dash = (a: Actor, dx: number, dz: number, sec: number, hop: number) => { dashes.push({ a, vx: dx / sec, vz: dz / sec, left: sec, vy: hop }); };

  const inArea = (def: AbilityDef, src: Actor, target: Actor | null): Actor[] => {
    const all = [...entities.values()].filter((e) => e.state !== 'dead' && !e.def.startsWith('hound')), foes = all.filter((e) => (e.hostile !== src.hostile) !== (def.allies === true)), ar = def.area;
    switch (ar.k) {
      case 'single': return target ? [target] : [];
      case 'aroundSelf': return foes.filter((e) => dist(e, src) <= ar.r);
      case 'aroundTarget': return target ? foes.filter((e) => dist(e, target) <= ar.r) : [];
      case 'line': { const yaw = target ? Math.atan2(target.x - src.x, target.z - src.z) : src.yaw; return foes.filter((e) => insideShape({ k: 'line', len: ar.r, width: ar.width }, src.x, src.z, yaw, e.x, e.z, 0.4)); }
      case 'frontCone': return foes.filter((e) => insideShape({ k: 'cone', r: ar.r, angle: ar.angle }, src.x, src.z, src.yaw, e.x, e.z, 0.4));
    }
  };

  const aura = (dst: Actor, src: Actor, id: string, dur: number) => {
    const a: WireAura = { id, src: src.id, end: now + dur, dur, n: 1 };
    dst.auras = [...dst.auras.filter((x) => x.id !== id), a];
    if (id === 'shield_bash_stun') dst.view.setStunned(true);
    emit({ e: 'aura', dst: dst.id, src: src.id, aura: id, on: true });
    if (dur > 0) after(dur, () => {
      dst.auras = dst.auras.filter((x) => x !== a);
      if (id === 'shield_bash_stun') dst.view.setStunned(false);
      emit({ e: 'aura', dst: dst.id, src: src.id, aura: id, on: false });
    });
  };

  const resolve = (def: AbilityDef, src: Actor, target: Actor | null, crit: boolean) => {
    for (const v of inArea(def, src, target)) for (const ef of def.effects) {
      if (ef.t === 'damage') hurt(src, v, def.id, def.school, crit);
      else if (ef.t === 'heal') emit({ e: 'heal', src: src.id, dst: v.id, abil: def.id, amt: 30, over: 0, crit, kind: 'direct' });
      else if (ef.t === 'aura') aura(ef.on === 'self' ? src : v, src, ef.aura, AURAS[ef.aura]?.durationMs || 5000);
    }
    if (def.target === 'self' || def.target === 'none') for (const ef of def.effects) if (ef.t === 'aura' && ef.on === 'self' && inArea(def, src, target).length === 0) aura(src, src, ef.aura, AURAS[ef.aura]!.durationMs);
    for (const ef of def.effects) {
      if (ef.t === 'aura' && AURAS[ef.aura]?.pulse) { const p = AURAS[ef.aura]!.pulse!; for (let t = p.everyMs; t <= AURAS[ef.aura]!.durationMs; t += p.everyMs) after(t, () => { for (const v of [...entities.values()]) if (v.hostile !== src.hostile && dist(v, src) < p.r) hurt(src, v, def.id, def.school); }); }
      if (ef.t === 'field') lay(ef.field, def, src, target);
      if (ef.t === 'pet') hounds(ef, def, src, target);
    }
    for (const ef of def.effects) if (ef.t === 'toggleAura') aura(src, src, ef.aura, 0);
  };

  /** Ground, as the server's fields.ts does it. */
  const lay = (field: string, def: AbilityDef, src: Actor, target: Actor | null): void => {
    const f = FIELDS[field]!, id = nextId++, at = f.trap || f.for === 'allies' || !target ? { x: src.x, z: src.z } : { x: target.x, z: target.z };
    const near = (): Actor[] => [...entities.values()].filter((e) => (e.kind === 'enemy' || e.kind === 'player') && e.hostile === (f.for === 'foes') && Math.hypot(e.x - at.x, e.z - at.z) < f.r + 0.4);
    const strike = (effects: readonly Effect[], v: Actor): void => { for (const x of effects) if (x.t === 'damage') hurt(src, v, def.id, f.school); else if (x.t === 'heal') emit({ e: 'heal', src: src.id, dst: v.id, abil: def.id, amt: 30, over: 0, crit: false, kind: 'direct' }); else if (x.t === 'aura') aura(v, src, x.aura, AURAS[x.aura]!.durationMs); };
    emit({ e: 'field', id, src: src.id, field, x: at.x, z: at.z, r: f.r, start: now, end: now + f.ms });
    if (f.trap) { const watch = (): void => { const v = near()[0]; if (!v) { after(50, watch); return; } emit({ e: 'fieldStop', id, sprung: true }); strike(f.effects, v); }; after(f.trap.armMs, watch); return; }
    for (let t = f.everyMs; t <= f.ms; t += f.everyMs) after(t, () => { for (const v of near()) strike(f.effects, v); });
    if (f.finale) after(f.ms, () => { for (const v of near()) strike(f.finale!, v); });
  };
  const hounds = (ef: Extract<AbilityDef['effects'][number], { t: 'pet' }>, def: AbilityDef, src: Actor, target: Actor | null): void => {
    const bring = (body: string, side: number): Actor => { const h = spawn(body, src.x + Math.cos(src.yaw) * side, src.z + 0.4, src.yaw); h.kind = 'npc'; h.hostile = false; h.meta = { owner: src.id }; return h; };
    if (ef.order === 'call') { bring('hound', -1.7); return; }
    if (ef.order === 'pack') { for (const s of [1.7, 3]) bring('hound_pale', s); return; }
    const h = [...entities.values()].find((e) => e.def === 'hound');
    if (!h || !target) return;
    const dx = target.x - h.x, dz = target.z - h.z, d = Math.hypot(dx, dz), go = d - 1.3;
    h.yaw = Math.atan2(dx, dz);
    h.view.play('dash');
    dash(h, (dx / d) * go, (dz / d) * go, 0.34, 3);
    after(340, () => { hurt(h, target, def.id, 'physical'); if (ef.aura) aura(target, src, ef.aura, 6000); });
  };

  /** The moment an ability goes off, for either side. */
  const goOff = (def: AbilityDef, src: Actor, target: Actor | null, lagMs: number, o: CastOptions) => {
    const charge = def.effects.find((x) => x.t === 'dash' && x.dir === 'target'), run = charge?.t === 'dash' && target ? (charge.seconds * Math.max(0.2, dist(src, target) - 1.6)) / charge.distance : null;
    const wait = Math.max(0, lagMs + (run !== null ? run * 1000 : def.projectileSpeed > 0 && target ? (dist(src, target) / def.projectileSpeed) * 1000 : def.impactDelayMs));
    act(src, def.fx.cast === 'channel' ? 'throw' : def.fx.cast, wait);
    const on = def.area.k === 'aroundTarget' && target ? target : src;
    emit({ e: 'fire', src: src.id, abil: def.id, target: target?.id ?? null, x: on.x, z: on.z, yaw: src.yaw, at: now, hitAt: now + wait });
    for (const ef of def.effects) if (ef.t === 'dash' && ef.dir === 'target' && target) { const d = dist(src, target) - 1.6; dash(src, ((target.x - src.x) / (d + 1.6)) * d, ((target.z - src.z) / (d + 1.6)) * d, run ?? ef.seconds, ef.hop); }
      else if (ef.t === 'haul' && target) after(wait, () => { const d = dist(src, target), go = ef.distance < 0 ? ef.distance : Math.max(0, d - 1.7); dash(target, ((src.x - target.x) / d) * go, ((src.z - target.z) / d) * go, ef.seconds, ef.hop); });
      else if (ef.t === 'dash') { const s = ef.dir === 'back' ? -ef.distance : ef.distance; dash(src, Math.sin(src.yaw) * s, Math.cos(src.yaw) * s, ef.seconds, ef.hop); if (ef.dir === 'heading') src.view.vanish(ef.seconds); }
    if (o.rollback) after(RTT_MS, () => bus.emit({ e: 'local:rollback', abil: def.id }));
    else if (!o.miss) for (let i = 0; i < (def.repeat?.times ?? 1); i++) after(wait + i * (def.repeat?.everyMs ?? 0), () => resolve(def, src, target, o.crit ?? false));
  };

  return {
    ctx, settings, spawn: (def, x, z, yaw) => spawn(def, x, z, yaw), after, emit, hurt, aura,
    get hero() { return self!; },
    prop(def, x, z) { const a = spawn(def, x, z, 0, 'object'); a.state = 'idle'; a.meta.usable = true; return a; },
    me(a) { self = a; a.isSelf = true; },
    face(a, b) { a.yaw = Math.atan2(b.x - a.x, b.z - a.z); },
    press(a, abil, target, o = {}) {
      const def = ABILITIES[abil]!, own = a === self;
      if (own) bus.emit({ e: 'local:cast', abil, target: target?.id ?? null, instant: def.castMs === 0 });
      if (def.castMs === 0) { goOff(def, a, target, own ? RTT_MS : 0, o); return; }
      if (own) cast = { abil, start: now, end: now + def.castMs, confirmed: true };
      else a.cast = { abil, start: now, end: now + def.castMs, target: target?.id ?? null, interruptible: false };
      after(def.castMs, () => {
        if (own) { cast = null; bus.emit({ e: 'local:castEnd', abil, completed: true }); } else a.cast = null;
        goOff(def, a, target, own ? RTT_MS : 0, o);
      });
    },
    enemyCast(a, abil, target, o = {}) {
      const def = ENEMY_ABILITIES[abil] as EnemyAbilityDef;
      if (def.castMs === 0) { goOff(def, a, target, 0, {}); return; }
      // The cast bar and the warning arrive one trip after they started.
      const lead = 40, c: WireCast = { abil, start: now - lead, end: now - lead + def.castMs, target: target.id, interruptible: def.interruptible };
      a.cast = c;
      emit({ e: 'castStart', src: a.id, abil, target: target.id, start: c.start, end: c.end });
      const teles: number[] = [], tg = def.telegraph;
      if (tg) for (let i = 0; i < (tg.count ?? 1); i++) {
        const spread = tg.at === 'scatter' && i > 0 ? 4.2 : 0, ang = i * 2.4 + 0.6, base = tg.at === 'self' ? a : target;
        const x = base.x + Math.sin(ang) * spread, z = base.z + Math.cos(ang) * spread, id = teleId++, late = i * (tg.staggerMs ?? 0);
        teles.push(id);
        after(late, () => emit({ e: 'tele', id, src: a.id, abil, shape: tg.shape, x, z, yaw: a.yaw, start: c.start + late, end: c.end + late }));
      }
      if (o.stopAt !== undefined) {
        after(o.stopAt, () => {
          a.cast = null;
          for (const id of teles) emit({ e: 'teleStop', id });
          emit({ e: 'castStop', src: a.id, abil, reason: o.interrupted ? 'interrupted' : 'cancelled', ...(o.by ? { by: o.by.id } : {}) });
        });
        return;
      }
      if (tg?.at === 'target' && def.fx.cast === 'throw') after(c.end - now - 560, () => { a.cast = null; a.view.play('throw', 800); });
      // Slams and sweeps drop out of the wind-up a beat before the end, so the weapon lands on it.
      else if (tg && def.fx.cast !== 'shout' && def.fx.cast !== 'dash') after(c.end - now - 80, () => { a.cast = null; a.view.setCasting(null); a.view.play(def.fx.cast as CharacterAction); });
      // A leap leaves before its warning ends and lands with it.
      if (tg) for (const ef of def.effects) if (ef.t === 'dash') after(c.end - now - ef.seconds * 1000, () => {
        const d = tg.at === 'target' ? Math.max(0.5, dist(a, target) - 1.6) : ef.distance;
        emit({ e: 'dash', id: a.id, leap: { abil, x: a.x, z: a.z, yaw: a.yaw } });
        a.view.setCasting(null); a.view.strike('dash', ef.seconds, true);
        dash(a, Math.sin(a.yaw) * d, Math.cos(a.yaw) * d, ef.seconds, ef.hop);
      });
      after(c.end - now, () => {
        a.cast = null;
        if (!tg) { goOff(def, a, target, 0, {}); return; }
        if (def.fx.cast === 'shout') a.view.play('shout');
        emit({ e: 'fire', src: a.id, abil, target: null, x: a.x, z: a.z, yaw: a.yaw, at: now, hitAt: now + 35 });
        if (tg.at !== 'scatter') after(35, () => hurt(a, target, abil, def.school));
      });
    },
    auto(a, target, crit = false) {
      const auto = a.kind === 'player' ? CLASSES[a.def as ClassId].auto : ENEMIES[a.def as EnemyId].auto;
      const speed = (auto as { projectileSpeed?: number }).projectileSpeed ?? 0, wait = speed > 0 ? (dist(a, target) / speed) * 1000 : auto.impactDelayMs;
      act(a, 'attack', wait);
      emit({ e: 'fire', src: a.id, abil: null, target: target.id, x: a.x, z: a.z, yaw: a.yaw, at: now, hitAt: now + wait });
      after(wait, () => hurt(a, target, null, auto.school, crit));
    },
    kill(a, by, lootable = false) {
      a.state = 'dead'; a.hp = 0; a.lootable = lootable; a.auras = []; a.cast = null;
      a.view.setDead(true);
      emit({ e: 'death', id: a.id, by: by.id });
    },
    step(module, untilSec) {
      const end = T0 + untilSec * 1000;
      while (now < end - 0.01) {
        const dt = Math.min(STEP, (end - now) / 1000);
        now += dt * 1000;
        while (jobs.length && jobs[0]!.at <= now) jobs.shift()!.fn();
        for (let i = dashes.length - 1; i >= 0; i--) {
          const d = dashes[i]!;
          if (d.left > 0) { d.a.x += d.vx * dt; d.a.z += d.vz * dt; }
          d.left -= dt;
          d.a.lift = Math.max(0, d.a.lift + d.vy * dt); d.vy -= 22 * dt;
          d.a.grounded = d.a.lift === 0;
          if (d.left <= 0 && d.a.grounded) { dashes.splice(i, 1); if (d.a.isSelf) bus.emit({ e: 'local:land', speed: Math.abs(d.vy) }); }
        }
        for (const e of entities.values()) {
          const c = e.isSelf ? cast : e.cast, def = c ? ABILITIES[c.abil] ?? ENEMY_ABILITIES[c.abil] : undefined;
          e.view.setCasting(c && def ? { school: def.school, kind: def.fx.cast } : null, c ? Math.min(1, (now - c.start) / (c.end - c.start)) : 0);
          e.y = SANDBOX.height(e.x, e.z) + e.lift;
          e.view.object.position.set(e.x, e.y, e.z);
          e.view.object.rotation.y = e.yaw;
          e.view.update(dt, { speed: e.speed, moveAngle: 0, grounded: e.grounded, vy: 0 });
          e.view.object.updateMatrixWorld(true);
        }
        module.update(dt, now);
      }
    },
    frame(yawOffset = 0, pitch, zoom) {
      const a = self!;
      orbit.snap(a.yaw + yawOffset);
      if (pitch !== undefined) orbit.pitch = pitch;
      if (zoom !== undefined) orbit.zoom(zoom);
      // Settle the smoothing: every still is taken from where the camera would come to rest.
      for (let i = 0; i < 90; i++) orbit.update(STEP, a.x, a.y, a.z);
    },
  };
}
