import * as THREE from 'three';
import { finish, type Steps } from '../../../../steps.ts';
import { joiner } from '../../../materials/kitPage.ts';
import { QuickBatch } from '../../quickBatch.ts';
import { unpack } from '../../continent/foundry.ts';
import { shapeOf } from '../pieces/common.ts';
import { PIECES } from '../pieces/index.ts';
import { styleOf } from '../styles.ts';
import type { FromCarver, ToCarver } from './carver.worker.ts';
import { centred } from './cells.ts';
import type { V3 } from './field.ts';
import { stoneMaterial } from './stone.ts';

/**
 * A house out of carved parts has thirty thousand corners, and fifty of them stand in one town. So as long as nobody is near there is only what one
 * sees of it from afar; whoever comes closer finds it whole. A helper puts the shape together (carver.worker.ts), this side lays the light of its place on
 * it, a slice for each picture, and both shapes run into each other as everywhere else (setRange in quickBatch.ts). What has been left behind is given back.
 */
export interface CloseUp { /** The far shape, and where it lies. */ batch: QuickBatch; id: number; far: number; none: number; at: V3; r: number; lod: number; hide: number; order: Omit<ToCarver, 'n'>; /** With the light of its place on it, in the world's metres. */ settle: (g: THREE.BufferGeometry) => Steps<THREE.BufferGeometry> }
interface State { q: CloseUp; mesh: QuickBatch | null; asked: boolean }
/** From so many metres before it is wanted, and until so many after: the lens hangs up to nine metres behind whoever walks. */
const BEFORE = 20, AFTER = 48, /** A machine that has to have everything nearer than this keeps the plain ones: they are carved as well. */ LEAST = 0.7;
export interface CloseUps { readonly many: number; tend(x: number, z: number, ms: number, nearer: number): void; /** All that is wanted here, now: for pictures. */ whole(x: number, z: number, nearer: number): void; dispose(): void }

export function createCloseUps(list: readonly CloseUp[], hang: (b: QuickBatch) => void, drop: (b: QuickBatch) => void): CloseUps {
  const all: State[] = list.map((q) => ({ q, mesh: null, asked: false })), waits = new Map<number, State>(); let next = 1, worker: Worker | null | undefined, busy: { s: State; steps: Steps<THREE.BufferGeometry> } | null = null; const done: { s: State; g: THREE.BufferGeometry }[] = [];
  const here = ({ order: { kind, v, style, tall, s } }: CloseUp): THREE.BufferGeometry => shapeOf(PIECES[kind]!, v, { style: styleOf(style), tall, s }, false);
  const quit = (why: unknown): void => { if (!worker) { worker = null; return; } console.warn('the great things of this dungeon stay plain from now on:', why); worker.terminate(); worker = null; waits.clear(); };
  const hire = (): void => {
    if (worker !== undefined) return; worker = null; if (typeof Worker === 'undefined') return;
    try { worker = new Worker(new URL('../../continent/helpers.worker.ts', import.meta.url), { type: 'module', name: 'carver carved' }); worker.onerror = (e) => quit(e.message); worker.onmessage = (e: MessageEvent<FromCarver>) => { const m = e.data; if ('error' in m) { quit(m.error); return; } const s = waits.get(m.n); waits.delete(m.n); if (s) done.push({ s, g: unpack(m.c) }); }; } catch (e) { quit(e); }
  };
  const put = (s: State, g: THREE.BufferGeometry): void => {
    const { q } = s, geo = centred(g, q.at).geo, b = new QuickBatch(1, geo.getAttribute('position').count + 3, geo.index!.count + 3, stoneMaterial()); b.name = 'close'; b.receiveShadow = true;
    const full = b.addGeometry(geo), none = b.addGeometry(nothing(geo)), id = b.addInstance(full); b.setMatrixAt(id, new THREE.Matrix4().makeTranslation(...q.at)); b.setRange(id, full, none, q.lod, q.hide); b.complete(true); geo.dispose(); hang(b); s.mesh = b; s.asked = false;
    q.batch.setRange(q.id, q.none, q.far, q.lod, q.hide);
  };
  const away = (s: State): void => { if (!s.mesh) return; s.q.batch.setRange(s.q.id, s.q.far, s.q.far, 1e6, s.q.hide); drop(s.mesh); s.mesh.dispose(); s.mesh = null; };
  const off = ({ q }: State, x: number, z: number, nearer: number): number => Math.hypot(q.at[0] - x, q.at[2] - z) - q.lod * nearer;
  return {
    get many() { return all.filter((s) => s.mesh).length; },
    tend(x, z, ms, nearer) {
      if (!all.length || !joiner.piece) return; if (nearer < LEAST) { for (const s of all) away(s); return; } hire();
      let want: State | null = null, near = BEFORE;
      for (const s of all) { const d = off(s, x, z, nearer); if (d > AFTER) away(s); else if (!s.mesh && !s.asked && d < near) { near = d; want = s; } }
      if (want && worker && waits.size < 2 && done.length < 2) { want.asked = true; waits.set(next, want); worker.postMessage({ n: next++, ...want.q.order } satisfies ToCarver); }
      for (const stop = performance.now() + ms; performance.now() < stop;) {
        if (!busy) { const d = done.shift(); if (!d) return; if (off(d.s, x, z, nearer) > AFTER) { d.s.asked = false; continue; } busy = { s: d.s, steps: d.s.q.settle(d.g) }; }
        const r = busy.steps.next(); if (r.done) { const { s } = busy; busy = null; put(s, r.value); return; }
      }
    },
    whole(x, z, nearer) { if (nearer < LEAST) { for (const s of all) away(s); return; } if (joiner.piece) for (const s of all) { const d = off(s, x, z, nearer); if (d > AFTER) away(s); else if (!s.mesh && d < 10) put(s, finish(s.q.settle(here(s.q)))); } },
    dispose() { for (const s of all) { if (s.mesh) { drop(s.mesh); s.mesh.dispose(); s.mesh = null; } } worker?.terminate(); worker = null; waits.clear(); done.length = 0; busy = null; },
  };
}
/** One face without a size, in the dress of its neighbours: what a thing shows where the other batch shows it. */
export function nothing(like: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(like.attributes) as [string, THREE.BufferAttribute][]) g.setAttribute(k, new THREE.BufferAttribute(new (a.array.constructor as new (n: number) => THREE.TypedArray)(3 * a.itemSize), a.itemSize, a.normalized));
  g.setIndex(new THREE.BufferAttribute(Uint32Array.from([0, 1, 2]), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0); g.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); return g;
}
