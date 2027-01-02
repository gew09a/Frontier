import * as THREE from 'three';
import { PLAIN } from '../../graphics.ts';
import { createWorldMaterial, PAINTED, thrift } from '../../materials/index.ts';
import { GROUND_GLSL, groundUniforms } from './groundPictures.ts';
import { landUniforms, SLIDE } from './ground.ts';
import { CELL } from './grid.ts';
import { lightUniforms } from './light.ts';
import { MELT_GLSL, rafts } from './melt.ts';

/**
 * Sea, lakes, rivers, swamp and lava in one material. It lies on the same grid as the ground, so the
 * shore is where the two cross and nowhere else. Rivers carry their waves with them; where the bed
 * falls away they run white, and hang as a fall where it is steeper than that.
 */
const N = 128;
/** Slopes of a small piece of water (rg) and its height (b). Tiles: a sum of waves that fit it. */
function ripples(): THREE.DataTexture {
  const h = new Float32Array(N * N), out = new Uint8Array(N * N * 4), sin = new Float32Array(1024).map((_, i) => Math.sin((i / 1024) * Math.PI * 2));
  let seed = 7;
  const r = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let w = 0; w < 26; w++) {
    const k = 1 + Math.floor(w / 2.4), a = r() * Math.PI * 2, kx = Math.round(Math.cos(a) * k * 1.3), kz = Math.round(Math.sin(a) * k), p = Math.floor(r() * 1024), m = 1 / Math.max(1, Math.hypot(kx, kz)) ** 1.15;
    if (!kx && !kz) continue;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i]! += sin[(Math.round(((kx * i + kz * j) / N) * 1024) + p) & 1023]! * m;
  }
  let top = 0; for (const v of h) top = Math.max(top, Math.abs(v));
  // Crests sharper than troughs.
  for (let i = 0; i < h.length; i++) h[i] = ((h[i]! / top) * 0.5 + 0.5) ** 1.35;
  const at = (x: number, y: number): number => h[(y & (N - 1)) * N + (x & (N - 1))]!, enc = (v: number): number => 128 + Math.max(-127, Math.min(127, v * 460));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4; out[o] = enc(at(i + 1, j) - at(i - 1, j)); out[o + 1] = enc(at(i, j + 1) - at(i, j - 1)); out[o + 2] = at(i, j) * 255; out[o + 3] = 255; }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = thrift.on ? 1 : 4; t.needsUpdate = true;
  return t;
}
let made: THREE.DataTexture | null = null;

const VERT_PARS = /* glsl */`
attribute vec2 aH;
attribute vec2 aLevel;
attribute vec4 aFlow;
const vec3 aFx = vec3( 0.0 );
varying vec3 vWater;
varying vec3 vRun; // which way it runs in m/s, how white
varying float vDeep;
varying float vSalt; // 1: a river that has become sea
flat varying float vKind;
${SLIDE}
uniform float uSwell;
`;
const VERT = /* glsl */`
{
  float cell = abs( position.y );
  vec3 w = vec3( modelMatrix[3][0] + position.x, aLevel.x, modelMatrix[3][2] + position.z );
  float k = slide( w, cell );
  w.y = mix( aLevel.x, aLevel.y, k );
  vDeep = w.y - mix( aH.x, aH.y, k );
  vRun = vec3( aFlow.xy * ( 8.0 / 127.0 ), max( 0.0, aFlow.w - 1.0 ) / 126.0 );
  vKind = floor( aFlow.z / 20.0 + 0.5 );
  vSalt = vKind < 0.5 ? 1.0 : ( aFlow.z - vKind * 20.0 ) * ( 1.0 / 9.0 );
  // The open sea breathes. Not where it touches land, or the shore would swim.
  if ( vKind < 0.5 ) w.y += uSwell * smoothstep( 1.0, 9.0, vDeep ) * ( 1.0 - smoothstep( 120.0, 420.0, distance( w, uEye ) ) ) * ( sin( uTime * 0.62 + w.x * 0.071 + w.z * 0.031 ) * 0.6 + sin( uTime * 0.83 - w.x * 0.043 + w.z * 0.096 ) * 0.4 );
  transformed = vec3( position.x, w.y, position.z );
  vWater = w;
}
`;

const FRAG_PARS = /* glsl */`
varying vec3 vWater;
varying vec3 vRun;
varying float vDeep;
varying float vSalt;
flat varying float vKind;
uniform float uTime;
uniform sampler2D uRipples;
uniform vec3 uSunDir, uSunCol, uSkyLow, uSkyHigh;
uniform float uHeat, uNight;
vec3 waterShine = vec3( 0.0 );
float waterFlat = 0.0;
vec3 waveAt( vec2 p ) { vec4 t = texture2D( uRipples, p ); return vec3( ( t.rg - 0.50196 ) * 2.0, t.b ); }
float wHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float wNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( wHash( i ), wHash( i + vec2( 1, 0 ) ), f.x ), mix( wHash( i + vec2( 0, 1 ) ), wHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
/** Strands drawn out along a stream that runs to d and down: long threads next to each other, faster than the eye can follow. */
float strandOn( vec2 p, vec2 d, float y ) { float a = dot( p, vec2( - d.y, d.x ) ), l = dot( p, d ) - y; return wNoise( vec2( a * 1.6, l * 0.19 - uTime * 0.95 ) ) * 0.6 + wNoise( vec2( a * 4.4, l * 0.40 - uTime * 1.8 ) ) * 0.4; }
/** The same for any direction: measured across the stream itself its slightest bend would tear them, so it is asked along the two nearest of eight. */
float strands( vec2 p, vec2 v, float y ) {
  float k = atan( v.y, v.x ) / 0.392699, i = floor( k ), f = smoothstep( 0.3, 0.7, k - i ), a = i * 0.392699, b = a + 0.392699;
  return mix( strandOn( p, vec2( cos( a ), sin( a ) ), y ), strandOn( p, vec2( cos( b ), sin( b ) ), y ), f );
}
/** Waves that drift with the water: two copies, half a beat apart, fading into each other before either has been dragged out of shape. */
vec3 carried( vec2 p, vec2 v, float scale ) {
  float beat = 2.6, a = fract( uTime / beat ), b = fract( uTime / beat + 0.5 ), k = abs( a * 2.0 - 1.0 );
  return mix( waveAt( ( p - v * a * beat ) * scale ), waveAt( ( p - v * b * beat ) * scale + 0.37 ), k );
}
`;

const RIBBON = '#define RIBBON\nuniform vec3 uEye;\nuniform float uReach;\n';
const FRAG = /* glsl */`
#include <color_fragment>
#ifdef RIBBON
if ( distance( vWater, uEye ) < uReach * ${(2 * CELL).toFixed(1)} * 0.985 ) discard;
#endif
{
  vec2 p = vWater.xz;
  float dist = length( vViewPosition ), speed = length( vRun.xy );
  vec3 eye = normalize( ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz ); // from the water to the eye, in the world
  // How steep the sheet itself hangs.
  vec3 hang = normalize( cross( dFdx( vWater ), dFdy( vWater ) ) ); hang *= hang.y < 0.0 ? - 1.0 : 1.0;
  float fall = smoothstep( 0.90, 0.62, hang.y );
  bool sea = vKind < 0.5, lava = vKind > 3.5, swamp = vKind > 2.5 && ! lava;
  // How much of it is the sea's: where a river opens into it nobody sees a line between the two.
  float salt = sea ? 1.0 : swamp ? 0.0 : clamp( vSalt, 0.0, 1.0 );
  float close = 1.0 - smoothstep( 40.0, 260.0, dist ), mid_ = 1.0 - smoothstep( 300.0, 2200.0, dist );

  if ( lava ) {
    // A lake of it: what streams do (lava.ts), but in no hurry, and the crust stands all round it.
    float slope_ = max( length( vec2( dFdx( vDeep ), dFdy( vDeep ) ) ) / max( length( vec4( dFdx( p ), dFdy( p ) ) ) * 0.7071, 1e-3 ), 0.05 );
    Melt m = melt( p, p + vec2( wNoise( p * 0.02 ), wNoise( p * 0.02 + 9.0 ) ) * 6.0 + vec2( uTime * 0.05, uTime * 0.03 ), max( vDeep, 0.0 ) / slope_, 1.6, 0.34, 0.0, dist );
    diffuseColor = vec4( m.col, 1.0 ); waterShine = m.glow * uHeat * ( 0.92 + 0.08 * sin( uTime * 0.6 ) );
  } else {
    // ── The surface: long waves and short ones, sliding over one another; in a river they travel with it. ──
    vec3 w1, w2, w0 = waveAt( p * 0.0034 + vec2( uTime * 0.0021, - uTime * 0.0013 ) );
    // The long waves push the picture of the short ones about: from the air its tiles lay side by side on the sea in rows, like a weave.
    vec2 bent = p + w0.xy * ( sea ? 17.0 : 9.0 );
    if ( speed > 0.15 ) { w1 = carried( bent, vRun.xy, 0.075 ); w2 = carried( bent + w1.xy * 5.5 + 3.7, vRun.xy * 1.15, 0.21 ); }
    else { w1 = waveAt( bent * ( sea ? 0.021 : 0.045 ) + vec2( uTime * 0.0115, uTime * 0.0074 ) ); w2 = waveAt( ( bent.yx * vec2( 1.0, - 1.0 ) + w1.xy * 6.0 ) * 0.13 + vec2( - uTime * 0.021, uTime * 0.016 ) ); w2.xy = vec2( - w2.y, w2.x ); }
    float gust = smoothstep( 0.25, 0.8, w0.z ), rough = swamp ? 0.018 : mix( 0.045 + 0.05 * min( speed, 3.0 ), 0.115, salt );
    vec2 lean = w1.xy * 1.0 + w2.xy * 0.75 * close + w0.xy * mix( 0.2, 0.8, salt );
    lean *= rough * mix( 0.55, 1.25, gust ) * mix( 0.55, 1.0, mid_ );
    vec3 nor = normalize( hang + vec3( - lean.x, 0.0, - lean.y ) );

    // ── Its body: clear at the edge, and then the colour of its own depth. ──
    float south = smoothstep( 1500.0, 4200.0, p.y ), cold = smoothstep( -1800.0, -3800.0, p.y );
    vec3 shoal = mix( vec3( 0.070, 0.150, 0.135 ), vec3( 0.085, 0.265, 0.235 ), south ), abyss = mix( vec3( 0.012, 0.044, 0.066 ), vec3( 0.010, 0.070, 0.098 ), south );
    shoal = mix( shoal, vec3( 0.095, 0.150, 0.160 ), cold ); abyss = mix( abyss, vec3( 0.022, 0.048, 0.066 ), cold );
    shoal = mix( shoal, vec3( 0.075, 0.105, 0.080 ), 0.7 * ( 1.0 - salt ) ); abyss = mix( abyss, vec3( 0.020, 0.042, 0.042 ), 0.7 * ( 1.0 - salt ) );
    // Where the river gives up, in the Sallowfen, it carries the mud of four countries.
    float silt = sea || swamp ? 0.0 : 0.85 * ( 1.0 - smoothstep( 950.0, 1300.0, length( p - vec2( -3050.0, 3700.0 ) ) ) );
    shoal = mix( shoal, vec3( 0.098, 0.092, 0.050 ), silt ); abyss = mix( abyss, vec3( 0.038, 0.044, 0.026 ), silt );
    if ( swamp ) { shoal = vec3( 0.062, 0.066, 0.030 ); abyss = vec3( 0.026, 0.030, 0.016 ); }
    float d = max( 0.0, vDeep ), murk = 1.0 - exp( - d * ( swamp ? 2.2 : mix( speed > 0.1 ? 1.30 : 0.75, 0.24, salt ) ) );
    vec3 body = mix( shoal, abyss, murk ) * ( 0.86 + 0.28 * w1.z );

    // ── What it mirrors: sky, sun, and the dark of the land where one looks along it. ──
    float face = max( dot( nor, eye ), 0.0 ), graze = 0.02 + 0.98 * pow( 1.0 - face, 5.0 );
    graze *= swamp ? 0.55 : 0.82;
    vec3 back = reflect( - eye, nor ); back.y = abs( back.y );
    vec3 sky = mix( uSkyLow, uSkyHigh, smoothstep( 0.0, 0.62, back.y ) );
    ${PAINTED ? '// Water has a colour of its own even where it mirrors: grey sky does not make a grey lake.\n    if ( ! swamp ) sky *= mix( mix( vec3( 0.66, 0.84, 0.92 ), vec3( 0.55, 0.85, 0.86 ), south ), vec3( 0.90, 0.92, 0.82 ), silt );' : ''}
    float glint = pow( max( dot( back, uSunDir ), 0.0 ), mix( 60.0, 420.0, close ) );
    // Sparks where a small wave happens to stand right.
    float spark = smoothstep( 0.80, 0.98, w2.z * 0.6 + w1.z * 0.55 ) * pow( max( dot( back, uSunDir ), 0.0 ), 14.0 );

    // ── Foam: a lip at the shore that breathes, lines of surf further out, and white water. ──
    float foam = 0.0, rag = wNoise( p * 1.7 + uTime * 0.12 ) * 0.6 + wNoise( p * 4.3 - uTime * 0.2 ) * 0.4;
    float slope = max( length( vec2( dFdx( vDeep ), dFdy( vDeep ) ) ) / max( length( vec4( dFdx( p ), dFdy( p ) ) ) * 0.7071, 1e-3 ), 0.02 );
    float lip = d / slope; // metres from the shore, about
    if ( sea ) {
      float set_ = 0.5 + 0.5 * sin( uTime * 0.23 + p.x * 0.011 + p.y * 0.013 ), beat = uTime * 0.12 + wNoise( p * 0.021 ) * 4.0;
      for ( int i = 0; i < 3; i ++ ) {
        float t = fract( beat + float( i ) / 3.0 ), at = mix( 26.0, 0.0, t * ( 2.0 - t ) ), wide = mix( 0.7, 3.2, t );
        foam = max( foam, ( 1.0 - smoothstep( 0.0, wide, abs( lip - at ) ) ) * smoothstep( 0.0, 0.25, t ) * ( 0.35 + 0.65 * set_ ) * smoothstep( 0.95 - t * 0.7, 1.0 - t * 0.25, rag + t * 0.45 ) );
      }
      foam = max( foam, ( 1.0 - smoothstep( 0.6, 2.6 + set_ * 2.0, lip ) ) * smoothstep( 0.18, 0.5, rag ) );
      // No wave comes into a lagoon, nor to the side of a bank that looks away from the sea.
      foam *= vRun.z;
      // Out at sea a few crests break.
      foam = max( foam, smoothstep( 0.88, 0.99, w1.z ) * smoothstep( ${PAINTED ? '0.74, 0.96' : '0.55, 0.9'}, w0.z ) * smoothstep( 0.35, 0.65, rag ) * 0.75 * mid_ );
    } else if ( ! swamp ) foam = ( 1.0 - smoothstep( 0.05, 0.55 + speed * 0.12, lip ) ) * smoothstep( 0.35, 0.6, rag ) * 0.7 * smoothstep( 0.6, 2.6, speed );
    float white = sea ? 0.0 : max( vRun.z, smoothstep( 2.2, 5.0, speed ) * 0.75 ), strand = 0.0;
    if ( max( white, fall ) > 0.01 ) {
      strand = strands( p, speed > 0.05 ? vRun.xy : hang.xz, vWater.y );
      // Rapids: torn along the stream, more water than white until it goes down in earnest.
      vec3 f1 = carried( p, vRun.xy * 1.3, 0.16 );
      foam = max( foam, smoothstep( 0.98 - white * 0.44, 1.08 - white * 0.38, f1.z * 0.50 + strand * 0.55 + rag * 0.10 ) );
      // A fall: strands of white with water between them; it is white all over only where they come together.
      foam = mix( foam, 0.10 + 0.78 * smoothstep( 0.46, 0.62, strand ), fall );
      body = mix( body, mix( shoal, vec3( 0.150, 0.235, 0.240 ), 0.75 ) * ( 0.65 + 0.7 * strand ), fall );
    }
    if ( swamp ) {
      // Duckweed, pushed together by nothing in particular.
      float weed = smoothstep( 0.54, 0.62, wNoise( p * 0.11 ) * 0.6 + wNoise( p * 0.47 + 7.0 ) * 0.3 + rag * 0.12 );
      body = mix( body, vec3( 0.105, 0.135, 0.040 ) * ( 0.7 + 0.6 * rag ), weed * 0.85 ); graze *= 1.0 - weed * 0.8; glint *= 1.0 - weed; murk = max( murk, weed );
    }
    ${PAINTED ? `// Laid on with a brush: a white lip with a clean edge that breathes along the shore, a second line that comes in and thins out, white water in
    // strokes and not in crumbs, and the depth in steps one can count.
    if ( ! swamp ) {
      foam = mix( smoothstep( 0.34, 0.52, foam ) * 0.92, 0.06 + 0.80 * smoothstep( 0.50, 0.58, strand ) + 0.10 * smoothstep( 0.40, 0.44, strand ), fall );
      float aa = clamp( fwidth( lip ), 0.05, 1.5 ), torn = wNoise( p * 0.9 + uTime * 0.05 ) * 0.6 + wNoise( p * 2.7 - uTime * 0.07 ) * 0.4, lap = 0.5 + 0.5 * sin( uTime * 0.7 + wNoise( p * 0.07 ) * 9.0 ), much = sea ? 1.0 : 0.36;
      float brim = ( 0.45 + 0.8 * lap ) * much, line = lip + ( torn - 0.5 ) * 1.7 * much, next = brim + ( 1.7 + 1.5 * ( 1.0 - lap ) ) * much;
      float lace = max( 1.0 - smoothstep( brim - aa, brim + aa, line ), ( 1.0 - smoothstep( 0.0, aa + 0.05, abs( line - next ) - 0.16 * much ) ) * smoothstep( 0.40, 0.50, torn ) * ( 0.35 + 0.45 * lap ) );
      // Along a shore it comes in torn: long stretches with nothing but wet sand between them.
      if ( sea ) lace *= vRun.z * smoothstep( 0.40, 0.56, wNoise( p * 0.13 + vec2( 0.0, uTime * 0.03 ) ) * 0.55 + wNoise( p * 0.47 - uTime * 0.05 ) * 0.45 );
      // Beside a brook it stands only where the water hurries, and there not everywhere: a white line on both sides would be a drawing of a brook.
      if ( ! sea ) lace *= clamp( smoothstep( 1.1, 3.0, speed ) + vRun.z, speed > 0.1 ? 0.0 : 0.5, 1.0 ) * smoothstep( 0.46, 0.60, wNoise( p * 0.31 + 3.0 ) + 0.25 * vRun.z );
      foam = max( foam * ( sea ? 0.8 : 1.0 ), lace * ( 1.0 - smoothstep( 90.0, 240.0, dist ) ) * ( 1.0 - fall ) );
      float steps = murk * 3.5; murk = mix( murk, ( floor( steps ) + smoothstep( 0.30, 0.70, fract( steps ) ) ) / 3.5, 0.65 );
      body = mix( mix( shoal * vec3( 1.15, 1.45, 1.30 ), abyss * vec3( 0.95, 1.15, 1.15 ), murk ) * ( 0.92 + 0.16 * w1.z ), vec3( 0.135, 0.245, 0.250 ) * ( 0.62 + 0.75 * strand ), fall );
      // Light on the small waves, in long dabs.
      body += uSkyLow * mix( 0.16, 0.075, salt ) * smoothstep( 0.60, 0.66, w2.z * 0.62 + w1.z * 0.46 + ( gust - 0.5 ) * 0.34 ) * ( 1.0 - smoothstep( 25.0, mix( 105.0, 180.0, salt ), dist ) ) * ( 1.0 - foam );
    }` : ''}
    foam = clamp( foam, 0.0, 1.0 );

    diffuseColor.rgb = mix( body, ${PAINTED ? 'vec3( 0.80, 0.84, 0.82 )' : 'vec3( 0.62, 0.66, 0.66 )'}, foam );
    float mirror = graze * ( 1.0 - foam * 0.85 ) * ( 1.0 - fall * 0.7 );
    waterShine = sky * mirror + uSunCol * ( glint * mix( 0.7, 1.1, salt ) + spark * 0.35 * close ) * ( 1.0 - foam ) * ( 1.0 - fall );
    waterFlat = mirror;
    float edge = smoothstep( 0.0, 0.12, d );
    diffuseColor.a = max( max( mix( 0.30, 1.0, smoothstep( 0.05, 0.96, murk ) ), mirror ), max( foam, fall * 0.75 ) ) * mix( edge, 1.0, foam * step( 0.02, d ) );
    // From far away nobody sees the bottom, and nothing may shimmer through.
    diffuseColor.a = mix( diffuseColor.a, 1.0, smoothstep( 260.0, 1100.0, dist ) * step( 0.0, vDeep ) );
  }
}
`;

export const waterUniforms = { /** Height of the swell, metres. */ uSwell: { value: 0.32 } };

/** `ribbon`: for rivers seen from afar; it ends where the chunks near the eye have their own. */
/** The same water for very weak machines: how deep it is, which way it runs, the sky in it and a pale line along the shore. */
const PLAIN_FRAG = /* glsl */`
#include <color_fragment>
#ifdef RIBBON
if ( distance( vWater, uEye ) < uReach * ${(2 * CELL).toFixed(1)} * 0.985 ) discard;
#endif
{
  vec2 p = vWater.xz; float speed = length( vRun.xy ), d = max( 0.0, vDeep );
  bool sea = vKind < 0.5, lava = vKind > 3.5, swamp = vKind > 2.5 && ! lava; float salt = sea ? 1.0 : swamp ? 0.0 : clamp( vSalt, 0.0, 1.0 );
  if ( lava ) {
    float crack = smoothstep( 0.42, 0.72, waveAt( p * 0.022 + uTime * 0.003 ).b );
    diffuseColor = vec4( 0.050, 0.036, 0.036, 1.0 ); waterShine = mix( vec3( 0.20, 0.022, 0.002 ), vec3( 0.95, 0.30, 0.04 ), crack ) * uHeat;
  } else {
    vec3 w = speed > 0.15 ? carried( p, vRun.xy, 0.12 ) : waveAt( p * ( sea ? 0.045 : 0.09 ) + vec2( uTime * 0.0115, uTime * 0.0074 ) );
    float south = smoothstep( 1500.0, 4200.0, p.y ), cold = smoothstep( -1800.0, -3800.0, p.y );
    vec3 shoal = mix( vec3( 0.080, 0.215, 0.175 ), vec3( 0.098, 0.380, 0.305 ), south ), abyss = mix( vec3( 0.012, 0.050, 0.075 ), vec3( 0.010, 0.080, 0.112 ), south );
    shoal = mix( shoal, vec3( 0.095, 0.150, 0.160 ), cold ); abyss = mix( abyss, vec3( 0.022, 0.048, 0.066 ), cold );
    shoal = mix( shoal, vec3( 0.075, 0.105, 0.080 ), 0.6 * ( 1.0 - salt ) ); abyss = mix( abyss, vec3( 0.020, 0.042, 0.042 ), 0.6 * ( 1.0 - salt ) );
    if ( swamp ) { shoal = vec3( 0.062, 0.066, 0.030 ); abyss = vec3( 0.026, 0.030, 0.016 ); }
    float murk = 1.0 - exp( - d * ( swamp ? 2.2 : mix( speed > 0.1 ? 1.30 : 0.75, 0.24, salt ) ) );
    vec3 eye = normalize( ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz );
    float graze = 0.03 + 0.80 * pow( 1.0 - clamp( abs( eye.y ) + ( w.x + w.y ) * 0.10, 0.0, 1.0 ), 4.0 ), white = max( vRun.z * ( sea ? 0.0 : 1.0 ), smoothstep( 2.2, 5.0, speed ) * 0.75 );
    float foam = max( ( 1.0 - smoothstep( 0.05, sea ? 0.40 : 0.16, d + ( w.z - 0.5 ) * 0.25 ) ) * ( sea ? 0.7 * vRun.z : 0.3 ), white * smoothstep( 0.42, 0.66, w.z ) );
    vec3 sky = mix( uSkyLow, uSkyHigh, 0.35 ) * ( swamp ? vec3( 1.0 ) : vec3( 0.62, 0.84, 0.90 ) );
    diffuseColor.rgb = mix( mix( shoal, abyss, murk ) * ( 0.80 + 0.40 * w.z ), vec3( 0.80, 0.84, 0.82 ), foam );
    float mirror = graze * ( 1.0 - foam * 0.85 );
    waterShine = sky * mirror; waterFlat = mirror;
    diffuseColor.a = max( max( mix( 0.34, 1.0, smoothstep( 0.05, 0.96, murk ) ), mirror ), foam ) * smoothstep( 0.0, 0.12, d );
  }
}
`;
export function createWaterMaterial(ribbon = false): THREE.MeshToonMaterial {
  const m = createWorldMaterial({
    key: ribbon ? 'continent-river' : 'continent-water', surfaced: false, pall: false,
    patch: (s) => {
      Object.assign(s.uniforms, landUniforms, groundUniforms, lightUniforms, waterUniforms, { uRipples: { value: (made ??= ripples()) }, uRafts: { value: rafts() } });
      s.vertexShader = s.vertexShader.replace('attribute vec3 aFx;', VERT_PARS)
        .replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/, `vec3 transformed;\n${VERT}\nvec3 objectNormal = vec3( 0.0, 1.0, 0.0 );`)
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;')
        .replace('#include <begin_vertex>', '');
      // Its light comes from above on both sides, also for somebody who looks up from below: no turning round of the backs.
      s.fragmentShader = `#undef DOUBLE_SIDED\n${s.fragmentShader}`.replace('void main() {', `${ribbon ? RIBBON : ''}${GROUND_GLSL}\n${MELT_GLSL}\n${FRAG_PARS}\nvoid main() {`)
        .replace('#include <color_fragment>', PLAIN ? PLAIN_FRAG : FRAG)
        // The mirror is light that comes from elsewhere: it is added, not lit.
        .replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * ( 1.0 - waterFlat ) + waterShine;\n#include <opaque_fragment>');
    },
  });
  m.vertexColors = false; m.transparent = true; m.depthWrite = true; m.side = THREE.DoubleSide;
  // Otherwise three.js draws whatever is see-through and has two sides twice, first the backs and then the fronts, and looks its
  // shader up anew both times: sixty times a frame in a town by a river. Water has one skin; one pass is the same picture.
  m.forceSinglePass = true;
  return m;
}
