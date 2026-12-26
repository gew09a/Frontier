import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createCrop, spotted, View } from '../src/render/env/crop.ts';

/** A tile full of tufts, and an eye somewhere over it that looks about. */
const N = 4000, TILE = 62;
function tile(): Float32Array {
  const out = new Float32Array(N * 4); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) out.set([(r() - 0.5) * TILE, (r() - 0.5) * TILE, r() * 6.283, 0.4 + r() * 1.6], i * 4);
  return out;
}
const eye = (x: number, y: number, z: number, yaw: number, pitch: number): THREE.PerspectiveCamera => { const c = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 500); c.position.set(x, y, z); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.updateMatrixWorld(); return c; };

const drawnOf = (c: ReturnType<typeof createCrop>): number => c.mesh.geometry.instanceCount;
/** What the shader makes of the four numbers, worked out here from its own text. */
const inShader = (() => {
  const src = spotted('void main() {}'), body = src.slice(src.indexOf('float spotS'), src.indexOf(');', src.indexOf('mat4 instanceMatrix')) + 1).replace('float spotS', 'const spotS').replace(/mat4 instanceMatrix = mat4\(/, 'return [').replace(/\)$/, ']').replace(/\b(fract|floor|cos|sin)\(/g, 'f.$1(');
  return new Function('aSpot', 'f', body) as (s: { x: number; y: number; z: number; w: number }, f: object) => number[];
})(), F = { fract: (v: number) => v - Math.floor(v), floor: Math.floor, cos: Math.cos, sin: Math.sin };

describe('what is planted round the player', () => {
  it('says with four numbers what a matrix says with sixteen', () => {
    const spots = tile().subarray(0, 400), crop = createCrop(new THREE.BufferGeometry(), new THREE.Material(), spots, TILE), l = crop.places.array; crop.show(100, new View().look(0, 0, null)); expect(drawnOf(crop)).toBe(100);
    for (let i = 0; i < 100; i++) {
      const k = Math.round(l[i * 4 + 2]! * 100 - 0.5), [x, z, turn, size] = spots.subarray(k * 4, k * 4 + 4) as unknown as [number, number, number, number], want = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(size, size, size)).toArray(), got = inShader({ x: l[i * 4]!, y: l[i * 4 + 1]!, z: l[i * 4 + 2]!, w: l[i * 4 + 3]! }, F);
      expect(got.length).toBe(16); got.forEach((v, j) => { if (j !== 13) expect(v, `tuft ${k}, number ${j}`).toBeCloseTo(want[j]!, 1); }); expect(Math.hypot(got[0]!, got[2]!)).toBeCloseTo(size, 2);
    }
  });
  it('hands over every tuft of the share that is in the picture, wherever he stands and looks, and far from all of them', () => {
    const spots = tile(), crop = createCrop(new THREE.BufferGeometry(), new THREE.Material(), spots, TILE, 0, 30.5), view = new View(), at = new THREE.Vector3(); let drawn = 0, looks = 0;
    for (const [x, z] of [[0, 0], [17.3, -40.1], [1234.5, 987.6], [-2519, 3464]] as const) for (let yaw = 0; yaw < 6.2; yaw += 0.37) for (const pitch of [-0.9, -0.32, -0.16, 0.3]) for (const count of [N, 900]) {
      const c = eye(x, 53, z, yaw, pitch), seen = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); crop.show(count, view.look(x, z, c));
      const list = crop.places.array, has = new Set<number>(); for (let i = 0; i < drawnOf(crop); i++) has.add(Math.round(list[i * 4 + 2]! * N - 0.5));
      for (let i = 0; i < count; i++) {
        const a = spots[i * 4]!, b = spots[i * 4 + 1]!, wx = a + Math.floor((x - a) / TILE + 0.5) * TILE, wz = b + Math.floor((z - b) / TILE + 0.5) * TILE;
        if (Math.hypot(wx - x, wz - z) < 30.5 && seen.containsPoint(at.set(wx, 50, wz))) expect(has.has(i)).toBe(true);
      }
      if (pitch < -0.1 && pitch > -0.5) { drawn += drawnOf(crop) / count; looks++; }
    }
    expect(drawn / looks).toBeLessThan(0.55);
  });
  it('draws the whole list for somebody whose camera is not known, and nothing of a kind that does not grow', () => {
    const crop = createCrop(new THREE.BufferGeometry(), new THREE.Material(), tile(), TILE), view = new View();
    crop.show(N, view.look(5, 5, null)); expect(drawnOf(crop)).toBe(N);
    crop.show(0, view); expect(crop.mesh.visible).toBe(false);
  });
  it('does not write the list anew while one looks a little to and fro', () => {
    const crop = createCrop(new THREE.BufferGeometry(), new THREE.Material(), tile(), TILE), view = new View();
    crop.show(N, view.look(0, 0, eye(0, 3, 0, 0, -0.2))); const v = crop.places.version;
    for (let i = 0; i < 30; i++) crop.show(N, view.look(Math.sin(i) * 0.4, 0, eye(0, 3, 0, Math.sin(i) * 0.08, -0.2)));
    expect(crop.places.version).toBe(v);
  });
});
