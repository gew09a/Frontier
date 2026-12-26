import * as THREE from 'three';
import { createFarShade } from '../render/farShade.ts';
import { toonWorldMaterial, viewFocus } from '../render/materials/index.ts';
import { finish } from '../steps.ts';
import { worldBatchSteps } from '../render/env/frontier/batch.ts';
import { lookFrom } from '../render/env/sight.ts';
import { farField, midField, throwsFar } from '../render/materials/sunShade.ts';
import { shadowField } from '../render/env/lights.ts';

/**
 * ?mode=shade: do shadows reach as far as they should? A bare plain with posts two metres thick and twelve high, at so many metres from the player;
 * the picture is taken from above, and `__preview` says for every post how light the ground is in its shadow and beside it, with rich light and
 * without. No country, no models: it is there in a second.
 */
const AT = [15, 35, 60, 90, 120, 160, 200, 240, 280, 330] as const, THICK = 2, HIGH = 12;

export function shadeScene(renderer: THREE.WebGLRenderer, piece = 1024): void {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#ffffff', 3), hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1), dir = new THREE.Vector3(-0.7, 0.62, 0.35).normalize();
  sun.castShadow = true; sun.shadow.intensity = 1; sun.shadow.normalBias = 0.04; shadowField(sun, 52, 4096, 130, 110); sun.position.copy(dir).multiplyScalar(130); scene.add(sun, sun.target, hemi);
  const dressed = (g: THREE.BufferGeometry): THREE.BufferGeometry => { const n = g.getAttribute('position').count; for (const [name, size, fill] of [['aFx', 3, 0], ['aTex', 3, 0], ['aTexN', 4, 0], ['aEdge', 4, 0], ['color', 3, 0.5]] as const) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * size).fill(fill), size)); return g; };
  const ground = new THREE.Mesh(dressed(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2)), toonWorldMaterial()); ground.receiveShadow = true; scene.add(ground);
  const post = dressed(new THREE.BoxGeometry(THICK, HIGH, THICK).translate(0, HIGH / 2, 0)), places = AT.map((d, i) => { const a = i * 2.4; return { d, x: Math.sin(a) * d, z: Math.cos(a) * d }; });
  for (const p of places) { const m = new THREE.Mesh(post, toonWorldMaterial()); m.position.set(p.x, 0, p.z); m.castShadow = m.receiveShadow = true; throwsFar(m); scene.add(m); }
  // The same with a real tower beside every post, out of the batch the lands are made of.
  const batch = finish(worldBatchSteps(AT.length, ['round_tower'])); for (const p of places) batch.add('round_tower', 0, p.x + 14, 0, p.z - 14, 0, 1, 1, 1, 70, 900); batch.refresh(); scene.add(batch.mesh);
  lookFrom({ x: 0, y: 4, z: 0 }, 1); viewFocus.on = true; viewFocus.x = viewFocus.z = 0;
  const shade = createFarShade(piece), size = 9, target = new THREE.WebGLRenderTarget(size, size), px = new Uint8Array(size * size * 4), eye = new THREE.OrthographicCamera(-0.4, 0.4, 0.4, -0.4, 1, 260);
  scene.add(shade.object);
  /** How light the ground is there, 0..255, seen from straight above; the camera is moved, not the player. Above what stands there it does not look. */
  const lightAt = (x: number, z: number): number => { eye.position.set(x, 200, z); eye.up.set(0, 0, -1); eye.lookAt(x, 0, z); eye.updateMatrixWorld(); renderer.setRenderTarget(target); renderer.render(scene, eye); renderer.readRenderTargetPixels(target, 0, 0, size, size, px); renderer.setRenderTarget(null); let s = 0; for (let i = 0; i < size * size; i++) s += px[i * 4 + 1]!; return Math.round(s / (size * size)); };
  const measure = (on: boolean): Record<string, [shadow: number, beside: number, ofTower: number]> => {
    shade.update(sun, on, 1); renderer.render(scene, eye);
    const back = 6 * (dir.x / dir.y), side = 6 * (dir.z / dir.y);
    return Object.fromEntries(places.map((p) => [p.d, [lightAt(p.x - back, p.z - side), lightAt(p.x + 9, p.z + 9), lightAt(p.x + 14 - back, p.z - 14 - side)]]));
  };
  const on = measure(true), off = measure(false), again = measure(true);
  /** How much of a map is not empty: by drawing it as a picture. */
  const filled = (f: typeof farField): number => {
    const m = new THREE.ShaderMaterial({ uniforms: { t: f.map }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'uniform highp sampler2DShadow t; varying vec2 v; void main() { gl_FragColor = vec4( 1.0 - textureLod( t, vec3( v, 0.9999 ), 0.0 ) ); }', depthTest: false }), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), stage = new THREE.Scene(), to = new THREE.WebGLRenderTarget(256, 128), out = new Uint8Array(256 * 128 * 4);
    sheet.frustumCulled = false; stage.add(sheet); renderer.setRenderTarget(to); renderer.render(stage, new THREE.Camera()); renderer.readRenderTargetPixels(to, 0, 0, 256, 128, out); renderer.setRenderTarget(null); let n = 0; for (let i = 0; i < 256 * 128; i++) if (out[i * 4]! > 100) n++; return n;
  };
  eye.left = -170; eye.right = 170; eye.top = 96; eye.bottom = -96; eye.updateProjectionMatrix(); eye.position.set(0, 200, 0); eye.lookAt(0, 0, 0); eye.updateMatrixWorld(); renderer.render(scene, eye);
  Object.assign(window, { __extra: { on, off, again, mid: filled(midField), far: filled(farField), pieces: shade.drawn } });
}
