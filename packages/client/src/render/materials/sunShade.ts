import * as THREE from 'three';

/**
 * The shade of far things. Near the player the sun draws its own map in every picture; from there to a quarter of a kilometre a second,
 * coarser one is asked, which is drawn anew only now and then (render/farShade.ts). It lies in two halves side by side: one holds, the
 * other is being drawn, and then the one gives way to the other. All of it is behind one number, so it comes and goes without a new shader.
 */
export const FAR_END_M = 262;
export const farUniforms = {
  uFarMap: { value: null as THREE.DepthTexture | null },
  /** From the world into each half, 0..1. */
  uFarAt: { value: [new THREE.Matrix4(), new THREE.Matrix4()] },
  /** How far the second half has taken over; how deep the shade is, 0 none; one point of the map; metres along the normal that keep a wall from shading itself. */
  uFarOf: { value: new THREE.Vector4(0, 0, 1 / 4096, 0.25) },
};

/** `near`: where the point lies in the sun's own map, 0..1. Two reads in a map that is read between its points are eight; where one half gives way to the other it is twice that. */
export const FAR_GLSL = /* glsl */`
#if ! defined( THRIFTY ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform highp sampler2DShadow uFarMap;
uniform highp mat4 uFarAt[ 2 ];
uniform highp vec4 uFarOf;
float farHalf( const in int side, const in vec3 p, const in vec2 turn ) {
  vec3 q = ( uFarAt[ side ] * vec4( p, 1.0 ) ).xyz; vec2 e = abs( q.xy - 0.5 );
  if ( max( e.x, e.y ) > 0.495 || q.z > 1.0 ) return 1.0;
  q.x = ( q.x + float( side ) ) * 0.5; q.z -= 0.0002;
  vec2 a = turn * uFarOf.z * vec2( 0.5, 1.0 ), b = vec2( - turn.y, turn.x ) * uFarOf.z * vec2( 0.5, 1.0 );
  return 0.25 * ( textureLod( uFarMap, vec3( q.xy + a, q.z ), 0.0 ) + textureLod( uFarMap, vec3( q.xy - a, q.z ), 0.0 ) + textureLod( uFarMap, vec3( q.xy + b, q.z ), 0.0 ) + textureLod( uFarMap, vec3( q.xy - b, q.z ), 0.0 ) );
}
/**
 * The nearer a thing is to its shadow, the crisper: whether something stands high above a point is asked with four reads that look past everything
 * within three metres, and as far as it does the edge is spread, up to a hand's breadth, as wide as the sun makes it.
 */
float sunShade( highp sampler2DShadow map, const in vec2 size, const in float deep, const in float bias, const in float radius, const in vec4 at ) {
  if ( uRich.x < 0.5 ) return getShadow( map, size, deep, bias, radius, at );
  vec3 q = at.xyz; q.z += bias; vec2 e = abs( q.xy * 2.0 - 1.0 ); float ends = 1.0 - smoothstep( 0.76, 0.98, max( e.x, e.y ) );
  if ( ends <= 0.0 || q.z > 1.0 ) return 1.0;
  float dice = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), s = 0.0, high = 0.0; vec2 one = 1.0 / size;
  for ( int i = 0; i < 4; i ++ ) { float a = dice + float( i ) * 1.5708; high += 0.25 * ( 1.0 - textureLod( map, vec3( q.xy + vec2( cos( a ), sin( a ) ) * one * 5.0, q.z - 0.012 ), 0.0 ) ); }
  float wide = mix( 1.1, 6.5, high );
  for ( int i = 0; i < 7; i ++ ) { float a = dice + float( i ) * 2.39996, r = sqrt( ( float( i ) + 0.5 ) / 7.0 ) * wide; s += textureLod( map, vec3( q.xy + vec2( cos( a ), sin( a ) ) * one * r, q.z ), 0.0 ); }
  return mix( 1.0, s / 7.0, deep * ends );
}
float farShade( const in vec3 near, const in vec3 normal ) {
  if ( uFarOf.y <= 0.0 ) return 1.0;
  vec2 e = abs( near.xy * 2.0 - 1.0 ); float d = length( vViewPosition ), k = uFarOf.y * smoothstep( 0.76, 0.98, max( e.x, e.y ) ) * ( 1.0 - smoothstep( ${(FAR_END_M * 0.76).toFixed(1)}, ${FAR_END_M.toFixed(1)}, d ) );
  if ( k <= 0.0 ) return 1.0;
  vec3 p = cameraPosition + ( vec4( normal * uFarOf.w - vViewPosition, 0.0 ) * viewMatrix ).xyz;
  float dice = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); vec2 turn = vec2( cos( dice ), sin( dice ) ) * 0.95;
  float s = uFarOf.x < 1.0 ? farHalf( 0, p, turn ) : 1.0;
  if ( uFarOf.x > 0.0 ) s = mix( s, farHalf( 1, p, turn ), uFarOf.x );
  return 1.0 - k * ( 1.0 - s );
}
/** Where no shadow reaches any more: only there anything painted may stand in for one. */
float pastFar( const in float d ) { return uFarOf.y > 0.0 ? smoothstep( ${(FAR_END_M * 0.76).toFixed(1)}, ${FAR_END_M.toFixed(1)}, d ) : 1.0; }
#else
#define sunShade getShadow
float pastFar( const in float d ) { return 1.0; }
float farShade( const in vec3 near, const in vec3 normal ) { return 1.0; }
#endif
`;
/** What the sun's own map says and what the far one says, as one: each has its share, and the two make up a whole. */
export const withFar = (lights: string): string => {
  const out = lights.replace(/getShadow(\( directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \] \))/g, '( sunShade$1 + farShade( vDirectionalShadowCoord[ i ].xyz, geometryNormal ) - 1.0 )');
  if (out === lights) throw new Error('three.js asks for its shadows in another way now: see sunShade.ts');
  return out;
};

/** Things that stand still and throw a shadow one sees from afar are in this layer as well. */
export const FAR_LAYER = 1;
export const throwsFar = <T extends THREE.Object3D>(o: T): T => { o.layers.enable(FAR_LAYER); return o; };
