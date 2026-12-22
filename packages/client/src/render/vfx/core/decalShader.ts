import { COMMON_VERT, HASH, OUTPUT_BLENDED } from './glsl.ts';

export const DECAL_GRID = 22;
export const DECAL_VERTS = (DECAL_GRID + 1) ** 2;

export const DECAL_VERT = /* glsl */`
attribute float aIndex;
attribute vec4 iCentre;
attribute vec4 iPatch;
attribute vec4 iShape;
attribute vec4 iLook;
attribute vec4 iMore;
uniform highp sampler2D uHeights;
varying vec2 vP;
varying vec2 vAt;
flat varying vec4 vShape;
flat varying vec4 vLook;
flat varying vec4 vMore;
flat varying vec3 vHot;
flat varying vec3 vMid;
flat varying vec3 vLow;
flat varying vec3 vDark;
#include <fog_pars_vertex>
${COMMON_VERT}
void main() {
  vP = position.xz * iPatch.xy + vec2( 0.0, iPatch.z );
  float s = sin( iCentre.w ), c = cos( iCentre.w );
  float y = texelFetch( uHeights, ivec2( int( aIndex + 0.5 ), int( iPatch.w + 0.5 ) ), 0 ).r;
  vec3 p = vec3( iCentre.x + vP.x * c + vP.y * s, y, iCentre.z - vP.x * s + vP.y * c );
  vAt = p.xz;
  vShape = iShape; vLook = iLook; vMore = iMore;
  vHot = rampAt( iLook.x, iLook.y ); vMid = rampAt( iLook.x, iLook.y + 1.0 ); vLow = rampAt( iLook.x, iLook.y + 2.0 ); vDark = rampAt( iLook.x, 4.0 );
  vec4 mvPosition = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  // Depth (only depth) is taken a few centimetres nearer the eye, growing with distance where the
  // depth buffer gets coarse: decals lie on facets, never in them, and still pass behind ankles.
  vec4 nearer = projectionMatrix * vec4( mvPosition.xy, mvPosition.z + 0.05 - 0.004 * mvPosition.z, 1.0 );
  gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  #include <fog_vertex>
}`;

/** Mirrors shapeSdf / sweepAt in telegraphShape.ts. Keep the two in step. */
const TELEGRAPH = /* glsl */`
float teleSdf( float style, vec2 p, float a, float b ) {
  if ( style < 0.5 ) return length( p ) - a;
  if ( style < 1.5 ) {
    vec2 c = vec2( sin( b ), cos( b ) ), q = vec2( abs( p.x ), p.y );
    float side = length( q - c * clamp( dot( q, c ), 0.0, a ) ) * sign( c.y * q.x - c.x * q.y );
    return max( length( q ) - a, side );
  }
  if ( style < 2.5 ) { float d = length( p ); return max( d - a, b - d ); }
  vec2 q = vec2( abs( p.x ) - b, abs( p.y - a * 0.5 ) - a * 0.5 );
  return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 );
}
/** Metres travelled by the fill front when it reaches p, and the total it has to travel. */
vec2 teleSweep( float style, vec2 p, float a, float b ) {
  if ( style < 1.5 ) return vec2( length( p ), a );
  if ( style < 2.5 ) return vec2( length( p ) - b, a - b );
  return vec2( p.y, a );
}
const vec3 T_FILL = vec3( 0.150, 0.006, 0.016 );
const vec3 T_SWEPT = vec3( 0.560, 0.018, 0.014 );
const vec3 T_RIM = vec3( 1.000, 0.105, 0.030 );
const vec3 T_HOT = vec3( 1.000, 0.720, 0.330 );
const vec3 T_KEY = vec3( 0.030, 0.004, 0.012 );

/** Premultiplied paint: layers are composited back to front inside one fragment. */
void lay( inout vec4 dst, vec3 c, float a ) { dst.rgb = mix( dst.rgb, c, a / max( a + dst.a * ( 1.0 - a ), 1e-4 ) ); dst.a = a + dst.a * ( 1.0 - a ); }

vec4 telegraph( float style, vec2 p, float a, float b, float progress, float gone, float flash ) {
  float sd = teleSdf( style, p, a, b );
  float px = fwidth( sd );
  float aa = max( px, 1e-4 );
  float inside = 1.0 - smoothstep( -aa, 0.0, sd );
  vec2 sw = teleSweep( style, p, a, b );
  float front = progress * sw.y;
  float rimW = max( 0.15, px * 2.4 );
  float late = smoothstep( 0.82, 0.96, progress );

  vec4 o = vec4( 0.0 );
  // A dark keyline just outside: the shape holds on bright grass and on ash alike.
  float keyW = max( 0.09, px * 1.6 );
  lay( o, T_KEY, ( 1.0 - smoothstep( keyW - aa, keyW, sd ) ) * ( 1.0 - inside ) * 0.62 );
  lay( o, T_FILL, inside * 0.50 );
  // Fangs on the rim point inward: danger reads from the shape, not only from the hue.
  if ( style < 2.5 ) {
    float seg = floor( 6.2831853 * a / 0.95 );
    float t = abs( fract( atan( p.x, p.y ) / 6.2831853 * seg ) - 0.5 ) * 2.0;
    float depth = a - length( p );
    lay( o, T_RIM, inside * step( 0.0, depth ) * ( 1.0 - smoothstep( 0.0, max( px * 1.5, 0.03 ), depth - 0.55 * ( 1.0 - t ) ) ) * 0.55 );
  }
  float swept = inside * ( 1.0 - smoothstep( front - aa, front, sw.x ) );
  lay( o, T_SWEPT, swept * 0.62 );
  // The fill front: the one line to watch. It meets the rim when the hit lands.
  float lineW = max( 0.13, px * 2.6 );
  float lead = swept * smoothstep( front - lineW - aa, front - lineW, sw.x );
  float wake = swept * smoothstep( front - lineW * 5.0, front, sw.x );
  lay( o, T_RIM, wake * 0.35 );
  lay( o, mix( T_RIM * 1.1, T_HOT, 0.75 ), lead * 0.95 );
  // Rim last, on top of everything. Outer half hot, inner half red.
  float rim = inside * smoothstep( -rimW * ( 1.7 + late ) - aa, -rimW * ( 1.7 + late ), sd );
  float core = inside * smoothstep( -rimW * ( 0.75 + late * 0.5 ) - aa, -rimW * ( 0.75 + late * 0.5 ), sd );
  lay( o, T_RIM, rim * 0.95 );
  lay( o, T_HOT, core );
  if ( flash > 0.0 ) {
    // The whole shape lights up on the hit, so nobody has to guess which side of the line they were on.
    // Hottest at the edge that caught them, so it stays a shape and never a white sheet.
    float band = smoothstep( -0.42 * sw.y, 0.0, sd );
    lay( o, mix( T_RIM, mix( vec3( 1.0, 0.24, 0.05 ), vec3( 1.0, 0.58, 0.20 ), band ), flash ), inside * flash * ( 0.55 + 0.4 * band ) );
  }
  if ( gone > 0.0 ) {
    float n = vnoise( p * 1.7 + 3.0 ) * 0.7 + 0.3 * ( 1.0 - clamp( sw.x / sw.y, 0.0, 1.0 ) );
    o.a *= smoothstep( gone * 1.1 - 0.06, gone * 1.1, n + 0.02 );
  }
  return o;
}
`;

export const DECAL_FRAG = /* glsl */`
varying vec2 vP;
varying vec2 vAt;
flat varying vec4 vShape;
flat varying vec4 vLook;
flat varying vec4 vMore;
flat varying vec3 vHot;
flat varying vec3 vMid;
flat varying vec3 vLow;
flat varying vec3 vDark;
#include <common>
#include <fog_pars_fragment>
${HASH}
${TELEGRAPH}
/** Voronoi edge distance and cell id: cracked ice. */
vec2 cells( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  float d1 = 8.0, d2 = 8.0, id = 0.0;
  for ( int y = -1; y <= 1; y++ ) for ( int x = -1; x <= 1; x++ ) {
    vec2 g = vec2( float( x ), float( y ) ), c = i + g;
    vec2 r = g + vec2( hash2( c ), hash2( c + 17.3 ) ) - f;
    float d = dot( r, r );
    if ( d < d1 ) { d2 = d1; d1 = d; id = hash2( c + 5.1 ); } else if ( d < d2 ) d2 = d;
  }
  return vec2( sqrt( d2 ) - sqrt( d1 ), id );
}
uniform vec4 uLegs;
void main() {
  float style = vShape.x, r0 = vShape.y, p1 = vShape.z, p2 = vShape.w;
  float progress = vLook.z, gone = vLook.w, flash = vMore.x, alpha = vMore.y, seed = vMore.z, add = vMore.w;
  vec2 p = vP;
  float r = length( p ), aa = fwidth( r ) * 1.2 + 1e-4;
  // atan is discontinuous behind the caster; everything that needs derivatives avoids it.
  float ang = atan( p.x, p.y );
  vec3 col = vMid;
  float a = 0.0;
  if ( style < 3.5 ) {
    vec4 t = telegraph( style, p, r0, p1, progress, gone, flash );
    col = t.rgb; a = t.a;
  } else if ( style < 4.5 ) {
    // Shock ring. Front and wake are zigzag polygons, and the wake breaks into chunks.
    float n = max( 14.0, floor( r0 * 7.0 ) ), k = ( ang / 6.2831853 + 0.5 ) * n, i = floor( k ), f = fract( k );
    float z0 = mix( hash1( mod( i, n ) + seed ), hash1( mod( i + 1.0, n ) + seed ), f );
    float z1 = mix( hash1( mod( i, n ) + seed + 40.0 ), hash1( mod( i + 1.0, n ) + seed + 40.0 ), f );
    float d = ( r0 - p1 * 0.24 * z0 - r ) / p1;
    float w = aa / p1 * 1.5, back = 0.92 - 0.42 * z1;
    a = smoothstep( 0.0, w, d ) * ( 1.0 - smoothstep( back - w, back, d ) );
    float chunk = vnoise( p * 1.9 + seed );
    a *= smoothstep( gone * 1.2 - 0.10, gone * 1.2, chunk );
    col = d < 0.20 ? vHot : ( d < 0.48 ? vMid : vLow );
  } else if ( style < 5.5 ) {
    // Scorch: dark irregular star that crumbles away from the outside in.
    float k = ang * 11.0 / 6.2831853, i = floor( k ), f = fract( k );
    float e = mix( hash1( mod( i, 11.0 ) + seed ), hash1( mod( i + 1.0, 11.0 ) + seed ), f );
    float d = r / ( r0 * ( 0.62 + 0.38 * e ) );
    float n = vnoise( p * 2.3 + seed );
    a = ( 1.0 - smoothstep( 1.0 - aa / r0, 1.0, d ) ) * ( d < 0.62 ? 0.74 : 0.5 );
    a *= smoothstep( gone * 1.15 - 0.12, gone * 1.15, n * 0.65 + 0.35 * ( 1.0 - d ) + 0.02 );
    col = d < 0.62 ? vLow : vMid;
    // Embers live in the cracks for a moment.
    vec2 v = cells( p * 1.7 + seed );
    if ( v.x < 0.07 * flash && d < 0.85 ) { col = mix( vec3( 1.0, 0.16, 0.03 ), vec3( 1.0, 0.62, 0.2 ), flash ); a = max( a, flash ); }
  } else if ( style < 6.5 ) {
    // Ice sheet: flat facets of blue, hairline cracks, a hard edge at exactly r0.
    vec2 v = cells( p * 0.55 + seed );
    float inside = 1.0 - smoothstep( r0 - aa, r0, r );
    col = v.y > 0.72 ? vHot : ( v.y > 0.36 ? vMid : vLow );
    a = 0.40 + 0.22 * v.y;
    float line = 0.012 + 0.018 * r / r0;
    float seam = 1.0 - smoothstep( line, line + fwidth( v.x ) * 1.5, v.x );
    col = mix( col, vHot, seam ); a = max( a, seam * 0.8 );
    float w = max( 0.13, aa * 2.0 );
    float rim = smoothstep( r0 - w - aa, r0 - w, r );
    col = mix( col, vHot, rim ); a = max( a, rim * 0.95 );
    a *= inside;
    a *= smoothstep( gone * 1.1 - 0.05, gone * 1.1, 0.25 * r / r0 + 0.75 * v.y + 0.01 );
  } else if ( style < 7.5 ) {
    // Blessing ring: a double line with leaf ticks between, turning slowly.
    float w = max( p1, aa * 2.0 );
    float outer = smoothstep( r0 - w - aa, r0 - w, r ) * ( 1.0 - smoothstep( r0 - aa, r0, r ) );
    float r2 = r0 - w * 4.2;
    float inner = smoothstep( r2 - w * 0.6 - aa, r2 - w * 0.6, r ) * ( 1.0 - smoothstep( r2 - aa, r2, r ) );
    float seg = max( 8.0, floor( r0 * 2.6 ) );
    float t = fract( ( ang + p2 ) / 6.2831853 * seg );
    float mid = ( r0 + r2 - w ) * 0.5, leafR = w * 1.25;
    vec2 q = vec2( ( t - 0.5 ) * 6.2831853 * mid / seg, r - mid );
    float leaf = 1.0 - smoothstep( leafR - aa, leafR, abs( q.x ) * 0.55 + abs( q.y ) );
    a = max( max( outer, inner * 0.8 ), leaf * 0.9 );
    col = outer > 0.5 ? vHot : ( leaf > 0.5 ? vMid : vLow );
    float n = vnoise( p * 1.5 + seed );
    a *= smoothstep( gone * 1.15 - 0.08, gone * 1.15, n );
    // Everything inside is faintly lit while the blessing holds.
    a = max( a, 0.13 * ( 1.0 - gone ) * ( 1.0 - smoothstep( r0 - aa, r0, r ) ) * smoothstep( 0.35, 1.0, r / r0 ) );
  } else if ( style < 8.5 ) {
    // Blade mark: the exact reach of a swing, drawn by the sweeping edge.
    float sd = teleSdf( 1.0, p, r0, p1 );
    float inside = 1.0 - smoothstep( -aa, 0.0, sd );
    float t = ( ang + p1 ) / ( 2.0 * p1 );
    float head = 1.0 - smoothstep( progress - 0.004, progress, t );
    float tail = smoothstep( gone * 1.5 - 0.5, gone * 1.5 - 0.1, t );
    float w = max( 0.10, aa * 2.0 );
    float rim = smoothstep( r0 - w - aa, r0 - w, r );
    float lane = hash1( floor( r * 2.6 ) + seed );
    float streak = smoothstep( 0.45, 1.0, r / r0 ) * step( 0.45, lane ) * 0.32;
    a = inside * head * tail * max( rim * 0.9, streak );
    col = rim > 0.5 ? vHot : vMid;
  } else {
    // Sigil under a caster's feet: two rings and a turning star, thin enough to stay in the background.
    float w = max( 0.026, aa * 1.3 );
    float ring = ( 1.0 - smoothstep( w, w + aa, abs( r - r0 + w ) ) ) + ( 1.0 - smoothstep( w, w + aa, abs( r - r0 * 0.74 ) ) ) * 0.7;
    float n = p1, sect = 6.2831853 / n;
    float t = mod( ang + p2, sect ) - sect * 0.5;
    float edge = r * cos( t ) - r0 * 0.74 * cos( sect * 0.5 );
    float t2 = mod( ang + p2 + sect * 0.5, sect ) - sect * 0.5;
    float edge2 = r * cos( t2 ) - r0 * 0.74 * cos( sect * 0.5 );
    float star = ( 1.0 - smoothstep( w, w + aa, min( abs( edge ), abs( edge2 ) ) ) ) * step( r, r0 * 0.75 );
    a = clamp( max( ring, star * 0.7 ), 0.0, 1.0 );
    // The outer ring closes with the cast bar.
    float done = fract( ( ang + 3.14159265 ) / 6.2831853 );
    float lit = done < progress ? 1.0 : 0.35;
    a *= r > r0 * 0.85 ? lit : 0.75;
    col = r > r0 * 0.85 && done < progress ? vHot : vMid;
    a *= 1.0 - gone;
  }
  a *= alpha;
  // The paint thins out right under the player's own boots: it lies a few centimetres proud and would lap over the soles.
  if ( uLegs.w > 0.5 ) a *= mix( 0.22, 1.0, smoothstep( 0.30, 0.54, distance( vAt, uLegs.xz ) ) );
  if ( a < 0.008 ) discard;
  ${OUTPUT_BLENDED}
}`;
