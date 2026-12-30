import * as THREE from 'three';
import { bc1, bc5, half, type Page } from './blocks.ts';

/** What this card can read packed; asked once. */
let can: boolean | null = null;
export function reads(): boolean {
  if (can !== null) return can; can = false;
  try { const c = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(4, 4), g = c.getContext('webgl2') as WebGL2RenderingContext | null; if (g) { can = !!(g.getExtension('WEBGL_compressed_texture_s3tc_srgb') && g.getExtension('WEBGL_compressed_texture_s3tc') && g.getExtension('EXT_texture_compression_rgtc')); g.getExtension('WEBGL_lose_context')?.loseContext(); } } catch { /* then not */ }
  return can;
}
export interface Packed { w: number; h: number; colour: boolean; mips: { data: Uint8Array<ArrayBuffer>; width: number; height: number }[] }
/**
 * A page as the graphics card reads it without unpacking: 4 bits a point for the paint (BC1), 8 for the bumps (BC5). Two pages of 2048 by 4096 would
 * take 85 MB; so they take 17. It is done while the file is read, in a third of a second, and no program to unpack anything has to be fetched.
 * Null: this card cannot read it so; let it have the picture.
 */
export function pack(bmp: ImageBitmap, colour: boolean): Packed | null {
  if (!reads()) return null; const c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height }) : new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null; if (!g) return null; g.drawImage(bmp, 0, 0);
  let p: Page = { w: bmp.width, h: bmp.height, d: g.getImageData(0, 0, bmp.width, bmp.height).data }; const mips: Packed['mips'] = []; for (;;) { mips.push({ data: colour ? bc1(p) : bc5(p), width: p.w, height: p.h }); if (p.w <= 16 || p.h <= 16) break; p = half(p, !colour); } return { w: bmp.width, h: bmp.height, colour, mips };
}
export function packedTexture(p: Packed): THREE.Texture { const t = new THREE.CompressedTexture(p.mips, p.w, p.h, p.colour ? THREE.RGB_S3TC_DXT1_Format : (THREE.RED_GREEN_RGTC2_Format as THREE.CompressedPixelFormat)); return t; }
