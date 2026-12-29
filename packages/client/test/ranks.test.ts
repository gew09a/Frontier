import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { CharacterDesc } from '../src/contracts.ts';
import { createCharacter } from '../src/render/characters/index.ts';
import { SHADE_LAYER, createRanks } from '../src/render/characters/ranks.ts';
import { thinned } from '../src/render/characters/thin.ts';
import { viewFocus } from '../src/render/materials/index.ts';

/** Many alike are drawn at once (render/characters/ranks.ts), and look like each of them by himself. */
const desc = (def: string, seed: number): CharacterDesc => ({ kind: 'enemy', def, seed, scale: 1, level: 5 }), STILL = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
type Drawn = THREE.InstancedMesh & { skeleton: { data: Float32Array; width: number } };
function stage(): { scene: THREE.Scene; ranks: ReturnType<typeof createRanks>; camera: THREE.PerspectiveCamera; drawn(name?: string): Drawn[] } {
  const scene = new THREE.Scene(), ranks = createRanks(), camera = new THREE.PerspectiveCamera(58, 1.6, 0.1, 600); scene.add(ranks.object);
  camera.position.set(-1230, 6, -500); camera.updateMatrixWorld();
  Object.assign(viewFocus, { on: true, x: -1230, z: -510, shade: 60 });
  return { scene, ranks, camera, drawn: (name = 'ranks') => ranks.object.children.filter((o): o is Drawn => o.name === name && o.visible) };
}

describe('ranks', () => {
  it('draws forty of two kinds in two goes, each where he stands and in his own pose', () => {
    const { scene, ranks, camera, drawn } = stage(), views = Array.from({ length: 40 }, (_, i) => { const v = createCharacter(desc(i % 2 ? 'wolf' : 'skirmisher', i * 7), ranks); v.object.position.set(-1230 + (i % 10) - 5, 0, -512 - Math.floor(i / 10) * 2); v.object.rotation.y = i * 0.1; scene.add(v.object); return v; });
    for (const [i, v] of views.entries()) { if (i % 3 === 0) v.play('attack'); v.update(0.1 + i * 0.01, STILL); }
    ranks.muster(camera, 40); scene.updateMatrixWorld();
    const all = drawn(); expect(all).toHaveLength(2); expect(all.reduce((n, r) => n + r.count, 0)).toBe(40); expect(ranks.stats.drawn).toBe(40);
    // Not one of them has a mesh of his own.
    for (const v of views) { let own = 0; v.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) own++; }); expect(own).toBe(0); }
    // Every place in the lists is one of theirs, and its line of bones is his.
    const m = new THREE.Matrix4(), at = new THREE.Vector3(), hand = new THREE.Vector3(), lines = new Set<string>();
    for (const r of all) for (let i = 0; i < r.count; i++) {
      r.getMatrixAt(i, m); at.setFromMatrixPosition(m.premultiply(r.matrixWorld));
      const v = views.find((q) => q.object.position.distanceTo(at) < 0.001)!; expect(v, `${at.x}, ${at.z}`).toBeDefined();
      const row = r.geometry.getAttribute('aRow').getX(i), bone = r.skeleton.data.subarray(row * r.skeleton.width * 4 + 9 * 16, row * r.skeleton.width * 4 + 10 * 16); lines.add(`${r.id}/${row}`);
      const turn = new THREE.Quaternion(); v.bonePlace('handR', hand, turn);
      expect(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().fromArray(bone as unknown as number[])).angleTo(turn)).toBeLessThan(0.01);
    }
    expect(lines.size).toBe(40);
  });

  it('leaves out whoever is behind the eye, keeps his shadow, and gives those far off a simpler body', () => {
    const { scene, ranks, camera, drawn } = stage(), put = (z: number): void => { const v = createCharacter(desc('skirmisher', 1), ranks); v.object.position.set(-1230, 0, z); scene.add(v.object); v.update(0.1, STILL); };
    put(-510); put(-496); put(-560); put(-640);
    ranks.muster(camera, 40);
    const bodies = drawn(); expect(ranks.stats).toMatchObject({ drawn: 3, far: 2 }); expect(bodies).toHaveLength(3);
    const size = bodies.map((r) => r.geometry.index!.count).sort((a, b) => a - b); expect(size[0]!).toBeLessThan(size[1]! * 0.75); expect(size[1]!).toBeLessThan(size[2]!);
    const shade = drawn('ranks:shade'); expect(shade.reduce((n, r) => n + r.count, 0)).toBe(3);
    for (const r of shade) { expect(r.castShadow).toBe(true); expect(r.layers.test(camera.layers)).toBe(false); expect(r.layers.isEnabled(SHADE_LAYER)).toBe(true); }
    // Ink ends before the last of them.
    expect(drawn('ranks:ink').reduce((n, r) => n + r.count, 0)).toBe(2);
  });

  it('whoever is no longer like the others is drawn by himself, and whoever is gone leaves his line to the next', () => {
    const { scene, ranks, camera } = stage(), make = (i: number) => { const v = createCharacter(desc('wolf', i), ranks); v.object.position.set(-1230 + i, 0, -512); scene.add(v.object); v.update(0.1, STILL); return v; }, a = make(0), b = make(1);
    a.setGhost(true); let own = 0; a.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) own++; }); expect(own).toBe(2);
    ranks.muster(camera, 40); expect(ranks.stats.drawn).toBe(1);
    b.dispose(); ranks.muster(camera, 40); expect(ranks.stats.drawn).toBe(0);
    for (let i = 0; i < 200; i++) make(i % 9 - 4);
    ranks.muster(camera, 40); expect(ranks.stats.drawn).toBe(200);
    b.vanish(0.2); a.dispose();
  });

  it('at most sixty bodies are drawn as they were made', () => {
    const { scene, ranks, camera } = stage();
    for (let i = 0; i < 200; i++) { const v = createCharacter(desc('skirmisher', i), ranks); v.object.position.set(-1230 + (i % 20) - 10, 0, -506 - Math.floor(i / 20)); scene.add(v.object); v.update(0.1, STILL); }
    for (let i = 0; i < 300; i++) ranks.muster(camera, 40);
    expect(ranks.stats.drawn - ranks.stats.far).toBeLessThanOrEqual(62); expect(ranks.stats.drawn - ranks.stats.far).toBeGreaterThan(40);
  });
});

describe('a simpler body', () => {
  it('has the outline, the bones and the colours of the one it is made of', () => {
    const ranks = createRanks(), seen: THREE.BufferGeometry[] = [];
    createCharacter(desc('skirmisher', 1), { ...ranks, enlist: (g, n, m) => { seen.push(g); return ranks.enlist(g, n, m); } });
    const full = seen[0]!, box = (g: THREE.BufferGeometry): THREE.Box3 => new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
    for (const cell of [0.055, 0.13]) {
      const t = thinned(full, cell); expect(thinned(full, cell)).toBe(t);
      expect(Object.keys(t.attributes).sort()).toEqual(Object.keys(full.attributes).sort());
      expect(t.index!.count).toBeLessThan(full.index!.count * (cell > 0.1 ? 0.45 : 0.85));
      for (const side of ['min', 'max'] as const) expect(box(t)[side].distanceTo(box(full)[side])).toBeLessThan(cell * 1.8);
      const n = t.getAttribute('normal'); for (let i = 0; i < n.count; i += 37) expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 1);
      const last = t.getAttribute('position').count; for (const i of t.index!.array) expect(i).toBeLessThan(last);
    }
  });
});
