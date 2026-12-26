import * as THREE from 'three';
import { PLAIN } from '../../graphics.ts';
import { PAINTED, thrift, worldUniforms } from '../../materials/index.ts';
import { plainSky } from '../plainSky.ts';
import { lightUniforms } from './light.ts';

/**
 * The sky over the continent, from the horizon up: haze, clouds with the sun in them, sun, moon and
 * stars, the lights of the north, and over the Riven a wound. Drawn last, only where nothing stands in front.
 */
const VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1.0 );
  gl_Position = p.xyww;
}`;

const FRAG = /* glsl */`
varying vec3 vDir;
uniform float uTime, uCover, uAurora, uWild, uStorm, uNight, uGlow, uFlash, uDusk, uEmber;
uniform vec3 uHorizon, uMid, uHigh, uCloud, uUnder, uSunCol, uDawn;
uniform vec3 uSun, uMoon, uFlashDir;
uniform vec4 uHazeSun;
uniform vec3 uHazeDir;
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fbm( vec2 p ) { return n2( p ) * 0.50 + n2( p * 2.1 + 3.1 ) * 0.27 + n2( p * 4.4 - 7.0 ) * 0.15 + n2( p * 9.1 + 1.7 ) * 0.08; }
// The same noise bent round the horizon: P squares, and the last one fits the first.
float ring( vec2 p, float P ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); float a = mod( i.x, P ), b = mod( i.x + 1.0, P ); return mix( mix( h2( vec2( a, i.y ) ), h2( vec2( b, i.y ) ), f.x ), mix( h2( vec2( a, i.y + 1.0 ) ), h2( vec2( b, i.y + 1.0 ) ), f.x ), f.y ); }
float ball( vec2 p, float P ) { float v = abs( ring( p, P ) * 2.0 - 1.0 ); return v * ( 2.0 - v ); }
float swell( vec2 p, float P ) { return ring( p + vec2( 0.0, 31.0 ), P ) * 0.38 + ring( vec2( p.x * 0.5, p.y * 0.5 + 20.0 ), P * 0.5 ) * 0.62; }
${PAINTED ? `// Clouds are painted as the leaves are: three tones with an edge between them, and the edge is made of round dabs.
float tones( float body, float dab ) { float b = body + dab * 0.14; return mix( body, 0.16 + smoothstep( 0.36, 0.48, b ) * 0.42 + smoothstep( 0.66, 0.76, b ) * 0.40, 0.55 ); }
` : ''}void main() {
  vec3 d = normalize( vDir );
  float up = max( d.y, 0.0 );
  vec3 col = mix( uHorizon, uMid, smoothstep( 0.0, 0.20, up ) );
  col = mix( col, uHigh, smoothstep( 0.10, 0.72, up ) );
  // Evening and morning: fire along the edge of the world where the sun is, and a rose of it all around.
  float s = max( dot( d, uSun ), 0.0 ), side = dot( normalize( d.xz + 1e-5 ), normalize( uSun.xz + 1e-5 ) ) * 0.5 + 0.5;
  col = mix( col, uDawn, uGlow * exp( - up * 5.5 ) * ( 0.22 + 0.70 * side * side * side ) );

#ifndef CALM
  // Stars, fixed to the turning sky, and a band of them.
  float dark = uNight * smoothstep( 0.02, 0.22, up );
  if ( dark > 0.01 ) {
    vec3 q = d * 150.0, c = floor( q ); vec3 f = fract( q ) - 0.5;
    float dice = h2( c.xy + c.z * 17.3 ), size = h2( c.yz + c.x * 7.1 );
    float star = step( 0.982, dice ) * smoothstep( 0.34 * size + 0.12, 0.0, length( f ) ) * ( 0.65 + 0.35 * sin( uTime * ( 1.0 + size * 3.0 ) + dice * 90.0 ) );
    float band = smoothstep( 0.34, 0.0, abs( dot( d, normalize( vec3( 0.62, 0.42, 0.66 ) ) ) ) ) * fbm( d.xz * 5.0 + 9.0 );
    col += ( vec3( 0.80, 0.88, 1.0 ) * star * ( 0.35 + size ) + vec3( 0.055, 0.060, 0.090 ) * band ) * dark;
  }
  // The moon: a pale disc with seas on it.
  float m = dot( d, uMoon );
  if ( m > 0.999 && uNight > 0.01 ) col = mix( col, vec3( 0.80, 0.83, 0.90 ) * ( 0.72 + 0.36 * n2( d.xy * 90.0 + d.z * 40.0 ) ), smoothstep( 0.99945, 0.99955, m ) * uNight );
  col += vec3( 0.20, 0.25, 0.38 ) * pow( max( m, 0.0 ), 90.0 ) * uNight * 0.5;
#endif

  // The sun, and the shine of the air around it.
  float shine = ( 1.0 - uDusk ) * ( 1.0 - uNight * 0.9 );
  col += uSunCol * ( pow( s, 6.0 ) * 0.07 + pow( s, 48.0 ) * 0.20 + pow( s, 600.0 ) * 0.5 ) * shine;

#ifndef CALM
  // Curtains of light in the north.
  if ( uAurora > 0.01 && d.y > 0.02 ) {
    vec2 a = d.xz / ( d.y + 0.22 );
    float wave_ = a.x * 0.9 + 0.55 * sin( a.y * 1.3 + uTime * 0.05 ) + 0.5 * n2( vec2( a.x * 1.1 + uTime * 0.03, a.y * 0.7 ) );
    float fold = abs( fract( a.y * 0.34 + 0.22 * sin( wave_ * 1.7 + uTime * 0.07 ) + 0.12 * n2( vec2( wave_ * 2.0, uTime * 0.06 ) ) ) - 0.5 );
    float ray = 0.55 + 0.45 * n2( vec2( wave_ * 9.0, uTime * 0.22 ) ), veil = smoothstep( 0.16, 0.0, fold ) * ray + smoothstep( 0.30, 0.0, fold ) * 0.35;
    float north = smoothstep( 0.55, -0.35, d.z ) * smoothstep( 0.02, 0.22, d.y ) * smoothstep( 0.95, 0.45, d.y );
    col += mix( vec3( 0.06, 0.55, 0.32 ), vec3( 0.36, 0.14, 0.60 ), smoothstep( 0.25, 0.75, d.y + 0.25 * n2( a * 1.4 ) ) ) * veil * north * uAurora * ( 0.10 + 0.90 * uNight );
  }

  // A sky torn open: slow whirls, and through the rents something that is not a sky.
  if ( uWild > 0.01 && d.y > 0.0 ) {
    vec2 a = d.xz / ( d.y + 0.20 ); float r = length( a - vec2( 0.4, -0.3 ) ), t = uTime * 0.03, turn = 2.4 / ( 0.5 + r ) + t;
    a = mat2( cos( turn ), - sin( turn ), sin( turn ), cos( turn ) ) * ( a - vec2( 0.4, -0.3 ) );
    float w = fbm( a * 1.2 + fbm( a * 0.8 + t ) * 1.6 ), rent = smoothstep( 0.045, 0.0, abs( w - 0.5 ) ) * smoothstep( 0.02, 0.2, d.y );
    vec3 tone = mix( vec3( 0.95, 0.34, 0.16 ), vec3( 0.20, 0.72, 0.86 ), smoothstep( 0.3, 0.7, n2( a * 0.7 + 4.0 ) ) );
    col = mix( col, mix( uHigh * 0.7, vec3( 0.42, 0.20, 0.52 ), w ), 0.55 * uWild * smoothstep( 0.0, 0.3, d.y ) );
    col += tone * rent * uWild * ( 0.75 + 0.25 * sin( uTime * 0.6 + r * 3.0 ) );
  }
#endif

  if ( d.y > 0.0 ) {
    vec2 uv = d.xz / ( d.y + 0.11 ), drift = vec2( uTime * 0.0050, uTime * 0.0018 );
    vec3 lit = uCloud + uSunCol * ( 0.05 + 0.36 * pow( s, 4.0 ) ) * shine; lit = mix( lit, lit * ( 0.45 + 0.8 * uDawn ), uGlow * 0.75 );
    // Thin streaks, very high.
    float streak = smoothstep( 0.50, 0.86, fbm( vec2( uv.x * 0.30 + uv.y * 0.16, uv.y * 1.35 - uv.x * 0.2 ) + drift * 1.7 + 40.0 ) ) * smoothstep( 0.05, 0.3, d.y );
    col = mix( col, lit, streak * 0.42 * ( 1.0 - uCover * 0.6 ) );
    vec3 flare = uFlash * vec3( 0.55, 0.60, 0.85 ) * pow( max( dot( d, uFlashDir ), 0.0 ), 5.0 );
#ifdef CALM
    const float closed = 0.0;
#else
    float closed = smoothstep( 0.52, 0.82, uCover );
    if ( closed > 0.0 ) {
      // A lid from edge to edge: a broad shape first, then everything that crumbles off it.
      vec2 p = uv * 0.78 + drift, bend = vec2( n2( p * 1.3 + 5.0 ), n2( p * 1.3 + 17.0 ) ) - 0.5;
      float crumbs = fbm( p * 3.1 + bend - drift * 1.4 ), c = fbm( p * 0.62 + bend * 0.35 + 11.0 ) + ( crumbs - 0.5 ) * 0.34;
      float toSun = fbm( ( p + uHazeDir.xz * 0.20 ) * 0.62 + bend * 0.35 + 11.0 ) + ( crumbs - 0.5 ) * 0.20;
      float dense = smoothstep( 0.24, 0.52, c ), body = clamp( 0.62 + ( c - toSun ) * 3.0 - ( c - 0.24 ) * 1.15, 0.0, 1.0 );
      ${PAINTED ? 'body = tones( body, ( n2( p * 9.0 + bend * 2.0 ) - 0.5 ) * 0.9 );' : ''}
      vec3 heap = mix( uUnder, lit, smoothstep( 0.05, 0.85, body ) * 0.85 ) + flare * ( 0.4 + body );
      // Smoke is lit from below by what burns.
      heap = mix( heap, vec3( 0.62, 0.17, 0.05 ), uEmber * exp( - up * 5.0 ) * smoothstep( 0.35, 0.8, c ) * 0.55 );
      col = mix( col, heap, dense * closed * smoothstep( 0.012, 0.16, d.y ) * 0.96 );
    }
#endif
    // Heaps in three rows round the horizon, the far ones first: flat below, and above one ball upon another.
    if ( d.y < 0.55 && uDusk < 0.99 ) {
      float az = atan( d.x, d.z ) / 6.2831853 + 0.5, side = sin( atan( uSun.x, uSun.z ) - atan( d.x, d.z ) );
      for ( int k = FIRST_ROW; k < 3; k ++ ) {
        vec4 row = k == 0 ? vec4( 0.024, 0.070, 30.0, 0.50 ) : k == 1 ? vec4( 0.050, 0.135, 16.0, 0.25 ) : vec4( 0.095, 0.270, 8.0, 0.06 ); // foot, height, how many round, air before it
        float high = ( d.y - row.x ) / row.y;
        if ( high < - 0.06 || high > 1.5 ) continue;
        float P = row.z, u = az * P + uTime * 0.0022 * float( k + 1 );
        float lift = smoothstep( mix( 0.66, 0.16, uCover ), mix( 1.0, 0.72, uCover ), ring( vec2( u * 0.5, P ), P * 0.5 ) * 0.62 + ring( vec2( u, 3.0 + P ), P ) * 0.38 );
        if ( lift < 0.01 ) continue;
        // The outline: round heads, the big ones carrying small ones, and crumbs only at the very edge.
        vec2 q = vec2( u * 3.0, high * 1.7 + P );
        float r = ball( q, P * 3.0 ) * 0.62 + ball( q * 2.0 + vec2( 1.0, 3.7 ), P * 6.0 ) * 0.26, rim_ = lift * 1.12 + ( r - 0.42 ) * 0.60 * smoothstep( 0.02, 0.40, high ) - high;
#ifdef THRIFTY
        float f = rim_;
#else
        float f = rim_ + ( ball( q * 5.0 + vec2( 0.0, 4.0 ), P * 15.0 ) * 0.10 + ball( q * 11.0 + vec2( 0.0, 6.0 ), P * 33.0 ) * 0.05 - 0.07 ) * ( 1.0 - smoothstep( 0.05, 0.30, rim_ ) );
#endif
        ${PAINTED ? 'float dab = ball( q * 4.0 + vec2( 0.0, 2.3 ), P * 12.0 ) - 0.55; f += dab * 0.13 * ( 1.0 - smoothstep( 0.02, 0.26, rim_ ) );' : ''}
        float dense = smoothstep( 0.0, ${PAINTED ? '0.075 - 0.012 * float( k )' : '0.16 - 0.025 * float( k )'}, f ) * smoothstep( - 0.06, 0.05, high + ( r - 0.5 ) * 0.08 ) * smoothstep( 0.0, 0.14, lift );
        if ( dense < 0.004 ) continue;
        // Inside, light that rolls over large forms: bright on top and toward the sun, blue below, and nowhere a crease.
#ifdef THRIFTY
        float body = clamp( 0.28 + 0.58 * smoothstep( - 0.05, 0.85, high / max( lift, 0.25 ) ) + ( r - 0.45 ) * 0.34, 0.0, 1.0 ) * ( 1.0 - 0.45 * closed );
#else
        float body = clamp( 0.28 + 0.58 * smoothstep( - 0.05, 0.85, high / max( lift, 0.25 ) ) + ( swell( q, P * 3.0 ) - swell( q + vec2( side * 0.55, 0.62 ), P * 3.0 ) ) * 0.85 + ( r - 0.45 ) * 0.16, 0.0, 1.0 ) * ( 1.0 - 0.45 * closed );
#endif
        ${PAINTED ? 'body = tones( body, dab );' : ''}
        vec3 heap = mix( uUnder, lit, smoothstep( 0.05, 0.95, body ) ) + uSunCol * ( 0.08 * smoothstep( 0.7, 1.0, body ) + pow( s, 10.0 ) * ( 1.0 - smoothstep( 0.0, 0.3, f ) ) * 0.7 ) * shine + flare * ( 0.3 + body );
        heap = mix( heap, vec3( 0.62, 0.17, 0.05 ), uEmber * ( 1.0 - smoothstep( 0.0, 0.5, high ) ) * 0.5 );
        col = mix( col, mix( heap, mix( uHorizon, uMid, 0.4 ), row.w ), dense * 0.97 );
      }
    }
  }
  // At the horizon the sky is the haze: the land fades into exactly this.
  float seam = 1.0 - smoothstep( - 0.01, 0.075, d.y );
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec4 air = linearToOutputTexel( vec4( uHorizon, 1.0 ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( air.rgb, uHazeSun.rgb, uHazeSun.a * pow( max( dot( d, uHazeDir ), 0.0 ), 6.0 ) ), seam * seam );
}`;

export interface Sky { readonly mesh: THREE.Mesh; readonly u: Record<string, THREE.IUniform>; dispose(): void }

/** `calm`: no night, no northern lights, no wound and no lid of clouds, ever: then nobody has to work them out. */
export function createContinentSky(calm = false): Sky {
  const colour = (c: string): THREE.IUniform => ({ value: new THREE.Color(c) }), num = (v = 0): THREE.IUniform => ({ value: v }), dir = (): THREE.IUniform => ({ value: new THREE.Vector3(0, 1, 0) });
  const mat = new THREE.ShaderMaterial({
    name: 'continent-sky', vertexShader: VERT, fragmentShader: PLAIN ? plainSky('uHigh') : `${calm ? '#define CALM\n' : ''}${thrift.on ? '#define THRIFTY\n' : ''}#define FIRST_ROW ${thrift.on ? 1 : 0}\n${FRAG}`, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTime: worldUniforms.uTime, uHazeSun: worldUniforms.uHazeSun, uHazeDir: worldUniforms.uHazeDir, uSunCol: lightUniforms.uSunCol, uNight: lightUniforms.uNight,
      uCover: num(0.4), uAurora: num(), uWild: num(), uStorm: num(), uGlow: num(), uFlash: num(), uDusk: num(), uEmber: num(),
      uHorizon: colour('#b6c3c4'), uMid: colour('#9dbacb'), uHigh: colour('#5788b4'), uCloud: colour('#ece7da'), uUnder: colour('#8d98a4'), uDawn: colour('#ff9a5a'), uSun: dir(), uMoon: dir(), uFlashDir: dir(),
    },
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), mat);
  mesh.name = 'sky'; mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.matrixAutoUpdate = false;
  return { mesh, u: mat.uniforms, dispose() { mesh.geometry.dispose(); mat.dispose(); } };
}
