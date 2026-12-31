import * as THREE from 'three';
import { helperName } from '@frontier/shared';
import { PLAIN_NAME } from '../../graphics.ts';
import { joiner, MODELS, MODELS_NAME } from '../../materials/kitPage.ts';
import { landArrived } from '../../materials/landPage.ts';
import { fetchCover, fetchGrown, fetchThing, type LandPage } from '../kit/grown/load.ts';
import { grownName } from '../kit/grown/on.ts';
import type { ArtThing } from '../kit/grown/thing.ts';
import { flames } from '../../frontline/empireKit.ts';
import { artOf } from '../../frontline/reignPack.ts';
import type { RawPage } from '../kit/modelled/glb.ts';
import { PAINTED } from '../../materials/look.ts';
import { WAY_NAME } from '../../materials/way.ts';
import type { Steps } from '../../../steps.ts';
import { propGeometry, propGeometrySliced } from '../kit/prop.ts';
import { coverProp, type CoverId } from '../kit/biomes/index.ts';
import { drawn } from '../kit/plain.ts';
import { KIT, type KitId } from '../kit/structures.ts';

/**
 * Where the shapes of houses, trees and benches are cast: some hundreds of kinds in every country, and each takes a good part of a picture. A
 * helper thread does it (foundry.worker.ts) and hands the finished lists of corners over; without one it is done here, a slice at a time.
 */
export type Cast = { a: Record<string, { v: Float32Array | Uint8Array | Int8Array; n: number; /** Whole numbers that stand for 0 to 1. */ one?: true }>; i: Uint16Array | Uint32Array };
/** `v` below nought: a look of somebody else's model (kit/grown). `d`: 0 near, 1 far, and of theirs 2 between the two. */
export type ToFoundry = { n: number; kind: KitId | Tuft; v: number; d: 0 | 1 | 2 };
export type FromFoundry = { n: number; c: Cast } | { n: number; error: string } | /** Once, where parts are carved (kit/modelled): the page they wear, read and packed over there. */ { page: [RawPage, RawPage] | null } | /** What somebody else's models wear, before the first of them. */ { land: LandPage[] };
export interface Foundry {
  /** Order a shape. The answer comes some pictures later, or at once in `work` where nobody helps. */
  cast(kind: KitId | Tuft, v: number, d: 0 | 1 | 2, done: (g: THREE.BufferGeometry) => void): void;
  /** Do some of it here, if nobody helps or somebody is waiting. True while there is more to do here. */
  work(until: number, waiting: boolean): boolean;
  readonly under: number;
  /** Its shapes are carved, and heavy. */
  readonly carving: boolean;
  dispose(): void;
}
/** Triangles made in one go. */
const SLICE = 160;
/** Orders the helper has at a time. The rest can still be taken back or done here. */
const AHEAD = 6;

/** `carving`: whether this land is built of carved parts. That somebody else on this side has loaded them does not say so. */
export function* shape(what: KitId | Tuft, v: number, how: 0 | 1 | 2, carving = false): Steps<THREE.BufferGeometry> {
  const tuft = tuftOf(what), kind = what as KitId; if (tuft) return propGeometry(coverProp(tuft, PETAL, how !== 0));
  // Of ours there is nothing between near and far.
  const d = how === 0 ? 0 : 1;
  const cut = carving ? joiner.carved?.(kind, v, d) : null; if (cut) return cut;
  const prop = drawn(kind, v, d);
  yield 0;
  const slice = propGeometrySliced(prop, SLICE);
  for (let g = slice(); ; g = slice()) { if (g) return g; yield 0; }
}
/** Petals are painted in this and nothing else is (cover.ts). */
export const PETAL = '#ff00ff';
/** What covers the ground is asked for in the same way: a tuft of theirs, of any look below nought. */
export type Tuft = `cover:${CoverId}`;
const tuftOf = (kind: string): CoverId | null => (kind.startsWith('cover:') ? (kind.slice(6) as CoverId) : null);
/** What people have put up is asked for by our own look, and theirs plays it where it has one (frontline/artKit.ts). */
export const playedBy = (kind: KitId | Tuft, v: number): ArtThing | null => (v < 0 ? null : artOf(kind, v));
/** Not ours, or not only: it has to be fetched. */
export const isTheirs = (o: Pick<ToFoundry, 'kind' | 'v'>): boolean => o.v < 0 || playedBy(o.kind, o.v) !== null;
/** One of theirs has to be fetched first. Whatever goes wrong with it, ours stands there instead. */
export async function theirShape(o: ToFoundry, wear: (p: LandPage[]) => void, carving: boolean): Promise<Steps<THREE.BufferGeometry>> {
  const tuft = tuftOf(o.kind), thing = playedBy(o.kind, o.v);
  try { const g = await (thing ? fetchThing(thing, o.d, (f, d, seed) => flames([...f.at], f.h, d, seed)) : tuft ? fetchCover(tuft, o.d) : fetchGrown(o.kind, -1 - o.v, o.d)); if (g) { if (g.pages.length) wear(g.pages); return (function* (): Steps<THREE.BufferGeometry> { yield 0; return g.shape(); })(); } } catch (e) { console.warn('a model of the land is missing:', o.kind, e); }
  return shape(o.kind, tuft ? 0 : thing ? o.v : (-1 - o.v) % KIT[o.kind as KitId].variants, o.d, carving);
}
export const pageGoods = (l: readonly LandPage[]): ArrayBuffer[] => l.flatMap(({ p }) => [...p.base, ...p.dye, ...p.bump].map((b) => b.buffer));
export function pack(g: THREE.BufferGeometry): Cast {
  const a: Cast['a'] = {}; for (const [k, b] of Object.entries(g.attributes)) a[k] = { v: b.array as Float32Array, n: b.itemSize, ...((b as THREE.BufferAttribute).normalized ? { one: true as const } : {}) };
  return { a, i: g.index!.array as Uint16Array };
}
export function unpack(c: Cast): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const [k, b] of Object.entries(c.a)) g.setAttribute(k, new THREE.BufferAttribute(b.v, b.n, b.one === true));
  g.setIndex(new THREE.BufferAttribute(c.i, 1)); g.computeBoundingSphere(); return g;
}
export const goodsOf = (c: Cast): ArrayBuffer[] => [...Object.values(c.a).map((b) => b.v.buffer as ArrayBuffer), c.i.buffer as ArrayBuffer];

interface Order { o: ToFoundry; done: (g: THREE.BufferGeometry) => void; sent: boolean; /** One of theirs that no helper fetches: how it is to be made; null while it is on its way. */ steps?: Steps<THREE.BufferGeometry> | null }
/** Its name says for which of the worlds it casts: it cannot see how the page was opened. */
const hire = (carving: boolean): Worker => new Worker(new URL('./helpers.worker.ts', import.meta.url), { type: 'module', name: helperName(PAINTED ? `foundry${WAY_NAME}${PLAIN_NAME}${carving ? MODELS_NAME : ''}${grownName()}` : `foundry classic${carving ? MODELS_NAME : ''}`) });

/**
 * Carved parts (kit/modelled) are put together by the helper as well, and it reads and packs their page. This side fetches their shapes, too, for when
 * somebody is waiting and it has to lend a hand; until they are here it does not begin on anything, or a street would stand there in two styles.
 */
export function createFoundry(helper: ((carving: boolean) => Worker) | null = typeof Worker === 'undefined' ? null : hire, carving = MODELS): Foundry {
  let ready = !carving;
  const orders = new Map<number, Order>(); let next = 1, out = 0, worker: Worker | null = null, job: { q: Order; steps: Steps<THREE.BufferGeometry> } | null = null;
  const feed = (): void => { if (worker) for (const q of orders.values()) { if (out >= AHEAD) return; if (!q.sent) { q.sent = true; out++; worker.postMessage(q.o); } } };
  const kit = (): Promise<typeof import('../kit/modelled/index.ts')> => import('../kit/modelled/index.ts'), dress = async (raw: [RawPage, RawPage] | null): Promise<void> => { try { await (await kit()).wear(raw ?? undefined); } catch (e) { console.warn('the page of the carved parts is missing:', e); } };
  if (carving) void kit().then((m) => m.shapes()).catch((e: unknown) => { console.warn('the carved parts are missing:', e); }).finally(() => { ready = true; if (!worker) void dress(null); });
  /** It has died: what it had is done here. */
  const quit = (why: unknown): void => { if (!worker) return; console.warn('models are cast without help from now on:', why); worker.terminate(); worker = null; out = 0; if (carving && ready) void dress(null); for (const q of orders.values()) if (q !== job?.q) q.sent = false; };
  if (helper) try {
    worker = helper(carving);
    worker.onmessage = (e: MessageEvent<FromFoundry>) => { const m = e.data; if ('page' in m) { void dress(m.page); return; } if ('land' in m) { for (const p of m.land) landArrived(p); return; } if ('error' in m) { quit(m.error); return; } out--; const q = orders.get(m.n); orders.delete(m.n); feed(); q?.done(unpack(m.c)); };
    worker.onerror = (e) => { quit(e.message); };
  } catch (err) { worker = null; console.warn('models are cast without help:', err); }
  return {
    get under() { return orders.size; }, carving,
    cast(kind, v, d, done) { orders.set(next, { o: { n: next, kind, v, d }, done, sent: false }); next++; feed(); },
    work(until, waiting) {
      if (worker && !waiting && !job) return false;
      if (!ready) return orders.size > 0;
      for (;;) {
        if (!job) {
          let q: Order | undefined, away = false;
          for (const o of orders.values()) if (!o.sent) {
            if (!isTheirs(o.o) || o.steps) { q = o; break; }
            // A helper fetches theirs himself; without one they come here first.
            away = true; if (worker || o.steps === null) continue;
            o.steps = null; void theirShape(o.o, (p) => { for (const x of p) landArrived(x); }, carving).then((s) => { o.steps = s; });
          }
          if (!q) return away; q.sent = true; job = { q, steps: q.steps ?? shape(q.o.kind, q.o.v, q.o.d, carving) };
        }
        const s = job.steps.next();
        if (s.done) { const { q } = job; job = null; orders.delete(q.o.n); q.done(s.value); }
        if (performance.now() > until) return true;
      }
    },
    dispose() { worker?.terminate(); worker = null; orders.clear(); job = null; },
  };
}
