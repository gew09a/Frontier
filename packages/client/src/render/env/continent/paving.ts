import * as THREE from 'three';
import { PLAIN } from '../../graphics.ts';
import { BUILDS, createWorldMaterial, LAND_GLSL, PAINTED } from '../../materials/index.ts';
import { LATE } from '../../order.ts';
import { BUILT, OTHER } from '../../materials/way.ts';
import { DIRT_GLSL, landUniforms } from './ground.ts';
import { lightUniforms } from './light.ts';

/**
 * What people walk on. Not a picture laid over the ground but stones that lie the way they were laid and earth that is worn
 * where the wheels go. Calm on purpose: little contrast in the joints, one stone a shade warmer than the next. `aSort` says
 * which, `aWay` what is known about the place:
 *   1 single slabs and edging: nothing                        8 rings of stone round a well: metres from the middle, metres round it
 *   4 trodden path, 5 gravel, 6 dug soil, 7 cobbled yard:     9 lane or yard of earth: to its edge, to the middle
 *     metres to its edge                                      10 cobbles: to their edge, to the middle; 11 the gutter: to its edge, along it
 *   12 ploughed, 13 stubble, 14 mown: to the edge, along, across
 * The colour of a corner is what the stones of the country make of all that; where there is earth (4 to 7, and 9) it is the colour of the
 * land there, and the earth is the same as on every road and track outside (ground.ts). So a lane has no edge of its own: the sheet ends
 * where the ground below is still bare, and what frays towards the grass is the ground.
 */
/** Metres from stone to stone: in a street, in a yard, the loose ones in earth. And how deep the joints are. */
const [SETT, YARD, LOOSE, JOINT] = BUILT === 'paint' ? ['0.215', '0.30', '0.24', '0.46'] : BUILDS ? ['0.15', '0.21', '0.17', '0.42'] : ['0.265', '0.42', '0.36', '0.62'];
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
${LAND_GLSL}
${DIRT_GLSL}float pHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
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
  pTilt = vec3( s.to.x, 0.0, s.to.y ) * edge * ${BUILT === 'paint' ? '0.30' : '0.55'} * fine;
  c *= 1.0 + ( s.id - 0.5 ) * vary * ( 0.35 + 0.65 * fine );
  ${BUILT === 'paint' ? `// Painted: one stone warm, the next one cool, the crown of each a little lighter, and the shade between them brown and not black.
  float hue = fract( s.id * 7.31 ); c *= mix( vec3( 1.10, 1.0, 0.84 ), vec3( 0.92, 0.99, 1.13 ), smoothstep( 0.25, 0.85, hue ) );
  c *= mix( 1.0, 0.90 + 0.20 * smoothstep( w * 1.5, w * 7.0, s.d ), fine );
  return mix( c * 0.93, mix( c * vec3( 0.52, 0.44, 0.38 ), c, in_ ), fine );` : `c = mix( c, c * vec3( 1.05, 1.0, 0.92 ), step( 0.72, s.id ) * 0.7 );
  return c * mix( 0.93, mix( ${JOINT}, 1.0, in_ ), fine );`}
}
`;
const FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vGround.xz; float dist = vViewPosition.z, near_ = 1.0 - smoothstep( 26.0, 95.0, dist ), fine = 1.0 - smoothstep( 9.0, 42.0, dist );
  float n = pNoise( wp * 0.33 ), m = pNoise( wp * 1.7 + 4.0 ), wide = pNoise( wp * 0.071 + 9.0 ), sort = floor( vSort + 0.5 ), rag = pNoise( wp * 2.6 ) * 0.62 + pNoise( wp * 7.0 ) * 0.38;${BUILDS ? ' rag = rag * 0.62 + mix( 0.19, pNoise( wp * 15.0 ) * 0.24 + pNoise( wp * 31.0 ) * 0.14, fine );' : ''}
  vec3 c = vec3( 0.2 ); float gloss = 0.35;
  // As the ground has it, whichever look the world has.
  vec3 land_ = wayLand( vColor.rgb );
  if ( sort < 1.5 ) { c = vColor.rgb * ( 0.94 + 0.12 * m ); gloss = 0.4;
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
    Stone s = cobble( wp + 0.07 * vec2( n, m ), ${SETT} );
    float inn = - vWay.x + ( rag - 0.5 ) * 0.7; if ( s.id > smoothstep( -0.28, 0.62, inn ) + 0.02 ) discard;
    c = face( s, mix( vec3( 0.168, 0.150, 0.124 ), vec3( 0.224, 0.203, 0.170 ), 0.6 * n + 0.4 * wide ), ${BUILDS ? '0.009' : '0.015'}, fine, ${BUILT === 'paint' ? '0.40' : BUILDS ? '0.62' : '0.32'} );
    float track = 1.0 - smoothstep( 0.2, 0.6, abs( vWay.y - 0.95 - 0.35 * ( n - 0.5 ) ) ), dirt = smoothstep( 0.46, 0.84, m * 0.55 + wide * 0.6 ) * ( 1.0 - track * 0.7 );
    // Polished where everybody goes; elsewhere earth, straw and moss fill the joints, and here and there a stone has been missing for years.
    c = mix( c, c * 1.12 + 0.006, track * 0.6 ); c = mix( c, vec3( 0.142, 0.112, 0.077 ), dirt * 0.55 ); if ( s.id < 0.035 ) { c = vec3( 0.128, 0.100, 0.070 ); pTilt = vec3( 0.0 ); }
    float moss = ( 1.0 - smoothstep( 0.1, 1.0, inn ) ) * smoothstep( 0.40, 0.72, m ) * ( 1.0 - smoothstep( 0.012, 0.06, s.d ) * 0.6 ); c = mix( c, vec3( 0.088, 0.102, 0.044 ), moss * 0.55 ); gloss = 0.32 + 0.4 * track;
  } else if ( sort > 8.5 ) {
    // Earth. Two ruts where wheels go, a little grass between them if few do, stones that work their way up every winter, and water in the hollows.
    float e = - vWay.x; if ( e < 0.75 * rag - 0.12 ) discard;
    float in_ = smoothstep( 0.0, 1.0, e - ( rag - 0.5 ) * 0.6 ), side = vWay.y - 0.74 - 0.3 * ( n - 0.5 ), rut = ( 1.0 - smoothstep( 0.10, 0.34, abs( side ) ) ) * step( vWay.y, 4.0 );
    #ifdef LAND_DUST
    c = landDirt( land_, clamp( 0.40 * n + 0.35 * m + 0.35 * wide - 0.02, 0.0, 1.0 ), landSnow( land_ ), landSnow( land_ ), rut * 0.6 + 0.2 ) * ( 1.0 - 0.26 * rut ) * ( 0.95 + 0.10 * pNoise( wp * 6.0 ) );
    #else
    c = mix( vec3( 0.140, 0.104, 0.070 ), vec3( 0.206, 0.158, 0.108 ), 0.55 * n + 0.45 * m ); c *= mix( 0.80, 1.0, in_ ) * ( 1.0 - 0.26 * rut ) * ( 0.95 + 0.10 * pNoise( wp * 6.0 ) );
    #endif
    pTilt = vec3( 0.0 ); gloss = 0.2 + 0.25 * rut;
    Stone s = cobble( wp, ${LOOSE} ); float up_ = step( 0.90, s.id + 0.34 * ( pNoise( wp * 0.5 + 7.0 ) - 0.5 ) ) * smoothstep( 0.02, 0.06, s.d ); if ( up_ > 0.0 ) { 
      #ifdef LAND_DUST
      // Of the same dust as the earth round them, only washed.
      vec3 grey = mix( vec3( 0.198, 0.178, 0.146 ), c * 0.92 + 0.012, 0.6 );
      #else
      vec3 grey = vec3( 0.198, 0.178, 0.146 );
      #endif
      vec3 k = face( s, grey, 0.03, fine, 0.3 ); c = mix( c, k, up_ * 0.85 * near_ ); pTilt *= up_; }
    float green_ = smoothstep( 0.52, 0.74, m * 0.6 + n * 0.5 ) * ( 1.0 - smoothstep( 0.12, 0.42, vWay.y ) ) * step( vWay.y, 4.0 )
    #ifndef LAND_DUST
      + ( 1.0 - in_ ) * 0.7 * smoothstep( 0.35, 0.65, m )
    #endif
      ; c = mix( c, vec3( 0.096, 0.112, 0.046 ), clamp( green_, 0.0, 1.0 ) * 0.62 );
    float pool = smoothstep( 0.68, 0.74, pNoise( wp * 0.62 + 31.0 ) * 0.72 + 0.28 * max( rut, 0.45 * step( 4.0, vWay.y ) ) ) * in_; c = mix( c, vec3( 0.088, 0.076, 0.060 ), pool * 0.62 ); pTilt *= 1.0 - pool; gloss = mix( gloss, 1.25, pool );
  } else if ( sort > 7.5 ) {
    float r = vWay.x; c = face( laid( vec2( vWay.y, r ), vec2( 0.52, 0.42 ) ), mix( vec3( 0.246, 0.226, 0.190 ), vec3( 0.300, 0.278, 0.236 ), step( 0.5, fract( r / 0.84 ) ) ), 0.012, fine, 0.18 );
  } else {
    // Ground with an edge that frays: grass comes in, stones lie out.
    if ( vWay.x > - 0.62 * rag + 0.10 ) discard;
    float in_ = smoothstep( 0.1, 0.9, - vWay.x + ( rag - 0.5 ) * 0.5 );
    #ifdef LAND_DUST
    vec3 earth = landDirt( land_, clamp( 0.40 * n + 0.35 * m + 0.35 * wide - 0.02, 0.0, 1.0 ), landSnow( land_ ), landSnow( land_ ), 0.3 ); c = earth;
    #else
    vec3 earth = mix( vec3( 0.148, 0.112, 0.076 ), vec3( 0.206, 0.160, 0.112 ), 0.6 * n + 0.4 * m ); c = earth * mix( 0.80, 1.0, in_ );
    #endif
    gloss = 0.2;
    if ( sort > 4.5 && sort < 5.5 ) { Stone s = cobble( wp, 0.115 ); c = mix( earth, face( s, vec3( 0.232, 0.208, 0.170 ), 0.012, fine, 0.42 ), ( 0.52 + 0.3 * n ) * in_ ); }
    else if ( sort > 5.5 && sort < 6.5 ) { c = mix( vec3( 0.066, 0.048, 0.033 ), vec3( 0.094, 0.070, 0.047 ), m ); c *= mix( 1.0, 0.86 + 0.14 * sin( wp.x * 9.0 + n * 3.0 ), fine * 0.5 ); }
    else if ( sort > 6.5 ) { Stone s = cobble( wp, ${YARD} ); float there = smoothstep( 0.30, 0.52, 0.55 * n + 0.45 * wide + 0.25 * ( s.id - 0.5 ) ) * in_; vec3 k = pTilt; c = mix( earth, face( s, vec3( 0.206, 0.186, 0.154 ), 0.022, fine, 0.26 ), there ); pTilt = mix( k, pTilt, there ); }
  }
  #ifdef LAND_DUST
  if ( sort > 9.5 || ( sort > 7.5 && sort < 8.5 ) ) c *= vColor.rgb * vec3( 1.13, 1.09, 1.03 ) * ( 0.90 + 0.20 * wide );
  #else
  if ( sort > 1.5 ) c *= vColor.rgb;
  c *= vec3( 1.13, 1.09, 1.03 ) * ( 0.90 + 0.20 * wide );
  #endif
  // What lamps and fires throw on it, as on the ground beside it (ground.ts).
  vec2 q = ( wp - uNearAt.xy ) * uNearAt.w; if ( max( abs( q.x - 0.5 ), abs( q.y - 0.5 ) ) < 0.49 ) { float a = texture2D( uNear, q ).a; c += ( c + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * a * a * ( ${OTHER ? '0.04 + 4.06' : '0.7 + 3.4'} * uNight ); }
  diffuseColor.rgb = c;
  sPos = vGround; sSlope = pTilt * near_; sGloss = gloss * 0.7;
}
`;
/** The same streets for very weak machines: every sort in its own colour with one picture of cobbles or earth on it, and the same edges, a little less torn. */
const PLAIN_FRAG = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vGround.xz; float sort = floor( vSort + 0.5 );
  bool soft = ( sort > 8.5 && sort < 9.5 ) || sort > 11.5 || ( sort > 1.5 && sort < 6.5 && abs( sort - 5.0 ) > 0.5 );
  Surf s = surfFlat( soft ? SURF_EARTH : SURF_COBBLE, wp, sort < 1.5 ? 0.8 : 1.0 ); float rag = s.h, n = texture( uSurfTint, vec3( wp / 29.0, float( SURF_EARTH ) ) ).a;
  vec3 c = vColor.rgb, land_ = wayLand( vColor.rgb );
  #ifdef LAND_DUST
  vec3 earth = landDirt( land_, n, landSnow( land_ ), landSnow( land_ ), 0.3 );
  #else
  vec3 earth = mix( vec3( 0.148, 0.112, 0.076 ), vec3( 0.206, 0.160, 0.112 ), n );
  #endif
  if ( sort > 11.5 ) { if ( vWay.x > - 0.34 * rag ) discard; float f = 0.5 + 0.5 * sin( vWay.z * 11.4 ); c = sort < 12.5 ? vec3( 0.115, 0.083, 0.055 ) * ( 0.8 + 0.3 * f ) : sort < 13.5 ? vec3( 0.284, 0.225, 0.121 ) * ( 0.85 + 0.25 * f ) : vec3( 0.170, 0.180, 0.075 ); }
  else if ( sort > 10.5 ) { if ( vWay.x > 0.02 - 0.10 * rag ) discard; c = vec3( 0.110, 0.101, 0.086 ); }
  else if ( sort > 9.5 ) { if ( - vWay.x < 0.35 * rag - 0.1 ) discard; c = mix( vec3( 0.168, 0.150, 0.124 ), vec3( 0.224, 0.203, 0.170 ), n ); }
  else if ( sort > 8.5 ) { if ( - vWay.x < 0.75 * rag - 0.12 ) discard; c = earth * ( 1.0 - 0.26 * ( 1.0 - smoothstep( 0.10, 0.34, abs( vWay.y - 0.74 ) ) ) * step( vWay.y, 4.0 ) ); }
  else if ( sort > 7.5 ) c = mix( vec3( 0.246, 0.226, 0.190 ), vec3( 0.300, 0.278, 0.236 ), n );
  else if ( sort > 1.5 ) { if ( vWay.x > - 0.62 * rag + 0.10 ) discard; c = sort > 6.5 ? mix( earth, vec3( 0.206, 0.186, 0.154 ), 0.7 ) : sort > 5.5 ? vec3( 0.080, 0.059, 0.040 ) : sort > 4.5 ? mix( earth, vec3( 0.232, 0.208, 0.170 ), 0.6 ) : earth; }
  #ifdef LAND_DUST
  if ( sort > 9.5 || ( sort > 7.5 && sort < 8.5 ) ) c *= vColor.rgb * vec3( 1.13, 1.09, 1.03 );
  #else
  if ( sort > 1.5 ) c *= vColor.rgb;
  c *= vec3( 1.13, 1.09, 1.03 );
  #endif
  c *= s.tint;
  vec2 q = ( wp - uNearAt.xy ) * uNearAt.w; if ( max( abs( q.x - 0.5 ), abs( q.y - 0.5 ) ) < 0.49 ) { float a = texture2D( uNear, q ).a; c += ( c + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * a * a * ( 0.7 + 3.4 * uNight ); }
  diffuseColor.rgb = c;
}
`;
/** Where the lamplight stands written, if not in the continent's own ground: a square sheet with one number a pixel, its corner and its size in metres, and how dark it is. */
const DRAWN = PLAIN ? PLAIN_FRAG : FRAG;
export interface LitBy { sheet: { value: THREE.Texture }; at: { value: THREE.Vector4 }; night: { value: number } }
export function createPavingMaterial(lit?: LitBy): THREE.MeshToonMaterial {
  const m = createWorldMaterial({
    key: lit ? 'village-paving' : 'town-paving', surfaced: false, late: LATE.laid,
    patch: (s) => {
      Object.assign(s.uniforms, lit ? { uNear: lit.sheet, uNearAt: lit.at, uNight: lit.night } : { uNear: landUniforms.uNear, uNearAt: landUniforms.uNearAt, uNight: lightUniforms.uNight });
      s.vertexShader = s.vertexShader.replace('void main() {', `${VERT}\nvoid main() {`)
        // From far off the land is drawn in larger squares: a street lies a little higher there, or a hill would come up through it.
        .replace('#include <project_vertex>', 'vWay = aWay; vSort = aSort; vGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\ntransformed.y += 0.42 * smoothstep( 90.0, 340.0, distance( vGround, cameraPosition ) );\n#include <project_vertex>');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${lit || !PAINTED ? '' : '#define LAND_DUST\n'}${PARS}\nvoid main() {`).replace('#include <color_fragment>', lit ? DRAWN.replace('texture2D( uNear, q ).a', 'texture2D( uNear, q ).r') : DRAWN);
    },
  });
  m.polygonOffset = true; m.polygonOffsetFactor = -1.5; m.polygonOffsetUnits = -4;
  return m;
}
