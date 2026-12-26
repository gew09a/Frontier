import * as THREE from 'three';
import { PLAIN } from '../../graphics.ts';
import { PAINTED } from '../../materials/look.ts';
import { BUILDS } from '../../materials/way.ts';
import { surfaceArrays } from '../../materials/surfaces.ts';
import { LAYERS, type Layer } from './grounds.ts';

/** The pictures the ground is painted with, and how a shader reads them. */
/** Metres one picture covers, how deep its bumps are in metres, how strongly it colours, how it shines when wet. */
const LOOK: Readonly<Record<Layer, readonly [tile: number, depth: number, colour: number, gloss: number]>> = {
  turf: [2.2, 0.05, 0.95, 0.1], litter: [2.8, 0.05, 0.95, 0.15], sand: [4.6, 0.075, 1.0, 0.06], snow: [7.5, 0.16, 0.9, 0.12], gravel: [4.2, 0.17, 0.8, 0.32], crust: [5.2, 0.20, 0.95, 0.4], cracked: [4.4, 0.09, 0.85, 0.12], ice: [9, 0.10, 1.0, 1.1],
};

const numbers = (i: 0 | 1 | 2 | 3): string => LAYERS.map((l) => LOOK[l][i].toFixed(4)).join(', ');
const steep = LAYERS.map((l) => ((LOOK[l][1] * (PAINTED ? 0.5 : 1) * 512 * 0.35) / LOOK[l][0]).toFixed(4)).join(', ');
const N = LAYERS.length;

/** Plain until the pictures are here. */
export const groundUniforms = { uGrounds: { value: flat(128, 128, 128, 128) }, uGroundsBump: { value: flat(128, 128, 255, 255) } };
function flat(r: number, gr: number, b: number, a: number): THREE.DataArrayTexture { const t = new THREE.DataArrayTexture(new Uint8Array(Array.from({ length: N }, () => [r, gr, b, a]).flat()), 1, 1, N); t.needsUpdate = true; return t; }

let loading: Promise<boolean> | null = null;
/** Once per page. Never throws: without them the land is drawn plain. */
export function loadGrounds(): Promise<boolean> {
  // The short ground of weak machines is painted by its own corners (ground.ts).
  if (PLAIN) return Promise.resolve(false);
  return (loading ??= (BUILDS ? surfaceArrays(new URL('./grounds/true/colour.webp', import.meta.url).href, new URL('./grounds/true/height.webp', import.meta.url).href, N) : PAINTED ? surfaceArrays(new URL('./grounds/painted/colour.webp', import.meta.url).href, new URL('./grounds/painted/height.webp', import.meta.url).href, N) : surfaceArrays(new URL('./grounds/colour.webp', import.meta.url).href, new URL('./grounds/height.webp', import.meta.url).href, N)).then(({ tint, bump }) => {
    groundUniforms.uGrounds.value.dispose(); groundUniforms.uGroundsBump.value.dispose();
    groundUniforms.uGrounds.value = tint; groundUniforms.uGroundsBump.value = bump;
    return true;
  }, (err: unknown) => { console.warn('ground textures are missing, the land will look plain', err); return false; }));
}

/** After SURFACE_GLSL: the same kind of `Surf`, read from the continent's own pictures. */
export const GROUND_GLSL = /* glsl */`
uniform sampler2DArray uGrounds;
uniform sampler2DArray uGroundsBump;
const float GR_TILE[${N}] = float[]( ${numbers(0)} );
const float GR_STEEP[${N}] = float[]( ${steep} );
const float GR_COLOUR[${N}] = float[]( ${numbers(2)} );
const float GR_GLOSS[${N}] = float[]( ${LAYERS.map((l) => (LOOK[l][3] * (PAINTED ? 0.35 : 1)).toFixed(4)).join(', ')} );
${LAYERS.map((l, i) => `#define GR_${l.toUpperCase()} ${i}`).join('\n')}
Surf groundFlat( int l, vec2 p ) {
  vec2 uv = p / GR_TILE[ l ];
  vec4 c = texture( uGrounds, vec3( uv, float( l ) ) ), b = texture( uGroundsBump, vec3( uv, float( l ) ) );
  vec2 d = ( b.rg - 0.50196 ) * 2.0 * GR_STEEP[ l ];
  return Surf( pow( max( c.rgb * 2.0, vec3( 0.02 ) ), vec3( GR_COLOUR[ l ] * 1.25 ) ), c.a, b.b, vec3( d.x, 0.0, d.y ) );
}
/** The same down a bank: laid on from whichever sides the ground faces, or grass and gravel would run down it like paint. */
Surf groundRound( int l, vec3 p, vec3 n ) {
  vec3 w = abs( n ); w *= w; w *= w; w /= max( w.x + w.y + w.z, 1e-6 );
  vec3 q = p / GR_TILE[ l ], dx = dFdx( q ), dy = dFdy( q );
#ifdef THRIFTY
  bool top = w.y >= max( w.x, w.z ), side = w.x > w.z; vec2 at = top ? q.xz : side ? q.zy : q.xy, ax = top ? dx.xz : side ? dx.zy : dx.xy, ay = top ? dy.xz : side ? dy.zy : dy.xy;
  vec4 c = textureGrad( uGrounds, vec3( at, float( l ) ), ax, ay ), b = textureGrad( uGroundsBump, vec3( at, float( l ) ), ax, ay ); vec2 d = b.rg - 0.50196;
  vec3 s = top ? vec3( d.x, 0.0, d.y ) : side ? vec3( 0.0, d.y, d.x ) : vec3( d.x, d.y, 0.0 );
#else
  vec3 s = vec3( 0.0 ); vec4 c = vec4( 0.0 ), b = vec4( 0.0 ); float f = float( l ), sum = 0.0;
  if ( w.x > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.zy, f ), dx.zy, dy.zy ); c += w.x * textureGrad( uGrounds, vec3( q.zy, f ), dx.zy, dy.zy ); b += w.x * t; vec2 d = t.rg - 0.50196; s += w.x * vec3( 0.0, d.y, d.x ); sum += w.x; }
  if ( w.z > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.xy, f ), dx.xy, dy.xy ); c += w.z * textureGrad( uGrounds, vec3( q.xy, f ), dx.xy, dy.xy ); b += w.z * t; vec2 d = t.rg - 0.50196; s += w.z * vec3( d.x, d.y, 0.0 ); sum += w.z; }
  if ( w.y > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.xz, f ), dx.xz, dy.xz ); c += w.y * textureGrad( uGrounds, vec3( q.xz, f ), dx.xz, dy.xz ); b += w.y * t; vec2 d = t.rg - 0.50196; s += w.y * vec3( d.x, 0.0, d.y ); sum += w.y; }
  c /= sum; b /= sum; s /= sum;
#endif
  return Surf( pow( max( c.rgb * 2.0, vec3( 0.02 ) ), vec3( GR_COLOUR[ l ] * 1.25 ) ), c.a, b.b, s * 2.0 * GR_STEEP[ l ] );
}
`;
