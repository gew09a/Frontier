import * as THREE from 'three';
import { surfaceArrays } from '../../materials/surfaces.ts';
import { LAYERS, type Layer } from './grounds.ts';

/** The pictures the ground is painted with, and how a shader reads them. */
/** Metres one picture covers, how deep its bumps are in metres, how strongly it colours, how it shines when wet. */
const LOOK: Readonly<Record<Layer, readonly [tile: number, depth: number, colour: number, gloss: number]>> = {
  turf: [2.2, 0.05, 0.95, 0.1], litter: [2.8, 0.05, 0.95, 0.15], sand: [4.6, 0.075, 1.0, 0.06], snow: [7.5, 0.16, 0.9, 0.12], gravel: [4.2, 0.17, 0.8, 0.32], crust: [5.2, 0.20, 0.95, 0.4], cracked: [4.4, 0.09, 0.85, 0.12], ice: [9, 0.10, 1.0, 1.1],
};

const numbers = (i: 0 | 1 | 2 | 3): string => LAYERS.map((l) => LOOK[l][i].toFixed(4)).join(', ');
const steep = LAYERS.map((l) => ((LOOK[l][1] * 512 * 0.35) / LOOK[l][0]).toFixed(4)).join(', ');
const N = LAYERS.length;

/** Plain until the pictures are here. */
export const groundUniforms = { uGrounds: { value: flat(128, 128, 128, 128) }, uGroundsBump: { value: flat(128, 128, 255, 255) } };
function flat(r: number, gr: number, b: number, a: number): THREE.DataArrayTexture { const t = new THREE.DataArrayTexture(new Uint8Array(Array.from({ length: N }, () => [r, gr, b, a]).flat()), 1, 1, N); t.needsUpdate = true; return t; }

let loading: Promise<boolean> | null = null;
/** Once per page. Never throws: without them the land is drawn plain. */
export function loadGrounds(): Promise<boolean> {
  return (loading ??= surfaceArrays(new URL('./grounds/colour.webp', import.meta.url).href, new URL('./grounds/height.webp', import.meta.url).href, N).then(({ tint, bump }) => {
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
const float GR_GLOSS[${N}] = float[]( ${numbers(3)} );
${LAYERS.map((l, i) => `#define GR_${l.toUpperCase()} ${i}`).join('\n')}
Surf groundFlat( int l, vec2 p ) {
  vec2 uv = p / GR_TILE[ l ];
  vec4 c = texture( uGrounds, vec3( uv, float( l ) ) ), b = texture( uGroundsBump, vec3( uv, float( l ) ) );
  vec2 d = ( b.rg - 0.50196 ) * 2.0 * GR_STEEP[ l ];
  return Surf( pow( max( c.rgb * 2.0, vec3( 0.02 ) ), vec3( GR_COLOUR[ l ] * 1.25 ) ), c.a, b.b, vec3( d.x, 0.0, d.y ) );
}
`;
