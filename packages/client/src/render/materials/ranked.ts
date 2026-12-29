import type * as THREE from 'three';

/**
 * For whatever draws bodies: one, or many alike at once (characters/ranks.ts). Many come as an instanced mesh whose picture of bones has a line for
 * each of them, and `aRow` says which. A shader that has this in it does both; which of the two it is the renderer says when it builds it.
 */
export const RANKED_PARS = /* glsl */`
#if defined( USE_SKINNING ) && defined( USE_INSTANCING )
  attribute float aRow;
  uniform mat4 bindMatrix;
  uniform mat4 bindMatrixInverse;
  uniform highp sampler2D boneTexture;
  mat4 getBoneMatrix( const in float i ) {
    ivec2 at = ivec2( int( i ) * 4, int( aRow + 0.5 ) );
    return mat4( texelFetch( boneTexture, at, 0 ), texelFetch( boneTexture, at + ivec2( 1, 0 ), 0 ), texelFetch( boneTexture, at + ivec2( 2, 0 ), 0 ), texelFetch( boneTexture, at + ivec2( 3, 0 ), 0 ) );
  }
  #define TURNED( v ) ( mat3( instanceMatrix ) * ( v ) )
#else
  #include <skinning_pars_vertex>
  #define TURNED( v ) ( v )
#endif
`;
/** In a vertex shader of three.js. A direction in the space of a body has to go through TURNED before the normal matrix. */
export const ranked = (vertex: string): string => vertex.replace('#include <skinning_pars_vertex>', RANKED_PARS);

/** A material of three.js as it is, only that it can draw many. */
export function inRank<M extends THREE.Material>(m: M, name: string): M {
  m.name = name; m.onBeforeCompile = (s) => { s.vertexShader = ranked(s.vertexShader); }; m.customProgramCacheKey = () => `frontier-${name}`;
  return m;
}
