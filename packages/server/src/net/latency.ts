import { performance } from 'node:perf_hooks';

/** One direction of a connection. Runs things in order, now or after a simulated delay. */
export interface DelayLine {
  push(deliver: () => void): void;
  clear(): void;
}

const immediate: DelayLine = { push: (deliver) => deliver(), clear: () => {} };

/**
 * Simulated network for dev. A late packet holds back the ones behind it, exactly like TCP, so
 * jitter shows up as the bursts a real WebSocket produces. Free when both values are 0.
 */
export function createDelayLine(delayMs: number, jitterMs: number): DelayLine {
  if (delayMs <= 0 && jitterMs <= 0) return immediate;
  const queue: { due: number; deliver: () => void }[] = [];
  let timer: NodeJS.Timeout | undefined;
  let lastDue = 0;

  const flush = (): void => {
    timer = undefined;
    const now = performance.now();
    while (queue.length > 0 && queue[0]!.due <= now + 0.5) queue.shift()!.deliver();
    if (queue.length > 0) timer = setTimeout(flush, Math.max(1, queue[0]!.due - performance.now()));
  };

  return {
    push(deliver) {
      lastDue = Math.max(lastDue, performance.now() + delayMs + Math.random() * jitterMs);
      queue.push({ due: lastDue, deliver });
      timer ??= setTimeout(flush, Math.max(1, lastDue - performance.now()));
    },
    clear() {
      clearTimeout(timer);
      timer = undefined;
      queue.length = 0;
    },
  };
}
