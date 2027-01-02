import * as THREE from 'three';
import { contHeight, contRoads } from '@frontier/shared';
import { FOREST_TREES, nearAt } from '@frontier/shared/frontline';
import { lightUniforms } from '../../../env/continent/light.ts';
import { dice } from '../../../env/giants/skin.ts';
import { GAPS_MOST, giantShade, HAZE_GLSL, worldUniforms } from '../../../materials/index.ts';

/**
 * The light under the crowns. Leaves keep the sun off the ground, and where they part it comes down: in the clearings, over the river, and through single holes as shafts as wide as a house, each with its bright spot on the ground. What is in the shade and
 * what is not says the same uniform that darkens the ground under a giant of the first world (materials/toon.ts, `uGiant`), only that here its middle goes with the player; the spots themselves stay where they are all day.
 */
interface Spot { x: number; z: number; y: number; r: number; shaft: boolean }
/** So high over the ground the leaves are that keep the light off, and so far round the player it is reckoned. */
const ROOF_M = 170, ROUND_M = 950, SHAFTS = 110;
/** How far she keeps the sun off: a little less than her crown reaches. */
const lid = (high: number): number => high * 0.36;

function spots(): Spot[] {
  const trees = FOREST_TREES.filter((t) => t.shape !== 'stump'), out: Spot[] = [], open = (x: number, z: number): number => trees.reduce((m, t) => Math.min(m, Math.hypot(x - t.x, z - t.z) - lid(t.high)), 1e9), put = (x: number, z: number, r: number, shaft: boolean): void => { out.push({ x, z, r, shaft, y: contHeight(x, z) }); };
  // Clearings: wherever no crown reaches, the widest first.
  const holes: { x: number; z: number; r: number }[] = []; for (let x = 4500; x <= 7900; x += 40) for (let z = 1300; z <= 5600; z += 40) { const r = open(x, z); if (r > 8 && nearAt(x, z)?.id === 'forest') holes.push({ x, z, r: Math.min(190, r + 30) }); }
  holes.sort((a, b) => b.r - a.r); for (const h of holes) if (!out.some((o) => Math.hypot(o.x - h.x, o.z - h.z) < 0.62 * (o.r + h.r))) put(h.x, h.z, h.r, false);
  // Shafts: beside the roads first, then anywhere between the trunks.
  const free = (x: number, z: number): boolean => nearAt(x, z)?.id === 'forest' && trees.every((t) => Math.hypot(x - t.x, z - t.z) > 0.95 * t.thick) && !out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.shaft ? 74 : o.r + 14)); let n = 0;
  for (const road of contRoads()) for (let i = 8; i < road.points.length - 8; i += 15) { const p = road.points[i]!; if (nearAt(p.x, p.z)?.id !== 'forest') continue; n++; const a = dice(n * 3.1) * 6.283, d = 6 + 26 * dice(n * 5.3), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (free(x, z)) put(x, z, 7.5 + 7.5 * dice(n * 7.7), true); }
  for (let i = 0; i < 900 && out.filter((o) => o.shaft).length < SHAFTS; i++) { const t = trees[i % trees.length]!, a = dice(i * 1.7 + 3) * 6.283, d = 68 + 62 * dice(i * 2.9), x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d; if (free(x, z) && contHeight(x, z) > 1) put(x, z, 8 + 9 * dice(i * 4.1), true); }
  return out;
}

const SQUEEZE = /* glsl */`
// Beyond 300 m depth is squeezed as everywhere in the world (toon.ts).
void squeeze( float d ) { if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }
float hash1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float soft1( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash1( i ), hash1( i + vec2( 1, 0 ) ), f.x ), mix( hash1( i + vec2( 0, 1 ) ), hash1( i + vec2( 1, 1 ) ), f.x ), f.y ); }`;
const quads = (n: number, tall: number): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(), pos: number[] = [], idx: number[] = []; for (let i = 0; i <= tall; i++) { pos.push(-1, i / tall, 0, 1, i / tall, 0); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = n; return g; };
function shafts(list: readonly Spot[]): { mesh: THREE.Mesh; u: { uSlope: { value: THREE.Vector2 }; uMuch: { value: number } } } {
  const g = quads(list.length, 6); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.x, s.y - 1, s.z, s.r])), 4)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(list.map((_, i) => i * 1.37)), 1));
  const u = { uSlope: { value: new THREE.Vector2() }, uMuch: { value: 0 }, uTime: worldUniforms.uTime, uColour: lightUniforms.uSunCol };
  const m = new THREE.ShaderMaterial({ name: 'forest-shafts', uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, vertexShader: /* glsl */`
attribute vec4 aAt; attribute float aSeed; uniform vec2 uSlope; varying vec4 vP; ${SQUEEZE}
void main() {
  float t = position.y; vec3 low = aAt.xyz, high = low + vec3( uSlope.x, 1.0, uSlope.y ) * ${(ROOF_M + 30).toFixed(1)}, dir = normalize( high - low ), c = mix( low, high, t ), way = cameraPosition - c, side = normalize( cross( dir, way ) + vec3( 1e-4 ) ); float off = length( cross( way, dir ) ), far = length( way.xz );
  // Standing in one there is nothing to see but light on the ground; and a mile off they are haze.
  float seen = smoothstep( aAt.w * 0.7, aAt.w * 2.4, off ) * ( 1.0 - smoothstep( 520.0, 900.0, far ) );
  c += side * position.x * aAt.w * mix( 1.15, 0.8, t ); vP = vec4( position.x, t, seen, aSeed ); vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z ); if ( seen < 0.01 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
}`, fragmentShader: /* glsl */`
varying vec4 vP; uniform vec3 uColour; uniform float uMuch, uTime; ${SQUEEZE.slice(SQUEEZE.indexOf('float hash1'))}
void main() {
  float x = vP.x, e = 1.0 - x * x, bands = 0.5 + 0.7 * soft1( vec2( x * 3.0 + vP.w * 9.0 + uTime * 0.02, vP.y * 0.7 + vP.w ) ) * ( 0.6 + 0.8 * soft1( vec2( x * 8.0 - vP.w * 5.0, vP.y * 0.4 - uTime * 0.015 ) ) );
  float a = e * e * bands * smoothstep( 0.0, 0.07, vP.y ) * smoothstep( 1.0, 0.5, vP.y ) * vP.z * uMuch; if ( a < 0.003 ) discard; gl_FragColor = vec4( uColour * a, 1.0 );
#include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'shafts of the forest'; mesh.frustumCulled = false; mesh.renderOrder = 4.2; return { mesh, u };
}
/** Banks of mist over the water and in the hollows: soft pictures that face the lens. */
function mist(list: readonly { x: number; y: number; z: number; wide: number; high: number }[]): { mesh: THREE.Mesh; u: { uMuch: { value: number } } } {
  const g = quads(list.length, 1); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => [b.x, b.y, b.z, b.wide])), 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b, i) => [b.high, i * 3.71])), 2));
  const u = { uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uTime: worldUniforms.uTime, uMuch: { value: 0 }, uSunCol: lightUniforms.uSunCol, uSkyLow: lightUniforms.uSkyLow, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };
  const m = new THREE.ShaderMaterial({ name: 'forest-mist', uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, vertexShader: /* glsl */`
attribute vec4 aAt; attribute vec2 aHow; varying vec4 vP; varying vec3 vWay; ${SQUEEZE}
void main() { vec3 c = aAt.xyz, way = c - cameraPosition, side = normalize( vec3( - way.z, 0.0, way.x ) ); float far = length( way ), seen = smoothstep( aAt.w * 0.35, aAt.w * 1.5, far ) * ( 1.0 - smoothstep( 700.0, 1100.0, far ) ); c += side * position.x * aAt.w + vec3( 0.0, ( position.y - 0.3 ) * aHow.x, 0.0 );
  vP = vec4( position.x, position.y * 2.0 - 1.0, seen, aHow.y ); vWay = c - cameraPosition; vec4 mv = viewMatrix * vec4( c, 1.0 ); gl_Position = projectionMatrix * mv; squeeze( - mv.z ); if ( seen < 0.01 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`, fragmentShader: /* glsl */`
varying vec4 vP; varying vec3 vWay; uniform vec3 uSunCol, uSkyLow, fogColor; uniform float uMuch, uTime; ${HAZE_GLSL} ${SQUEEZE.slice(SQUEEZE.indexOf('float hash1'))}
void main() { vec2 q = vP.xy * vec2( 2.4, 1.2 ) + vec2( vP.w + uTime * 0.008, vP.w ); float d = 1.0 - smoothstep( 0.1, 1.0, length( vP.xy ) ), n = soft1( q ) * 0.55 + soft1( q * 2.2 + 3.1 ) * 0.3 + soft1( q * 4.6 + 7.7 ) * 0.15, a = d * smoothstep( 0.2, 0.75, n + d * 0.25 ) * vP.z * uMuch; if ( a < 0.004 ) discard;
  gl_FragColor = vec4( mix( uSunCol * 0.30 + uSkyLow * 0.62, hazeColour( fogColor, vWay ), hazeOf( vWay, cameraPosition.y ) * 0.7 ), a );
#include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'mist of the forest'; mesh.frustumCulled = false; mesh.renderOrder = 4.1; return { mesh, u };
}

export interface ForestLight { readonly object: THREE.Group; update(x: number, z: number, here: boolean, dt: number): void; dispose(): void }
export function createForestLight(): ForestLight {
  const object = new THREE.Group(), all = spots(), beams = all.filter((s) => s.shaft), clear = all.filter((s) => !s.shaft), rays = shafts(beams); object.name = 'light of the forest';
  const low = clear.filter((s) => s.y < 90).slice(0, 26), banks = mist(low.map((s, i) => ({ x: s.x + 30 * (dice(i) - 0.5), y: s.y + 7, z: s.z + 30 * (dice(i * 3) - 0.5), wide: 46 + 0.35 * s.r, high: 24 + 14 * dice(i * 5) }))); object.add(rays.mesh, banks.mesh);
  let much = 0, eyeX = Infinity, eyeZ = Infinity, ground = 0, chosen: Spot[] = []; const { uGiant, uGiantSun, uGaps } = giantShade, near = (l: readonly Spot[], x: number, z: number, n: number): Spot[] => l.map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) - s.r })).sort((a, b) => a.d - b.d).slice(0, n).map((q) => q.s);
  return {
    object,
    update(x, z, here, dt) {
      much = Math.min(1, Math.max(0, much + (here ? dt : -dt) / 2.5)); object.visible = much > 0.01; uGiant.value.w = object.visible ? 1 : 0; if (!object.visible) return;
      if (Math.hypot(x - eyeX, z - eyeZ) > 8) { eyeX = x; eyeZ = z; chosen = [...near(beams, x, z, 5), ...near(clear, x, z, GAPS_MOST - 5)]; }
      ground += (contHeight(x, z) - ground) * (Math.abs(contHeight(x, z) - ground) > 60 ? 1 : Math.min(1, dt)); const sun = lightUniforms.uSunDir.value, s = Math.max(0.62, sun.y), sx = sun.x / s, sz = sun.z / s, roof = ground + ROOF_M, day = 1 - lightUniforms.uNight.value;
      uGiant.value.set(eyeX, eyeZ, ROUND_M * (0.3 + 0.7 * much), 1); uGiantSun.value.set(sx, sz, roof, ground - 30);
      for (let i = 0; i < GAPS_MOST; i++) { const g = chosen[i]; if (g) uGaps.value[i]!.set(g.x - eyeX + sx * (roof - g.y), g.z - eyeZ + sz * (roof - g.y), g.r); else uGaps.value[i]!.set(0, 0, 0.001); }
      rays.u.uSlope.value.set(sx, sz); rays.u.uMuch.value = 0.085 * much * day * Math.min(1, Math.max(0, (sun.y - 0.1) * 5)); banks.u.uMuch.value = 0.30 * much * (0.35 + 0.65 * day);
    },
    dispose() { uGiant.value.w = 0; object.removeFromParent(); object.traverse((m) => { if (m instanceof THREE.Mesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); },
  };
}
