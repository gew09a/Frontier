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
interface Leaf { id: string; tile: Tile; base: Blob | Flat; maps: Blob | null; glow: boolean; /** Waiting to be sent. */ points: Painted | null; /** Kept after that: see `dear`. */ kept: Painted | null; coming: { points: Promise<Painted>; first(): void } | null }
type Three = readonly [THREE.Texture, THREE.Texture, THREE.Texture];
/** What one card has. `place`: page of the book → where it is on this card, -1 not there; then nothing is drawn that looks into it. */
interface Copy { main: boolean; pictures: Three; raw: unknown; on: Set<Leaf>; place: Float32Array; /** Of a small one: page of the book → where it is, which sixteenths of that place are its own, and when it was last looked at. */ seats: Map<number, Seat> }
interface Seat { layer: number; cells: number; at: number }

/** Pages of a card that shows a single person, and has room for what he puts on next. Whoever has not been looked at for so many pictures gives his place away. */
const FEW = 18, STALE = 8;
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
  ready(ids: readonly string[], first?: boolean): Promise<void>;
  /** The points of these are kept, for as long as nobody else is dear: whoever opens a window in which he stands himself is to see himself at once. */
  dear(ids: readonly string[]): void;
  /** Are all of these on this card? If not, `deliver` is how they get there. */
  shows(gl: THREE.WebGLRenderer, ids: readonly string[]): boolean;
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
interface Job { o: Order; first: boolean; done: (p: Painted) => void; fail: (e: unknown) => void }
/** Two for each helper are in his hands, so that he never waits; all others stay here, where whoever is `first` can still be put before them. */
const IN_HAND = 2;
interface Painter { paint(o: Omit<Order, 'id'>, first: boolean): { points: Promise<Painted>; /** Somebody looks at an empty place by now. */ first(): void } }
function createPainter(): Painter {
  const waits = new Map<number, Job>(), queue: Job[] = []; let workers: Worker[] = [], busy: number[] = [], n = 0, tried = false;
  const alone = (): void => { for (const w of workers) w.terminate(); workers = []; for (const w of [...waits.values(), ...queue.splice(0)]) paint(w.o).then(w.done, w.fail); waits.clear(); };
  const next = (): void => {
    while (queue.length > 0) {
      let at = 0; for (let i = 1; i < busy.length; i++) if (busy[i]! < busy[at]!) at = i;
      if (busy[at]! >= IN_HAND) return;
      const i = Math.max(0, queue.findIndex((j) => j.first)), job = queue.splice(i, 1)[0]!; busy[at]!++; waits.set(job.o.id, job); workers[at]!.postMessage(job.o);
    }
  };
  const hire = (_: unknown, at: number): Worker => {
    const worker = new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' }); worker.onerror = alone;
    worker.onmessage = ({ data }: MessageEvent<{ id: number; p?: Painted; error?: string }>) => { const w = waits.get(data.id); waits.delete(data.id); busy[at]!--; if (data.p) w?.done(data.p); else w?.fail(new Error(data.error)); next(); };
    return worker;
  };
  return { paint(order, first) {
    const job = { o: { ...order, id: n++ }, first } as Job, points = new Promise<Painted>((done, fail) => { job.done = done; job.fail = fail; });
    if (!tried && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') try { busy = Array.from({ length: HELPERS }, () => 0); workers = Array.from({ length: HELPERS }, hire); } catch { workers = []; /* then here */ }
    tried = true;
    if (workers.length === 0) paint(job.o).then(job.done, job.fail); else { queue.push(job); next(); }
    return { points, first: () => { job.first = true; } };
  } };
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
  const nowhere = (): Float32Array => new Float32Array(MOST_LAYERS).fill(-1), first: Copy = { main: true, pictures: all, raw: null, on: new Set(), place: nowhere(), seats: new Map() };
  const uniforms = { uPage: { value: all[0] }, uDye: { value: all[1] }, uBump: { value: all[2] }, uPlace: { value: first.place } };
  let current: Copy = first, waiting = 0, clock = 0;
  const show = (c: Copy): void => { if (c === current) return; current = c; uniforms.uPage.value = c.pictures[0]; uniforms.uDye.value = c.pictures[1]; uniforms.uBump.value = c.pictures[2]; uniforms.uPlace.value = c.place; };
  let dear: ReadonlySet<string> = new Set();
  const unpack = (l: Leaf, urgent = false): Promise<Painted> => {
    if (!l.coming) { const job = (l.coming = painter.paint({ base: l.base, maps: l.maps, glow: l.glow, wide: l.tile.size * page, colours: sizesOf(page), others: sizesOf(page / 2), packed }, urgent)); job.points.finally(() => { l.coming = null; }).catch(() => {}); }
    if (urgent) l.coming.first();
    return l.coming.points.then((p) => { if (dear.has(l.id)) l.kept = p; return p; });
  };
  /** Keeps them for the card of the world. */
  const fetch = async (l: Leaf, urgent = false): Promise<void> => { const p = await unpack(l, urgent); if (!l.points && leaves.get(l.id) === l) { l.points = p; waiting++; } };
  const rawOf = (gl: THREE.WebGLRenderer, c: Copy): unknown => ((gl as unknown as Card).properties.get(c.pictures[0]) as { __webglTexture?: unknown }).__webglTexture;
  /** Rooms on this card; anew if it has forgotten them. */
  const hold = (gl: THREE.WebGLRenderer, c: Copy): void => { if (c.raw !== null && rawOf(gl, c) === c.raw) return; for (const t of c.pictures) gl.initTexture(t); c.raw = rawOf(gl, c) ?? null; c.on.clear(); c.place.fill(-1); c.seats.clear(); };
  const send = (gl: THREE.WebGLRenderer, c: Copy, l: Leaf, p: Painted, layer: number): void => {
    const card = gl as unknown as Card;
    c.pictures.forEach((t, k) => { const whole = k === 0 ? page : page / 2; [p.base, p.dye, p.bump][k]!.forEach((d, i) => { const w = whole >> i; sendSquare(card, t, i, l.tile.x * w, l.tile.y * w, layer, l.tile.size * w, d); }); });
    c.on.add(l); c.place[l.tile.layer] = layer;
  };
  /** On the card of the world everything lies where it lies in the book. */
  const settle = (gl: THREE.WebGLRenderer, l: Leaf): void => { send(gl, first, l, l.points!, l.tile.layer); l.points = null; waiting--; diary.sent(l.id); };
  /** Of a square of a page, which of its sixteenths it takes. */
  const cellsOf = ({ x, y, size }: Tile): number => { let m = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (i / 4 >= x - 1e-6 && i / 4 < x + size - 1e-6 && j / 4 >= y - 1e-6 && j / 4 < y + size - 1e-6) m |= 1 << (j * 4 + i); return m; };
  const leave = (c: Copy, layer: number): void => { c.seats.delete(layer); c.place[layer] = -1; for (const l of c.on) if (l.tile.layer === layer) c.on.delete(l); };
  /**
   * On a small one: a page of the book is given a place, and shares it with others as long as what he has on lies on different parts of them. Whoever has not been looked at for longest
   * makes room. -1: all that is there is being looked at.
   */
  const seat = (c: Copy, { tile }: Leaf): number => {
    const had = c.seats.get(tile.layer), cells = cellsOf(tile) | (had?.cells ?? 0), taken = new Array<number>(FEW).fill(0); for (const s of c.seats.values()) if (s !== had) taken[s.layer]! |= s.cells;
    if (had && !(taken[had.layer]! & cells)) { had.cells = cells; had.at = clock; return had.layer; }
    if (had) leave(c, tile.layer);
    for (;;) {
      // The fullest that has room.
      let best = -1, most = -1; for (let i = 0; i < FEW; i++) if (!(taken[i]! & cells)) { let n = 0; for (let m = taken[i]!; m; m &= m - 1) n++; if (n > most) { most = n; best = i; } }
      if (best >= 0) { c.seats.set(tile.layer, { layer: best, cells, at: clock }); return best; }
      let old = -1, at = clock - STALE; for (const [layer, s] of c.seats) if (s.at < at) { at = s.at; old = layer; } if (old < 0) return -1;
      taken[c.seats.get(old)!.layer]! &= ~c.seats.get(old)!.cells; leave(c, old);
    }
  };
  return {
    uniforms,
    get stats() { const points = page * page * (packed ? 0.5 : 4) + (page / 2) ** 2 * (packed ? 2 : 6); return { bytes: Math.round(points * (4 / 3) * most), layers: shelf.layers, most, full: shelf.full }; },
    has: (id) => leaves.has(id),
    at: (id) => leaves.get(id)!.tile,
    add(id, size, base, maps, glow) {
      const old = leaves.get(id); if (old) return old.tile;
      const tile = shelf.take(Math.max(SMALLEST, Math.min(1, size / 1024))); if (!tile) return null;
      const l: Leaf = { id, tile, base, maps, glow, points: null, kept: null, coming: null }; leaves.set(id, l);
      return tile;
    },
    drop(id) { const l = leaves.get(id); if (!l) return; leaves.delete(id); if (l.points) waiting--; first.on.delete(l); shelf.give(l.tile); },
    async ready(ids, urgent = false) { await Promise.all(ids.map((id) => { const l = leaves.get(id); return !l || l.points || first.on.has(l) ? undefined : fetch(l, urgent); })); },
    dear(ids) {
      const now = new Set(ids); for (const id of dear) if (!now.has(id)) { const l = leaves.get(id); if (l) l.kept = null; }
      dear = now; for (const id of ids) { const l = leaves.get(id); if (!l || l.kept) continue; if (l.points) l.kept = l.points; else if (!l.coming) void unpack(l).catch(() => {}); }
    },
    shows(gl, ids) { const c = cards.get(gl); return !!c && ids.every((id) => { const l = leaves.get(id); return !l || c.on.has(l); }); },
    pump(gl) {
      pace.turn(performance.now()); diary.turn(); const small = cards.get(gl); if (small !== first) { if (small) for (const t of small.pictures) t.dispose(); cards.set(gl, first); show(first); }
      hold(gl, first); if (waiting === 0) return;
      for (const l of leaves.values()) if (l.points) { settle(gl, l); return; }
    },
    deliver(gl, skins) {
      let c = cards.get(gl);
      if (!c) cards.set(gl, (c = { main: false, pictures: three(FEW), raw: null, on: new Set(), place: nowhere(), seats: new Map() }));
      hold(gl, c); show(c);
      if (!c.main) { clock++; for (const id of skins) { const l = leaves.get(id), at = l && c.on.has(l) ? c.seats.get(l.tile.layer) : undefined; if (at) at.at = clock; } }
      for (const id of skins) {
        const l = leaves.get(id); if (!l || c.on.has(l)) continue;
        if (c.main) { if (l.points) settle(gl, l); else if (!l.coming) void fetch(l).catch(() => {}); continue; }
        const points = l.points ?? l.kept, mine = c, bring = (p: Painted): void => { const at = seat(mine, l); if (at >= 0) send(gl, mine, l, p, at); };
        if (points) bring(points);
        // Whoever has closed the window meanwhile has no card any more.
        else void unpack(l, true).then((p) => { if (leaves.get(id) === l && !mine.on.has(l) && rawOf(gl, mine) === mine.raw) bring(p); }).catch(() => {});
      }
    },
  };
}
