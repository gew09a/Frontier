import { describe, expect, it, vi } from 'vitest';
import type * as THREE from 'three';
import { createFoundry, pack, shape, type FromFoundry, type ToFoundry } from '../src/render/env/continent/foundry.ts';
import { joiner } from '../src/render/materials/kitPage.ts';
import { finish } from '../src/steps.ts';

/** A helper that keeps its orders until the test lets it work. */
function helper() {
  const box: ToFoundry[] = [], w = { onmessage: null as ((e: { data: FromFoundry }) => void) | null, onerror: null as ((e: { message: string }) => void) | null, terminate: vi.fn(), postMessage(o: ToFoundry) { box.push(o); } };
  return { box, w, work(n: number) { for (; n > 0 && box.length; n--) { const o = box.shift()!; w.onmessage!({ data: { n: o.n, c: pack(finish(shape(o.kind, o.v, o.d))) } }); } } };
}
const same = (a: THREE.BufferGeometry, b: THREE.BufferGeometry): void => {
  expect(Object.keys(a.attributes).sort()).toEqual(Object.keys(b.attributes).sort());
  for (const k of Object.keys(a.attributes)) { expect(a.getAttribute(k).itemSize).toBe(b.getAttribute(k).itemSize); expect(a.getAttribute(k).array).toEqual(b.getAttribute(k).array); }
  expect(a.index!.array).toEqual(b.index!.array); expect(a.boundingSphere!.radius).toBeCloseTo(b.boundingSphere!.radius, 5);
};
describe('the foundry', () => {
  it('hands over the very shape this side would have made', () => {
    const h = helper(), f = createFoundry(() => h.w as unknown as Worker), got: THREE.BufferGeometry[] = [];
    f.cast('oak', 0, 0, (g) => got.push(g)); f.cast('cottage', 1, 1, (g) => got.push(g)); expect(got.length).toBe(0); h.work(9);
    same(got[0]!, finish(shape('oak', 0, 0))); same(got[1]!, finish(shape('cottage', 1, 1))); expect(f.under).toBe(0); f.dispose();
  });
  it('gives the helper a few at a time, and lends a hand while somebody waits', () => {
    const h = helper(), f = createFoundry(() => h.w as unknown as Worker); let n = 0; for (let i = 0; i < 20; i++) f.cast('bench', 0, 1, () => { n++; });
    expect(h.box.length).toBeGreaterThan(1); expect(h.box.length).toBeLessThan(10); expect(f.work(Infinity, false)).toBe(false); expect(n).toBe(0);
    f.work(Infinity, true); expect(n).toBeGreaterThan(5); h.work(99); expect(n).toBe(20); f.dispose();
  });
  it('casts carved shapes only where the land is carved, whoever else has loaded them', () => {
    const plain = finish(shape('bench', 0, 0)), stone = finish(shape('well', 0, 1)), was = joiner.carved; joiner.carved = () => stone;
    try { const got: THREE.BufferGeometry[] = [], f = createFoundry(null, false); f.cast('bench', 0, 0, (g) => got.push(g)); while (f.work(Infinity, true)) { /* all of it */ } same(got[0]!, plain); expect(finish(shape('bench', 0, 0, true))).toBe(stone); f.dispose(); } finally { joiner.carved = was; }
  });
  it('goes on here when the helper dies, and without one', () => {
    const quiet = vi.spyOn(console, 'warn').mockImplementation(() => {}), h = helper(), f = createFoundry(() => h.w as unknown as Worker); let n = 0; for (let i = 0; i < 4; i++) f.cast('bench', 0, 1, () => { n++; });
    h.w.onmessage!({ data: { n: 1, error: 'gone' } }); while (f.work(Infinity, false)) { /* all of it */ } expect(n).toBe(4); expect(quiet).toHaveBeenCalled(); quiet.mockRestore();
    const alone = createFoundry(null); alone.cast('bench', 0, 0, () => { n++; }); while (alone.work(Infinity, false)) { /* all of it */ } expect(n).toBe(5);
  });
});
