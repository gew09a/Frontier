import { performance } from 'node:perf_hooks';
import { Worker } from 'node:worker_threads';
import { CELL_M, hirePlanter, offerCell } from '@frontier/shared';
import { NEAR_LANDS, metersTo } from '@frontier/shared/frontline';
import type { Order, Planted } from './planterWorker.ts';

/**
 * Planting the trees of a cell takes several milliseconds, and a hundred people walking need forty
 * cells a second. So a second thread does it, ahead of them. It has a land of its own, which is 150 MB, so
 * it is hired when there is a crowd, and let go when there has been none for a while: for a dozen people
 * the simulation plants for itself, a cell in a tick, and nobody feels it. The same when the thread dies or falls behind.
 */
/** People on the continent at whom it comes, and below whom it may go again; and for how long it stays all the same. */
export const CROWD = 16;
const FEW = 10, STAYS_MS = 300_000;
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

/** `people`: how many there are to plant for at the moment. */
export function startPlanter(log: (line: string) => void, people: () => number = () => Infinity, stays = STAYS_MS): () => void {
  let worker: Worker | null = null, broken = false, away = 0, loader = 0, answered = false, crowdedAt = 0;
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
      for (const [cx, cz, ground] of planted) { offerCell(cx, cz, ground); jobs.delete(keyOf(cx, cz)); }
      // Its last answer, from one that has been let go.
      if (worker !== w) return;
      answered = true;
      away--;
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

  /** Nobody orders anything any more when everybody has gone, so somebody has to look. */
  const watch = setInterval(() => {
    if (!worker || people() >= FEW || performance.now() - crowdedAt < stays) return;
    const w = worker;
    worker = null; away = 0; jobs.clear(); waiting.length = 0;
    void w.terminate();
  }, Math.min(stays, 30_000)).unref();

  hirePlanter((cx, cz) => {
    // The thread has the coast alone; what grows at a neighbor's border and beyond the simulation plants by itself.
    if (broken || NEAR_LANDS.some((l) => metersTo(l, (cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M) < CELL_M)) return false;
    const now = performance.now(), n = people();
    if (n >= CROWD || (worker && n >= FEW)) crowdedAt = now; else if (!worker) return false;
    const key = keyOf(cx, cz), known = jobs.get(key);
    if (known) return now - known.at < PATIENCE_MS;
    const j: Job = { cx, cz, at: now };
    jobs.set(key, j);
    waiting.push(j);
    worker ??= start();
    send();
    return true;
  });
  return () => { broken = true; clearInterval(watch); hirePlanter(null); const w = worker; worker = null; void w?.terminate(); };
}
const keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);
