/**
 * Long work in small pieces. A builder is a generator that yields how far it has come (0..1);
 * whoever runs it decides how long to keep the browser waiting between two pictures. NaN: there is nothing to do here until a helper has
 * answered; only somebody who lets the browser breathe (runSteps) may run such a one.
 */
export type Steps<T> = Generator<number, T, void>;

/** All at once, for previews, tests and emergencies. */
export function finish<T>(steps: Steps<T>): T {
  for (;;) { const s = steps.next(); if (s.done) return s.value; if (Number.isNaN(s.value)) throw new Error('waits for a helper who cannot answer as long as nobody lets him'); }
}

/** Let the browser draw and handle input. A message, not a timer: timers slow to one a second in a hidden tab. */
let port: MessagePort | null = null;
const waiting: (() => void)[] = [];
export const breathe = (): Promise<void> => new Promise((r) => {
  // Made on first use: an open channel keeps a Node process (tests, scripts) from ending.
  if (!port) {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => { waiting.shift()?.(); };
    port = channel.port2;
  }
  waiting.push(r);
  port.postMessage(0);
});

/**
 * Several of them at once would each take as long as all of them together, and only one is what somebody is waiting for: whichever
 * was wanted last works, the others stand still where they are until somebody wants them after all.
 */
export interface Turns<K> { /** From now on it is this one's turn. */ take(key: K): void; /** Null: go on. Otherwise it is somebody else's turn, and this resolves when that has changed. */ hold(key: K): Promise<void> | null }
export function createTurns<K>(): Turns<K> {
  let whose: K | null = null, waiting: (() => void)[] = [];
  return {
    take(key) { if (key === whose) return; whose = key; const all = waiting; waiting = []; for (const go of all) go(); },
    hold: (key) => (whose === null || whose === key ? null : new Promise((go) => { waiting.push(go); })),
  };
}

/** Run `steps`, stopping for breath whenever `budgetMs()` is used up, and for longer while `hold` says so. */
export async function runSteps<T>(steps: Steps<T>, budgetMs: () => number, onProgress: (share: number) => void, hold: () => Promise<void> | null = () => null): Promise<T> {
  for (;;) {
    for (let other = hold(); other; other = hold()) await other;
    const stop = performance.now() + budgetMs();
    do {
      const s = steps.next();
      if (s.done) { onProgress(1); return s.value; }
      // Not in a circle: whoever is waited for may need this very hand.
      if (Number.isNaN(s.value)) { await new Promise<void>((r) => { setTimeout(r, 4); }); break; }
      onProgress(s.value);
    } while (performance.now() < stop);
    await breathe();
  }
}
