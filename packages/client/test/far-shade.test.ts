import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createFarShade, pieceFor } from '../src/render/farShade.ts';
import { createGrant } from '../src/render/rich.ts';
import { hourAt, newHour } from '../src/render/env/continent/day.ts';
import { setLight } from '../src/render/materials/look.ts';
import { FAR_END_M, FAR_GLSL, farField, FAR_LAYER, MID_END_M, midField, throwsFar, throwsRich, withFar } from '../src/render/materials/sunShade.ts';

/** What the renderer does with a lamp that casts a shadow, as far as this is about it. */
interface Lamp extends THREE.Object3D { shadow: { needsUpdate: boolean; now: number[]; map: THREE.WebGLRenderTarget; cameras: THREE.OrthographicCamera[]; frustums: THREE.Frustum[]; viewports: THREE.Vector4[] } }
const setup = () => {
  const shade = createFarShade(256), sun = new THREE.DirectionalLight(), lamps = shade.object.children as Lamp[], dir = new THREE.Vector3(-0.6, 0.7, 0.4).normalize();
  sun.shadow.intensity = 0.8;
  const stand = (x: number, y: number, z: number): void => { sun.target.position.set(x, y, z); sun.position.copy(sun.target.position).addScaledVector(dir, 100); };
  /** One picture: how many pieces were drawn in it. */
  const picture = (dt = 1 / 60, on = true): number => { shade.update(sun, on, dt); let n = 0; for (const l of lamps) if (l.shadow.needsUpdate) { n += l.shadow.now.length; l.shadow.needsUpdate = false; } return n; };
  /** Until all of it is there. */
  const arrive = (): number => { let n = 0; for (let i = 0; i < 8; i++) n += picture(); return n; };
  stand(0, 0, 0);
  return { shade, sun, lamps, dir, stand, picture, arrive };
};
const into = (m: THREE.Matrix4, x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).applyMatrix4(m);

describe('shadows into the distance', () => {
  it('never take more than one piece in a picture, on arrival neither, and are seen when all of them are there', () => {
    const s = setup();
    for (let i = 0; i < 7; i++) { expect(s.picture()).toBe(1); expect(farField.of.value.y).toBe(0); }
    expect(s.picture()).toBe(1); expect(farField.of.value.y).toBeGreaterThan(0); expect(farField.of.value.y).toBeLessThan(0.1); expect(midField.of.value.y).toBe(farField.of.value.y);
    for (let i = 0; i < 30; i++) expect(s.picture()).toBeLessThan(2); expect(farField.of.value.y).toBeCloseTo(0.8);
    let most = 0, all = 0;
    // Half a minute on a horse, eleven metres a second.
    for (let i = 0; i < 1800; i++) { s.stand(i * 11 / 60, 0, 0); const n = s.picture(); most = Math.max(most, n); all += n; }
    expect(most).toBe(1);
    expect(all).toBeGreaterThan(80);
    // Standing still costs next to nothing.
    s.picture(); let rest = 0; for (let i = 0; i < 1800; i++) rest += s.picture();
    expect(rest).toBeLessThan(90);
  });
  it('hold the player in their middle and reach as far as they fade, whichever half holds', () => {
    const s = setup(); s.arrive();
    for (let i = 0; i < 2400; i++) {
      const x = i * 0.2, z = Math.sin(i / 50) * 30; s.stand(x, 5, z); s.picture();
      for (const [f, end] of [[midField, MID_END_M], [farField, FAR_END_M]] as const) {
        const half = f.of.value.x < 0.5 ? 0 : 1, m = f.at.value[half]!;
        // The camera hangs up to ten metres off the player: from there it is counted how far something is.
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const q = into(m, x + a * end * 0.97, 5, z + b * end * 0.97); expect(Math.max(Math.abs(q.x - 0.5), Math.abs(q.y - 0.5))).toBeLessThan(0.495); expect(q.z).toBeGreaterThan(0); expect(q.z).toBeLessThan(1); }
      }
    }
  });
  it('do not crawl: as long as the sun stands, a point on the ground keeps its place between the points of the map', () => {
    const s = setup(); s.arrive();
    const place = (): THREE.Vector2 => { const m = farField.at.value[farField.of.value.x < 0.5 ? 0 : 1]!, q = into(m, 3, 0, 4); return new THREE.Vector2((q.x * 512) % 1, (q.y * 512) % 1); };
    const first = place();
    for (let k = 1; k < 5; k++) { for (let i = 0; i < 90; i++) { s.stand(k * 23, 0, k * 9); s.picture(); } const now = place(); for (const d of [now.x - first.x, now.y - first.y]) expect(Math.min(Math.abs(d), 1 - Math.abs(d))).toBeLessThan(0.01); }
  });
  it('draws each piece where the whole expects it', () => {
    const s = setup(); s.arrive();
    for (const [l, f] of [[s.lamps[0]!, midField], [s.lamps[1]!, farField]] as const) l.shadow.cameras.forEach((c, i) => {
      const half = f.of.value.x < 0.5 ? 0 : 1, p = new THREE.Vector3(20 * (i + 1), 2, -13 * i), whole = p.clone().applyMatrix4(f.at.value[half]!), own = p.clone().applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix), v = l.shadow.viewports[i]!;
      // Its place on the map by way of the piece, and by way of the matrix the shaders have.
      expect((v.x + (own.x * 0.5 + 0.5) * v.z) * 2 - half).toBeCloseTo(whole.x, 4); expect(v.y + (own.y * 0.5 + 0.5) * v.w).toBeCloseTo(whole.y, 4); expect(own.z * 0.5 + 0.5).toBeCloseTo(whole.z, 4);
      expect(l.shadow.frustums[i]!.containsPoint(p)).toBe(Math.abs(own.x) <= 1 && Math.abs(own.y) <= 1 && Math.abs(own.z) <= 1);
    });
  });
  it('is off at once, and back as soon as it is drawn', () => {
    const s = setup(), wait = (): void => { s.arrive(); for (let i = 0; i < 25; i++) s.picture(); }; wait(); expect(farField.of.value.y).toBeCloseTo(0.8);
    expect(s.picture(1 / 60, false)).toBe(0); expect(farField.of.value.y).toBe(0); expect(s.lamps.every((l) => !l.visible)).toBe(true);
    expect(s.picture()).toBe(1); expect(farField.of.value.y).toBe(0); s.shade.forget(); wait(); expect(farField.of.value.y).toBeCloseTo(0.8);
    // Somebody has been put down elsewhere: nobody sees the shadows of the place he has left.
    s.stand(900, 0, 0); s.picture(); expect(farField.of.value.y).toBe(0); wait(); expect(farField.of.value.y).toBeCloseTo(0.8);
    s.shade.dispose(); expect(farField.map.value).toBeNull();
  });
  it('do not come and go for ever on a card that has just room enough without them', () => {
    const grant = createGrant(); expect(grant(false, true)).toBe(false); expect(grant(true, true)).toBe(true); expect(grant(false, true)).toBe(false);
    for (let i = 0; i < 9; i++) expect(grant(true, true)).toBe(false);
    // Asked for once more it gets its chance.
    expect(grant(true, false)).toBe(false); expect(grant(true, true)).toBe(true); expect(grant(true, false)).toBe(false); expect(grant(true, true)).toBe(true);
  });
  it('take no more of the card than it has, and only from what stands still', () => {
    expect(pieceFor(1966, 16384)).toBe(2048); expect(pieceFor(1080, 16384)).toBe(1536); expect(pieceFor(1966, 4096)).toBe(1024);
    const still = throwsFar(new THREE.Mesh()), eye = new THREE.PerspectiveCamera(); expect(still.layers.test(eye.layers)).toBe(true);
    const far = new THREE.Layers(); far.set(FAR_LAYER); expect(still.layers.test(far)).toBe(true); expect(new THREE.Mesh().layers.test(far)).toBe(false);
    // The land throws one only while there are far shadows at all: without, it costs what it always did.
    const land = throwsRich(new THREE.Mesh()), s = setup(); land.castShadow = true; s.picture(1 / 60, false); expect(land.castShadow).toBe(false); s.picture(); expect(land.castShadow).toBe(true); s.picture(1 / 60, false); expect(land.castShadow).toBe(false); expect(land.layers.test(far)).toBe(true);
  });
  it('finds its place in the shader three.js brings', () => {
    expect(withFar(THREE.ShaderChunk.lights_fragment_begin)).toContain('nearShade( directionalShadowMap[ i ]');
    expect(FAR_GLSL.match(/textureLod/g)!.length).toBe(10);
  });
  it('the sun stands low enough for shadows by day, and changes places with the moon while there is no light', () => {
    const h = newHour(), noon = (): number => (THREE.MathUtils.radToDeg(Math.asin(hourAt(0.5, h).light.y))); let was = new THREE.Vector3(), jumps = 0;
    // Without rich light it goes the way it always went.
    expect(noon()).toBeGreaterThan(58); setLight('painterly'); expect(noon()).toBeLessThan(50);
    for (let i = 0; i <= 4800; i++) { hourAt(i / 4800, h); const up = Math.asin(h.light.y); expect(up).toBeGreaterThan(0.33); if (h.sun.y >= -0.03) expect(up).toBeLessThan(0.88); if (i > 0 && was.angleTo(h.light) > 0.05) { jumps++; expect(h.whole).toBeLessThan(0.02); } was = h.light.clone(); }
    expect(jumps).toBe(2); setLight(null);
  });
});
