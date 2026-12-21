import type { ClientEvent } from '../contracts.ts';
import type { GameEvent } from '@frontier/shared';

/**
 * Two timelines meet on screen: other characters are drawn ~110 ms in the past, my own character
 * lives in the present. Events about others wait until the playhead reaches them, so a swing
 * lines up with the body that swings. Anything I did, or that happens to me, is shown at once.
 */
export function isImmediate(ev: GameEvent, selfId: number): boolean {
  switch (ev.e) {
    case 'dmg': case 'heal': return ev.src === selfId || ev.dst === selfId;
    case 'castStop': return ev.src === selfId || ev.by === selfId;
    case 'castStart': return ev.src === selfId || ev.target === selfId;
    // Fired at me: the hit will be shown immediately, so its wind-up must not start late.
    case 'fire': return ev.src === selfId || ev.target === selfId;
    // Warnings are for dodging. Every millisecond belongs to the player.
    case 'tele': case 'teleStop': return true;
    case 'aura': return ev.dst === selfId || ev.src === selfId;
    case 'aggro': return ev.target === selfId;
    case 'death': return ev.id === selfId || ev.by === selfId;
    case 'dash': case 'respawn': case 'evade': return ev.id === selfId;
    case 'level': case 'xp': case 'loot': case 'say': return true;
  }
}

/** After a pause (hidden tab) the backlog is history: replaying a minute of explosions helps nobody. */
const STALE_MS = 1000;

interface Queued { at: number; ev: GameEvent }

export interface EventTimeline {
  /** Deliver now or park until the interpolation playhead reaches `time`. */
  push(ev: GameEvent, time: number, selfId: number): void;
  release(renderTime: number): void;
  clear(): void;
  readonly pending: number;
}

export function createEventTimeline(emit: (ev: ClientEvent) => void): EventTimeline {
  let queue: Queued[] = [];
  return {
    push(ev, time, selfId) {
      if (isImmediate(ev, selfId)) emit(ev);
      else queue.push({ at: time, ev });
    },
    release(renderTime) {
      if (queue.length === 0 || queue[0]!.at > renderTime) return;
      let n = 0;
      while (n < queue.length && queue[n]!.at <= renderTime) {
        const q = queue[n++]!;
        if (renderTime - q.at < STALE_MS) emit(q.ev);
      }
      queue = queue.slice(n);
    },
    clear() { queue = []; },
    get pending() { return queue.length; },
  };
}
