import type { CellGround, LandData } from '@frontier/shared';
import type { Town } from '@frontier/shared/town';
import type { Steps } from '../../../steps.ts';
import type { DressProp } from '../kit/biomes/index.ts';
import type { Chart, ChartOrder } from '../../../ui/map/land/chart.ts';
import type { Builder, ChunkArrays } from './build.ts';
import type { Planted } from './planting.ts';
import type { WearOrder, WearOut } from './wear.ts';

/**
 * The heavy work: chunks of ground, trees of a cell, cards of a square. A worker does it, with a land
 * of its own; without one (tests, old browsers, a worker that died) it is done here, a slice per frame.
 * Whoever orders gets the answer by a callback, some frames later.
 */
export type Task =
  | { k: 'chunk'; id: number; out: ChunkArrays }
  | { k: 'cell'; cx: number; cz: number; dress: boolean }
  | { k: 'town'; id: string }
  | { k: 'wear'; o: WearOrder; out: WearOut }
  | { k: 'near'; i: number; j: number; out: Planted }
  | { k: 'far'; i: number; j: number; out: Planted }
  | { k: 'chart'; o: ChartOrder };
export interface CellAnswer { ground: CellGround | null; dress: DressProp[] | null; /** Seeds of the trees and rocks that are still hot from the lava beside them. */ hot?: readonly number[] }
export interface Answers { chunk: ChunkArrays; cell: CellAnswer; town: Town; wear: WearOut; near: Planted; far: Planted; chart: Chart }
type Answer = ChunkArrays | CellAnswer | Town | WearOut | Planted | Chart;

/** The same work for both: the worker runs it to the end, this side in slices. */
export interface Workshop {
  builder: Builder;
  cell(cx: number, cz: number, dress: boolean): CellAnswer;
  /** The town of this name, laid out: some two hundred kilobytes instead of half a second. */
  town(id: string): Steps<Town>;
  /** What everything that stands in a square has done to the ground there. */
  wear(o: WearOrder, out: WearOut): Steps<WearOut>;
  near(i: number, j: number, out: Planted): Steps<Planted>;
  far(i: number, j: number, out: Planted): Steps<Planted>;
  chart(o: ChartOrder): Steps<Chart>;
}
export function* doTask(w: Workshop, t: Task): Steps<Answer> {
  if (t.k === 'chunk') return yield* w.builder.build(t.id, t.out);
  if (t.k === 'cell') { yield 0; return w.cell(t.cx, t.cz, t.dress); }
  if (t.k === 'town') return yield* w.town(t.id);
  if (t.k === 'chart') return yield* w.chart(t.o);
  if (t.k === 'wear') return yield* w.wear(t.o, t.out);
  return yield* (t.k === 'near' ? w.near(t.i, t.j, t.out) : w.far(t.i, t.j, t.out));
}
/** What somebody sees first is done first; maps are drawn when there is nothing better to do. */
export const RANK: Readonly<Record<Task['k'], number>> = { chunk: 0, cell: 1, town: 2, wear: 3, near: 4, far: 5, chart: 6 };
/** Everything in an answer that can be handed over instead of copied. */
export function goods(a: Answer): ArrayBuffer[] {
  const out: ArrayBuffer[] = [];
  for (const v of Object.values(a)) if (ArrayBuffer.isView(v)) out.push(v.buffer as ArrayBuffer);
  return out;
}

/** Orders, and before the first of them in which colours the land is wanted. */
export type ToWorker = { n: number; t: Task };
export type Colours = { bold: boolean };
/** A neighbor of the coast is wanted, or not any more (net/land.ts, game/nearLand.ts). */
export type NearOrder = { near: string; gone?: true };
export type FromWorker = { ready: true } | { near: string; data: LandData | null; error?: string } | { n: number; a: Answer } | { n: number; error: string };

export interface Labour {
  /** Order something. At most `room` of a kind should be under way at once, or the answers come too late to be wanted. */
  ask<T extends Task>(t: T, done: (a: Answers[T['k']]) => void): void;
  /** How many orders of this kind are under way. */
  under(k: Task['k']): number;
  /** Do some of it here. Without a worker always, with one only when somebody is waiting. True while there is more. */
  work(until: number, waiting: boolean): boolean;
  readonly helped: boolean;
  /** Have the helper fetch a neighbor's ground, put it in place on its side and hand it over; or give it up (`gone`: the answer is null then). Null: there is no helper, or it could not. */
  bring(id: string, gone?: boolean): Promise<LandData | null>;
  dispose(): void;
}

interface Order { n: number; t: Task; done: (a: never) => void; sent: boolean; /** How long each array was before it was handed over: a detached one no longer knows. */ sizes: Record<string, number> }

/** Orders the worker has at a time: enough never to stand idle, few enough that this side can take the next one while somebody waits. */
const AHEAD = 3;

export function createLabour(shop: Workshop, hire: (() => Worker) | null): Labour {
  const orders = new Map<number, Order>(), count: Record<Task['k'], number> = { chunk: 0, cell: 0, town: 0, wear: 0, near: 0, far: 0, chart: 0 };
  let next = 1, out = 0, worker: Worker | null = null, up = false, job: { o: Order; steps: Steps<Answer> } | null = null;

  const brought = new Map<string, (d: LandData | null) => void>();
  const finish = (o: Order, a: Answer): void => { orders.delete(o.n); count[o.t.k]--; o.done(a as never); };
  const send = (o: Order): void => { o.sent = true; out++; if ('out' in o.t) for (const [k, v] of Object.entries(o.t.out)) if (ArrayBuffer.isView(v)) o.sizes[k] = (v as unknown as { length: number }).length; worker!.postMessage({ n: o.n, t: o.t } satisfies ToWorker, 'out' in o.t ? goods(o.t.out) : []); };
  /** What matters most of what nobody has begun. */
  const best = (): Order | null => { let o: Order | null = null; for (const q of orders.values()) if (!q.sent && (!o || RANK[q.t.k] < RANK[o.t.k])) o = q; return o; };
  const feed = (): void => { while (up && out < AHEAD) { const o = best(); if (!o) return; send(o); } };
  /** The worker is gone, and with it the buffers it had: orders are done here from now on. */
  const quit = (why: unknown): void => {
    if (!worker) return;
    console.warn('the land is worked out without help from now on:', why);
    worker.terminate(); worker = null; up = false; out = 0; for (const f of brought.values()) f(null); brought.clear();
    for (const o of orders.values()) if (o.sent && o !== job?.o) { o.sent = false; if ('out' in o.t) revive(o.t.out, o.sizes); }
  };
  if (hire) {
    try {
      worker = hire();
      worker.onmessage = (e: MessageEvent<FromWorker>) => {
        const m = e.data;
        if ('ready' in m) { up = true; feed(); return; }
        if ('near' in m) { if (m.error) console.warn(`${m.near}:`, m.error); const f = brought.get(m.near); brought.delete(m.near); f?.(m.data); return; }
        if ('error' in m) { quit(m.error); return; }
        out--;
        const o = orders.get(m.n);
        if (o) finish(o, m.a);
        feed();
      };
      worker.onerror = (e) => { quit(e.message); };
    } catch (err) { worker = null; quit(err); }
  }

  return {
    get helped() { return up; },
    ask(t, done) {
      const o: Order = { n: next++, t, done: done as (a: never) => void, sent: false, sizes: {} };
      orders.set(o.n, o); count[t.k]++;
      feed();
    },
    under: (k) => count[k],
    bring(id, gone) { return new Promise((done) => { if (!worker) { done(null); return; } brought.get(id)?.(null); brought.set(id, done); worker.postMessage({ near: id, ...(gone ? { gone: true } : {}) } satisfies NearOrder); }); },
    work(until, waiting) {
      if (up && !waiting && !job) return false;
      for (;;) {
        if (!job) {
          const o = best();
          if (!o) return false;
          o.sent = true; job = { o, steps: doTask(shop, o.t) };
        }
        const s = job.steps.next();
        if (s.done) { const { o } = job; job = null; finish(o, s.value); if (up && !waiting) return false; }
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
