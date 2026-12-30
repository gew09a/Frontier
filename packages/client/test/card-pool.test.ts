import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { createCardPool, newPatch, type Patch } from '../src/render/env/continent/cardPool.ts';

/** A card that has every picture already and counts what it is sent. */
const sent: { tex: object; row: number; rows: number }[] = [];
const card = { properties: { get: (o: object) => ({ __webglTexture: o }) }, state: { activeTexture() {}, bindTexture(_t: number, tex: object) { last = tex; }, pixelStorei() { /* nothing to remember */ } }, getContext: () => ({ texSubImage2D: (...a: number[]) => { sent.push({ tex: last, row: a[3]!, rows: a[5]! }); } }) };
let last: object = {};
const eye = new THREE.PerspectiveCamera(58, 1.8, 0.1, 5000), quad = new THREE.PlaneGeometry(2, 2);
const pool = (room: number, feet = false): ReturnType<typeof createCardPool> => createCardPool(new THREE.MeshBasicMaterial(), quad, room, feet);
/** What the shader would find: every card that is drawn, in its order. */
function drawn(p: ReturnType<typeof createCardPool>): { x: number; what: number; foot: number }[] {
  eye.updateMatrixWorld(true); p.mesh.onBeforeRender(card as never, null as never, eye, null as never, null as never, null as never);
  const n = (p.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount, of = (k: keyof typeof p.uniforms): Float32Array => (p.uniforms[k].value?.image.data ?? new Float32Array(0)) as unknown as Float32Array, list = of('uCardList'), out: { x: number; what: number; foot: number }[] = [];
  for (let id = 0; id < n; id++) { const piece = list[id >> 6]!, i = (piece >> 4) * 1024 + (((piece & 15) << 6) | (id & 63)); if (of('uCardWhat')[i * 4]! < 250) out.push({ x: of('uCardAt')[i * 4]!, what: of('uCardWhat')[i * 4]!, foot: of('uCardFoot')[i * 2] ?? 0 }); }
  return out;
}
const planted = (n: number, x: number): { at: Float32Array; what: Uint8Array; foot: Float32Array } => ({ at: Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : x + (i >> 2) / 4096)), what: Uint8Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 9 : (i >> 2) % 200)), foot: Float32Array.from({ length: n * 2 }, (_, i) => x + i) });
const stand = (p: ReturnType<typeof createCardPool>, q: Patch, n: number, x: number, z: number): void => { const g = planted(n, x); p.put(q, n, g.at, g.what, g.foot); q.ball.set(new THREE.Vector3(0, 0, z), 20); q.shown = true; };

describe('the cards of a wood in one call', () => {
  it('shows every card of what is in sight once, the nearest first, and nothing of what is behind', () => {
    const p = pool(4096, true), a = newPatch(), b = newPatch(), c = newPatch(); eye.position.set(0, 0, 0); eye.lookAt(0, 0, -1);
    stand(p, a, 100, 1, -500); stand(p, b, 1, 2, -100); stand(p, c, 700, 3, 300); const l = drawn(p);
    expect(l).toHaveLength(101); expect(l[0]!.x).toBe(2); expect(l.slice(1).map((q) => q.x)).toEqual(Array.from({ length: 100 }, (_, i) => Math.fround(1 + i / 4096))); expect(l.slice(1).map((q) => q.what)).toEqual(Array.from({ length: 100 }, (_, i) => i)); expect(l[3]!.foot).toBe(1 + 4);
    eye.lookAt(0, 0, 1); expect(drawn(p)).toHaveLength(700); a.shown = false; eye.lookAt(0, 0, -1); expect(drawn(p)).toHaveLength(1); p.dispose();
  });
  it('keeps everybody\'s cards apart while squares come, change and go, and grows', () => {
    const p = pool(1024), rnd = mulberry32(5), all = new Map<Patch, { n: number; x: number }>(); eye.position.set(0, 0, 0); eye.lookAt(0, 0, -1); let next = 1;
    for (let k = 0; k < 400; k++) {
      const some = [...all.keys()][Math.floor(rnd() * all.size)];
      if (some && rnd() < 0.4) { p.drop(some); all.delete(some); } else { const q = some && rnd() < 0.3 ? some : newPatch(), n = Math.floor(rnd() * 400); stand(p, q, n, next, -200); if (n) all.set(q, { n, x: next }); else all.delete(q); next++; }
      if (k % 10 === 0) { const l = drawn(p), by = new Map<number, number>(); for (const { x } of l) by.set(Math.floor(x), (by.get(Math.floor(x)) ?? 0) + 1); expect([...by].sort((a, b) => a[0] - b[0])).toEqual([...all.values()].map(({ n, x }) => [x, n] as [number, number]).sort((a, b) => a[0] - b[0])); }
    }
    expect(p.uniforms.uCardAt.value!.image.height).toBeGreaterThan(1); p.dispose();
  });
  it('sends only the rows of who is new, and nothing while nobody stirs', () => {
    const p = pool(65536), a = newPatch(), b = newPatch(); eye.position.set(0, 0, 0); eye.lookAt(0, 0, -1); for (let i = 0; i < 30; i++) stand(p, newPatch(), 300, i + 10, -300); stand(p, a, 200, 1, -100); drawn(p);
    sent.length = 0; drawn(p); expect(sent).toEqual([]);
    stand(p, b, 200, 2, -100); drawn(p); const at = sent.filter((s) => s.tex === p.uniforms.uCardAt.value).reduce((n, s) => n + s.rows, 0); expect(at).toBeGreaterThan(0); expect(at).toBeLessThan(3);
    sent.length = 0; p.paint(b, new Uint8Array(800).fill(3)); drawn(p); expect(sent.every((s) => s.tex === p.uniforms.uCardWhat.value)).toBe(true); expect(sent.length).toBeGreaterThan(0); p.dispose();
  });
});
