import * as THREE from 'three';
import { lampUniforms, LAMPS } from './env/dungeon/material.ts';
import { soilUniforms } from './materials/contact.ts';
import { light, richUniforms } from './materials/lightSet.ts';
import { farUniforms } from './materials/sunShade.ts';

/**
 * The air between the eye and things: mist that lies in the hollows and over the water, thinner the higher one looks, and the light of the sun in it
 * where leaves and walls cut it into shafts; under a vault the light of torches. Drawn at half the size: eighteen steps along every line of sight, each asks
 * the maps of shadows that are there anyway, and a small blur that stops at edges.
 */
const STEPS = 18, MOST_M = 190;
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const FRAG = /* glsl */`
varying vec2 vUv;
uniform highp sampler2D tDepth;
uniform highp mat4 uInverse, uWorld, uNearAt, uFarAt[ 2 ];
uniform highp sampler2DShadow uNearMap, uFarMap;
uniform highp vec4 uFarOf, uMist, uSunTo;
uniform vec3 uShaft, uHue;
uniform float uTime;
uniform vec4 uLampAt[ ${LAMPS} ], uLampHue[ ${LAMPS} ];
float hash2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float soft2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash2( i ), hash2( i + vec2( 1, 0 ) ), f.x ), mix( hash2( i + vec2( 0, 1 ) ), hash2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float sunAt( vec3 p ) {
  vec3 q = ( uNearAt * vec4( p, 1.0 ) ).xyz; vec2 e = abs( q.xy - 0.5 );
  if ( max( e.x, e.y ) < 0.49 && q.z < 1.0 ) return textureLod( uNearMap, vec3( q.xy, q.z - 0.0003 ), 0.0 );
  if ( uFarOf.y > 0.0 ) { int side = uFarOf.x > 0.5 ? 1 : 0; q = ( uFarAt[ side ] * vec4( p, 1.0 ) ).xyz; e = abs( q.xy - 0.5 ); if ( max( e.x, e.y ) < 0.49 && q.z < 1.0 ) return textureLod( uFarMap, vec3( ( q.x + float( side ) ) * 0.5, q.y, q.z - 0.0005 ), 0.0 ); }
  return 1.0;
}
void main() {
  vec4 v = uInverse * vec4( vec3( vUv, texture2D( tDepth, vUv ).r ) * 2.0 - 1.0, 1.0 );
  vec3 way = v.xyz / v.w; float len = length( way ); way = ( uWorld * vec4( way / len, 0.0 ) ).xyz; len = min( len, ${MOST_M.toFixed(1)} );
  vec3 from = uWorld[ 3 ].xyz, sum = vec3( 0.0 );
  float through = 1.0, dice = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), before = 0.0;
  // Sunlight in the air is seen looking towards the sun, and only where something cuts it: air that is lit all the way is only bright.
  float ahead = max( dot( way, uSunTo.xyz ), 0.0 ), facing = 0.10 * ahead + 0.9 * pow( ahead, 5.0 ) + 1.3 * pow( ahead, 18.0 ), sun_ = 0.0, all_ = 0.0; bool sunny = dot( uShaft, vec3( 1.0 ) ) * facing > 0.004;
  for ( int i = 0; i < ${STEPS}; i ++ ) {
    float t = len * pow( ( float( i ) + 1.0 ) / ${STEPS.toFixed(1)}, 1.6 ), dt = t - before; vec3 p = from + way * ( before + dt * dice ); float mid = before + dt * 0.5; before = t;
    // Round whoever stands in it there is none: it lies further off, in the hollows.
    float lies = uMist.x * exp( - max( p.y - uMist.z, 0.0 ) * uMist.y ) * smoothstep( uMist.w * 0.4, uMist.w, mid );
    if ( lies > 0.0002 ) lies *= 0.15 + 1.5 * smoothstep( 0.30, 0.85, soft2( p.xz * 0.030 + uTime * vec2( 0.012, 0.007 ) ) * 0.65 + soft2( p.xz * 0.11 - uTime * 0.02 ) * 0.35 );
    float gone = through * ( 1.0 - exp( - lies * dt ) ), k = min( mid, 90.0 ) / 90.0;
    float lit = sunny || gone > 0.004 ? sunAt( p ) : 1.0;
    sum += gone * uHue * ( 0.80 + 0.30 * lit ); through -= gone; sun_ += lit * dt; all_ += dt;
  }
  float share = sun_ / max( all_, 0.01 );
  // Never more than a third of white: whoever looks towards the sun still has to see what comes from there.
  if ( sunny ) { vec3 ray = uShaft * facing * ( 1.0 - exp( - sun_ * 0.035 ) ) * ( 1.0 - 0.9 * smoothstep( 0.50, 1.0, share ) ); sum += ray * min( 1.0, 0.30 / max( max( ray.r, max( ray.g, ray.b ) ), 0.001 ) ); }
  // Round a flame the air shines: as much as there is of it along the line of sight. Daylight through a window is no flame.
  for ( int i = 0; i < ${LAMPS}; i ++ ) if ( uLampHue[ i ].r > uLampHue[ i ].b * 1.4 ) {
    vec3 to = uLampAt[ i ].xyz - from; float b = dot( to, way ), c = sqrt( max( dot( to, to ) - b * b, 0.0 ) + 0.35 );
    sum += uLampHue[ i ].rgb * 0.030 * ( atan( ( len - b ) / c ) + atan( b / c ) ) / c * smoothstep( uLampAt[ i ].w * 0.8, 0.0, c );
  }
  gl_FragColor = vec4( sum, through );
}`;
const BLUR = /* glsl */`
varying vec2 vUv;
uniform sampler2D tAir, tShade;
uniform vec2 uTexel;
void main() {
  float d = texture2D( tShade, vUv ).g, w = 0.0; vec4 sum = vec4( 0.0 );
  for ( int y = -1; y <= 2; y ++ ) for ( int x = -1; x <= 2; x ++ ) { vec2 at = vUv + ( vec2( float( x ), float( y ) ) - 0.5 ) * uTexel * 1.5; float k = exp( - abs( texture2D( tShade, at ).g - d ) * 60.0 / ( 0.04 + d ) ) + 0.001; sum += texture2D( tAir, at ) * k; w += k; }
  gl_FragColor = sum / w;
}`;

export interface AirPass { readonly texture: THREE.Texture; setSize(w: number, h: number): void; draw(paint: (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) => void, camera: THREE.Camera): void; dispose(): void }

/** What the pass has to know of the land one is in; told once a picture. */
export const airNow = { sun: null as THREE.DirectionalLight | null, open: false, hue: new THREE.Color(), x: 0, y: 0, z: 0, level: NaN, time: 0, /** How much of the mist there is at this hour, 0..1, and by how much it is mist at all: a wood keeps it. */ early: 0, /** 0 by day, 1 at night. */ dark: 0 };

/** How low the ground lies round here: the mist fills the hollows up to a little over it. */
function lowGround(): number {
  const h = soilUniforms.uSoilH.value as THREE.DataTexture | null, s = soilUniforms.uSoil.value, at = soilUniforms.uSoilAt.value, data = h?.image?.data as Float32Array | undefined;
  if (!h || s.z === 0 || !(data instanceof Float32Array)) return airNow.y - 1;
  const { width, height } = h.image as { width: number; height: number }, all: number[] = [], size = data.length / (width * height);
  for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = 12 + i * 1.9, x = Math.round((airNow.x + Math.sin(a) * r - at.x) / s.x), z = Math.round((airNow.z + Math.cos(a) * r - at.y) / s.x); if (x >= 0 && z >= 0 && x < width && z < height) all.push(data[(z * width + x) * size]!); }
  return all.length ? all.sort((a, b) => a - b)[all.length >> 2]! : airNow.y - 1;
}

export function createAirPass(depth: THREE.DepthTexture, shade: THREE.Texture): AirPass {
  const make = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), raw = make(), out = make();
  const u = { tDepth: { value: depth }, uInverse: { value: new THREE.Matrix4() }, uWorld: { value: new THREE.Matrix4() }, uNearAt: { value: new THREE.Matrix4() }, uNearMap: { value: null as THREE.Texture | null }, uMist: { value: new THREE.Vector4() }, uShaft: { value: new THREE.Color() }, uHue: { value: new THREE.Color() }, uTime: { value: 0 }, uSunTo: richUniforms.uSunTo, uLampAt: { value: lampUniforms.uLampAt.value }, uLampHue: { value: lampUniforms.uLampHue.value }, ...farUniforms };
  const m = new THREE.ShaderMaterial({ name: 'air', vertexShader: VERT, fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }), b = new THREE.ShaderMaterial({ name: 'air-blur', vertexShader: VERT, fragmentShader: BLUR, uniforms: { tAir: { value: raw.texture }, tShade: { value: shade }, uTexel: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false });
  // Under the open sky the fires of the land take the places of the torches in a hall.
  const outAt = lampUniforms.uLampAt.value.map(() => new THREE.Vector4(0, -100, 0, 1)), outHue = outAt.map(() => new THREE.Vector4());
  return {
    texture: out.texture,
    setSize(w, h) { raw.setSize(w, h); out.setSize(w, h); b.uniforms.uTexel!.value.set(1 / w, 1 / h); },
    draw(paint, camera) {
      const s = light.set, sun = airNow.sun;
      u.uInverse.value.copy(camera.projectionMatrixInverse); u.uWorld.value.copy(camera.matrixWorld); u.uTime.value = airNow.time;
      const low = airNow.open ? lowGround() : airNow.y - 0.5; airNow.level = Number.isNaN(airNow.level) || Math.abs(airNow.level - low) > 25 ? low : airNow.level + (low - airNow.level) * 0.01;
      u.uMist.value.set(airNow.open ? s.mist[0] * airNow.early : s.mist[0] * 0.5, 1 / s.mist[1], airNow.level, airNow.open ? 75 : 14);
      if (airNow.open) for (const [i, a] of outAt.entries()) { const f = richUniforms.uFire.value[i], h = richUniforms.uFireHue.value[i]; if (f && h) { a.copy(f); outHue[i]!.set(h.x * 0.14, h.y * 0.14, h.z * 0.14, 0); } }
      u.uLampAt.value = airNow.open ? outAt : lampUniforms.uLampAt.value; u.uLampHue.value = airNow.open ? outHue : lampUniforms.uLampHue.value;
      u.uHue.value.copy(airNow.hue);
      const near = sun?.shadow.map?.depthTexture ?? null, on = airNow.open && sun !== null && near !== null;
      u.uNearMap.value = near; if (sun) u.uNearAt.value.copy(sun.shadow.matrix);
      if (on) u.uShaft.value.copy(sun.color).convertLinearToSRGB().multiplyScalar(s.shafts * Math.min(1, sun.intensity / 4)); else u.uShaft.value.setRGB(0, 0, 0);
      paint(m, raw); paint(b, out);
    },
    dispose() { raw.dispose(); out.dispose(); m.dispose(); b.dispose(); },
  };
}
