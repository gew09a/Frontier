import { ABILITIES, ENEMY_ABILITIES, isSteady, type AbilityDef, type GameEvent, type School } from '@frontier/shared';
import type { EventBus, GameContext } from '../../contracts.ts';

/**
 * Turns raw events into the beats a fight is made of: wind-up, blade passes, contact, a shot
 * arriving, a warning landing. VFX and audio both listen to the same beats, so picture and sound
 * cannot drift apart, and the timing rules live in one place.
 *
 * The game core owns presentation time: every event arrives in the frame it should be seen in, and
 * `fire` is emitted once per attack, predicted for my own. Its hitAt is when the matching damage
 * will be emitted; the object may be refined in place, so it is kept by reference and read live.
 * Impacts themselves are never timed from here. They happen when `dmg` or `heal` says so.
 */
export type FireEvent = Extract<GameEvent, { e: 'fire' }>;
export type DamageEvent = Extract<GameEvent, { e: 'dmg' }>;
export type HealEvent = Extract<GameEvent, { e: 'heal' }>;
export type TeleEvent = Extract<GameEvent, { e: 'tele' }>;
export type Tier = AbilityDef['fx']['tier'];

/** Weapons cross the target this long before contact: the trail leads, the spark follows. */
export const SWING_LEAD_MS = 75;
/** An attack whose damage does not show up in this time hit nobody: it ends without an impact. */
const NO_HIT_MS = 120;
/** Damage this soon after a shot has landed belongs to it. */
const LATE_MS = 450;
/** teleStop this close to the end is the server tidying up, not a cancelled attack. */
const TELE_TIDY_MS = 90;

export interface Flight { readonly fire: FireEvent; readonly def: AbilityDef | null; readonly start: number; landed: number; /** Drawn position, owned by the VFX. */ x: number; y: number; z: number; placed: boolean; trail: number; seed: number }
export interface Warning { readonly ev: TeleEvent; readonly def: AbilityDef | null; readonly start: number; state: 'warn' | 'landed' | 'stopped'; /** Server time of landing or stopping. */ at: number }
export interface Hit { ev: DamageEvent; def: AbilityDef | null; tier: Tier; /** The shot that carried it, if any. */ flight: Flight | null; /** Its shot already landed: add accents only. */ late: boolean; /** One of many that come from standing in something: no weight, no ceremony. */ steady: boolean }

export interface BeatSink {
  /** My key-down. Same frame. */
  press?(abil: string, target: number | null, instant: boolean): void;
  /** Ability or auto-attack goes off (wind-up of a melee swing, loose of a shot). */
  release?(ev: FireEvent, def: AbilityDef | null): void;
  /** Blade passes, SWING_LEAD_MS before contact. `n`: which one of several, from 0. */
  swing?(ev: FireEvent, def: AbilityDef | null, n: number): void;
  /** Contact at the attacker: together with the first damage or healing of this attack, never without. */
  contact?(ev: FireEvent, def: AbilityDef | null): void;
  launch?(f: Flight): void;
  /** A shot reached its target and hurt nobody (dead, gone). It ends quietly. Real hits come as `hit`. */
  expire?(f: Flight): void;
  /** Refused by the server or cut off: take it back quietly. */
  fizzle?(f: Flight | null, ev: FireEvent): void;
  hit?(h: Hit): void;
  heal?(ev: HealEvent, def: AbilityDef | null): void;
  warn?(w: Warning): void;
  warnLand?(w: Warning): void;
  warnStop?(w: Warning): void;
}

export interface Director {
  readonly flights: readonly Flight[];
  readonly warnings: readonly Warning[];
  listen(sink: BeatSink): () => void;
  /** Safe to call from several modules in the same frame; only the first call does work. */
  update(nowMs: number): void;
  release(): void;
}

export const abilityOf = (id: string | null): AbilityDef | null => (id === null ? null : ABILITIES[id] ?? ENEMY_ABILITIES[id] ?? null);

interface Pending { fire: FireEvent; def: AbilityDef | null; n: number; swung: boolean; contacted: boolean }
/** The second and later blows of an ability that strikes several times. They follow the first one by the clock. */
interface More { fire: FireEvent; def: AbilityDef; n: number; times: number; everyMs: number }

/** Does this attack travel? Class auto-attacks are judged by who is firing. */
export type HasFlight = (ev: FireEvent, def: AbilityDef | null) => boolean;

/** How often it strikes, in the hands of whoever does it. */
export type TimesOf = (ev: FireEvent, def: AbilityDef) => number;

export function createDirector(bus: EventBus, serverNow: () => number, selfId: () => number | null, hasFlight: HasFlight, timesOf: TimesOf = (_ev, def) => def.repeat?.times ?? 1): Director {
  const sinks: BeatSink[] = [];
  const flights: Flight[] = [];
  const warnings: Warning[] = [];
  const pending: Pending[] = [];
  const more: More[] = [];
  /** In the air before their `fire`: what lets go of the ground has been shown. */
  const leapt = new Set<number>();
  let lastFrame = -1;
  let seed = 1;

  const each = (fn: (s: BeatSink) => void) => { for (const s of sinks) fn(s); };

  const onFire = (ev: FireEvent) => {
    const def = abilityOf(ev.abil);
    if (!leapt.delete(ev.src) || ev.abil === null) each((s) => s.release?.(ev, def));
    follow(ev, def, 0);
    if (def?.repeat) { const times = timesOf(ev, def); if (times > 1) more.push({ fire: ev, def, n: 1, times, everyMs: def.repeat.everyMs }); }
  };
  const follow = (ev: FireEvent, def: AbilityDef | null, n: number) => {
    if (ev.target !== null && hasFlight(ev, def)) {
      const f: Flight = { fire: ev, def, start: serverNow(), landed: 0, x: 0, y: 0, z: 0, placed: false, trail: 0, seed: seed++ };
      flights.push(f);
      each((s) => s.launch?.(f));
    } else pending.push({ fire: ev, def, n, swung: false, contacted: false });
  };

  /** The first effect of a melee swing, nova or prayer marks the moment of contact at its source. */
  const contact = (src: number, abil: string | null) => {
    for (const p of pending) {
      if (p.contacted || p.fire.src !== src || p.fire.abil !== abil) continue;
      p.contacted = true;
      // Damage can beat the frame that would have started the trail; never show the spark without it.
      if (!p.swung) { p.swung = true; each((s) => s.swing?.(p.fire, p.def, p.n)); }
      each((s) => s.contact?.(p.fire, p.def));
      return;
    }
  };

  const onDamage = (ev: DamageEvent) => {
    const def = abilityOf(ev.abil);
    const steady = isSteady(ev.abil), hit: Hit = { ev, def, tier: steady ? 'small' : def?.fx.tier ?? 'small', flight: null, late: false, steady };
    if (ev.kind !== 'dot') {
      const now = serverNow();
      // Oldest first: two quick shots in the air land in the order they were loosed.
      const several = def?.repeat !== undefined && flights.some((f) => f.landed === 0 && f.fire.src === ev.src && f.fire.target === ev.dst && f.fire.abil === ev.abil);
      for (const f of flights) {
        if (f.fire.src !== ev.src || f.fire.target !== ev.dst || f.fire.abil !== ev.abil || (several && f.landed > 0)) continue;
        if (f.landed > 0) { if (now - f.landed < LATE_MS) { hit.flight = f; hit.late = true; break; } continue; }
        hit.flight = f;
        f.landed = now;
        break;
      }
      if (!hit.flight) contact(ev.src, ev.abil);
    }
    each((s) => s.hit?.(hit));
  };

  const offs = [
    bus.on('local:cast', (ev) => each((s) => s.press?.(ev.abil, ev.target, ev.instant))),
    bus.on('fire', onFire),
    bus.on('dash', ({ id, leap }) => {
      if (!leap) return;
      const def = abilityOf(leap.abil), at = serverNow();
      leapt.add(id);
      each((s) => s.release?.({ e: 'fire', src: id, abil: leap.abil, target: null, x: leap.x, z: leap.z, yaw: leap.yaw, at, hitAt: at }, def));
    }),
    bus.on('castStop', (ev) => leapt.delete(ev.src)),
    bus.on('dmg', onDamage),
    bus.on('heal', (ev) => { const def = abilityOf(ev.abil); if (ev.kind === 'direct') contact(ev.src, ev.abil); each((s) => s.heal?.(ev, def)); }),
    bus.on('local:rollback', (ev) => {
      const me = selfId();
      for (let i = more.length - 1; i >= 0; i--) if (more[i]!.fire.src === me && more[i]!.fire.abil === ev.abil) more.splice(i, 1);
      for (let i = pending.length - 1; i >= 0; i--) {
        const p = pending[i]!;
        if (p.fire.src === me && p.fire.abil === ev.abil) { pending.splice(i, 1); each((s) => s.fizzle?.(null, p.fire)); }
      }
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i]!;
        if (f.landed === 0 && f.fire.src === me && f.fire.abil === ev.abil) { flights.splice(i, 1); each((s) => s.fizzle?.(f, f.fire)); }
      }
    }),
    bus.on('tele', (ev) => {
      const w: Warning = { ev, def: abilityOf(ev.abil), start: Math.min(serverNow(), ev.end), state: 'warn', at: 0 };
      warnings.push(w);
      each((s) => s.warn?.(w));
    }),
    bus.on('teleStop', (ev) => {
      const w = warnings.find((x) => x.ev.id === ev.id && x.state === 'warn');
      if (!w) return;
      const now = serverNow();
      if (now >= w.ev.end - TELE_TIDY_MS) return;
      w.state = 'stopped'; w.at = now;
      each((s) => s.warnStop?.(w));
    }),
    bus.on('local:zone', () => { flights.length = 0; warnings.length = 0; pending.length = 0; more.length = 0; leapt.clear(); }),
  ];

  return {
    flights, warnings,
    listen(sink) {
      sinks.push(sink);
      return () => { const i = sinks.indexOf(sink); if (i >= 0) sinks.splice(i, 1); };
    },
    update(nowMs) {
      if (nowMs === lastFrame) return;
      lastFrame = nowMs;
      const now = serverNow();
      for (let i = more.length - 1; i >= 0; i--) {
        const m = more[i]!, late = m.n * m.everyMs;
        // Same distance behind the first one, also when its landing has been moved since.
        if (now < m.fire.at + late) continue;
        follow({ ...m.fire, at: m.fire.at + late, hitAt: m.fire.hitAt + late }, m.def, m.n);
        if (++m.n >= m.times) more.splice(i, 1);
      }
      for (let i = pending.length - 1; i >= 0; i--) {
        const p = pending[i]!;
        if (!p.swung && now >= p.fire.hitAt - SWING_LEAD_MS) { p.swung = true; each((s) => s.swing?.(p.fire, p.def, p.n)); }
        if (now >= p.fire.hitAt + NO_HIT_MS) pending.splice(i, 1);
      }
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i]!;
        if (f.landed === 0 && now >= f.fire.hitAt + NO_HIT_MS) { f.landed = now; each((s) => s.expire?.(f)); }
        else if (f.landed > 0 && now - f.landed > LATE_MS) flights.splice(i, 1);
      }
      for (let i = warnings.length - 1; i >= 0; i--) {
        const w = warnings[i]!;
        if (w.state === 'warn' && now >= w.ev.end) { w.state = 'landed'; w.at = w.ev.end; each((s) => s.warnLand?.(w)); }
        else if (w.state !== 'warn' && now - w.at > 700) warnings.splice(i, 1);
      }
    },
    release() { for (const off of offs) off(); sinks.length = 0; },
  };
}

/** Enemy school for autos comes with the damage; until then, this is what a class or enemy throws. */
export const autoSchool = (def: string, kind: string): School => (kind === 'player' && def === 'mage' ? 'arcane' : def === 'cinderling' ? 'fire' : 'physical');

const shared = new WeakMap<EventBus, { director: Director; users: number }>();

/** One director per bus, shared by VFX and audio. Call the returned function when done with it. */
export function useDirector(ctx: GameContext): { director: Director; done(): void } {
  let s = shared.get(ctx.bus);
  if (!s) {
    const hasFlight: HasFlight = (ev, def) => {
      if (def) return def.projectileSpeed > 0;
      const src = ctx.state.entities.get(ev.src);
      return src?.kind === 'player' && src.def !== 'warrior';
    };
    s = { director: createDirector(ctx.bus, () => ctx.state.serverNow(), () => ctx.state.me?.id ?? null, hasFlight, (ev, def) => (ev.src === ctx.state.me?.id ? ctx.state.ability?.(def.id)?.repeat?.times : undefined) ?? def.repeat?.times ?? 1), users: 0 };
    shared.set(ctx.bus, s);
  }
  s.users++;
  const entry = s;
  return { director: s.director, done() { if (--entry.users === 0) { entry.director.release(); shared.delete(ctx.bus); } } };
}
