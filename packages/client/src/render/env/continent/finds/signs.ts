import * as THREE from 'three';
import { FIND_KINDS, findsNear, hashString, mulberry32, waterAt, type FindDef, type Sign } from '@frontier/shared';
import { worldUniforms } from '../../../materials/index.ts';
import { lightUniforms } from '../light.ts';
import { findBook } from './index.ts';

/**
 * What gives a find away from further off than one would notice it: smoke, a light, a glint in the grass, birds that
 * go round and round, footprints. Everything moves in the shaders; this side only says where, when one has walked on.
 */
const FAR = 560, STEP = 24;
/** Points that shine, points of smoke, birds: at most so many at a time. */
const SHINE = 420, SMOKE = 460, BIRDS = 170, PRINTS = 460;

const SHINE_VERT = /* glsl */`
attribute vec4 aSign; // kind, phase, size, speed
uniform float uTime, uNight;
varying vec4 vCol; varying float vStar;
void main() {
  vec3 p = position; float kind = aSign.x, ph = aSign.y, t = uTime * aSign.w + ph * 17.0, a = 1.0, size = aSign.z, reach = 260.0;
  vec3 c = vec3( 1.0, 0.72, 0.34 ); vStar = 0.0;
  // What calls somebody from eighty metres may not shrink to a dot on the way: from afar everything has a smallest size, and rises higher.
  float away = distance( cameraPosition, position ), far = smoothstep( 18.0, 70.0, away );
  if ( kind < 0.5 ) { size *= 0.92 + 0.08 * sin( uTime * 7.0 + ph * 30.0 ); a = 0.8 + 0.4 * uNight; size = max( size, away * 0.034 ); reach = mix( 300.0, 900.0, uNight ); }
  else if ( kind < 1.5 ) { float s = max( 0.0, sin( t * 1.9 ) ); a = pow( s, 6.0 ) * 1.5; size = max( size, away * 0.032 ) * ( 0.55 + 0.45 * s ); c = mix( vec3( 1.0, 0.93, 0.66 ), vec3( 0.92, 0.97, 1.0 ), uNight ); vStar = 1.0; reach = 210.0; }
  else if ( kind < 2.5 ) { float life = fract( t * 0.11 + ph ); p += vec3( sin( t * 0.6 + ph * 20.0 ) * 0.9, life * mix( 3.4, 6.5, far ), cos( t * 0.5 + ph * 33.0 ) * 0.9 ); size = max( size, away * 0.0085 ); a = sin( 3.14159 * life ) * 0.95; c = mix( vec3( 1.0, 0.76, 0.22 ), vec3( 1.0, 0.90, 0.52 ), uNight ); reach = 170.0; }
  else { float r = 0.5 + 0.5 * fract( ph * 7.3 ); p += vec3( sin( t * 2.3 + ph * 20.0 ) * r, sin( t * 3.1 + ph * 9.0 ) * 0.45, cos( t * 2.0 + ph * 41.0 ) * r ) * mix( 1.0, 2.6, far ); size = max( size, away * 0.0062 ); c = vec3( 0.95, 0.62, 0.12 ); a = 0.9; reach = 140.0; }
  vec4 mv = viewMatrix * vec4( p, 1.0 ); float d = -mv.z;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp( size * projectionMatrix[1][1] * 420.0 / max( 0.5, d ), 1.8, 190.0 );
  vCol = vec4( c, a * smoothstep( 0.8, 3.0, d ) * ( 1.0 - smoothstep( reach * 0.72, reach, d ) ) );
}`;
const SHINE_FRAG = /* glsl */`
varying vec4 vCol; varying float vStar; uniform float uNight;
void main() {
  vec2 q = abs( gl_PointCoord - 0.5 ) * 2.0; float r = length( q ), glow = pow( max( 0.0, 1.0 - r ), 2.2 ) * 0.55 + ( 1.0 - smoothstep( 0.1, 0.34, r ) ) * 0.5;
  float star = max( ( 1.0 - q.x ) * ( 1.0 - smoothstep( 0.0, 0.09, q.y * ( 1.0 + q.x * 3.0 ) ) ), ( 1.0 - q.y ) * ( 1.0 - smoothstep( 0.0, 0.09, q.x * ( 1.0 + q.y * 3.0 ) ) ) ) + pow( max( 0.0, 1.0 - r * 2.2 ), 2.0 );
  float a = mix( glow, star, vStar ) * vCol.a;
  if ( a < 0.008 ) discard;
  gl_FragColor = vec4( vCol.rgb, min( a, 1.0 ) );
  #include <colorspace_fragment>
  // Light is added at night. By day, over snow and sand, there is nothing left to add: there it covers.
  gl_FragColor = vec4( gl_FragColor.rgb * a, gl_FragColor.a * 0.85 * ( 1.0 - uNight ) );
}`;
const SMOKE_VERT = /* glsl */`
attribute vec4 aSign; // tint 0..3, phase, size, height it rises to
uniform float uTime, uNight;
varying vec4 vCol; varying float vSeed;
void main() {
  float life = fract( uTime * ( 0.052 + 0.02 * fract( aSign.y * 5.1 ) ) + aSign.y ), k = aSign.x; vec3 p = position;
  p.y += life * aSign.w; p.x += life * life * aSign.w * 0.34 + sin( life * 7.0 + aSign.y * 30.0 ) * 0.4 * life; p.z += life * life * aSign.w * 0.12 + cos( life * 6.0 + aSign.y * 19.0 ) * 0.4 * life;
  vec4 mv = viewMatrix * vec4( p, 1.0 ); float d = -mv.z;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp( aSign.z * ( 0.45 + 2.3 * life ) * projectionMatrix[1][1] * 420.0 / max( 0.5, d ), 1.5, 230.0 );
  vec3 c = k < 0.5 ? vec3( 0.83, 0.82, 0.79 ) : k < 1.5 ? vec3( 0.72, 0.73, 0.74 ) : k < 2.5 ? vec3( 0.20, 0.18, 0.18 ) : vec3( 0.94, 0.97, 0.98 );
  vCol = vec4( c * ( 1.0 - 0.78 * uNight ), smoothstep( 0.0, 0.1, life ) * ( 1.0 - smoothstep( 0.45, 1.0, life ) ) * ( k < 0.5 ? 0.42 : k < 1.5 ? 0.3 : k < 2.5 ? 0.55 : 0.4 ) * smoothstep( 2.0, 9.0, d ) * ( 1.0 - smoothstep( 400.0, 560.0, d ) ) );
  vSeed = aSign.y;
}`;
const SMOKE_FRAG = /* glsl */`
varying vec4 vCol; varying float vSeed;
void main() {
  vec2 q = ( gl_PointCoord - 0.5 ) * 2.0; float s = vSeed * 40.0, r = length( q ) + 0.10 * sin( atan( q.y, q.x ) * 5.0 + s ) + 0.06 * sin( atan( q.y, q.x ) * 9.0 - s ), a = ( 1.0 - smoothstep( 0.35, 0.95, r ) ) * vCol.a;
  if ( a < 0.006 ) discard;
  gl_FragColor = vec4( vCol.rgb * ( 1.04 - 0.16 * smoothstep( -0.4, 0.7, q.y ) ), a );
  #include <colorspace_fragment>
}`;
const BIRD_VERT = /* glsl */`
attribute vec4 aRound; // middle, how wide it circles
attribute vec4 aBird; // phase, speed, height, size
uniform float uTime, uNight;
varying float vA;
void main() {
  float t = uTime * aBird.y + aBird.x * 6.283, s = sin( t ), c = cos( t ), w = aRound.w * ( 0.82 + 0.18 * sin( t * 0.7 + aBird.x * 9.0 ) );
  vec3 mid = aRound.xyz + vec3( s * w, aBird.z + sin( t * 1.3 + aBird.x * 5.0 ) * 0.9, c * w ), p = position * aBird.w;
  // Mostly they sail; now and then they remember to beat their wings.
  float beat = sin( uTime * 9.0 + aBird.x * 40.0 ) * smoothstep( 0.15, 0.75, sin( uTime * 0.8 + aBird.x * 21.0 ) );
  p.y += abs( position.x ) * aBird.w * ( 0.18 + 0.75 * beat );
  // Nose along the circle, leaning into it.
  vec3 f = vec3( c, 0.0, -s ), r = vec3( -s, 0.0, -c ); p.y += position.x * 0.22 * aBird.w;
  vec4 mv = viewMatrix * vec4( mid + r * p.x + vec3( 0.0, p.y, 0.0 ) + f * p.z, 1.0 );
  gl_Position = projectionMatrix * mv; float d = -mv.z;
  vA = ( 1.0 - 0.6 * uNight ) * ( 1.0 - smoothstep( 330.0, 470.0, d ) );
}`;
const BIRD_FRAG = /* glsl */`
varying float vA;
void main() { if ( vA < 0.02 ) discard; gl_FragColor = vec4( 0.055, 0.05, 0.055, vA * 0.92 ); #include <colorspace_fragment> }`.replace('; #include <colorspace_fragment> }', ';\n#include <colorspace_fragment>\n}');

const LIGHT_AT: Readonly<Partial<Record<FindDef['kind'], number>>> = { shrine: 1.45, idol: 2.2, riddle: 1.2, dicer: 1.6 };
const SMOKES: Readonly<Partial<Record<Sign, readonly [tint: number, size: number, high: number, n: number]>>> = { smoke: [0, 1.15, 24, 16], thin_smoke: [1, 0.75, 17, 12], dark_smoke: [2, 1.3, 30, 18], steam: [3, 0.8, 8, 10] };

export interface FindSigns { readonly object: THREE.Group; /** Looks again when one has walked on, or something has been found. */ look(eye: THREE.Vector3): void; dispose(): void }
export function createFindSigns(height: (x: number, z: number) => number): FindSigns {
  const object = new THREE.Group(); object.name = 'finds';
  const uniforms = { uTime: worldUniforms.uTime, uNight: lightUniforms.uNight };
  const cloud = (n: number, vert: string, frag: string, blending: THREE.Blending, order: number) => {
    const pos = new Float32Array(n * 3), sign = new Float32Array(n * 4), g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(pos, 3), b = new THREE.BufferAttribute(sign, 4);
    g.setAttribute('position', a); g.setAttribute('aSign', b); g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending, uniforms, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), p = new THREE.Points(g, m);
    p.frustumCulled = false; p.renderOrder = order; p.matrixAutoUpdate = false;
    object.add(p);
    let k = 0;
    return { begin() { k = 0; }, add(x: number, y: number, z: number, s: readonly [number, number, number, number]) { if (k >= n) return; pos.set([x, y, z], k * 3); sign.set(s, k * 4); k++; }, end() { g.setDrawRange(0, k); a.needsUpdate = b.needsUpdate = true; p.visible = k > 0; }, dispose() { g.dispose(); m.dispose(); } };
  };
  const shine = cloud(SHINE, SHINE_VERT, SHINE_FRAG, THREE.CustomBlending, 11), smoke = cloud(SMOKE, SMOKE_VERT, SMOKE_FRAG, THREE.NormalBlending, 9);

  // Two wings and a tail, one metre across.
  const bird = new THREE.InstancedBufferGeometry(), round = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 4), 4), flight = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 4), 4);
  bird.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.22, 0, 0, -0.12, 0.28, 0, 0.1, 0.24, 0, -0.1, 0.62, 0, -0.14, -0.28, 0, 0.1, -0.24, 0, -0.1, -0.62, 0, -0.14, 0.07, 0, -0.34, -0.07, 0, -0.34], 3));
  bird.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 0, 1, 5, 1, 6, 5, 5, 6, 7, 1, 8, 9]); bird.setAttribute('aRound', round); bird.setAttribute('aBird', flight); bird.instanceCount = 0;
  const birdMat = new THREE.ShaderMaterial({ vertexShader: BIRD_VERT, fragmentShader: BIRD_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms }), birds = new THREE.Mesh(bird, birdMat);
  birds.frustumCulled = false; birds.matrixAutoUpdate = false; birds.renderOrder = 8; object.add(birds);

  // Footprints: six corners each, laid on the ground as it is.
  const print = new Float32Array(PRINTS * 18), ground = new THREE.BufferGeometry(), printAt = new THREE.BufferAttribute(print, 3), index: number[] = [];
  for (let i = 0; i < PRINTS; i++) { const b = i * 6; index.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 3, b + 4, b, b + 4, b + 5); }
  ground.setAttribute('position', printAt); ground.setIndex(index); ground.setDrawRange(0, 0);
  const printMat = new THREE.MeshBasicMaterial({ color: '#1d1611', transparent: true, opacity: 0.46, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), prints = new THREE.Mesh(ground, printMat);
  prints.frustumCulled = false; prints.matrixAutoUpdate = false; prints.renderOrder = 2; object.add(prints);

  const at = new THREE.Vector3(1e9, 0, 0);
  let seen = -1;
  /** Which way whoever is there has come: the longest dry way out of three. */
  const layTracks = (f: FindDef, from: number): number => {
    const r = mulberry32(hashString(`${f.id} tracks`)), a = r() * 6.283;
    let way: { x: number; z: number; a: number }[] = [];
    for (let k = 0; k < 4; k++) {
      const list: typeof way = []; let x = f.x, z = f.z, h = a + k * 1.571;
      for (let i = 0; i < 74; i++) { h += Math.sin(i * 0.23 + a * 3) * 0.05 + (r() - 0.5) * 0.06; x += Math.sin(h) * 0.92; z += Math.cos(h) * 0.92; if (waterAt(x, z) || Math.abs(height(x, z) - height(f.x, f.z)) > 14) break; if (i > 2) list.push({ x, z, a: h + Math.PI }); }
      if (list.length > way.length) way = list;
      if (way.length > 66) break;
    }
    let n = from;
    way.forEach((p, i) => {
      if (n >= PRINTS || i % 19 === 7) return;
      const c = Math.cos(p.a), s = Math.sin(p.a), side = i % 2 ? 0.17 : -0.17;
      ([[0, 0.19], [0.075, 0.1], [0.07, -0.14], [0, -0.19], [-0.07, -0.14], [-0.075, 0.1]] as const).forEach(([u, v], k) => { const lx = u * 1.15 + side, lz = v * 1.15, x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c; print.set([x, height(x, z) + 0.045, z], (n * 6 + k) * 3); });
      n++;
    });
    return n;
  };
  return {
    object,
    look(eye) {
      if (seen === findBook.version && (eye.x - at.x) ** 2 + (eye.z - at.z) ** 2 < STEP * STEP) return;
      seen = findBook.version; at.copy(eye);
      shine.begin(); smoke.begin();
      let nb = 0, np = 0;
      const near = findsNear(eye.x, eye.z, FAR).sort((a, b) => (a.x - eye.x) ** 2 + (a.z - eye.z) ** 2 - (b.x - eye.x) ** 2 - (b.z - eye.z) ** 2);
      for (const f of near) {
        const { sign, again } = FIND_KINDS[f.kind], state = findBook.state(f.id) ?? 0;
        // A fire goes on burning when I have been there. What only called me does not call any more.
        const lives = sign === 'smoke' || sign === 'light' && f.kind === 'shrine' || sign === 'steam' || sign === 'bees' || f.kind === 'fishing';
        if (state >= 2 && !lives && !(again && !findBook.quiet(f.id))) continue;
        const d = Math.hypot(f.x - eye.x, f.z - eye.z), y = Math.max(height(f.x, f.z), waterAt(f.x, f.z)?.level ?? -1e9), r = mulberry32(hashString(f.id)), puff = SMOKES[sign];
        if (puff) { const [tint, size, high, n] = puff; for (let i = 0; i < n; i++) smoke.add(f.x, y + 0.7, f.z, [tint, (i + r() * 0.5) / n, size * (0.8 + r() * 0.4), high * (0.85 + r() * 0.3)]); }
        if (sign === 'light') shine.add(f.x, y + (LIGHT_AT[f.kind] ?? 1.8), f.z, [0, r(), 1.7, 1]);
        else if (sign === 'glint' && d < 230) for (let i = 0; i < 2; i++) shine.add(f.x + (r() - 0.5) * 0.7, y + 0.9 + r() * 0.9, f.z + (r() - 0.5) * 0.7, [1, r(), 1.5, 0.8 + r() * 0.4]);
        else if (sign === 'motes' && d < 180) for (let i = 0; i < 12; i++) shine.add(f.x + (r() - 0.5) * 1.6, y + 0.15, f.z + (r() - 0.5) * 1.6, [2, r(), 0.1 + r() * 0.07, 0.8 + r() * 0.7]);
        else if (sign === 'bees' && d < 150) for (let i = 0; i < 16; i++) shine.add(f.x, y + 1.7, f.z + 0.4, [3, r(), 0.075, 0.9 + r() * 0.7]);
        else if (sign === 'birds' && nb + 5 < BIRDS) for (let i = 0, n = f.kind === 'fishing' ? 4 : 5; i < n; i++, nb++) { round.setXYZW(nb, f.x, y, f.z, 6 + r() * 7); flight.setXYZW(nb, r(), (0.34 + r() * 0.2) * (i % 4 === 3 ? -1 : 1), (f.kind === 'fishing' ? 7 : 13) + r() * 8, 2.3 + r() * 1.1); }
        else if (sign === 'tracks' && d < 190 && np + 74 < PRINTS) np = layTracks(f, np);
      }
      shine.end(); smoke.end();
      bird.instanceCount = nb; birds.visible = nb > 0; round.needsUpdate = flight.needsUpdate = true;
      ground.setDrawRange(0, np * 12); prints.visible = np > 0; printAt.needsUpdate = true;
    },
    dispose() { object.removeFromParent(); shine.dispose(); smoke.dispose(); bird.dispose(); birdMat.dispose(); ground.dispose(); printMat.dispose(); },
  };
}
