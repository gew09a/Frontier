import type { CellGround, RegionId, RegionPlan } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import type { DressProp } from '../kit/biomes/index.ts';
import type { Chart, ChartOrder } from '../../../ui/map/land/chart.ts';
import type { Builder, ChunkArrays } from './build.ts';
import type { Planted } from './planting.ts';

/**
 * The heavy work: chunks of ground, trees of a cell, cards of a square. A worker does it, with a land
 * of its own; without one (tests, old browsers, a worker that died) it is done here, a slice per frame.
 * Whoever orders gets the answer by a callback, some frames later.
 */
export type Task =
  | { k: 'chunk'; id: number; out: ChunkArrays }
  | { k: 'cell'; cx: number; cz: number; dress: boolean }
  | { k: 'near'; i: number; j: number; out: Planted }
  | { k: 'far'; i: number; j: number; out: Planted }
  | { k: 'chart'; o: ChartOrder }
  /** `soon`: somebody stands in it, or is about to. */
  | { k: 'plan'; region: RegionId; soon: boolean };
/** Where the authors' towns, camps and people ended up in one region. Without the book, which both sides have. */
export interface PlanAnswer { plan: Omit<RegionPlan, 'book'> | null }
export interface CellAnswer { ground: CellGround | null; dress: DressProp[] | null }
export interface Answers { chunk: ChunkArrays; cell: CellAnswer; near: Planted; far: Planted; chart: Chart; plan: PlanAnswer }
type Answer = ChunkArrays | CellAnswer | Planted | Chart | PlanAnswer;

/** The same work for both: the worker runs it to the end, this side in slices. */
export interface Workshop {
  builder: Builder;
  cell(cx: number, cz: number, dress: boolean): CellAnswer;
  near(i: number, j: number, out: Planted): Steps<Planted>;
  far(i: number, j: number, out: Planted): Steps<Planted>;
  chart(o: ChartOrder): Steps<Chart>;
  plan(region: RegionId): PlanAnswer;
}
export function* doTask(w: Workshop, t: Task): Steps<Answer> {
  if (t.k === 'chunk') return yield* w.builder.build(t.id, t.out);
  if (t.k === 'cell') { yield 0; return w.cell(t.cx, t.cz, t.dress); }
  if (t.k === 'chart') return yield* w.chart(t.o);
  if (t.k === 'plan') { yield 0; return w.plan(t.region); }
  return yield* (t.k === 'near' ? w.near(t.i, t.j, t.out) : w.far(t.i, t.j, t.out));
}
/** What somebody sees first is done first; maps are drawn when there is nothing better to do. */
const RANK: Readonly<Record<Task['k'], number>> = { chunk: 0, cell: 1, near: 2, far: 3, chart: 4, plan: 5 };
export const rankOf = (t: Task): number => (t.k === 'plan' && t.soon ? 0.5 : RANK[t.k]);
/** Everything in an answer that can be handed over instead of copied. */
export function goods(a: Answer): ArrayBuffer[] {
  const out: ArrayBuffer[] = [];
  for (const v of Object.values(a)) if (ArrayBuffer.isView(v)) out.push(v.buffer as ArrayBuffer);
  return out;
}

export type ToWorker = { n: number; t: Task };
export type FromWorker = { ready: true } | { n: number; a: Answer } | { n: number; error: string };

export interface Labour {
  /** Order something. At most `room` of a kind should be under way at once, or the answers come too late to be wanted. */
  ask<T extends Task>(t: T, done: (a: Answers[T['k']]) => void): void;
  /** How many orders of this kind are under way. */
  under(k: Task['k']): number;
  /** Do some of it here. Without a worker always, with one only when somebody is waiting. True while there is more. */
  work(until: number, waiting: boolean): boolean;
  readonly helped: boolean;
  dispose(): void;
}

interface Order { n: number; t: Task; done: (a: never) => void; sent: boolean; /** How long each array was before it was handed over: a detached one no longer knows. */ sizes: Record<string, number> }

export function createLabour(shop: Workshop, hire: (() => Worker) | null): Labour {
  const orders = new Map<number, Order>(), count: Record<Task['k'], number> = { chunk: 0, cell: 0, near: 0, far: 0, chart: 0, plan: 0 };
  let next = 1, worker: Worker | null = null, up = false, job: { o: Order; steps: Steps<Answer> } | null = null;

  const finish = (o: Order, a: Answer): void => { orders.delete(o.n); count[o.t.k]--; o.done(a as never); };
  const send = (o: Order): void => { o.sent = true; if ('out' in o.t) for (const [k, v] of Object.entries(o.t.out)) if (ArrayBuffer.isView(v)) o.sizes[k] = (v as unknown as { length: number }).length; worker!.postMessage({ n: o.n, t: o.t } satisfies ToWorker, 'out' in o.t ? goods(o.t.out) : []); };
  /** The worker is gone, and with it the buffers it had: orders are done here from now on. */
  const quit = (why: unknown): void => {
    if (!worker) return;
    console.warn('the land is worked out without help from now on:', why);
    worker.terminate(); worker = null; up = false;
    for (const o of orders.values()) if (o.sent) { o.sent = false; if ('out' in o.t) revive(o.t.out, o.sizes); }
  };
  if (hire) {
    try {
      worker = hire();
      worker.onmessage = (e: MessageEvent<FromWorker>) => {
        const m = e.data;
        if ('ready' in m) { up = true; return; }
        if ('error' in m) { quit(m.error); return; }
        const o = orders.get(m.n);
        if (!o) return;
        finish(o, m.a);
      };
      worker.onerror = (e) => { quit(e.message); };
    } catch (err) { worker = null; quit(err); }
  }

  return {
    get helped() { return up; },
    ask(t, done) {
      const o: Order = { n: next++, t, done: done as (a: never) => void, sent: false, sizes: {} };
      orders.set(o.n, o); count[t.k]++;
      if (up) send(o);
    },
    under: (k) => count[k],
    work(until, waiting) {
      if (up && !waiting && !job) return false;
      for (;;) {
        if (!job) {
          let o: Order | null = null;
          for (const q of orders.values()) if (!q.sent && (!o || rankOf(q.t) < rankOf(o.t))) o = q;
          if (!o) return false;
          o.sent = true; job = { o, steps: doTask(shop, o.t) };
        }
        const s = job.steps.next();
        if (s.done) { const { o } = job; job = null; finish(o, s.value); }
        if (performance.now() > until) return true;
      }
    },
    dispose() { worker?.terminate(); worker = null; up = false; orders.clear(); job = null; },
  };
}
/** Buffers that went to the worker are gone with it: give the same object new ones. */
function revive(a: object, sizes: Readonly<Record<string, number>>): void {
  for (const [k, v] of Object.entries(a)) if (ArrayBuffer.isView(v) && v.byteLength === 0) (a as Record<string, unknown>)[k] = new (v.constructor as new (n: number) => unknown)(sizes[k] ?? 0);
}
