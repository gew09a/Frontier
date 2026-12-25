import * as THREE from 'three';
import { FOOTPRINTS, holdLayout, type HoldPlace, type StructureKind } from '@frontier/shared';
import type { Steps } from '../../../../steps.ts';
import { HAZE_GLSL, toonStructureMaterial, worldUniforms } from '../../../materials/index.ts';
import { KIT, type KitId } from '../../kit/structures.ts';
import { propGeometrySliced } from '../../kit/prop.ts';
import { lightUniforms } from '../light.ts';

/**
 * The occupation from afar. Every hold the Host has makes smoke by day and a light by night, and one can count the lights from
 * any hill; of the smoke one sees the five nearest, or the sky over the downs is nothing but smoke. A hold that was freed makes neither. That is the whole idea: the sky over a country says who has it. The Kiln
 * makes more of both than all the others together, and enough to clear the mountains, or the Highmarch would never see it.
 * Its towers stay on the skyline where other buildings are long gone.
 */
export interface SmokeSource { def: HoldPlace; held: () => boolean }
const sources = new Map<string, SmokeSource>(); let edition = 0;
export const skylineFeed = {
  set(list: readonly SmokeSource[]): void { sources.clear(); for (const s of list) sources.set(s.def.id, s); edition++; },
  /** Somebody took a hold, or lost it. */
  changed(): void { edition++; },
  clear(): void { sources.clear(); edition++; },
};

/** Metres tall, metres wide where it is widest, soot 0..1, reach of the light at night, and how much of it the haze leaves alone. */
const LOOK: Readonly<Record<HoldPlace['kind'], { h: number; w: number; soot: number; light: number; up: number; far: number; /** The smoke of many fires comes together only so far above them. */ over?: number }>> = {
  watch: { h: 190, w: 9, soot: 0.78, light: 17, up: 11, far: 0.75 }, camp: { h: 80, w: 6, soot: 0.3, light: 13, up: 1.5, far: 1 }, toll: { h: 70, w: 5, soot: 0.35, light: 11, up: 2, far: 1 }, works: { h: 170, w: 15, soot: 0.85, light: 22, up: 6, far: 0.85 },
  fort: { h: 240, w: 17, soot: 0.7, light: 34, up: 8, far: 0.75 }, stronghold: { h: 420, w: 34, soot: 0.85, light: 64, up: 16, far: 0.65 }, kiln: { h: 3200, w: 250, soot: 1, light: 2300, up: 260, far: 0.34, over: -155 },
};
/** In so many directions the land between the eye and the Kiln is looked at. */
const RAYS = 16, STEP_M = 48;
const ROWS = 18, FAR = /* glsl */`
void squeeze( float d ) { if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }`;
/** One strip per column, leaning with the wind; and the same strip, laid out flat to the eye, is the light at its foot. */
const VERT = /* glsl */`
attribute vec4 aFoot; // where it comes out, and a seed
attribute vec4 aForm; // height, width, soot, 1 = the light and not the smoke
attribute vec3 aMore; // how much of it there is, how much of the haze it feels, whether clouds lie over it
varying vec3 vAt;
varying vec2 vP;
varying float vRise;
flat varying vec4 vForm;
flat varying vec4 vMore;
uniform float uTime;
${FAR}
void main() {
  vForm = aForm; vMore = vec4( aMore.xy, aFoot.w, aMore.z ); vP = position.xy;
  vec3 at;
  if ( aForm.w > 0.5 ) {
    vec3 way = cameraPosition - aFoot.xyz; float d = length( way ); way /= d;
    // A light is never smaller than an eye can see, only fainter.
    float r = max( aForm.y, d * 0.0085 );
    vec3 right = normalize( cross( vec3( 0.0, 1.0, 0.0 ), way ) ), up = cross( way, right );
    // Towards the eye by some of its own size, or the ground would cut it in half; and up a little, over the trees.
    at = aFoot.xyz + vec3( 0.0, min( d * 0.016, 24.0 ), 0.0 ) + way * min( aForm.y > 300.0 ? 500.0 : r * 0.8, d * 0.5 ) + ( right * position.x + up * ( position.y * 2.0 - 1.0 ) ) * r;
    vRise = aForm.y / r;
    vMore.x *= smoothstep( min( aForm.y * 1.2, 300.0 ), min( aForm.y * 3.6, 1700.0 ), d );
  } else {
    float t = position.y, s = aFoot.w * 6.283, h = aForm.x;
    vec2 wind = normalize( vec2( 1.3 + 0.25 * sin( s ), 0.5 + 0.25 * cos( s * 1.7 ) ) );
    float big = step( 100.0, aForm.y ), over = mix( 0.52, 0.3, big ), lean = over * h * pow( t, 1.6 ), sway = sin( uTime * 0.07 + s + t * 5.0 ) * 0.035 * h * t;
    vec3 mid = aFoot.xyz + vec3( wind.x * lean - wind.y * sway, h * t * ( 1.0 - 0.16 * t ), wind.y * lean + wind.x * sway ), along = normalize( vec3( wind.x * over * 1.6 * pow( t, 0.6 ), 1.0 - 0.32 * t, wind.y * over * 1.6 * pow( t, 0.6 ) ) ), way = cameraPosition - mid;
    float d = length( way ), w = aForm.y * ( 0.24 + 1.5 * pow( t, 0.75 ) + big * 2.1 * t * t * t );
    at = mid + normalize( cross( along, way ) + 1e-4 ) * position.x * w;
    vRise = t;
    // Whoever is close sees the puffs of the fire itself; this is for the others.
    vMore.x *= smoothstep( min( 5.0 * aForm.y + 26.0, 240.0 ), min( 11.0 * aForm.y + 80.0, 620.0 ), d );
  }
  vAt = at;
  vec4 mv = viewMatrix * vec4( at, 1.0 );
  // The Kiln shows against the clouds that lie over the mountains: as far as depth is concerned it hangs just below them. What the land hides of it, see uRidge.
  vec3 to = at - cameraPosition; float whole = length( to );
  if ( aForm.y > 100.0 && cameraPosition.y < 250.0 && to.y > 0.0 ) mv.z *= min( 1.0, max( 260.0, ( 250.0 - cameraPosition.y ) * whole / to.y ) / whole );
  vec4 real = projectionMatrix * viewMatrix * vec4( at, 1.0 ); gl_Position = real; float z = - mv.z;
  gl_Position.z = ( z > 300.0 ? 0.0 : ( projectionMatrix[2][2] * mv.z + projectionMatrix[3][2] ) / z ) * real.w; squeeze( z );
}`;
const FRAG = /* glsl */`
varying vec3 vAt;
varying vec2 vP;
varying float vRise;
flat varying vec4 vForm;
flat varying vec4 vMore;
uniform float uTime, uNight, uRidge[ ${RAYS} ];
uniform vec2 uAim;
uniform vec3 uLight, uShade, uFog, uSunDir;
${HAZE_GLSL}
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float lump( vec2 p ) { float v = abs( n2( p ) * 2.0 - 1.0 ); return v * ( 2.0 - v ); }
float heaps( vec2 p ) { p += 0.35 * vec2( n2( p * 1.3 ), n2( p * 1.3 + 7.0 ) ); return lump( p ) * 0.6 + lump( p * 2.1 + 3.7 ) * 0.28 + lump( p * 4.6 + 1.9 ) * 0.12; }
void main() {
  if ( vMore.x < 0.004 ) discard;
  vec3 way = vAt - cameraPosition; float seen = 1.0;
  if ( vForm.y > 100.0 && cameraPosition.y < 250.0 ) {
    // Mountains in between: how steep the eye has to look to clear them, in this direction.
    float turn = atan( way.x, way.z ) - uAim.x; turn = clamp( ( mod( turn + 3.14159, 6.28318 ) - 3.14159 ) / uAim.y * 0.5 + 0.5, 0.0, 1.0 ) * ${(RAYS - 1).toFixed(1)};
    int i = int( min( turn, ${(RAYS - 2).toFixed(1)} ) ); float ridge = mix( uRidge[ i ], uRidge[ i + 1 ], turn - float( i ) );
    seen = smoothstep( ridge - 0.002, ridge + mix( 0.05, 0.02, uNight ), way.y / length( way.xz ) );
  } else if ( vForm.w < 0.5 ) seen = 1.0 - vMore.w * smoothstep( 222.0, 288.0, vAt.y );
  if ( seen < 0.004 ) discard; float thick = hazeOf( way, cameraPosition.y ), clear = pow( max( 1.0 - thick, 0.0 ), vMore.y );
  float beat = 0.86 + 0.14 * sin( uTime * ( 2.1 + vMore.z ) + vMore.z * 40.0 ) * sin( uTime * 3.7 + vMore.z * 9.0 );
  if ( vForm.w > 0.5 ) {
    float d = length( vec2( vP.x, vP.y * 2.0 - 1.0 ) ); if ( d > 1.0 ) discard;
    float soft = ( 1.0 - d ) * ( 1.0 - d ), core = smoothstep( 0.42, 0.0, d );
    // Next to nothing at noon. At night it is what one steers away from.
    float big = step( 300.0, vForm.y ), k = mix( mix( 0.0, 0.16, big ), mix( 0.95, 0.62, big ), uNight ) * beat * vMore.x * seen * clear * mix( 1.0, 0.55 + 0.45 * vRise, 1.0 - big );
    gl_FragColor = vec4( ( vec3( 1.0, 0.36, 0.09 ) * soft + vec3( 1.0, 0.68, 0.3 ) * core * core * ( 1.0 - big ) ) * k, 0.0 );
  } else {
    float t = vRise, big = step( 100.0, vForm.y ), width = 0.24 + 1.5 * pow( t, 0.75 ) + big * 2.1 * t * t * t, climb = mod( uTime, 3600.0 ) * ( 2.2 + 0.016 * vForm.x ) / vForm.y;
    // Heaps grow on the way up. The way itself is stretched, never the time: that would press them flat after an hour.
    vec2 p = vec2( vP.x * width * 1.5 / ( 0.55 + 0.75 * t ) + vMore.z * 31.0, log( 1.0 + 1.364 * t ) * 1.533 * vForm.x / vForm.y - climb * 2.0 ) * ( 1.0 + 0.9 * big );
    float a = heaps( p ), b = heaps( p + vec2( 0.16, 0.12 ) * ( uSunDir.x > 0.0 ? 1.0 : -1.0 ) ), body = 1.0 - abs( vP.x );
    float cover = smoothstep( 0.02, 0.4, body * 1.3 + ( a - 0.55 ) * ( 0.5 + 0.55 * t ) ) * smoothstep( 0.0, mix( 0.025, 0.07, big ), t ) * ( 1.0 - smoothstep( mix( 0.35, 0.62, big ), 1.0, t + ( 0.5 - a ) * 0.25 ) ) * ( 0.62 + 0.38 * vForm.z );
    // Three tones, like everything else here, a little softened because it is far away.
    float lit = ( a - b ) * 1.1 + 0.5 - 0.3 * vP.x * sign( uSunDir.x + 0.001 ), step3 = 0.5 * smoothstep( 0.22, 0.42, lit ) + 0.5 * smoothstep( 0.6, 0.84, lit );
    vec3 soot = mix( vec3( 0.96, 0.95, 0.93 ), vec3( 0.27, 0.23, 0.22 ), vForm.z * ( 1.0 - 0.4 * t ) ); soot *= soot;
    vec3 c = mix( uShade, uLight, 0.25 + 0.75 * step3 ) * soot;
    // Lit from below by whatever it comes out of.
    float low = ( vForm.y > 100.0 ? exp( - t * 13.0 ) * ( 0.32 + 0.3 * uNight ) + ( 1.0 - t ) * 0.1 * uNight : exp( - t * 26.0 ) * ( 0.35 + 0.65 * uNight ) ) * beat;
    c += vec3( 0.95, 0.27, 0.06 ) * low * ( 1.0 - 0.6 * step3 ) * smoothstep( 0.2, 0.9, vForm.z + 0.2 );
    float k = cover * vMore.x * seen * mix( 0.9, 0.96, vForm.z );
    gl_FragColor = vec4( c, 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    k *= smoothstep( 0.02, 0.2, clear );
    gl_FragColor = vec4( mix( hazeColour( uFog, way ), gl_FragColor.rgb, clear ) * k, k );
  }
}`;

/** So many columns of smoke at once, the Kiln's not counted; how much nearer another one has to be to take a place; and seconds in which one comes or goes. */
export const COLUMNS = 5, TAKES_OVER = 0.88, COMES_S = 5;
/** Which of them smoke for somebody who stands here: the nearest. `shown` ones keep their place until another is nearer by a good bit, so nothing flickers between two. */
export function smoking<T extends { x: number; z: number; shown: number }>(list: readonly T[], x: number, z: number, most = COLUMNS): Set<T> {
  return new Set(list.map((p) => ({ p, d: Math.hypot(p.x - x, p.z - z) * (p.shown > 0 ? TAKES_OVER : 1) })).sort((a, b) => a.d - b.d).slice(0, most).map((q) => q.p));
}
/** One step of coming and going: what goes, goes first, and only then does the next one rise. True while anything moves. */
export function comeAndGo<T extends { shown: number }>(list: readonly T[], wanted: ReadonlySet<T>, dt: number, most = COLUMNS): boolean {
  let moved = false, taken = 0; for (const p of list) if (!wanted.has(p) && p.shown > 0) { p.shown = Math.max(0, p.shown - dt / COMES_S); moved = true; }
  for (const p of list) if (p.shown > 0) taken++;
  for (const p of list) if (wanted.has(p) && p.shown < 1) { if (p.shown === 0 && taken >= most) continue; if (p.shown === 0) taken++; p.shown = Math.min(1, p.shown + dt / COMES_S); moved = true; }
  return moved;
}

export interface Skyline { readonly object: THREE.Group; /** `over`: how thick the clouds lie over a place, 0 to 1. */ update(dt: number, over: (x: number, z: number) => number, eye: THREE.Vector3, lit: THREE.Color, shade: THREE.Color, fog: THREE.Color): void; /** Towers that are still to be built. */ work(until: number): boolean; dispose(): void }
interface Pillar { s: SmokeSource; x: number; y: number; z: number; tx: number; ty: number; tz: number; on: number; found: boolean; seed: number; /** How much of its smoke one sees, 0 to 1. */ shown: number }
/** From here on buildings are gone (see built.ts), so from a little before here these stand in for them. */
const TOWERS_FROM = 1350, TOWERS_TO = 5000, KNOWN_M = 1100, MOST = 260;

export function createSkyline(height: (x: number, z: number) => number): Skyline {
  const object = new THREE.Group(); object.name = 'skyline';
  const g = new THREE.InstancedBufferGeometry(), pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= ROWS; i++) { const y = (i / ROWS) ** 1.25; pos.push(-1, y, 0, 1, y, 0); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const many = (n: number): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2 * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, foot = many(4), form = many(4), more = many(3);
  g.setAttribute('aFoot', foot); g.setAttribute('aForm', form); g.setAttribute('aMore', more); g.instanceCount = 0;
  const uniforms = { uTime: worldUniforms.uTime, uHaze: worldUniforms.uHaze, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uNight: lightUniforms.uNight, uSunDir: lightUniforms.uSunDir, uLight: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uRidge: { value: new Float32Array(RAYS).fill(-1) }, uAim: { value: new THREE.Vector2(0, 0.5) } };
  /** How steep one has to look in one direction to look over the land. One of them in every picture; all when somebody was put somewhere. */
  let ray = 0, left = 0; const stood = new THREE.Vector3(1e9, 0, 0), looked = new THREE.Vector3(1e9, 0, 0), aim = (i: number): number => uniforms.uAim.value.x + ((i / (RAYS - 1)) * 2 - 1) * uniforms.uAim.value.y;
  const ridge = (i: number, eye: THREE.Vector3, far: number): void => { const a = aim(i), sx = Math.sin(a), sz = Math.cos(a); let m = -1; for (let d = 90; d < far; d += STEP_M) m = Math.max(m, (height(eye.x + sx * d, eye.z + sz * d) - eye.y) / d); uniforms.uRidge.value[i] = m; };
  const watch = (eye: THREE.Vector3, x: number, z: number): void => {
    const far = Math.hypot(x - eye.x, z - eye.z), jump = eye.distanceToSquared(stood) > 160 * 160, wide = Math.min(1.4, 2600 / Math.max(far, 1)), to = Math.atan2(x - eye.x, z - eye.z);
    // The directions themselves stay put while one walks: a ridge belongs to where it was looked for.
    if (jump || Math.abs(Math.atan2(Math.sin(to - uniforms.uAim.value.x), Math.cos(to - uniforms.uAim.value.x))) > wide * 0.12) { uniforms.uAim.value.set(to, wide); for (let i = 0; i < RAYS; i++) ridge(i, eye, far - 120); stood.copy(eye); left = 0; } else if (left > 0 || eye.distanceToSquared(looked) > 1.5) {
      // Whoever stands still has seen in every direction after one round.
      if (left === 0) { left = RAYS; looked.copy(eye); }
      left--; ray = (ray + 1) % RAYS; ridge(ray, eye, far - 120); if (ray === 0) stood.copy(eye);
    }
  };
  // Colours are already multiplied by how much of them there is: so smoke covers and light adds, in the same draw call.
  const material = new THREE.ShaderMaterial({ name: 'continent-skyline', vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const smoke = new THREE.Mesh(g, material); smoke.frustumCulled = false; smoke.renderOrder = 3.8; smoke.matrixAutoUpdate = false; object.add(smoke);

  let pillars: Pillar[] = [], known = -1, order: Pillar[] = [], sorted = 0;
  const last = new THREE.Vector3(1e9, 0, 0), towers = new THREE.Group(); let building: Steps<void> | null = null, built = false, fires: Pillar[] = [], wanted: ReadonlySet<Pillar> = new Set(); let anew = true; const ranked = new THREE.Vector3(1e9, 0, 0); object.add(towers); towers.visible = false;
  const refill = (): void => {
    known = edition; const old = new Map(pillars.map((p) => [p.s.def.id, p]));
    pillars = [...sources.values()].slice(0, MOST).map((s, i) => { const { x, z, kind } = s.def, o = old.get(s.def.id); if (o && o.s.def === s.def) { o.s = s; return o; } const y = height(x, z) + LOOK[kind].up; return { s, x, y, z, tx: x, ty: y, tz: z, on: s.held() ? 1 : 0, found: false, shown: s.def.kind === 'kiln' ? 1 : 0, seed: ((i * 0.618 + x * 0.0137) % 1 + 1) % 1 }; });
    last.set(1e9, 0, 0); anew = true; if (!old.size) ranked.set(1e9, 0, 0);
  };
  /** Where exactly it comes out: known once somebody is near enough for the hold itself to be there. */
  const find = (p: Pillar): void => {
    p.found = true; if (p.s.def.kind === 'kiln') return;
    let best = 0; for (const q of holdLayout(p.s.def, 'host', 3).structures) { const kit = KIT[q.kind as KitId], plume = kit?.plume?.(q.seed % kit.variants); if (!plume || plume.size <= best) continue; best = plume.size; const c = Math.cos(q.yaw), n = Math.sin(q.yaw), [a, h, b] = plume.at; p.tx = q.x + (a * c + b * n) * q.s; p.tz = q.z + (b * c - a * n) * q.s; p.ty = height(q.x, q.z) + h * q.s; }
  };
  function* raise(def: HoldPlace): Steps<void> {
    for (const q of holdLayout(def, 'host', 3).structures) {
      if (!q.kind.startsWith('kiln_')) continue;
      const f = FOOTPRINTS[q.kind as StructureKind], w = f.k === 'circle' ? f.r : f.k === 'none' ? 2 : Math.max(f.hx, f.hz); let y = height(q.x, q.z); for (let i = 0; i < 4; i++) y = Math.min(y, height(q.x + Math.sin(i * 1.571 + q.yaw) * w * 0.7, q.z + Math.cos(i * 1.571 + q.yaw) * w * 0.7) + 0.35);
      const kit = KIT[q.kind as KitId], next = propGeometrySliced(kit.build(q.seed % kit.variants, 1), 160); let geo = next(); for (; !geo; geo = next()) yield 0;
      const m = new THREE.Mesh(geo, toonStructureMaterial()); m.position.set(q.x, y, q.z); m.rotation.y = q.yaw; m.scale.setScalar(q.s); m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = false; towers.add(m); yield 0;
    }
  }
  return {
    object,
    work(until) { while (building) { if (performance.now() > until) return true; if (building.next().done) { building = null; built = true; } } return false; },
    update(dt, over, eye, lit, shade, fog) {
      if (known !== edition) refill();
      object.visible = pillars.length > 0; if (!object.visible) return;
      uniforms.uLight.value.copy(lit); uniforms.uShade.value.copy(shade); uniforms.uFog.value.copy(fog).convertLinearToSRGB();
      let stirred = false, asked = false; const calm = Math.min(1, dt * 0.25);
      for (const p of pillars) {
        const d = Math.hypot(p.x - eye.x, p.z - eye.z), want = p.s.held() ? 1 : 0;
        if (!p.found && !asked && d < KNOWN_M) { find(p); asked = true; }
        // A fire that was put out goes on smoking for a while; a new one takes its time.
        if (p.on !== want) { p.on = want ? Math.min(1, p.on + dt / 14) : Math.max(0, p.on - dt / 9); stirred = true; }
        if (p.x !== p.tx || p.z !== p.tz) { if (Math.hypot(p.x - p.tx, p.z - p.tz) < 0.1) { p.x = p.tx; p.y = p.ty; p.z = p.tz; } else { p.x += (p.tx - p.x) * calm; p.y += (p.ty - p.y) * calm; p.z += (p.tz - p.z) * calm; } stirred = true; }
        if (p.s.def.kind === 'kiln') { if (p.on > 0 && eye.y < 250) watch(eye, p.x, p.z); if (d < TOWERS_TO && !built && !building) building = raise(p.s.def); towers.visible = d > TOWERS_FROM && d < TOWERS_TO; }
      }
      // Whoever has been put somewhere finds the sky as it is there; whoever walks sees it change.
      const leapt = eye.distanceToSquared(ranked) > 200 * 200; if (leapt || anew || stirred || eye.distanceToSquared(ranked) > 15 * 15) { ranked.copy(eye); anew = false; fires = pillars.filter((p) => p.s.def.kind !== 'kiln'); wanted = smoking(fires.filter((p) => p.on > 0), eye.x, eye.z); }
      if (leapt) { for (const p of fires) p.shown = wanted.has(p) ? 1 : 0; stirred = true; } else if (comeAndGo(fires, wanted, dt)) stirred = true;
      sorted += dt;
      if (eye.distanceToSquared(last) > 3600 || (stirred && sorted > 0.05)) {
        // Far ones first, and the lights over everything.
        if (eye.distanceToSquared(last) > 3600) { last.copy(eye); order = pillars.slice().sort((a, b) => Math.hypot(b.x - eye.x, b.z - eye.z) - Math.hypot(a.x - eye.x, a.z - eye.z)); }
        sorted = 0; let n = 0;
        for (const light of [0, 1]) for (const p of order) { if (p.on <= 0 || (!light && p.shown <= 0)) continue; const l = LOOK[p.s.def.kind]; foot.setXYZW(n, p.x, p.y + (light ? 0 : l.over ?? 0), p.z, p.seed); form.setXYZW(n, l.h * (0.86 + 0.28 * p.seed), light ? l.light : l.w, l.soot, light); more.setXYZ(n, light ? p.on : p.on * p.shown, l.far, over(p.x, p.z)); n++; }
        g.instanceCount = n; foot.needsUpdate = form.needsUpdate = more.needsUpdate = true;
      }
    },
    dispose() { object.removeFromParent(); g.dispose(); material.dispose(); for (const m of towers.children) (m as THREE.Mesh).geometry.dispose(); },
  };
}
