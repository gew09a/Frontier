import * as THREE from 'three';
import { PLAIN } from '../graphics.ts';
import { PAINTED } from './look.ts';
import { BLOOM_LAYER } from './surfaces.ts';

/**
 * Carved parts (env/kit/modelled, made by scripts/models/make.py) wear one page of their own: paint, and the bumps of the fine model. They lie in the
 * same batches as everything else and take its light, its weather and its air; a vertex says with its layer that `aTex` is a place on that page.
 * Not on Potato, not in the old look (`look=classic`: there everything stays as it was), and not with `?models=0` in the address: then no shader has a letter more than before, and nothing is loaded.
 */
export const MODELS = !PLAIN && PAINTED && typeof document !== 'undefined' && typeof location !== 'undefined' && new URLSearchParams(location.search).get('models') !== '0';
/** Said to a helper thread with its name: it cannot see the address. */
export const MODELS_NAME = MODELS ? ' carved' : '';
/** Who puts them together, once they have been loaded: null for whatever there are none for. */
export const joiner: { carved: ((kind: string, v: number, d: 0 | 1) => THREE.BufferGeometry | null) | null; /** The same for whatever a dungeon builds by its own hands. */ piece: typeof import('../env/kit/modelled/piece.ts').carvedPiece | null; /** An empty one, for a mason who lays his own stones (dungeon/world/mason.ts). */ heap: ((far: boolean, seed: number) => import('../env/kit/modelled/heap.ts').Heap) | null } = { carved: null, piece: null, heap: null };
export const KIT_LAYER = BLOOM_LAYER + 1;
const one = (r: number, g: number, b: number): THREE.DataTexture => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
export const kitUniforms: Record<'uKitPaint' | 'uKitBump', { value: THREE.Texture }> = { uKitPaint: { value: one(128, 128, 128) }, uKitBump: { value: one(128, 128, 255) } };

export const KIT_PARS = MODELS ? /* glsl */`
uniform sampler2D uKitPaint, uKitBump;
vec3 kitBump = vec3( 0.0 );
/** The bumps lie along the page: how the page lies on the face is seen from how both change from pixel to pixel. */
vec3 kitBend( vec3 n ) {
  if ( kitBump.z < 0.5 ) return n;
  vec3 p = - vViewPosition, q0 = dFdx( p ), q1 = dFdy( p ); vec2 uv = vec2( vTex.x, - vTex.y ), s0 = dFdx( uv ), s1 = dFdy( uv );
  vec3 a = cross( q1, n ), b = cross( n, q0 ), t = a * s0.x + b * s1.x, v = a * s0.y + b * s1.y; float d = max( dot( t, t ), dot( v, v ) ), k = d == 0.0 ? 0.0 : inversesqrt( d );
  vec2 f = kitBump.xy; return normalize( t * ( f.x * k ) + v * ( f.y * k ) + n * sqrt( max( 0.05, 1.0 - dot( f, f ) ) ) );
}
` : '';
export const KIT_WEAR = MODELS ? /* glsl */`if ( vTexN.w > ${(KIT_LAYER - 0.5).toFixed(1)} ) {
  vec2 bump = texture( uKitBump, vTex.xy ).rg; vec3 page = texture( uKitPaint, vTex.xy ).rgb; diffuseColor.rgb *= page; kitBump = vec3( bump * 2.0 - 1.0, 1.0 ); sGloss = 0.16 * page.g;
} else ` : '';
