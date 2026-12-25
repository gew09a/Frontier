import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STUB_LAND, type ScatterProp } from '@frontier/shared';
import { createCells } from '../src/render/env/continent/cells.ts';
import { FINESSE } from '../src/render/env/continent/detail.ts';
import type { Portrait, Portraits } from '../src/render/env/continent/impostor.ts';
import type { Labour, Task } from '../src/render/env/continent/labour.ts';
import { createModels } from '../src/render/env/continent/models.ts';
import { cardFrom, LOOKS, NEAR_M, plantNear, type Planted } from '../src/render/env/continent/planting.ts';
import { createWoods, READY_N, woodUniforms } from '../src/render/env/continent/woods.ts';
import { QuickBatch } from '../src/render/env/quickBatch.ts';
import { lookFrom, MODEL_SHARE, modelShare, partOf, sight } from '../src/render/env/sight.ts';
import { finish } from '../src/steps.ts';

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
/** The shader's own text, worked out here. */
const inShader = new Function('d', 'far', 'since', 'clamp', 'max', 'floor', `return ${MODEL_SHARE};`) as (d: number, far: number, since: number, ...f: unknown[]) => number;
const cardLeaves = (d: number, far: number, since: number): number => inShader(d, far, since, clamp, Math.max, Math.floor);
/** Seconds the card has been there: not yet, just now, on its way, for long. */
const SINCE = [-1, 0, 0.1, 0.35, 0.6, 0.7, 5, 1e6], HOW_FAR = [92, 104, 124, 152];

/** What a batch draws of its only thing: of each shape in the list the share of its pixels, 0 to 1. */
const planes = new THREE.Frustum(), eye = new THREE.PerspectiveCamera(58, 1.8, 0.1, 5000);
function drawn(b: QuickBatch): number[] {
  eye.position.set(0, 0, 40); eye.lookAt(0, 0, 0); eye.updateMatrixWorld(true); b.intersectsFrustum(planes.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)));
  (b as unknown as { onBeforeRender(...a: unknown[]): void }).onBeforeRender({ properties: { get: () => ({}) }, getContext: () => ({}), state: {} }, null, eye, b.geometry, b.material, null);
  const s = b as unknown as { _multiDrawCount: number; _indirectTexture: THREE.DataTexture }, ids = s._indirectTexture.image.data as unknown as Uint32Array;
  return Array.from({ length: s._multiDrawCount }, (_, i) => { const c = ids[i]! >>> 24, p = (c & 127) / 127; return c === 0 ? 1 : c > 127 ? 1 - p : p; });
}
describe('a tree that goes over from its model into its card', () => {
  it('is reckoned the same on both sides', () => { for (const far of [...HOW_FAR, 243, 304]) for (const since of SINCE) for (let d = 0; d < far * 1.5; d += 0.7) expect(cardLeaves(d, far, since)).toBeCloseTo(modelShare(d, far, since), 9); });
  it('is always there in one whole piece at least, at every step of detail, at every distance, and whatever is still loading', () => {
    const G = [new THREE.SphereGeometry(1, 6, 4), new THREE.BoxGeometry(1, 1, 1)], b = new QuickBatch(1, 200, 400, new THREE.MeshBasicMaterial()); for (const g of G) b.addGeometry(g); b.setMatrixAt(b.addInstance(1), new THREE.Matrix4()); let both = 0;
    for (const { trees } of FINESSE) for (const from of HOW_FAR) for (const since of SINCE) {
      const far = from * trees[1], card = since < 0 ? Infinity : sight.now - since; b.setRange(0, 0, 1, 40, far, false, card);
      for (let d = 1; d < far * 1.4; d += 3.1) {
        lookFrom({ x: d, y: 0, z: 0 }, 0); const shapes = drawn(b), cardIs = since < 0 ? 0 : partOf(1 - cardLeaves(d, far, since)), most = Math.max(cardIs, ...shapes), at = `from ${from} at step ${trees[1]}, ${d} m, card since ${since} s: ${shapes.join(' and ')} of the model, ${cardIs} of the card`;
        if (most < 0.99) expect(most, at).toBeCloseTo(1, 2); if (shapes.length > 1 || (shapes.length && cardIs > 0)) both++;
        // And never a card without need: before the band the model stands alone.
        if (d < far * 0.75 && since > 1) expect(cardIs, at).toBe(0);
      }
    }
    expect(both).toBeGreaterThan(200);
  });

});

describe('the woods', () => {
  const land = STUB_LAND, trees = (cx: number, cz: number): readonly ScatterProp[] => land.scatter(cx, cz);
  /** Every order is kept until the test lets it go. */
  const slow = (): { labour: Labour; let: (k: Task['k']) => number } => { const all: { t: Task; done: (a: never) => void }[] = []; return { labour: { ask: (t: Task, done: (a: never) => void) => { all.push({ t, done }); }, under: (k: Task['k']) => all.filter((q) => q.t.k === k).length, work: () => false, helped: true, dispose() {} } as unknown as Labour, let(k) { let n = 0; for (const q of all.splice(0)) { if (q.t.k !== k) { all.push(q); continue; } n++; q.done((k === 'near' ? finish(plantNear(land, trees, (q.t as { i: number }).i, (q.t as { j: number }).j, (q.t as { out: Planted }).out) as never) : k === 'far' ? Object.assign((q.t as { out: Planted }).out, { count: 0, subjects: [] }) : { ground: null, dress: null }) as never); } return n; } }; };
  const sheet = (): Portraits & { all: Map<string, Portrait>; paintAll(): void } => { const all = new Map<string, Portrait>(), of = (key: string): Portrait => { let p = all.get(key); if (!p) all.set(key, p = { slot: -1, half: 1, mid: 0, used: 0, key, since: Infinity }); return p; }; const s = { all, tree: (k: string, v: number) => of(`${k}:${v}`), grove: (g: string) => of(g), work: () => false, paint() {}, tick() {}, touch() {}, uniforms: {}, onReady: null as (() => void) | null, made: 0, waiting: false, making: false, dispose() {}, paintAll() { let i = 0; for (const p of all.values()) if (p.slot < 0) { p.slot = i++; p.since = sight.now; } s.onReady?.(); } }; return s as unknown as Portraits & { all: Map<string, Portrait>; paintAll(): void }; };
  it('do not let a model go before its square is planted and its portrait painted, and know it of every tree', () => {
    const at = new THREE.Vector3(20, 6, 20), hands = slow(), pictures = sheet(), models = createModels(), woods = createWoods(land, hands.labour, pictures, () => true);
    const cells = createCells(models, land, hands.labour, trees, () => ({ dress: 0, trees: [1, 1], strewn: 1 }), () => true, (p) => woods.since(p));
    sight.covered = false; sight.now = 100; const round = (): void => { cells.look(at); woods.look(at); while (cells.order() && hands.let('cell')) { /* all of them */ } woods.order(); };
    const tall = (): { card: number; x: number; z: number }[] => [...models.items].filter((t) => t.card !== -Infinity); round();
    expect(tall().length).toBeGreaterThan(100); expect(tall().every((t) => t.card === Infinity)).toBe(true);
    // The squares are there, and nobody has painted anything yet.
    for (let i = 0; i < 90 && woods.order(); i++) { hands.let('near'); hands.let('far'); } sight.now = 104; round(); expect(tall().every((t) => t.card === Infinity)).toBe(true);
    sight.now = 107; pictures.paintAll(); sight.now = 109; round(); for (const t of tall()) expect(t.card, `the tree at ${t.x}, ${t.z}`).toBe(107);
    // The shader finds the same time for the same tree: where it stands says which square is asked.
    const ready = woodUniforms.uReady.value!.image.data as unknown as Float32Array; for (const t of tall()) { const i = Math.floor(t.x / NEAR_M) & (READY_N - 1), j = Math.floor(t.z / NEAR_M) & (READY_N - 1); expect(ready[j * READY_N * 2 + i]).toBeLessThanOrEqual(107); }
    // Whoever is a model and goes over into a card has one: the card of every tree is in the list of its square.
    let cards = 0; for (let j = -1; j < 1; j++) for (let i = -1; i < 1; i++) { const n = Array.from({ length: 16 }, (_, k) => trees(i * 4 + (k & 3), j * 4 + (k >> 2))).flat().filter((p) => cardFrom(p) > 0).length; cards += n; expect(n).toBeLessThan(1400); }
    expect(cards).toBeGreaterThan(100); expect(LOOKS).toBeGreaterThan(0); woods.dispose(); cells.dispose(); models.dispose();
  });
});
