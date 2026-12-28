import * as THREE from 'three';
import { PLAIN_NAME } from '../../graphics.ts';
import { MODELS_ABROAD } from '../../materials/kitPage.ts';
import { PAINTED } from '../../materials/look.ts';
import { WAY_NAME } from '../../materials/way.ts';
import type { Steps } from '../../../steps.ts';
import { propGeometrySliced } from '../kit/prop.ts';
import { drawn } from '../kit/plain.ts';
import type { KitId } from '../kit/structures.ts';

/**
 * Where the shapes of houses, trees and benches are cast: some hundreds of kinds in every country, and each takes a good part of a picture. A
 * helper thread does it (foundry.worker.ts) and hands the finished lists of corners over; without one it is done here, a slice at a time.
 */
export type Cast = { a: Record<string, { v: Float32Array | Uint8Array | Int8Array; n: number; /** Whole numbers that stand for 0 to 1. */ one?: true }>; i: Uint16Array | Uint32Array };
export type ToFoundry = { n: number; kind: KitId; v: number; d: 0 | 1 };
export type FromFoundry = { n: number; c: Cast } | { n: number; error: string };
export interface Foundry {
  /** Order a shape. The answer comes some pictures later, or at once in `work` where nobody helps. */
  cast(kind: KitId, v: number, d: 0 | 1, done: (g: THREE.BufferGeometry) => void): void;
  /** Do some of it here, if nobody helps or somebody is waiting. True while there is more to do here. */
  work(until: number, waiting: boolean): boolean;
  readonly under: number;
  dispose(): void;
}
/** Triangles made in one go. */
const SLICE = 160;
/** Orders the helper has at a time. The rest can still be taken back or done here. */
const AHEAD = 6;

export function* shape(kind: KitId, v: number, d: 0 | 1): Steps<THREE.BufferGeometry> {
  const prop = drawn(kind, v, d);
  yield 0;
  const slice = propGeometrySliced(prop, SLICE);
  for (let g = slice(); ; g = slice()) { if (g) return g; yield 0; }
}
export function pack(g: THREE.BufferGeometry): Cast {
  const a: Cast['a'] = {}; for (const [k, b] of Object.entries(g.attributes)) a[k] = { v: b.array as Float32Array, n: b.itemSize, ...((b as THREE.BufferAttribute).normalized ? { one: true as const } : {}) };
  return { a, i: g.index!.array as Uint16Array };
}
export function unpack(c: Cast): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const [k, b] of Object.entries(c.a)) g.setAttribute(k, new THREE.BufferAttribute(b.v, b.n, b.one === true));
  g.setIndex(new THREE.BufferAttribute(c.i, 1)); g.computeBoundingSphere(); return g;
}
export const goodsOf = (c: Cast): ArrayBuffer[] => [...Object.values(c.a).map((b) => b.v.buffer as ArrayBuffer), c.i.buffer as ArrayBuffer];

interface Order { o: ToFoundry; done: (g: THREE.BufferGeometry) => void; sent: boolean }
/** Its name says for which of the worlds it casts: it cannot see how the page was opened. */
const hire = (): Worker => new Worker(new URL('./helpers.worker.ts', import.meta.url), { type: 'module', name: PAINTED ? `foundry${WAY_NAME}${PLAIN_NAME}` : 'foundry classic' });

/** With `?models=all` whatever there are carved parts for is put together from them, here and not by the helper, and all else as ever. */
export function createFoundry(helper: (() => Worker) | null = typeof Worker === 'undefined' ? null : hire): Foundry {
  const f = foundryOf(helper); if (!MODELS_ABROAD) return f;
  const { cast } = f, joiner = import('../kit/modelled/index.ts').then(async (m) => { await m.parts(); return m; }); joiner.catch((e: unknown) => { console.warn('the carved parts are missing:', e); });
  let under = 0;
  return { get under() { return f.under + under; }, work: f.work, dispose: f.dispose, cast(kind, v, d, done) { under++; const old = (): void => { under--; cast(kind, v, d, done); }; joiner.then((m) => { const g = m.carved(kind, v, d); if (g) { under--; done(g); } else old(); }, old).catch((e: unknown) => { console.warn(`${kind} cannot be put together`, e); }); } };
}
function foundryOf(helper: (() => Worker) | null): Foundry {
  const orders = new Map<number, Order>(); let next = 1, out = 0, worker: Worker | null = null, job: { q: Order; steps: Steps<THREE.BufferGeometry> } | null = null;
  const feed = (): void => { if (worker) for (const q of orders.values()) { if (out >= AHEAD) return; if (!q.sent) { q.sent = true; out++; worker.postMessage(q.o); } } };
  /** It has died: what it had is done here. */
  const quit = (why: unknown): void => { if (!worker) return; console.warn('models are cast without help from now on:', why); worker.terminate(); worker = null; out = 0; for (const q of orders.values()) if (q !== job?.q) q.sent = false; };
  if (helper) try {
    worker = helper();
    worker.onmessage = (e: MessageEvent<FromFoundry>) => { const m = e.data; if ('error' in m) { quit(m.error); return; } out--; const q = orders.get(m.n); orders.delete(m.n); feed(); q?.done(unpack(m.c)); };
    worker.onerror = (e) => { quit(e.message); };
  } catch (err) { worker = null; console.warn('models are cast without help:', err); }
  return {
    get under() { return orders.size; },
    cast(kind, v, d, done) { orders.set(next, { o: { n: next, kind, v, d }, done, sent: false }); next++; feed(); },
    work(until, waiting) {
      if (worker && !waiting && !job) return false;
      for (;;) {
        if (!job) { let q: Order | undefined; for (const o of orders.values()) if (!o.sent) { q = o; break; } if (!q) return false; q.sent = true; job = { q, steps: shape(q.o.kind, q.o.v, q.o.d) }; }
        const s = job.steps.next();
        if (s.done) { const { q } = job; job = null; orders.delete(q.o.n); q.done(s.value); }
        if (performance.now() > until) return true;
      }
    },
    dispose() { worker?.terminate(); worker = null; orders.clear(); job = null; },
  };
}
