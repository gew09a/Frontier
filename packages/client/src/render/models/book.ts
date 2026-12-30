import * as THREE from 'three';
import type { Card } from '../straight.ts';

/**
 * The painted skins of all modelled bodies, as the pages of one book: three pictures with many layers each, so that a man, his shirt, his helmet
 * and his sword are one draw however they were put together, and so that everybody who wears the same shirt looks into the same page.
 *
 * A page is as wide as the largest skin. Smaller ones share one: halves, quarters. What a skin was made of is kept (some hundred kilobytes), not its
 * points: if the book has to grow, or the card has forgotten everything, the pictures are unpacked once more.
 */
export interface Tile { layer: number; /** Within the page, 0..1. */ x: number; y: number; size: number }
interface Leaf { id: string; tile: Tile; base: Blob; maps: Blob | null; glow: boolean; /** Points waiting to be sent. */ points: Points | null; coming: Promise<void> | null }
interface Points { base: ImageBitmap; dye: Uint8Array<ArrayBuffer> | null; bump: Uint8Array<ArrayBuffer> | null; wide: number }

/** Free places. `take` cuts a square out of the smallest that is large enough. */
export function createShelf(): { take(size: number): Tile; readonly layers: number } {
  const free: Tile[] = []; let layers = 0;
  return {
    get layers() { return layers; },
    take(size) {
      let best = -1; for (let i = 0; i < free.length; i++) if (free[i]!.size >= size && (best < 0 || free[i]!.size < free[best]!.size)) best = i;
      let t: Tile = best >= 0 ? free.splice(best, 1)[0]! : { layer: layers++, x: 0, y: 0, size: 1 };
      while (t.size / 2 >= size) { const h = t.size / 2, { layer, x, y } = t; free.push({ layer, x: x + h, y, size: h }, { layer, x, y: y + h, size: h }, { layer, x: x + h, y: y + h, size: h }); t = { layer, x, y, size: h }; }
      return t;
    },
  };
}

const START = 6, MORE = 2;
export interface Book {
  /** Where this skin is. It is not there yet: `ready` says when. `size`: of its colours, points. */
  add(id: string, size: number, base: Blob, maps: Blob | null, glow: boolean): Tile;
  has(id: string): boolean;
  /** Of one that was added. */
  at(id: string): Tile;
  /** Every picture that was added is unpacked and can be drawn. */
  ready(): Promise<void>;
  /** Just before something with a page of this book is drawn. */
  deliver(gl: THREE.WebGLRenderer): void;
  readonly uniforms: { readonly uPage: { value: THREE.DataArrayTexture }; readonly uDye: { value: THREE.DataArrayTexture }; readonly uBump: { value: THREE.DataArrayTexture } };
  /** Bytes on the card, and pages in use. */
  readonly stats: { readonly bytes: number; readonly layers: number };
}

/** `page`: points of a page. `less`: that many times fewer than were painted, for weak machines. */
export function createBook(page: number, sharp: number): Book {
  const leaves = new Map<string, Leaf>(), shelf = createShelf(); let room = START;
  /** Every card has a copy of its own: the world has one, the doll in a window another. What is on it, and in which room. */
  const cards = new WeakMap<object, { tex: unknown; on: Set<string> }>();
  const layered = (size: number, layers: number, format: THREE.PixelFormat, coloured: boolean): THREE.DataArrayTexture => {
    const t = new THREE.DataArrayTexture(null, size, size, layers); t.format = format; t.type = THREE.UnsignedByteType; if (coloured) t.colorSpace = THREE.SRGBColorSpace;
    // Only room for now: what goes into it is sent page by page.
    t.source.dataReady = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = sharp; t.needsUpdate = true;
    return t;
  };
  const bound = (layers: number): THREE.DataArrayTexture[] => [layered(page, layers, THREE.RGBAFormat, true), layered(page / 2, layers, THREE.RGBAFormat, false), layered(page / 2, layers, THREE.RGFormat, false)];
  const [a, b, c] = bound(room) as [THREE.DataArrayTexture, THREE.DataArrayTexture, THREE.DataArrayTexture], uniforms = { uPage: { value: a }, uDye: { value: b }, uBump: { value: c } };
  const unpack = (l: Leaf): Promise<void> => (l.coming ??= points(l, page).then((p) => { l.points = p; }).finally(() => { l.coming = null; }));
  const at = new THREE.Vector3();
  return {
    uniforms,
    get stats() { const full = page * page * 4 + (page / 2) ** 2 * 6; return { bytes: Math.round(full * (4 / 3) * room), layers: shelf.layers }; },
    has: (id) => leaves.has(id),
    at: (id) => leaves.get(id)!.tile,
    add(id, size, base, maps, glow) {
      const old = leaves.get(id); if (old) return old.tile;
      const l: Leaf = { id, tile: shelf.take(Math.min(1, size / 1024)), base, maps, glow, points: null, coming: null }; leaves.set(id, l);
      if (shelf.layers > room) { room += MORE; const old2 = Object.values(uniforms).map((u) => u.value), next = bound(room); uniforms.uPage.value = next[0]!; uniforms.uDye.value = next[1]!; uniforms.uBump.value = next[2]!; for (const t of old2) t.dispose(); }
      void unpack(l).catch(() => {});
      return l.tile;
    },
    async ready() { await Promise.all([...leaves.values()].map((l) => (l.points ? undefined : l.coming))); },
    deliver(gl) {
      const at0 = (gl as unknown as Card).properties, on = (t: THREE.Texture): unknown => (at0.get(t) as { __webglTexture?: unknown }).__webglTexture, all = [uniforms.uPage.value, uniforms.uDye.value, uniforms.uBump.value];
      let c = cards.get(gl);
      // New, or the card has forgotten it. Whatever was in there has to come again.
      if (!c || c.tex !== on(all[0]!)) { for (const t of all) gl.initTexture(t); cards.set(gl, (c = { tex: on(all[0]!), on: new Set() })); }
      if (c.on.size === leaves.size) return;
      const now: Leaf[] = []; for (const l of leaves.values()) if (!c.on.has(l.id)) { if (l.points) now.push(l); else void unpack(l).catch(() => {}); }
      if (now.length === 0) return;
      all.forEach((t, k) => {
        now.forEach((l, i) => {
          const p = l.points!, size = k === 0 ? page : page / 2, wide = k === 0 ? p.wide : p.wide / 2, from = k === 0 ? new THREE.Texture(p.base) : new THREE.DataTexture((k === 1 ? p.dye : p.bump) ?? flat(wide, k), wide, wide, k === 1 ? THREE.RGBAFormat : THREE.RGFormat);
          // Smaller and smaller copies are made once, with the last of them.
          t.generateMipmaps = i === now.length - 1; at.set(l.tile.x * size, l.tile.y * size, l.tile.layer); gl.copyTextureToTexture(from, t, null, at);
        });
        t.generateMipmaps = true;
      });
      for (const l of now) { c.on.add(l.id); l.points!.base.close(); l.points = null; }
    },
  };
}

/** No colour to pick anywhere, or no slope. */
function flat(wide: number, k: number): Uint8Array<ArrayBuffer> { return new Uint8Array(wide * wide * (k === 1 ? 4 : 2)).fill(k === 1 ? 0 : 128); }

async function points(l: Leaf, page: number): Promise<Points> {
  const wide = Math.round(l.tile.size * page), options = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' } as const;
  const base = await createImageBitmap(l.base, { ...options, resizeWidth: wide, resizeHeight: wide, resizeQuality: 'high' });
  if (!l.maps) return { base, dye: null, bump: null, wide };
  const half = wide / 2, sheet = await createImageBitmap(l.maps, { ...options, resizeWidth: half * 3, resizeHeight: half * 2, resizeQuality: 'high' }), canvas = document.createElement('canvas'); canvas.width = half * 3; canvas.height = half * 2;
  const g = canvas.getContext('2d', { willReadFrequently: true }); if (!g) throw new Error('no 2d canvas');
  g.drawImage(sheet, 0, 0); sheet.close();
  const from = g.getImageData(0, 0, half * 3, half * 2).data, dye = new Uint8Array(half * half * 4), bump = new Uint8Array(half * half * 2), W = half * 3 * 4, low = half * W;
  // What a packer leaves of black is not quite black.
  const clean = (v: number): number => (v < 6 ? 0 : v > 249 ? 255 : v);
  for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) {
    const o = y * half + x, s = y * W + x * 4, w = half * 4;
    bump[o * 2] = from[s]!; bump[o * 2 + 1] = from[s + w]!;
    dye[o * 4] = clean(from[low + s]!); dye[o * 4 + 1] = clean(from[low + s + w]!); dye[o * 4 + 2] = clean(from[low + s + 2 * w]!); dye[o * 4 + 3] = l.glow ? 0 : clean(from[s + 2 * w]!);
  }
  return { base, dye, bump, wide };
}
