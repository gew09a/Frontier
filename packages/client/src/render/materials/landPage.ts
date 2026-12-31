import * as THREE from 'three';
import { grown, ART_AT } from '../env/kit/grown/on.ts';
import type { LandPage } from '../env/kit/grown/load.ts';
import { said } from '../../game/said.ts';
import { OPENED } from '../graphics.ts';
import { sendSquare, type Card } from '../straight.ts';
import { KIT_LAYER, MODELS } from './kitPage.ts';

/**
 * The sheets that trees, bushes and rocks wear which somebody has made by hand (env/kit/grown): bark, stone, leaves with holes between them, each a layer of three
 * pictures. They lie in the same batches as everything else and take its light, its wind and its weather; a corner says with its layer that `aTex` is a place on
 * such a sheet. `?land=new`, and only where carved parts are drawn (kitPage.ts); else no shader has a letter more than before.
 */
/** `&land=new` or `&land=old`; without a word it is as the server has said (LAND=new; game/said.ts), and where there is none, as the start script has it (scripts/tried.mjs). */
export const LAND = MODELS && ART_AT !== '' && (new URLSearchParams(location.search).get('land') ?? (said().land ? 'new' : (import.meta as { env?: { VITE_LAND?: string } }).env?.VITE_LAND)) === 'new';
if (typeof document !== 'undefined') { grown.on = LAND; grown.small = OPENED === 'low'; }
/** The first of the sheets. Whatever lies below it is ours. */
export const LAND_LAYER = KIT_LAYER + 1;
const from = (LAND_LAYER - 0.5).toFixed(1);

const none = (): THREE.Texture => { const t = new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); t.needsUpdate = true; return t; };
export const landPages: Record<'uLandPaint' | 'uLandDye' | 'uLandBump', { value: THREE.Texture }> = { uLandPaint: { value: none() }, uLandDye: { value: none() }, uLandBump: { value: none() } };

const PARS = /* glsl */`
uniform sampler2DArray uLandPaint, uLandDye, uLandBump;
/** What is not there is black: read between two points, the colour is that of what is there. */
vec4 landAt( vec3 at ) { vec4 c = texture( uLandPaint, at ); return vec4( c.rgb / max( c.a, 0.02 ), c.a ); }
/** Colour of a point. On a sheet of leaves (z 1) the mask says red for leaves and green for berries. Elsewhere it says blue for moss and green for cut wood, whose colour travels in z (bake.ts), and where there is none for stone once more. */
vec3 landDyed( vec3 page, vec3 at, float z, vec3 one, vec3 two ) {
  vec4 k = texture( uLandDye, at ); if ( z > 0.5 && z < 1.5 ) return page * mix( vec3( 1.0 ), one, k.r ) * mix( vec3( 1.0 ), two, k.g );
  vec3 cut = one; if ( z > 1.5 ) { float q = floor( z - 1.5 ); cut = vec3( floor( q / 2048.0 ), floor( mod( q, 2048.0 ) / 32.0 ), mod( q, 32.0 ) ) / vec3( 31.0, 63.0, 31.0 ); cut *= cut; }
  return page * mix( vec3( 1.0 ), one, max( k.r, k.a ) ) * mix( vec3( 1.0 ), two, k.b ) * mix( vec3( 1.0 ), cut, k.g );
}
`;
export const LAND_PARS = LAND ? PARS : '';
/** In front of what is asked of our own layers (toon.ts). */
export const LAND_WEAR = LAND ? /* glsl */`if ( vTexN.w > ${from} ) {
  vec3 at = vec3( vTex.xy, floor( vTexN.w - ${LAND_LAYER.toFixed(1)} + 0.5 ) ); vec4 page = landAt( at ); if ( page.a < 0.5 ) discard;
  vec3 two = vTexN.xyz / 127.0; diffuseColor.rgb = landDyed( page.rgb, at, vTex.z, diffuseColor.rgb, two * two );
  // Leaves are lit as a crown, not each by itself, so they need no slopes; and without a card every look into a picture is paid for by every pixel there is.
  #ifndef THRIFTY
  if ( abs( vTex.z - 1.0 ) > 0.5 ) kitBump = vec3( texture( uLandBump, at ).rg * 2.0 - 1.0, 1.0 );
  #endif
  grown = step( abs( vTex.z - 1.0 ), 0.5 ); sGloss = 0.10 * ( 1.0 - grown );
} else ` : '';
/** Theirs have one side where ours have two: of ours the wrong one is left out, for a batch in which both stand. */
export const LAND_SIDES = LAND ? /* glsl */`if ( ! gl_FrontFacing && ( vTexN.w < ${from} || abs( vTex.z - 1.0 ) > 0.5 ) ) discard;` : '';
/** Leaves of theirs, for whoever treats leaves in another way. */
export const LAND_LEAF = LAND ? ` || ( vTexN.w > ${from} && abs( vTex.z - 1.0 ) < 0.5 )` : '';
/** In a shadow, where all one has is `card`. */
export const LAND_HOLES = LAND ? `if ( vCard.w > ${from} && texture( uLandPaint, vec3( vCard.xy, floor( vCard.w - ${LAND_LAYER.toFixed(1)} + 0.5 ) ) ).a < 0.5 ) discard;` : '';
/** For the picture of a tree from afar (continent/impostor.ts). */
export const LAND_PORTRAIT = LAND ? /* glsl */`if ( vTexN.w > ${from} ) { vec3 at = vec3( vTex.xy, floor( vTexN.w - ${LAND_LAYER.toFixed(1)} + 0.5 ) ); vec4 page = landAt( at ); if ( page.a < 0.5 ) discard; vec3 two = vTexN.xyz / 127.0; c = landDyed( page.rgb, at, vTex.z, c, two * two ); } else ` : '';

/** Painted, and not on the card yet. Not sharpened towards the horizon: nobody sees a difference on bark or leaves, and a wood of them cost a third more by it. */
const waiting: LandPage[] = [], sent = new WeakMap<object, number>();
export function landArrived(p: LandPage): void {
  if (landPages.uLandPaint.value.userData.land !== true) {
    const room = (wide: number, k: 0 | 1 | 2): THREE.Texture => {
      const sizes = Array.from({ length: Math.log2(wide) - 1 }, (_, i) => ({ data: null as never, width: wide >> i, height: wide >> i }));
      const t = p.packed ? new THREE.CompressedArrayTexture(sizes, wide, wide, p.of, k === 0 ? THREE.RGBA_S3TC_DXT1_Format : k === 1 ? THREE.RGBA_S3TC_DXT5_Format : (THREE.RED_GREEN_RGTC2_Format as THREE.CompressedPixelFormat)) : new THREE.DataArrayTexture(null, wide, wide, p.of);
      if (!p.packed) { t.format = k === 2 ? THREE.RGFormat : THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.mipmaps = sizes; }
      if (k === 0) t.colorSpace = THREE.SRGBColorSpace;
      t.source.dataReady = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = { land: true }; t.needsUpdate = true;
      return t;
    };
    landPages.uLandPaint.value = room(p.wide, 0); landPages.uLandDye.value = room(p.wide / 2, 1); landPages.uLandBump.value = room(p.wide / 2, 2);
  }
  waiting.push(p);
}
/** Sends what has been painted. Whoever draws calls it before anything is drawn that wears it. */
export function sendLand(gl: THREE.WebGLRenderer): void {
  if (!waiting.length) return;
  const all = [landPages.uLandPaint.value, landPages.uLandDye.value, landPages.uLandBump.value]; if (!sent.has(gl)) { for (const t of all) gl.initTexture(t); sent.set(gl, 0); }
  for (const w of waiting.splice(0)) all.forEach((t, k) => { const wide = k ? w.wide / 2 : w.wide; [w.p.base, w.p.dye, w.p.bump][k]!.forEach((d, i) => sendSquare(gl as unknown as Card, t, i, 0, 0, w.at, wide >> i, d)); });
}
/** Bytes on the card, for measuring. */
export function landBytes(): number { const t = landPages.uLandPaint.value as THREE.DataArrayTexture; if (t.userData.land !== true) return 0; const { width, depth } = t.image as { width: number; depth: number }, packed = (t as unknown as THREE.CompressedArrayTexture).isCompressedArrayTexture === true; return Math.round(width * width * (packed ? 0.5 + 0.25 + 0.25 : 4 + 1 + 0.5) * (4 / 3) * depth); }
