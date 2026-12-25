import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createPrimer } from '../src/render/priming.ts';

/** A card that only writes down what it is asked to draw. */
function card() {
  const drawn: { things: THREE.Object3D[]; lights: number; shown: boolean[]; culled: boolean[]; shadows: boolean }[] = [];
  const gl = {
    capabilities: { maxSamples: 4 }, shadowMap: { autoUpdate: true, needsUpdate: false }, setRenderTarget() {}, readRenderTargetPixels() {},
    render(s: THREE.Scene) { const things = s.children.filter((o) => (o as THREE.Mesh).isMesh); drawn.push({ things, lights: s.children.length - things.length, shown: things.map((o) => o.visible), culled: things.map((o) => o.frustumCulled), shadows: gl.shadowMap.autoUpdate }); },
  };
  return { gl: gl as unknown as THREE.WebGLRenderer, drawn };
}
const fog = new THREE.Fog(0), camera = new THREE.PerspectiveCamera();
const box = (): THREE.Mesh => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());

describe('drawing everything once before anybody looks', () => {
  it('draws each thing once, seen or not, with the lights of the place, and leaves everything as it was', () => {
    const { gl, drawn } = card(), p = createPrimer(gl), root = new THREE.Scene(), house = new THREE.Group(), all = Array.from({ length: 90 }, box);
    root.add(house, new THREE.DirectionalLight()); house.visible = false; house.add(...all.slice(0, 50)); root.add(...all.slice(50));
    all[3]!.visible = false; all[60]!.visible = false;
    let calls = 0;
    while (!p.work(root, fog, camera, 0)) calls++;
    const seen = drawn.flatMap((d) => d.things);
    expect(seen).toHaveLength(90); expect(new Set(seen).size).toBe(90); expect(calls).toBe(drawn.length);
    // In pieces: nobody waits for ninety houses at once.
    expect(Math.max(...drawn.map((d) => d.things.length))).toBeLessThan(40); expect(drawn.length).toBeGreaterThan(2);
    for (const d of drawn) { expect(d.lights).toBe(1); expect(d.shown.every(Boolean)).toBe(true); expect(d.culled.some(Boolean)).toBe(false); expect(d.shadows).toBe(false); }
    expect(all[3]!.visible).toBe(false); expect(all[4]!.visible).toBe(true); expect(all[4]!.frustumCulled).toBe(true); expect(all[4]!.parent).toBe(house); expect(gl.shadowMap.autoUpdate).toBe(true);
    // What comes later is drawn later, and nothing twice.
    root.add(box());
    expect(p.work(root, fog, camera, 0)).toBe(false); expect(p.work(root, fog, camera, 0)).toBe(true);
    expect(drawn.flatMap((d) => d.things)).toHaveLength(91);
  });
  it('leaves out who has gone since, and one that cannot be drawn takes nobody with it', () => {
    const { gl, drawn } = card(), p = createPrimer(gl), root = new THREE.Scene(), all = Array.from({ length: 70 }, box), warn = console.warn, real = (gl as unknown as { render(s: THREE.Scene): void }).render;
    const bones = new THREE.Skeleton([new THREE.Bone()]), body = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    body.bind(bones); root.add(...all, body);
    expect(p.work(root, fog, camera, 0)).toBe(false);
    const gone = all.find((m) => !drawn[0]!.things.includes(m))!, bad = all.filter((m) => !drawn[0]!.things.includes(m))[5]!;
    root.remove(gone); bones.dispose();
    Object.assign(gl, { render(s: THREE.Scene) { if (s.children.includes(bad)) throw new Error('no'); real(s); } });
    console.warn = () => {};
    try { while (!p.work(root, fog, camera, 0)); } finally { console.warn = warn; }
    const seen = new Set(drawn.flatMap((d) => d.things));
    expect(seen.has(gone)).toBe(false); expect(seen.has(bad)).toBe(false);
    expect(all.filter((m) => m !== gone && m !== bad && !seen.has(m))).toHaveLength(0);
  });
  it('goes on when a thing cannot be drawn', () => {
    const { gl } = card(), p = createPrimer(Object.assign(gl, { render() { throw new Error('no'); } })), root = new THREE.Scene(), m = box(), warn = console.warn;
    console.warn = () => {}; m.visible = false; root.add(m);
    try { expect(p.work(root, fog, camera, 0)).toBe(false); expect(p.work(root, fog, camera, 0)).toBe(true); } finally { console.warn = warn; }
    expect(m.visible).toBe(false);
  });
});
