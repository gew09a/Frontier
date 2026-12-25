import * as THREE from 'three';

/**
 * Two shapes of one thing that give way to each other, or a thing that comes and goes, pixel by pixel: every pixel has its dice, and a share
 * says which of them it takes. The other shape takes exactly the rest, so there is never a hole and nothing is drawn twice. The share of a
 * thing in a batch travels in the upper eight bits of its number in the list of what is drawn (env/quickBatch.ts): 0 is all of it,
 * 1..127 so many parts, and with the highest bit set everything but those.
 */
export const codeOf = (share: number, rest: boolean): number => ((Math.max(1, Math.min(126, Math.round(share * 127))) | (rest ? 128 : 0)) << 24) >>> 0;
export const NUMBER = 0xffffff;

const READS = /return float\( (texelFetch\( batchingIdTexture, ivec2\( x, y \), 0 \)\.r) \);\s*\}/;
if (!THREE.ShaderChunk.batching_pars_vertex.includes('batchShare')) {
  if (!READS.test(THREE.ShaderChunk.batching_pars_vertex)) throw new Error('three.js reads its lists in another way now: see share.ts');
  THREE.ShaderChunk.batching_pars_vertex = THREE.ShaderChunk.batching_pars_vertex.replace(READS, `return float( $1 & ${NUMBER}u );
}
float batchShare( const in int i ) {
	int size = textureSize( batchingIdTexture, 0 ).x; uint c = texelFetch( batchingIdTexture, ivec2( i % size, i / size ), 0 ).r >> 24u;
	return c == 0u ? 2.0 : c > 127u ? - float( c - 128u ) / 127.0 : float( c ) / 127.0;
}`);
}
/** `vShare`: 2 all of it, 0..1 so much, below nothing the rest of so much. First thing in main(). */
export const SHARE_GLSL = /* glsl */`
if ( vShare < 1.5 ) { float dice_ = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ); if ( vShare < 0.0 ? dice_ < - vShare : dice_ >= vShare ) discard; }
`;

/** The field in which the sun casts shadows goes along with the player: shadows fade out towards its edge instead of ending there in a line. */
const ENDS = 'return mix( 1.0, shadow, shadowIntensity );', FIELD = THREE.ShaderChunk.shadowmap_pars_fragment, LAMPS = FIELD.indexOf('float getPointShadow') >= 0 ? FIELD.indexOf('float getPointShadow') : FIELD.length;
if (!FIELD.includes('shadowEnd_')) {
  if (!FIELD.includes(ENDS)) throw new Error('three.js looks up its shadows in another way now: see share.ts');
  THREE.ShaderChunk.shadowmap_pars_fragment = FIELD.slice(0, LAMPS).replaceAll(ENDS, 'vec2 shadowEnd_ = abs( shadowCoord.xy * 2.0 - 1.0 );\nreturn mix( 1.0, shadow, shadowIntensity * ( 1.0 - smoothstep( 0.76, 0.98, max( shadowEnd_.x, shadowEnd_.y ) ) ) );') + FIELD.slice(LAMPS);
}
