import { ABILITIES, ENEMY_ABILITIES, TICK_MS, type GameEvent } from '@frontier/shared';
import type { ClientEvent } from '../../contracts.ts';
import type { ImpactClock } from './ImpactClock.ts';

/**
 * Decides the frame on which every combat event is shown.
 *
 * Three rules:
 *  1. Two timelines. Whatever involves me, and every warning (casts, telegraphs), is shown as soon
 *     as it is known. Fights between others follow their bodies, which are drawn in the past.
 *  2. A blow has one moment. `fire` announces when its impact will be shown; the damage, the aura
 *     and the death it causes wait for that moment, so weapon, sparks, sound and number coincide.
 *  3. My own `fire` is predicted at the key press. The server's copy only corrects the timing.
 */
type Fire = Extract<GameEvent, { e: 'fire' }>;
type Line = 'now' | 'past';

interface Queued { at: number; line: Line; ev: GameEvent; key: number }

interface Impact {
  src: number;
  abil: string | null;
  /** When its effects are shown, on the clock of its line. */
  at: number;
  line: Line;
  /** Event handed to the bus. `hitAt` is refined in place when better timing arrives. */
  shown: Fire | null;
  predicted: boolean;
  confirmed: boolean;
  /** Server tick we expected it to run on, to learn from. */
  expectedTick: number;
  /** Server time it lands, once known. Tells which blow a damage event belongs to. */
  hitServer: number | null;
  projectile: boolean;
  learn: boolean;
  createdAt: number;
}

export interface DirectorDeps {
  emit(ev: ClientEvent): void;
  selfId(): number;
  serverNow(): number;
  clock: ImpactClock;
  /** An impact of mine moved: re-aim the swing that is already under way. */
  onRetime(abil: string, at: number): void;
}

export interface PredictedFire {
  abil: string;
  target: number | null;
  x: number; z: number; yaw: number;
  /** Server tick it will execute on. */
  tick: number;
  /** Learn from how far `tick` is off. Only key presses teach us about the trip. */
  learn: boolean;
  /** Wind-up or flight time after that. */
  delayMs: number;
}

export interface EventDirector {
  /** Events of one snapshot, in order. */
  push(ev: GameEvent, snapTime: number): void;
  predictFire(p: PredictedFire): void;
  /** The server refused it: nothing will land. */
  rollback(abil: string): void;
  /** Release what is due. Call once per frame, before characters are posed. */
  update(renderTime: number): void;
  /** Effects on this entity are still waiting for their moment. */
  isHeld(id: number): boolean;
  clear(): void;
  readonly pending: number;
}

/** Longest an effect waits for its blow. Beyond this the estimate was wrong and truth goes first. */
const MAX_HOLD_MS = 220;
/** Longest flight plus a bad connection. */
const IMPACT_TTL_MS = 5000;
/** After a pause (hidden tab) the backlog is history: replaying a minute of explosions helps nobody. */
const STALE_MS = 1000;

const abilityOf = (id: string | null) => (id === null ? undefined : ABILITIES[id] ?? ENEMY_ABILITIES[id]);

/** The entity an event happens to. Its events are never reordered. */
function subject(ev: GameEvent): number {
  switch (ev.e) {
    case 'dmg': case 'heal': case 'aura': return ev.dst;
    case 'death': case 'respawn': case 'evade': case 'level': case 'dash': case 'aggro': case 'consume': return ev.id;
    case 'castStop': return ev.src;
    default: return -1;
  }
}

export function timeline(ev: GameEvent, selfId: number): Line {
  switch (ev.e) {
    // Warnings are for dodging and interrupting. Every millisecond belongs to the player.
    case 'tele': case 'teleStop': case 'haz': case 'hazStop': case 'castStart': case 'castStop': return 'now';
    case 'fire': return ev.src === selfId || ev.target === selfId || (abilityOf(ev.abil)?.castMs ?? 0) > 0 ? 'now' : 'past';
    case 'dmg': case 'heal': return ev.src === selfId || ev.dst === selfId || (abilityOf(ev.abil)?.castMs ?? 0) > 0 ? 'now' : 'past';
    case 'aura': return ev.dst === selfId || ev.src === selfId ? 'now' : 'past';
    case 'aggro': return ev.target === selfId ? 'now' : 'past';
    case 'death': return ev.id === selfId || ev.by === selfId ? 'now' : 'past';
    case 'dash': case 'respawn': case 'evade': return ev.id === selfId ? 'now' : 'past';
    case 'consume': return ev.id === selfId ? 'now' : 'past';
    // Mine lies there as soon as I have thrown it; somebody else's when their hand is seen to do it.
    case 'field': return ev.src === selfId ? 'now' : 'past';
    case 'level': case 'xp': case 'loot': case 'say': case 'learned': case 'first': case 'discovered': case 'nook': case 'found': case 'fieldStop': case 'proc': case 'crafted': case 'marked': case 'horn': return 'now';
  }
}

export function createEventDirector(d: DirectorDeps): EventDirector {
  const queue: Queued[] = [];
  const impacts: Impact[] = [];
  let renderTime = 0;

  const emitFire = (ev: Fire, impact: Impact) => {
    const now = d.serverNow();
    // From here on both times are on the serverNow clock: a projectile can simply fly from at to hitAt.
    const shown: Fire = { ...ev, at: now, hitAt: impact.line === 'now' ? impact.at : now + Math.max(0, impact.at - renderTime) };
    impact.shown = shown;
    d.emit(shown);
  };

  const onServerFire = (ev: Fire) => {
    const self = d.selfId();
    if (ev.src === self && ev.abil !== null) {
      const mine = impacts.find((i) => i.predicted && !i.confirmed && i.abil === ev.abil);
      if (mine) {
        mine.confirmed = true;
        mine.hitServer = ev.hitAt;
        if (mine.learn) d.clock.learn(mine.expectedTick, ev.at);
        const exact = d.clock.arrival(ev.hitAt);
        // A projectile already flies toward its appointment; it can be given more time, never less.
        mine.at = mine.projectile ? Math.max(mine.at, exact) : exact;
        if (mine.shown) mine.shown.hitAt = mine.at;
        d.onRetime(ev.abil, mine.at);
        return;
      }
    }
    const line = timeline(ev, self);
    const impact: Impact = {
      src: ev.src, abil: ev.abil, line, at: line === 'now' ? d.clock.arrival(ev.hitAt) : ev.hitAt,
      shown: null, predicted: false, confirmed: true, expectedTick: ev.at, hitServer: ev.hitAt, projectile: false, learn: false, createdAt: d.serverNow(),
    };
    impacts.push(impact);
    if (line === 'now') emitFire(ev, impact);
    else queue.push({ at: ev.at, line, ev, key: -1 });
  };

  /** The blow that caused this effect: effects go out on the first tick after it lands. */
  const impactFor = (src: number, abil: string | null, tick: number): Impact | undefined =>
    impacts.find((i) => i.src === src && i.abil === abil && i.line === 'now' && i.hitServer !== null && tick >= i.hitServer - 1 && tick < i.hitServer + TICK_MS + 1);

  /** The waiting event on this entity that will be shown last. */
  const lastFor = (key: number): Queued | undefined => {
    let last: Queued | undefined;
    if (key >= 0) for (const q of queue) if (q.key === key && (!last || q.at >= last.at)) last = q;
    return last;
  };

  return {
    push(ev, snapTime) {
      if (ev.e === 'fire') { onServerFire(ev); return; }
      const line = timeline(ev, d.selfId());
      const now = d.serverNow();
      const key = subject(ev);
      let at = line === 'now' ? now : snapTime;

      if (line === 'now' && (ev.e === 'dmg' || ev.e === 'heal') && ev.kind !== 'dot' && ev.kind !== 'hot') {
        const impact = impactFor(ev.src, ev.abil, snapTime);
        if (impact && impact.at > now && impact.at - now < MAX_HOLD_MS) at = impact.at;
      }
      // Consequences (stun, interrupt, death) never overtake the blow that caused them. Blows do not
      // wait for each other: a second arrow has its own moment.
      const before = ev.e === 'castStart' || ev.e === 'dmg' || ev.e === 'heal' ? undefined : lastFor(key);
      if (before) {
        if (before.line === line) at = Math.max(at, before.at);
        else { queue.push({ at: before.at, line: before.line, ev, key }); return; }
      }
      if (line === 'now' && at <= now && !before) d.emit(ev);
      else queue.push({ at, line, ev, key });
    },

    predictFire(p) {
      const def = abilityOf(p.abil);
      const now = d.serverNow();
      const impact: Impact = {
        src: d.selfId(), abil: p.abil, line: 'now', at: d.clock.arrival(p.tick + p.delayMs),
        shown: null, predicted: true, confirmed: false, expectedTick: p.tick, hitServer: null, projectile: (def?.projectileSpeed ?? 0) > 0, learn: p.learn, createdAt: now,
      };
      impacts.push(impact);
      emitFire({ e: 'fire', src: d.selfId(), abil: p.abil, target: p.target, x: p.x, z: p.z, yaw: p.yaw, at: now, hitAt: impact.at }, impact);
    },

    rollback(abil) {
      const i = impacts.findIndex((m) => m.predicted && !m.confirmed && m.abil === abil);
      if (i >= 0) impacts.splice(i, 1);
    },

    update(render) {
      renderTime = render;
      const now = d.serverNow();
      for (let i = 0; i < queue.length;) {
        const q = queue[i]!;
        const clock = q.line === 'now' ? now : render;
        if (q.at > clock) { i++; continue; }
        queue.splice(i, 1);
        if (clock - q.at > STALE_MS) continue;
        if (q.ev.e === 'fire') {
          const { src, abil, hitAt } = q.ev;
          const impact = impacts.find((m) => m.src === src && m.abil === abil && m.line === 'past' && m.at === hitAt && !m.shown);
          if (impact) emitFire(q.ev, impact);
        } else d.emit(q.ev);
      }
      if (impacts.length && now - impacts[0]!.createdAt > IMPACT_TTL_MS) impacts.shift();
    },

    isHeld(id) {
      for (const q of queue) if (q.key === id) return true;
      return false;
    },
    clear() { queue.length = 0; impacts.length = 0; },
    get pending() { return queue.length; },
  };
}
