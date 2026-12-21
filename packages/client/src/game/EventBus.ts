import type { ClientEvent, EventBus } from '../contracts.ts';

export interface TappableBus extends EventBus {
  /** Sees every event, before the typed listeners. For debugging and tests. */
  tap(fn: (ev: ClientEvent) => void): () => void;
}

type AnyListener = (ev: ClientEvent) => void;

export function createEventBus(): TappableBus {
  const listeners = new Map<ClientEvent['e'], AnyListener[]>();
  const taps: AnyListener[] = [];

  const call = (list: readonly AnyListener[], ev: ClientEvent) => {
    for (const fn of list) {
      // A broken effect must never take netcode or input down with it.
      try { fn(ev); } catch (err) { console.error(`event listener for ${ev.e} threw`, err); }
    }
  };

  return {
    on(type, fn) {
      const add = fn as AnyListener;
      // Copy on write, so subscribing or leaving inside a listener is safe while emitting.
      listeners.set(type, [...(listeners.get(type) ?? []), add]);
      return () => { listeners.set(type, (listeners.get(type) ?? []).filter((f) => f !== add)); };
    },
    emit(ev) {
      call(taps, ev);
      const list = listeners.get(ev.e);
      if (list) call(list, ev);
    },
    tap(fn) {
      taps.push(fn);
      return () => { const i = taps.indexOf(fn); if (i >= 0) taps.splice(i, 1); };
    },
  };
}
