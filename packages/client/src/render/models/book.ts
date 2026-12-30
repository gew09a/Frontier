import * as THREE from 'three';
import { sendSquare, type Card } from '../straight.ts';
import { diary } from './diary.ts';
import { pace } from './pace.ts';
import { paint, sizesOf, SMALLEST, type Flat, type Order, type Painted } from './paint.ts';
import { createShelf, type Tile } from './shelf.ts';

export type { Tile } from './shelf.ts';
/**
 * The painted skins of all modelled bodies, as the pages of one book: three pictures with many layers each, so that a man, his shirt, his helmet
 * and his sword are one draw however they were put together, and so that everybody who wears the same shirt looks into the same page.
 *
 * It has a fixed number of pages (`BookPlan`): that is all the memory modelled bodies ever take for their pictures. Whoever wants a place when it is
 * full waits until somebody gives his up (dress.ts). Smaller skins share a page: halves, quarters.
 *
 * What a skin was made of is kept (some hundred kilobytes), not its points: if the card has forgotten everything they are unpacked once more. Of what
 * one sees in the world everything is on the card. A doll in a window draws on a card of its own; that one has a few pages, for whoever stands there.
 */
export interface BookPlan { /** Points of a page. */ page: number; layers: number; /** In blocks the card reads as they are. */ packed: boolean; sharp: number }
interface Leaf { id: string; tile: Tile; base: Blob | Flat; maps: Blob | null; glow: boolean; /** Waiting to be sent. */ points: Painted | null; coming: Promise<Painted> | null }
type Three = readonly [THREE.Texture, THREE.Texture, THREE.Texture];
/** What one card has. `place`: page of the book → where it is on this card, -1 not there; then nothing is drawn that looks into it. */
interface Copy { main: boolean; pictures: Three; raw: unknown; on: Set<Leaf>; place: Float32Array; /** Of a small one: whose page is where, and when it was last looked at. */ holds: { layer: number; at: number }[] }

/** Pages of a card that shows a single person. */
const FEW = 14;
/** As many as the shader has numbers for (materials/modelled.ts). */
export const MOST_LAYERS = 64;

export interface Book {
  /** A place for this skin, or null: there is none. Its points come by themselves: `ready` says when. `size`: of its colours, points. */
  add(id: string, size: number, base: Blob | Flat, maps: Blob | null, glow: boolean): Tile | null;
  has(id: string): boolean;
  at(id: string): Tile;
  /** Nobody wears it any more. */
  drop(id: string): void;
  /** These are unpacked and can be drawn. */
  ready(ids: readonly string[]): Promise<void>;
  /** The card the world is drawn with: it gets all of the book. Then once for every picture: sends what has come, one skin at a time. */
  pump(gl: THREE.WebGLRenderer): void;
  /** Just before something with these skins is drawn. */
  deliver(gl: THREE.WebGLRenderer, skins: readonly string[]): void;
  readonly uniforms: { readonly uPage: { value: THREE.Texture }; readonly uDye: { value: THREE.Texture }; readonly uBump: { value: THREE.Texture }; readonly uPlace: { value: Float32Array } };
  /** Bytes on the card of the world, pages begun and pages there may be, and the share of them that is taken. */
  readonly stats: { readonly bytes: number; readonly layers: number; readonly most: number; readonly full: number };
}

/** Unpacks them away from the picture, where that is possible: one helper for every two cores, three at most. It is what a camp waits for longest once pictures are quick. */
const HELPERS = typeof navigator === 'undefined' ? 1 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) >> 1));
function createPainter(): (o: Omit<Order, 'id'>) => Promise<Painted> {
  const waits = new Map<number, { o: Order; done: (p: Painted) => void; fail: (e: unknown) => void }>(); let workers: Worker[] = [], n = 0, tried = false;
  const alone = (): void => { for (const w of workers) w.terminate(); workers = []; for (const w of waits.values()) paint(w.o).then(w.done, w.fail); waits.clear(); };
  const hire = (): Worker => {
    const worker = new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' }); worker.onerror = alone;
    worker.onmessage = ({ data }: MessageEvent<{ id: number; p?: Painted; error?: string }>) => { const w = waits.get(data.id); waits.delete(data.id); if (data.p) w?.done(data.p); else w?.fail(new Error(data.error)); };
    return worker;
  };
  return (order) => new Promise((done, fail) => {
    const o: Order = { ...order, id: n++ };
    if (!tried && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') try { workers = Array.from({ length: HELPERS }, hire); } catch { /* then here */ }
    tried = true;
    if (workers.length === 0) { paint(o).then(done, fail); return; }
    waits.set(o.id, { o, done, fail }); workers[o.id % workers.length]!.postMessage(o);
  });
}

export function createBook(plan: BookPlan): Book {
  const { page, packed } = plan, leaves = new Map<string, Leaf>(), shelf = createShelf(plan.layers), painter = createPainter(), cards = new WeakMap<object, Copy>();
  const sheet = (wide: number, layers: number, k: number): THREE.Texture => {
    const sizes = Array.from({ length: sizesOf(wide) }, (_, i) => ({ data: null as never, width: wide >> i, height: wide >> i }));
    const t = packed ? new THREE.CompressedArrayTexture(sizes, wide, wide, layers, k === 0 ? THREE.RGB_S3TC_DXT1_Format : k === 1 ? THREE.RGBA_S3TC_DXT5_Format : (THREE.RED_GREEN_RGTC2_Format as THREE.CompressedPixelFormat)) : new THREE.DataArrayTexture(null, wide, wide, layers);
    if (!packed) { t.format = k === 2 ? THREE.RGFormat : THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.mipmaps = sizes; }
    if (k === 0) t.colorSpace = THREE.SRGBColorSpace;
    // Only room for now: what goes into it is sent square by square.
    t.source.dataReady = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false; t.anisotropy = plan.sharp; t.needsUpdate = true;
    return t;
  };
  const three = (layers: number): Three => [sheet(page, layers, 0), sheet(page / 2, layers, 1), sheet(page / 2, layers, 2)], most = Math.min(MOST_LAYERS, plan.layers), all = three(most);
  const nowhere = (): Float32Array => new Float32Array(MOST_LAYERS).fill(-1), first: Copy = { main: true, pictures: all, raw: null, on: new Set(), place: nowhere(), holds: [] };
  const uniforms = { uPage: { value: all[0] }, uDye: { value: all[1] }, uBump: { value: all[2] }, uPlace: { value: first.place } };
  let current: Copy = first, waiting = 0, clock = 0;
  const show = (c: Copy): void => { if (c === current) return; current = c; uniforms.uPage.value = c.pictures[0]; uniforms.uDye.value = c.pictures[1]; uniforms.uBump.value = c.pictures[2]; uniforms.uPlace.value = c.place; };
  const unpack = (l: Leaf): Promise<Painted> => (l.coming ??= painter({ base: l.base, maps: l.maps, glow: l.glow, wide: l.tile.size * page, colours: sizesOf(page), others: sizesOf(page / 2), packed }).finally(() => { l.coming = null; }));
  /** Keeps them for the card of the world. */
  const fetch = async (l: Leaf): Promise<void> => { const p = await unpack(l); if (!l.points && leaves.get(l.id) === l) { l.points = p; waiting++; } };
  const rawOf = (gl: THREE.WebGLRenderer, c: Copy): unknown => ((gl as unknown as Card).properties.get(c.pictures[0]) as { __webglTexture?: unknown }).__webglTexture;
  /** Rooms on this card; anew if it has forgotten them. */
  const hold = (gl: THREE.WebGLRenderer, c: Copy): void => { if (c.raw !== null && rawOf(gl, c) === c.raw) return; for (const t of c.pictures) gl.initTexture(t); c.raw = rawOf(gl, c) ?? null; c.on.clear(); c.place.fill(-1); c.holds.length = 0; };
  const send = (gl: THREE.WebGLRenderer, c: Copy, l: Leaf, p: Painted, layer: number): void => {
    const card = gl as unknown as Card;
    c.pictures.forEach((t, k) => { const whole = k === 0 ? page : page / 2; [p.base, p.dye, p.bump][k]!.forEach((d, i) => { const w = whole >> i; sendSquare(card, t, i, l.tile.x * w, l.tile.y * w, layer, l.tile.size * w, d); }); });
    c.on.add(l); c.place[l.tile.layer] = layer;
  };
  /** On the card of the world everything lies where it lies in the book. */
  const settle = (gl: THREE.WebGLRenderer, l: Leaf): void => { send(gl, first, l, l.points!, l.tile.layer); l.points = null; waiting--; diary.sent(l.id); };
  /** On a small one: the page is given a place, somebody else's if there is none left. */
  const seat = (c: Copy, layer: number): number => {
    let at = c.holds.findIndex((h) => h.layer === layer); if (at < 0 && c.holds.length < FEW) at = c.holds.push({ layer, at: 0 }) - 1;
    if (at < 0) { at = 0; c.holds.forEach((h, i) => { if (h.at < c.holds[at]!.at) at = i; }); const was = c.holds[at]!.layer; c.place[was] = -1; for (const l of leaves.values()) if (l.tile.layer === was) c.on.delete(l); c.holds[at]!.layer = layer; }
    c.holds[at]!.at = clock;
    return at;
  };
  return {
    uniforms,
    get stats() { const points = page * page * (packed ? 0.5 : 4) + (page / 2) ** 2 * (packed ? 2 : 6); return { bytes: Math.round(points * (4 / 3) * most), layers: shelf.layers, most, full: shelf.full }; },
    has: (id) => leaves.has(id),
    at: (id) => leaves.get(id)!.tile,
    add(id, size, base, maps, glow) {
      const old = leaves.get(id); if (old) return old.tile;
      const tile = shelf.take(Math.max(SMALLEST, Math.min(1, size / 1024))); if (!tile) return null;
      const l: Leaf = { id, tile, base, maps, glow, points: null, coming: null }; leaves.set(id, l);
      return tile;
    },
    drop(id) { const l = leaves.get(id); if (!l) return; leaves.delete(id); if (l.points) waiting--; first.on.delete(l); shelf.give(l.tile); },
    async ready(ids) { await Promise.all(ids.map((id) => { const l = leaves.get(id); return !l || l.points || first.on.has(l) ? undefined : fetch(l); })); },
    pump(gl) {
      pace.turn(performance.now()); diary.turn(); if (cards.get(gl) !== first) cards.set(gl, first);
      hold(gl, first); if (waiting === 0) return;
      for (const l of leaves.values()) if (l.points) { settle(gl, l); return; }
    },
    deliver(gl, skins) {
      let c = cards.get(gl);
      if (!c) cards.set(gl, (c = { main: false, pictures: three(FEW), raw: null, on: new Set(), place: nowhere(), holds: [] }));
      hold(gl, c); show(c);
      if (!c.main) { clock++; for (const id of skins) { const l = leaves.get(id), h = l && c.holds.find((x) => x.layer === l.tile.layer); if (h) h.at = clock; } }
      for (const id of skins) {
        const l = leaves.get(id); if (!l || c.on.has(l)) continue;
        if (c.main) { if (l.points) settle(gl, l); else if (!l.coming) void fetch(l).catch(() => {}); }
        else if (l.points) send(gl, c, l, l.points, seat(c, l.tile.layer));
        // Whoever has closed the window meanwhile has no card any more.
        else if (!l.coming) { const mine = c; void unpack(l).then((p) => { if (leaves.get(id) === l && rawOf(gl, mine) === mine.raw) send(gl, mine, l, p, seat(mine, l.tile.layer)); }).catch(() => {}); }
      }
    },
  };
}
