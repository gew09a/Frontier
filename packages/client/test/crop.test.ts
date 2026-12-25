import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createBarren } from '../src/render/env/continent/barren.ts';
import { feetUniforms } from '../src/render/env/continent/feetNear.ts';
import { landUniforms } from '../src/render/env/continent/ground.ts';
import { createCrop, View } from '../src/render/env/crop.ts';

/** A tile full of tufts, and an eye somewhere over it that looks about. */
const N = 4000, TILE = 62;
function tile(): Float32Array {
  const m = new THREE.Matrix4(), out = new Float32Array(N * 16); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) m.makeTranslation((r() - 0.5) * TILE, 0, (r() - 0.5) * TILE).toArray(out, i * 16);
  return out;
}
const eye = (x: number, y: number, z: number, yaw: number, pitch: number): THREE.PerspectiveCamera => { const c = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 500); c.position.set(x, y, z); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.updateMatrixWorld(); return c; };

describe('what is planted round the player', () => {
  it('hands over every tuft of the share that is in the picture, wherever he stands and looks, and far from all of them', () => {
    const spots = tile(), crop = createCrop(new THREE.BufferGeometry(), new THREE.Material(), spots, TILE, 0, 30.5), view = new View(), at = new THREE.Vector3(); let drawn = 0, looks = 0;
    for (const [x, z] of [[0, 0], [17.3, -40.1], [1234.5, 987.6], [-2519, 3464]] as const) for (let yaw = 0; yaw < 6.2; yaw += 0.37) for (const pitch of [-0.9, -0.32, -0.16, 0.3]) for (const count of [N, 900]) {
      const c = eye(x, 53, z, yaw, pitch), seen = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); crop.show(count, view.look(x, z, c));
      const list = crop.mesh.instanceMatrix.array, has = new Set<number>(); for (let i = 0; i < crop.mesh.count; i++) has.add(Math.round(list[i * 16 + 13]! * N - 0.5));
      for (let i = 0; i < count; i++) {
        const a = spots[i * 16 + 12]!, b = spots[i * 16 + 14]!, wx = a + Math.floor((x - a) / TILE + 0.5) * TILE, wz = b + Math.floor((z - b) / TILE + 0.5) * TILE;
        if (Math.hypot(wx - x, wz - z) < 30.5 && seen.containsPoint(at.set(wx, 50, wz))) expect(has.has(i)).toBe(true);
      }
      if (pitch < -0.1 && pitch > -0.5) { drawn += crop.mesh.count / count; looks++; }
    }
    expect(drawn / looks).toBeLessThan(0.55);
  });
  it('draws the whole list for somebody whose camera is not known, and nothing of a kind that does not grow', () => {
    const crop = createCrop(new THREE.BufferGeometry(), new THREE.Material(), tile(), TILE), view = new View();
    crop.show(N, view.look(5, 5, null)); expect(crop.mesh.count).toBe(N);
    crop.show(0, view); expect(crop.mesh.visible).toBe(false);
  });
  it('does not write the list anew while one looks a little to and fro', () => {
    const crop = createCrop(new THREE.BufferGeometry(), new THREE.Material(), tile(), TILE), view = new View();
    crop.show(N, view.look(0, 0, eye(0, 3, 0, 0, -0.2))); const v = crop.mesh.instanceMatrix.version;
    for (let i = 0; i < 30; i++) crop.show(N, view.look(Math.sin(i) * 0.4, 0, eye(0, 3, 0, Math.sin(i) * 0.08, -0.2)));
    expect(crop.mesh.instanceMatrix.version).toBe(v);
  });
});

describe('paving', () => {
  const picture = (n: number, fill: (x: number, z: number) => readonly [number, number, number, number]): THREE.DataTexture => { const d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d.set(fill(i, j), (j * n + i) * 4); return new THREE.DataTexture(d, n, n); };
  it('is left out only where all of it is worn through and no wall is near', () => {
    // 160 m of land from -80: paved between x -30 and 30; one wall at x 0, z 40.
    landUniforms.uNear.value = picture(128, (i) => [0, Math.abs((i + 0.5) * 1.25 - 80) < 30 ? 255 : 0, 0, 0]); landUniforms.uNearAt.value.set(-80, -80, 160, 1 / 160);
    feetUniforms.uFeet.value = picture(320, (i, j) => [Math.min(255, Math.hypot((i + 0.5) * 0.5 - 80, (j + 0.5) * 0.5 - 120) * 50), 0, 0, 255]); feetUniforms.uFeetAt.value.set(-80, -80, 1 / 160, 0);
    const bare = createBarren();
    expect(bare(0, 0, 2.5)).toBe(true); expect(bare(-15, -20, 2.5)).toBe(true);
    expect(bare(27, 0, 2.5)).toBe(false); expect(bare(50, 0, 2.5)).toBe(false); expect(bare(1, 38, 2.5)).toBe(false); expect(bare(79, 0, 2.5)).toBe(false);
    // Grass has come back: the next picture counts.
    landUniforms.uNear.value = picture(128, () => [0, 0, 0, 0]); landUniforms.uNear.value.needsUpdate = true; expect(bare(0, 0, 2.5)).toBe(false);
    landUniforms.uNear.value = null; feetUniforms.uFeet.value = null; expect(bare(0, 0, 2.5)).toBe(false);
  });
});
