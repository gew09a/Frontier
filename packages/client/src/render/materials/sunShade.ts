import * as THREE from 'three';

/**
 * Shade of the sun beyond the player's surroundings. Round him the sun draws its own map in every picture (2.5 cm to a point, 50 m far). Two more
 * go on from there and are drawn only now and then (render/farShade.ts): the middle one as far as trees are whole, 7 cm to a point, the far one to
 * 300 m, 16 cm. Each lies in two halves side by side: one holds while the other is drawn, and then the one gives way to the other. All of it hangs
 * on one number, so it comes and goes without a new shader. Where a number is 0 nothing is asked and nothing is paid.
 */
/** Where the middle one ends and where the far one does, metres from the eye; each fades over the last part of it. */
export const MID_END_M = 126, FAR_END_M = 300;
const field = () => ({
  map: { value: null as THREE.DepthTexture | null },
  /** From the world into each half, 0..1. */
  at: { value: [new THREE.Matrix4(), new THREE.Matrix4()] },
  /** How far the second half has taken over; how deep the shade is, 0 none; one point of the map; metres along the normal that keep a wall from shading itself. */
  of: { value: new THREE.Vector4(0, 0, 1 / 4096, 0.25) },
});
export type ShadeField = ReturnType<typeof field>;
export const midField = field(), farField = field();
export const farUniforms = { uMidMap: midField.map, uMidAt: midField.at, uMidOf: midField.of, uFarMap: farField.map, uFarAt: farField.at, uFarOf: farField.of };

/** Four reads in a map that is read between its points are sixteen; where one half gives way to the other it is twice that. */
const ONE = (n: 'Mid' | 'Far'): string => /* glsl */`
float half${n}( const in int side, const in vec3 p, const in vec2 turn ) {
  vec3 q = ( u${n}At[ side ] * vec4( p, 1.0 ) ).xyz; vec2 e = abs( q.xy - 0.5 );
  if ( max( e.x, e.y ) > 0.495 || q.z > 1.0 ) return 1.0;
  q.x = ( q.x + float( side ) ) * 0.5; q.z -= 0.0002;
  vec2 a = turn * u${n}Of.z * vec2( 0.5, 1.0 ), b = vec2( - turn.y, turn.x ) * u${n}Of.z * vec2( 0.5, 1.0 );
  return 0.25 * ( textureLod( u${n}Map, vec3( q.xy + a, q.z ), 0.0 ) + textureLod( u${n}Map, vec3( q.xy - a, q.z ), 0.0 ) + textureLod( u${n}Map, vec3( q.xy + b, q.z ), 0.0 ) + textureLod( u${n}Map, vec3( q.xy - b, q.z ), 0.0 ) );
}
float all${n}( const in vec3 from, const in vec3 normal, const in vec2 turn ) {
  vec3 p = from + normal * u${n}Of.w; float s = u${n}Of.x < 1.0 ? half${n}( 0, p, turn ) : 1.0;
  return u${n}Of.x > 0.0 ? mix( s, half${n}( 1, p, turn ), u${n}Of.x ) : s;
}`;
export const FAR_GLSL = /* glsl */`
#if ! defined( THRIFTY ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform highp sampler2DShadow uMidMap, uFarMap;
uniform highp mat4 uMidAt[ 2 ], uFarAt[ 2 ];
uniform highp vec4 uMidOf, uFarOf;
${ONE('Mid')}
${ONE('Far')}
float shadeDice() { return 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); }
/**
 * The nearer a thing is to its shadow, the crisper. Whether something stands high above a point is asked with four reads that look past everything
 * within three metres; as far as it does, the edge is spread, up to a hand's breadth, as wide as the sun makes it.
 */
float nearShade( highp sampler2DShadow map, const in vec2 size, const in float deep, const in float bias, const in float radius, const in vec4 at ) {
  if ( uFarOf.y <= 0.0 ) return getShadow( map, size, deep, bias, radius, at );
  vec3 q = at.xyz; q.z += bias; vec2 e = abs( q.xy * 2.0 - 1.0 ); float ends = 1.0 - smoothstep( 0.76, 0.98, max( e.x, e.y ) );
  if ( ends <= 0.0 || q.z > 1.0 ) return 1.0;
  float dice = shadeDice(), s = 0.0, high = 0.0; vec2 one = 1.0 / size;
  for ( int i = 0; i < 4; i ++ ) { float a = dice + float( i ) * 1.5708; high += 0.25 * ( 1.0 - textureLod( map, vec3( q.xy + vec2( cos( a ), sin( a ) ) * one * 5.0, q.z - 0.012 ), 0.0 ) ); }
  float wide = mix( 1.1, 6.5, high );
  for ( int i = 0; i < 7; i ++ ) { float a = dice + float( i ) * 2.39996, r = sqrt( ( float( i ) + 0.5 ) / 7.0 ) * wide; s += textureLod( map, vec3( q.xy + vec2( cos( a ), sin( a ) ) * one * r, q.z ), 0.0 ); }
  return mix( 1.0, s / 7.0, deep * ends );
}
/** \`near\`: where the point lies in the sun's own map, 0..1. What that one leaves is shared between the other two. */
float farShade( const in vec3 near, const in vec3 normal ) {
  if ( uFarOf.y <= 0.0 ) return 1.0;
  vec2 e = abs( near.xy * 2.0 - 1.0 ); float d = length( vViewPosition ), k = uFarOf.y * smoothstep( 0.76, 0.98, max( e.x, e.y ) ) * ( 1.0 - smoothstep( ${(FAR_END_M * 0.76).toFixed(1)}, ${FAR_END_M.toFixed(1)}, d ) );
  if ( k <= 0.0 ) return 1.0;
  vec3 p = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, n = ( vec4( normal, 0.0 ) * viewMatrix ).xyz;
  float dice = shadeDice(), far = smoothstep( ${(MID_END_M * 0.82).toFixed(1)}, ${MID_END_M.toFixed(1)}, d ), s = 1.0; vec2 turn = vec2( cos( dice ), sin( dice ) ) * 0.95;
  if ( far < 1.0 ) s = allMid( p, n, turn );
  if ( far > 0.0 ) s = mix( s, allFar( p, n, turn ), far );
  return 1.0 - k * ( 1.0 - s );
}
/** Where no shadow reaches any more: only there anything painted may stand in for one. */
float pastFar( const in float d ) { return 1.0 - min( uFarOf.y * 1.2, 1.0 ) * ( 1.0 - smoothstep( ${(FAR_END_M * 0.76).toFixed(1)}, ${FAR_END_M.toFixed(1)}, d ) ); }
#else
#define nearShade getShadow
float pastFar( const in float d ) { return 1.0; }
float farShade( const in vec3 near, const in vec3 normal ) { return 1.0; }
#endif
`;
/** What the sun's own map says and what the others say, as one: each has its share, and together they make up a whole. */
export const withFar = (lights: string): string => {
  const out = lights.replace(/getShadow(\( directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \] \))/g, '( nearShade$1 + farShade( vDirectionalShadowCoord[ i ].xyz, geometryNormal ) - 1.0 )');
  if (out === lights) throw new Error('three.js asks for its shadows in another way now: see sunShade.ts');
  return out;
};

/** Things that stand still and throw a shadow one sees from afar are in this layer as well. */
export const FAR_LAYER = 1;
export const throwsFar = <T extends THREE.Object3D>(o: T): T => { o.layers.enable(FAR_LAYER); return o; };
/** The land and the pictures of trees throw one only in rich light. Without, they cost what they always did, nothing. */
export const throwsRich = <T extends THREE.Object3D>(o: T): T => Object.defineProperty(throwsFar(o), 'castShadow', { get: () => farShadows.on, set: () => {}, configurable: true });
/** Whether they are drawn at all, from the first piece on; seen they are only when all pieces are there. */
export const farShadows = { on: false };
/** Whoever looks from the sun for one of the further fields: nothing lower than this, metres, throws a shadow in it. Nobody misses the shadow of a bench at a hundred metres, and every kind of thing costs a call. */
export type FarSight = THREE.Frustum & { least?: number };
