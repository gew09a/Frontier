import * as THREE from 'three';
import type { Beneath, WaterAt } from '@frontier/shared';
import type { EnvironmentView } from '../../contracts.ts';
import { worldUniforms } from '../materials/toon.ts';
import { createSunkLife } from './sunkLife.ts';

/**
 * Under water, for every country alike. While the lens is dry nothing of it is drawn and nothing is worked out. Below the
 * surface sight ends in the colour of the water, which gets darker and further from green with every metre down; the sun
 * loses its strength, and overhead lies the surface seen from beneath: a round window full of sky, and round it a mirror.
 */
interface Waters { /** Just below the surface, and far down. */ high: THREE.Color; low: THREE.Color; /** How much of what is there the water takes per metre, above and below. */ thick: number; murk: number }
const water = (high: string, low: string, thick: number, murk: number): Waters => ({ high: new THREE.Color(high), low: new THREE.Color(low), thick, murk });
const KINDS: Readonly<Record<WaterAt['kind'], Waters>> = {
  lake: water('#4b8a84', '#1d4a54', 0.036, 0.056), river: water('#5b8b74', '#1d4040', 0.05, 0.075), sea: water('#3f8f9c', '#164459', 0.026, 0.045), swamp: water('#56602f', '#1c2414', 0.12, 0.17), lava: water('#a8300a', '#5a1204', 0.4, 0.4),
};
/** So many metres down it is as dark as it gets. */
const DARK_M = 24;
/** How far the surface is drawn round the lens: beyond, the water has swallowed it. */
const REACH = 95;

const VERT = /* glsl */`
varying vec3 vAt;
void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
varying vec3 vAt;
uniform float uTime, uThick, uDay;
uniform vec3 uWater, uSky, uSunDir;
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
void main() {
  vec3 way = vAt - cameraPosition; float d = length( way ); way /= d;
  vec2 p = vAt.xz;
  // Slopes of the waves, seen from below: they bend the edge of the window and break the light into pieces.
  float a = n2( p * 0.55 + uTime * 0.22 ), b = n2( p * 1.3 - uTime * 0.31 + 7.0 ), swell = a * 0.62 + b * 0.38 - 0.5;
  float up = way.y + swell * 0.24;
  // Steeper than this one looks out into the sky; flatter, and the surface is a mirror of the deep.
  float window = smoothstep( 0.60, 0.74, up );
  float net = 1.0 - abs( n2( p * 0.9 + vec2( uTime * 0.28, 0.0 ) ) - n2( p * 0.9 - vec2( 0.0, uTime * 0.24 ) + 3.0 ) ) * 3.2, lines = smoothstep( 0.66, 0.92, net );
  vec3 sky = mix( uSky, vec3( 1.0 ), 0.10 * lines ) * ( 0.86 + 0.3 * swell );
  vec3 mirror = mix( uWater * 1.10, uSky, 0.10 + 0.15 * lines );
  vec3 col = mix( mirror, sky, window );
  float sun = pow( max( dot( way, uSunDir ), 0.0 ), 26.0 ) * uDay;
  col += vec3( 1.0, 0.95, 0.80 ) * sun * ( 0.4 + 0.6 * lines ) * 0.55;
  col = mix( uWater, col, exp( - d * uThick * 0.85 ) );
  gl_FragColor = vec4( col, 1.0 );
  #include <colorspace_fragment>
}`;

/** Whether the lens is under water at the moment, and how deep: for the ears, which have no picture of it. */
export const sunkNow = { on: false, depth: 0 };

export interface SunkInput { eye: THREE.Vector3; /** The water the lens may be in, or null. */ water: Pick<WaterAt, 'kind' | 'level'> | null; /** 0 at night, 1 by day. */ day: number; mood: EnvironmentView['mood']; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; /** Sky, clouds, mist over the water: nothing of it is seen from below. */ over: readonly THREE.Object3D[]; ground: Beneath; /** Whoever the lens looks at. */ who: THREE.Vector3 }
export interface Sunk {
  readonly object: THREE.Group;
  /** The lens is under water. */
  readonly on: boolean;
  /** Metres of water over the lens. */
  readonly depth: number;
  /** After everything else has said what the air is like: under water none of it counts. */
  update(dt: number, i: SunkInput): void;
  dispose(): void;
}

export function createSunk(): Sunk {
  const object = new THREE.Group(), uniforms = { uTime: worldUniforms.uTime, uThick: { value: 0.05 }, uDay: { value: 1 }, uWater: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) } };
  object.name = 'sunk'; object.visible = false;
  const roof = new THREE.Mesh(new THREE.CircleGeometry(REACH, 48).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ name: 'sunk', vertexShader: VERT, fragmentShader: FRAG, uniforms, side: THREE.DoubleSide, fog: false }));
  roof.frustumCulled = false; roof.name = 'sunk';
  const life = createSunkLife(); object.add(roof, life.object);
  const colour = new THREE.Color();
  let on = false, depth = 0, hid = false;
  return {
    object,
    get on() { return on; }, get depth() { return depth; },
    update(dt, { eye, water: w, day, mood, sun, hemi, over, ground, who }) {
      on = w !== null && eye.y < w.level - 0.04;
      object.visible = sunkNow.on = on; sunkNow.depth = on && w ? w.level - eye.y : 0;
      if (!on || !w) { if (hid) { hid = false; for (const o of over) o.visible = true; worldUniforms.uHaze.value.x = 0; worldUniforms.uSunk.value.set(0, 0, 0, 0); } depth = 0; return; }
      depth = w.level - eye.y;
      const k = KINDS[w.kind], down = Math.min(1, depth / DARK_M), light = (0.17 + 0.83 * day) * (1 - 0.3 * down);
      colour.copy(k.high).lerp(k.low, Math.sqrt(down)).multiplyScalar(light);
      uniforms.uSky.value.copy(mood.fog).lerp(mood.sky, 0.4).multiplyScalar(0.95); uniforms.uWater.value.copy(colour); uniforms.uDay.value = day; uniforms.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize();
      const thick = k.thick + (k.murk - k.thick) * down; uniforms.uThick.value = thick;
      roof.position.set(eye.x, w.level, eye.z);
      mood.fog.copy(colour); mood.sky.copy(colour); mood.fogNear = 0.05 / thick; mood.fogFar = 2.1 / thick;
      worldUniforms.uHaze.value.set(thick, 0, 0, 0); worldUniforms.uHazeSun.value.w = 0;
      worldUniforms.uSunk.value.set(day * (w.kind === 'swamp' ? 0.25 : 1), w.level, worldUniforms.uTime.value, k.thick * 1.7);
      life.update(dt, worldUniforms.uTime.value, eye, w.level, w.kind, day, uniforms.uSunDir.value, colour, ground, who);
      // What comes down here is green, soft, and less with every metre.
      sun.intensity *= 1 - 0.5 * down; sun.color.lerp(k.high, 0.35 + 0.3 * down); hemi.intensity *= 1 - 0.12 * down; hemi.color.lerp(k.high, 0.5);
      for (const o of over) o.visible = false;
      hid = true;
    },
    dispose() { sunkNow.on = false; object.removeFromParent(); roof.geometry.dispose(); roof.material.dispose(); life.dispose(); if (hid) { worldUniforms.uHaze.value.x = 0; worldUniforms.uSunk.value.set(0, 0, 0, 0); } },
  };
}
