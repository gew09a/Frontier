/**
 * Long work in small pieces. A builder is a generator that yields how far it has come (0..1);
 * whoever runs it decides how long to keep the browser waiting between two pictures.
 */
export type Steps<T> = Generator<number, T, void>;

/** All at once, for previews, tests and emergencies. */
export function finish<T>(steps: Steps<T>): T {
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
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

/** Run `steps`, stopping for breath whenever `budgetMs()` is used up. */
export async function runSteps<T>(steps: Steps<T>, budgetMs: () => number, onProgress: (share: number) => void): Promise<T> {
  for (;;) {
    const stop = performance.now() + budgetMs();
    do {
      const s = steps.next();
      if (s.done) { onProgress(1); return s.value; }
      onProgress(s.value);
    } while (performance.now() < stop);
    await breathe();
  }
}
