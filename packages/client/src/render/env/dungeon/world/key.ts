import * as THREE from 'three';
import { upsideDown } from '../../quickBatch.ts';
import type { V3 } from './field.ts';

/**
 * The one great light of a place: daylight through a hole, the moon, the glow of a furnace mouth. It is the only one with edges. What it falls on is
 * found out once, by looking at everything that stands still from where the light comes, and kept as a picture of depths; after that it costs one look
 * into that picture for each point. Every pier, rib and saint throws a real shadow, and so does the rim of the hole.
 */
export interface Key { /** The way it goes. */ dir: V3; hue: readonly [number, number, number]; /** Middle of what it can reach, and how far to each side, metres. */ mid: V3; half: number }
const NOWHERE = ((): THREE.DepthTexture => { const t = new THREE.DepthTexture(1, 1); t.compareFunction = THREE.LessEqualCompare; return t; })();
export const keyUniforms = {
  uKeyMap: { value: NOWHERE as THREE.DepthTexture }, uKeyAt: { value: new THREE.Matrix4() }, uKeyHue: { value: new THREE.Vector3() },
  /** Towards the light. w: 1 when there is one. */ uKeyDir: { value: new THREE.Vector4(0, 1, 0, 0) },
};
const LONG = 260;
/** For shaders: how much of it there is at a place, 0..1. */
export const KEY_GLSL = /* glsl */`
uniform highp sampler2DShadow uKeyMap;
uniform mat4 uKeyAt;
uniform vec3 uKeyHue;
uniform vec4 uKeyDir;
float keyAt( vec3 p ) {
  vec3 q = ( uKeyAt * vec4( p, 1.0 ) ).xyz;
  if ( uKeyDir.w < 0.5 || q.x < 0.002 || q.y < 0.002 || q.x > 0.998 || q.y > 0.998 || q.z > 1.0 ) return 0.0;
  vec2 e = vec2( 0.75 ) / vec2( textureSize( uKeyMap, 0 ) );
  return ( texture( uKeyMap, q + vec3( e.x, e.y * 0.4, 0.0 ) ) + texture( uKeyMap, q + vec3( - e.x * 0.4, e.y, 0.0 ) ) + texture( uKeyMap, q + vec3( - e.x, - e.y * 0.4, 0.0 ) ) + texture( uKeyMap, q + vec3( e.x * 0.4, - e.y, 0.0 ) ) ) * 0.25;
}
`;
export interface KeyLight { /** To be called with the renderer before the first picture; it works once. */ /** Somebody has come back: the light is this place's again. */ keep(): void; draw(gl: THREE.WebGLRenderer): void; dispose(): void }

export function createKey(k: Key, still: readonly THREE.Mesh[], size: number): KeyLight {
  const cam = new THREE.OrthographicCamera(-k.half, k.half, k.half, -k.half, 1, LONG), dir = new THREE.Vector3(...k.dir).normalize(), dark = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  dark.colorWrite = false;
  // Rock is a skin seen from inside: from the light one looks at its back, and what hangs just under it is still inside the hill.
  dark.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace(/}\s*$/, `gl_FragDepth = gl_FragCoord.z - ( gl_FrontFacing ? 0.0 : ${(3.2 / LONG).toFixed(6)} );\n}`); };
  cam.position.set(...k.mid).addScaledVector(dir, -LONG * 0.6); cam.up.set(0, 0, 1); cam.lookAt(...k.mid); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
  const target = new THREE.WebGLRenderTarget(size, size, { depthTexture: depth, generateMipmaps: false });
  let done = false;
  const bias = 0.35 / LONG;
  const tell = (): void => {
    keyUniforms.uKeyMap.value = depth;
    keyUniforms.uKeyAt.value.makeScale(0.5, 0.5, 0.5).setPosition(0.5, 0.5, 0.5 - bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    keyUniforms.uKeyHue.value.set(...k.hue); keyUniforms.uKeyDir.value.set(-dir.x, -dir.y, -dir.z, 1);
  };
  return {
    keep() { if (done && keyUniforms.uKeyMap.value !== depth) tell(); },
    draw(gl) {
      if (done) return;
      done = true;
      const was = gl.getRenderTarget(), shadows = gl.shadowMap.autoUpdate, reset = gl.info.autoReset, clear = gl.autoClear;
      gl.shadowMap.autoUpdate = false; gl.info.autoReset = false; gl.autoClear = false;
      gl.setRenderTarget(target); gl.clear(true, true, false); upsideDown.on = upsideDown.all = true;
      for (const m of still) { const own = m.material; m.material = dark; try { gl.render(m, cam); } finally { m.material = own; } }
      upsideDown.on = upsideDown.all = false;
      gl.setRenderTarget(was); gl.shadowMap.autoUpdate = shadows; gl.info.autoReset = reset; gl.autoClear = clear;
      tell();
    },
    dispose() { if (keyUniforms.uKeyMap.value === depth) { keyUniforms.uKeyMap.value = NOWHERE; keyUniforms.uKeyDir.value.w = 0; } target.dispose(); depth.dispose(); dark.dispose(); },
  };
}
