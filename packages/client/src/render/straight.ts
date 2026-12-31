import * as THREE from 'three';

/** What this needs of the renderer, and no more: a test can stand in for it. */
export interface Card {
  readonly properties: { get(o: object): unknown };
  readonly state: { activeTexture(slot: number): void; bindTexture(type: number, tex: WebGLTexture, slot: number): void; pixelStorei(name: number, value: number | boolean): void };
  getContext(): WebGL2RenderingContext | WebGLRenderingContext;
}

/**
 * Numbers that change in every frame, straight into a texture the card already has: some rows of it, not all. The renderer's usual
 * way looks up every property of a texture again, builds a key out of them, sets all of its parameters and sends the whole of it;
 * for the bones of fifty people and the lists of a hundred batches that cost more than drawing them.
 *
 * False: the card does not have it, because it was never drawn before or because it has forgotten everything. Then it has to go the
 * usual way (`needsUpdate`), with all the numbers there are by now.
 */
export function sendRows(card: Card, texture: THREE.DataTexture, first: number, rows: number): boolean {
  const tex = (card.properties.get(texture) as { __webglTexture?: WebGLTexture }).__webglTexture;
  if (!tex) return false;
  const gl = card.getContext() as WebGL2RenderingContext, { state } = card, { width, data } = texture.image as unknown as { width: number; data: Float32Array | Uint32Array | Uint8Array }, [form, sort, each] = texture.format === THREE.RedIntegerFormat ? [gl.RED_INTEGER, gl.UNSIGNED_INT, 1] : texture.format === THREE.RGFormat ? [gl.RG, gl.FLOAT, 2] : [gl.RGBA, texture.type === THREE.UnsignedByteType ? gl.UNSIGNED_BYTE : gl.FLOAT, 4];
  // Into the first slot, which is set again for everything that brings bones or a list. In whatever slot was used last it could lie on a
  // texture of the material, and that is bound once for all who wear it one after another: from there on none of them would be drawn.
  // Named by itself as well: the renderer leaves out all of the binding for a texture that already lies there, and the numbers would go into whatever slot was used last. In a window
  // with one person in it that is so in every picture, and he stood there stiff.
  state.activeTexture(gl.TEXTURE0); state.bindTexture(gl.TEXTURE_2D, tex, gl.TEXTURE0);
  // The renderer remembers these, too, so asking for what is already set costs nothing.
  state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); state.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); state.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first, width, rows, form, sort, data, first * width * each);
  return true;
}

const PACKED: Readonly<Record<number, number>> = { [THREE.RGBA_S3TC_DXT5_Format]: 0x83f3, [THREE.RED_GREEN_RGTC2_Format]: 0x8dbd };
/** The same for one square of one layer of one size of a picture with many layers. */
export function sendSquare(card: Card, texture: THREE.Texture, size: number, x: number, y: number, layer: number, wide: number, points: Uint8Array): boolean {
  const tex = (card.properties.get(texture) as { __webglTexture?: WebGLTexture }).__webglTexture;
  if (!tex) return false;
  const gl = card.getContext() as WebGL2RenderingContext, { state } = card, { format } = texture as unknown as { format: number };
  state.activeTexture(gl.TEXTURE0); state.bindTexture(gl.TEXTURE_2D_ARRAY, tex, gl.TEXTURE0);
  if ((texture as THREE.CompressedArrayTexture).isCompressedArrayTexture) { gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, size, x, y, layer, wide, wide, 1, PACKED[format] ?? (format === THREE.RGBA_S3TC_DXT1_Format ? 0x83f1 : 0x83f0) + (texture.colorSpace === THREE.SRGBColorSpace ? 0x85c : 0), points); return true; }
  state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); state.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, size, x, y, layer, wide, wide, 1, format === THREE.RGFormat ? gl.RG : gl.RGBA, gl.UNSIGNED_BYTE, points);
  return true;
}
