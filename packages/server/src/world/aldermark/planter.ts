import { performance } from 'node:perf_hooks';
import { Worker } from 'node:worker_threads';
import { hirePlanter, offerCell } from '@frontier/shared';
import type { Order, Planted } from './planterWorker.ts';

/**
 * Planting the trees of a cell takes several milliseconds, and a hundred people walking need forty
 * cells a second. So a second thread does it, ahead of them. It starts with the first order, so a
 * server whose players stay at home pays nothing. If it dies or falls behind, the simulation plants
 * for itself: slower, and otherwise the same.
 */
/** Longer than this nobody waits: about what a runner needs from the edge of what is ordered to the edge of what is needed. */
const PATIENCE_MS = 6000;
/** Orders on the way at once: enough to keep it busy, few enough that the nearest is soon next. */
const AT_ONCE = 4;

/**
 * How the thread reads our files. Node can do it by itself where it is new enough, and is quicker at it than a
 * loader, but it only leaves out types: one enum anywhere in what the thread imports, and it does not start.
 */
const LOADERS: readonly string[][] = process.features.typescript ? [[], ['--import', 'tsx']] : [['--import', 'tsx']];

interface Job { cx: number; cz: number; at: number }

export function startPlanter(log: (line: string) => void): () => void {
  let worker: Worker | null = null, broken = false, away = 0, loader = 0, answered = false;
  const jobs = new Map<number, Job>(), waiting: Job[] = [];

  const giveUp = (why: string): void => {
    if (!broken) log(`the planter has stopped, the simulation plants for itself: ${why}`);
    broken = true;
    hirePlanter(null);
    jobs.clear(); waiting.length = 0;
    void worker?.terminate();
    worker = null;
  };
  const start = (): Worker => {
    const w = new Worker(new URL('./planterWorker.ts', import.meta.url), { execArgv: LOADERS[loader]! });
    w.on('message', (planted: Planted) => {
      answered = true;
      away--;
      for (const [cx, cz, ground] of planted) { offerCell(cx, cz, ground); jobs.delete(keyOf(cx, cz)); }
      send();
    });
    w.on('error', (err) => {
      if (worker !== w || broken) return;
      if (answered || loader + 1 >= LOADERS.length) return giveUp(err instanceof Error ? err.message : String(err));
      loader++;
      // Whatever has been ordered so far is still wanted.
      away = 0;
      waiting.splice(0, waiting.length, ...jobs.values());
      worker = start();
      send();
    });
    w.on('exit', (code) => { if (worker === w && !broken) giveUp(`exit code ${code}`); });
    // Last: listening to it counts as waiting for it, and nobody should be kept from stopping by a gardener.
    w.unref();
    return w;
  };
  const send = (): void => {
    // No worker: let go while its last answer was still on the way here.
    while (worker && away < AT_ONCE && waiting.length > 0) {
      const j = waiting.shift()!;
      away++;
      worker.postMessage([[j.cx, j.cz]] satisfies Order);
    }
  };

  hirePlanter((cx, cz) => {
    if (broken) return false;
    const key = keyOf(cx, cz), now = performance.now(), known = jobs.get(key);
    if (known) return now - known.at < PATIENCE_MS;
    const j: Job = { cx, cz, at: now };
    jobs.set(key, j);
    waiting.push(j);
    worker ??= start();
    send();
    return true;
  });
  return () => { broken = true; hirePlanter(null); const w = worker; worker = null; void w?.terminate(); };
}
const keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);
