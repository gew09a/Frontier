import * as THREE from 'three';
import { createWorldMaterial } from '../../materials/index.ts';
import { landUniforms } from './ground.ts';
import { lightUniforms } from './light.ts';

/**
 * What people walk on. Not a picture laid over the ground but stones that lie the way they were laid and earth that is worn
 * where the wheels go. Calm on purpose: little contrast in the joints, one stone a shade warmer than the next. `aSort` says
 * which, `aWay` what is known about the place:
 *   0 carriageway with kerbs: metres to the kerb (negative)   3 market place of a city: across, along, metres to its edge, 0
 *   1 kerb, edging: nothing                                   4 trodden path, 5 gravel, 6 dug soil, 7 cobbled yard: metres to its edge
 *   2 footway: metres from the kerb, metres along it          8 rings of stone round a well: metres from the middle, metres round it
 *   9 lane or yard of earth: to its edge, to the middle       11 the gutter: to its edge, metres along it
 *   10 cobbles without a kerb: to their edge, to the middle   12 ploughed, 13 stubble, 14 mown: to the edge, along, across
 */
const VERT = /* glsl */`
attribute vec4 aWay;
attribute float aSort;
varying vec4 vWay;
varying float vSort;
varying vec3 vGround;
`;
const PARS = /* glsl */`
varying vec4 vWay;
varying float vSort;
varying vec3 vGround;
uniform sampler2D uNear;
uniform vec4 uNearAt;
uniform float uNight;
float pHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec2 pHash2( vec2 p ) { return vec2( pHash( p ), pHash( p + 17.3 ) ); }
float pNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( pHash( i ), pHash( i + vec2( 1, 0 ) ), f.x ), mix( pHash( i + vec2( 0, 1 ) ), pHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
/** Stones in rows: \`d\` metres to the nearest joint, \`id\` which stone. Every row is shifted, and no two stones are of one length. */
struct Stone { float d; float id; vec2 to; };
Stone laid( vec2 p, vec2 size ) {
  float r = floor( p.y / size.y ), fy = p.y - r * size.y, x = p.x / size.x + pHash( vec2( r, 3.7 ) ) * 7.0 + 0.16 * sin( p.x / size.x * 2.7 + r * 1.9 ), c = floor( x ), fx = ( x - c ) * size.x;
  vec2 e = min( vec2( fx, fy ), size - vec2( fx, fy ) );
  return Stone( min( e.x, e.y ), pHash( vec2( c, r ) ), vec2( fx, fy ) / size - 0.5 );
}
/** Stones as they came out of the river: rounded, of every size, fitted. */
Stone cobble( vec2 p, float size ) {
  vec2 q = p / size, i = floor( q ), f = fract( q ), best = vec2( 0.0 ), cell = vec2( 0.0 ); float d = 9.0;
  for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( float( x ), float( y ) ), o = 0.5 + 0.36 * ( pHash2( i + g ) - 0.5 ) * 2.0, r = g + o - f; float l = dot( r, r ); if ( l < d ) { d = l; best = r; cell = i + g; } }
  float e = 9.0;
  for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( float( x ), float( y ) ), o = 0.5 + 0.36 * ( pHash2( i + g ) - 0.5 ) * 2.0, r = g + o - f; if ( dot( r - best, r - best ) > 0.0001 ) e = min( e, dot( 0.5 * ( best + r ), normalize( r - best ) ) ); }
  return Stone( e * size, pHash( cell ), - best );
}
vec3 pTilt = vec3( 0.0 );
/** One stone: its own shade, darker in the joint, rounded towards it. \`w\` half a joint, \`fine\` fades with distance. */
vec3 face( Stone s, vec3 c, float w, float fine, float vary ) {
  float in_ = smoothstep( w * 0.4, w * 2.1, s.d ), edge = 1.0 - smoothstep( w, w * 5.0, s.d );
  pTilt = vec3( s.to.x, 0.0, s.to.y ) * edge * 0.55 * fine;
  c *= 1.0 + ( s.id - 0.5 ) * vary * ( 0.35 + 0.65 * fine );
  c = mix( c, c * vec3( 1.05, 1.0, 0.92 ), step( 0.72, s.id ) * 0.7 );
  return c * mix( 0.93, mix( 0.62, 1.0, in_ ), fine );
}
`;
const FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vGround.xz; float dist = vViewPosition.z, near_ = 1.0 - smoothstep( 26.0, 95.0, dist ), fine = 1.0 - smoothstep( 9.0, 42.0, dist );
  float n = pNoise( wp * 0.33 ), m = pNoise( wp * 1.7 + 4.0 ), wide = pNoise( wp * 0.071 + 9.0 ), sort = floor( vSort + 0.5 ), rag = pNoise( wp * 2.6 ) * 0.62 + pNoise( wp * 7.0 ) * 0.38;
  vec3 c = vec3( 0.2 ); float gloss = 0.35;
  if ( sort < 0.5 ) {
    float e = - vWay.x;
    // Along the kerb a gutter of flat stones, darker where the water stands.
    if ( e < 0.42 ) { c = face( laid( vec2( vWay.y, e ), vec2( 0.62, 0.42 ) ), vec3( 0.150, 0.138, 0.118 ), 0.014, fine, 0.22 ); gloss = 0.7; c *= 0.86 + 0.14 * smoothstep( 0.0, 0.3, e ); }
    else {
      Stone s = cobble( wp + 0.05 * vec2( n, m ), 0.245 );
      c = face( s, mix( vec3( 0.176, 0.158, 0.132 ), vec3( 0.226, 0.206, 0.174 ), 0.65 * n + 0.35 * wide ), 0.012, fine, 0.24 );
      // Where the wheels go stones are polished; in between and at the edges earth and a little moss lie in the joints.
      float track = 1.0 - smoothstep( 0.18, 0.62, abs( e - 1.55 - 0.35 * ( n - 0.5 ) ) ), dirt = smoothstep( 0.50, 0.86, m * 0.6 + wide * 0.55 ) * ( 1.0 - track * 0.8 );
      c = mix( c, c * 1.10 + 0.006, track * 0.6 ); c = mix( c, vec3( 0.150, 0.120, 0.084 ), dirt * 0.46 ); gloss = 0.35 + 0.35 * track;
    }
  } else if ( sort < 1.5 ) { c = vColor.rgb * ( 0.94 + 0.12 * m ); gloss = 0.4;
  } else if ( sort < 2.5 ) {
    // A pattern has no business where two of them meet at a corner: there the slabs are cut to fit.
    float torn = smoothstep( 0.55, 1.2, max( abs( dFdx( vWay.y ) ), abs( dFdy( vWay.y ) ) ) / max( length( fwidth( wp ) ), 0.0005 ) - 1.6 );
    Stone s = laid( vec2( vWay.y, vWay.x - 0.3 ), vec2( 0.92, 0.565 ) );
    c = face( s, mix( vec3( 0.252, 0.234, 0.198 ), vec3( 0.292, 0.272, 0.230 ), n ), 0.011, fine * ( 1.0 - torn ), 0.20 );
    // Moss in the joints by the wall, where nobody walks.
    float moss = smoothstep( -0.55, -0.05, vWay.z ) * smoothstep( 0.42, 0.75, rag ); c = mix( c, vec3( 0.098, 0.112, 0.050 ), moss * 0.62 ); gloss = 0.4;
  } else if ( sort < 3.5 ) {
    float edge = - vWay.z; vec2 p = vWay.xy;
    if ( edge < 1.75 ) { bool side = abs( vWay.w ) > 0.5; c = face( laid( side ? p.yx : p, vec2( 0.95, 0.585 ) ), mix( vec3( 0.258, 0.240, 0.203 ), vec3( 0.296, 0.276, 0.234 ), n ), 0.011, fine, 0.18 ); }
    else {
      // Fields of small stones between bands of slabs, as wide as a stall.
      vec2 q = ( p + 1.9 ) / 3.8, i = floor( q ), f = ( fract( q ) - 0.5 ) * 3.8; float b = 1.9 - max( abs( f.x ), abs( f.y ) );
      if ( b < 0.30 ) c = face( laid( abs( f.x ) > abs( f.y ) ? p.yx : p, vec2( 0.86, 3.8 ) ), vec3( 0.300, 0.279, 0.236 ), 0.010, fine, 0.14 ) * mix( 1.0, 0.62 + 0.38 * smoothstep( 0.0, 0.03, min( b, 0.30 - b ) ), fine );
      else { mat2 t = mod( i.x + i.y, 2.0 ) < 0.5 ? mat2( 0.707, 0.707, -0.707, 0.707 ) : mat2( 0.707, -0.707, 0.707, 0.707 ); Stone s = laid( t * f + i * 3.1, vec2( 0.30, 0.21 ) ); c = face( s, mix( vec3( 0.196, 0.178, 0.150 ), vec3( 0.234, 0.214, 0.180 ), n ), 0.011, fine, 0.26 ); }
    }
    c = mix( c, vec3( 0.165, 0.138, 0.100 ), smoothstep( 0.56, 0.86, m * 0.55 + wide * 0.55 ) * 0.30 );
  } else if ( sort > 11.5 ) {
    // The open field: furrows along the strip, and at its edge the grass that nobody ploughs because it is the boundary.
    if ( vWay.x > - 0.34 * rag ) discard;
    float w = vWay.z + 0.05 * ( m - 0.5 ), f = w * 11.4, ridge_ = sin( f );
    if ( sort < 12.5 ) { c = mix( vec3( 0.094, 0.066, 0.043 ), vec3( 0.136, 0.099, 0.066 ), 0.5 * m + 0.5 * wide ); c *= mix( 1.0, 0.84 + 0.20 * ridge_, fine ); pTilt = vec3( 0.0, 0.0, 0.0 ); float clod = pNoise( wp * 5.0 ); c *= 0.92 + 0.16 * clod; gloss = 0.16; }
    else if ( sort < 13.5 ) { c = mix( vec3( 0.250, 0.196, 0.104 ), vec3( 0.318, 0.254, 0.138 ), 0.5 * m + 0.5 * wide ); float stalk = smoothstep( 0.35, 0.95, ridge_ ) * smoothstep( 0.3, 0.7, pNoise( vec2( vWay.y * 9.0, w * 3.0 ) ) ); c = mix( c * 0.86, c * 1.16, mix( 0.5, stalk, fine ) ); gloss = 0.12; }
    else { float swath = 0.5 + 0.5 * sin( w * 2.7 ); c = mix( vec3( 0.142, 0.158, 0.062 ), vec3( 0.196, 0.200, 0.088 ), swath * 0.7 + 0.3 * m ); gloss = 0.12; }
    c *= mix( 0.86, 1.0, smoothstep( 0.0, 0.5, - vWay.x ) );
  } else if ( sort > 10.5 ) {
    // The gutter: long stones on edge, sunk, and always a little wet.
    if ( vWay.x > 0.02 - 0.10 * rag ) discard;
    c = face( laid( vec2( vWay.y, vWay.x * 2.0 ), vec2( 0.46, 0.31 ) ), vec3( 0.122, 0.112, 0.096 ), 0.013, fine, 0.26 ); gloss = 0.85;
    float wet = smoothstep( 0.42, 0.7, pNoise( vec2( vWay.y * 0.5, 3.0 ) ) ); c *= 1.0 - 0.28 * wet;
  } else if ( sort > 9.5 ) {
    // Cobbles from wall to wall. Towards the houses there are fewer of them, and the last ones lie by themselves in the earth.
    Stone s = cobble( wp + 0.07 * vec2( n, m ), 0.265 );
    float inn = - vWay.x + ( rag - 0.5 ) * 0.7; if ( s.id > smoothstep( -0.28, 0.62, inn ) + 0.02 ) discard;
    c = face( s, mix( vec3( 0.168, 0.150, 0.124 ), vec3( 0.224, 0.203, 0.170 ), 0.6 * n + 0.4 * wide ), 0.015, fine, 0.32 );
    float track = 1.0 - smoothstep( 0.2, 0.6, abs( vWay.y - 0.95 - 0.35 * ( n - 0.5 ) ) ), dirt = smoothstep( 0.46, 0.84, m * 0.55 + wide * 0.6 ) * ( 1.0 - track * 0.7 );
    // Polished where everybody goes; elsewhere earth, straw and moss fill the joints, and here and there a stone has been missing for years.
    c = mix( c, c * 1.12 + 0.006, track * 0.6 ); c = mix( c, vec3( 0.142, 0.112, 0.077 ), dirt * 0.55 ); if ( s.id < 0.035 ) { c = vec3( 0.128, 0.100, 0.070 ); pTilt = vec3( 0.0 ); }
    float moss = ( 1.0 - smoothstep( 0.1, 1.0, inn ) ) * smoothstep( 0.40, 0.72, m ) * ( 1.0 - smoothstep( 0.012, 0.06, s.d ) * 0.6 ); c = mix( c, vec3( 0.088, 0.102, 0.044 ), moss * 0.55 ); gloss = 0.32 + 0.4 * track;
  } else if ( sort > 8.5 ) {
    // Earth. Two ruts where wheels go, a little grass between them if few do, stones that work their way up every winter, and water in the hollows.
    float e = - vWay.x; if ( e < 0.75 * rag - 0.12 ) discard;
    float in_ = smoothstep( 0.0, 1.0, e - ( rag - 0.5 ) * 0.6 ), side = vWay.y - 0.74 - 0.3 * ( n - 0.5 ), rut = ( 1.0 - smoothstep( 0.10, 0.34, abs( side ) ) ) * step( vWay.y, 4.0 );
    c = mix( vec3( 0.140, 0.104, 0.070 ), vec3( 0.206, 0.158, 0.108 ), 0.55 * n + 0.45 * m ); c *= mix( 0.80, 1.0, in_ ) * ( 1.0 - 0.26 * rut ) * ( 0.95 + 0.10 * pNoise( wp * 6.0 ) );
    pTilt = vec3( 0.0 ); gloss = 0.2 + 0.25 * rut;
    Stone s = cobble( wp, 0.36 ); float up_ = step( 0.90, s.id + 0.34 * ( pNoise( wp * 0.5 + 7.0 ) - 0.5 ) ) * smoothstep( 0.02, 0.06, s.d ); if ( up_ > 0.0 ) { vec3 k = face( s, vec3( 0.198, 0.178, 0.146 ), 0.03, fine, 0.3 ); c = mix( c, k, up_ * 0.85 * near_ ); pTilt *= up_; }
    float green_ = smoothstep( 0.52, 0.74, m * 0.6 + n * 0.5 ) * ( 1.0 - smoothstep( 0.12, 0.42, vWay.y ) ) * step( vWay.y, 4.0 ) + ( 1.0 - in_ ) * 0.7 * smoothstep( 0.35, 0.65, m ); c = mix( c, vec3( 0.096, 0.112, 0.046 ), clamp( green_, 0.0, 1.0 ) * 0.62 );
    float pool = smoothstep( 0.63, 0.69, pNoise( wp * 0.62 + 31.0 ) * 0.72 + 0.28 * max( rut, 0.45 * step( 4.0, vWay.y ) ) ) * in_; c = mix( c, vec3( 0.070, 0.072, 0.070 ), pool * 0.86 ); pTilt *= 1.0 - pool; gloss = mix( gloss, 1.25, pool );
  } else if ( sort > 7.5 ) {
    float r = vWay.x; c = face( laid( vec2( vWay.y, r ), vec2( 0.52, 0.42 ) ), mix( vec3( 0.246, 0.226, 0.190 ), vec3( 0.300, 0.278, 0.236 ), step( 0.5, fract( r / 0.84 ) ) ), 0.012, fine, 0.18 );
  } else {
    // Ground with an edge that frays: grass comes in, stones lie out.
    if ( vWay.x > - 0.62 * rag + 0.10 ) discard;
    float in_ = smoothstep( 0.1, 0.9, - vWay.x + ( rag - 0.5 ) * 0.5 );
    vec3 earth = mix( vec3( 0.148, 0.112, 0.076 ), vec3( 0.206, 0.160, 0.112 ), 0.6 * n + 0.4 * m );
    c = earth * mix( 0.80, 1.0, in_ ); gloss = 0.2;
    if ( sort > 4.5 && sort < 5.5 ) { Stone s = cobble( wp, 0.115 ); c = mix( earth, face( s, vec3( 0.232, 0.208, 0.170 ), 0.012, fine, 0.42 ), ( 0.52 + 0.3 * n ) * in_ ); }
    else if ( sort > 5.5 && sort < 6.5 ) { c = mix( vec3( 0.066, 0.048, 0.033 ), vec3( 0.094, 0.070, 0.047 ), m ); c *= mix( 1.0, 0.86 + 0.14 * sin( wp.x * 9.0 + n * 3.0 ), fine * 0.5 ); }
    else if ( sort > 6.5 ) { Stone s = cobble( wp, 0.42 ); float there = smoothstep( 0.30, 0.52, 0.55 * n + 0.45 * wide + 0.25 * ( s.id - 0.5 ) ) * in_; vec3 k = pTilt; c = mix( earth, face( s, vec3( 0.206, 0.186, 0.154 ), 0.022, fine, 0.26 ), there ); pTilt = mix( k, pTilt, there ); }
  }
  c *= vec3( 1.13, 1.09, 1.03 ) * ( 0.90 + 0.20 * wide );
  // What lamps and fires throw on it, as on the ground beside it (ground.ts).
  vec2 q = ( wp - uNearAt.xy ) * uNearAt.w; if ( max( abs( q.x - 0.5 ), abs( q.y - 0.5 ) ) < 0.49 ) { float a = texture2D( uNear, q ).a; c += ( c + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * a * a * ( 0.7 + 3.4 * uNight ); }
  diffuseColor.rgb = c;
  sPos = vGround; sSlope = pTilt * near_; sGloss = gloss * 0.7;
}
`;
export function createPavingMaterial(): THREE.MeshToonMaterial {
  const m = createWorldMaterial({
    key: 'town-paving', surfaced: false,
    patch: (s) => {
      Object.assign(s.uniforms, { uNear: landUniforms.uNear, uNearAt: landUniforms.uNearAt, uNight: lightUniforms.uNight });
      s.vertexShader = s.vertexShader.replace('void main() {', `${VERT}\nvoid main() {`)
        // From far off the land is drawn in larger squares: a street lies a little higher there, or a hill would come up through it.
        .replace('#include <project_vertex>', 'vWay = aWay; vSort = aSort; vGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\ntransformed.y += 0.42 * smoothstep( 90.0, 340.0, distance( vGround, cameraPosition ) );\n#include <project_vertex>');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${PARS}\nvoid main() {`).replace('#include <color_fragment>', FRAG);
    },
  });
  m.polygonOffset = true; m.polygonOffsetFactor = -1.5; m.polygonOffsetUnits = -4;
  return m;
}
