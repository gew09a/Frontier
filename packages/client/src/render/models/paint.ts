import { bc1, bc1cut, bc3, bc5, cutAt, half, halfCut, kept, type Page } from '../env/kit/modelled/blocks.ts';

/**
 * Painted pictures as the card wants them: every size it may ask for, from what they are to a few points, so that it never has to make any itself, and
 * a page can be filled one skin at a time. It takes a tenth of a second for each: a helper thread does it (paint.worker.ts).
 */
/** A picture of a few plain squares, not a file: it is made as large as it has to be without smoothing anything. `lit`: what of it shines. */
export interface Flat { w: number; h: number; d: Uint8Array; lit?: Uint8Array }
export interface Order {
  id: number; base: Blob | Flat; /** See Skin.maps. */ maps: Blob | null; glow: boolean;
  /** Points of the colours; the others are half as wide. */
  wide: number;
  /** How many sizes the page has. */
  colours: number; others: number;
  /** As blocks the card reads as they are, a sixth of the memory; else as plain points. */
  packed: boolean;
  /** The colours have holes in them, as leaves have (kit/grown); left out: they have none. */
  cut?: boolean;
}
export interface Painted { base: Uint8Array<ArrayBuffer>[]; dye: Uint8Array<ArrayBuffer>[]; bump: Uint8Array<ArrayBuffer>[] }

/** A quarter of a page is the smallest there is, and its smallest copy is one block. */
export const SMALLEST = 1 / 4;
export const sizesOf = (page: number): number => Math.log2(page * SMALLEST) - 1;

const OPTIONS = { colorSpaceConversion: 'none', premultiplyAlpha: 'none', resizeQuality: 'high' } as const;
async function pointsOf(b: Blob, w: number, h: number): Promise<Uint8ClampedArray> {
  const bmp = await createImageBitmap(b, { ...OPTIONS, resizeWidth: w, resizeHeight: h }), c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h);
  const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null; if (!g) throw new Error('no 2d canvas');
  g.drawImage(bmp, 0, 0); bmp.close();
  return g.getImageData(0, 0, w, h).data;
}
/** What a packer leaves of black is not quite black. */
const clean = (v: number): number => (v < 6 ? 0 : v > 249 ? 255 : v);
const smaller = (p: Page, sizes: number, linear: boolean, write: (p: Page) => Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer>[] => { const out = [write(p)]; while (out.length < sizes) { p = half(p, linear); out.push(write(p)); } return out; };
/** Leaves: every copy keeps as many of them as the first. What is not there is black, and nothing of it counts. */
function leaves(p: Page, sizes: number, packed: boolean): Uint8Array<ArrayBuffer>[] {
  const share = kept(p), out: Uint8Array<ArrayBuffer>[] = [];
  for (;;) {
    const from = out.length ? cutAt(p, share) : 128;
    if (packed) out.push(bc1cut(p, from)); else { const d = new Uint8Array(p.d); for (let i = 0; i < d.length; i += 4) if (d[i + 3]! >= from) d[i + 3] = 255; else d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; out.push(d); }
    if (out.length >= sizes) return out;
    p = halfCut(p);
  }
}
const plain = ({ d }: Page): Uint8Array<ArrayBuffer> => new Uint8Array(d);
const two = ({ w, h, d }: Page): Uint8Array<ArrayBuffer> => { const o = new Uint8Array(w * h * 2); for (let i = 0; i < w * h; i++) { o[i * 2] = d[i * 4]!; o[i * 2 + 1] = d[i * 4 + 1]!; } return o; };

function larger(d: Uint8Array, { w, h }: Flat, W: number): Uint8Array { const o = new Uint8Array(W * W * 4); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const a = (y * W + x) * 4, b = (Math.floor((y / W) * h) * w + Math.floor((x / W) * w)) * 4; for (let k = 0; k < 4; k++) o[a + k] = d[b + k]!; } return o; }

export async function paint(o: Order): Promise<Painted> {
  const w = o.wide, h = w / 2, flat = o.base instanceof Blob ? null : o.base, dye = flat?.lit ? larger(flat.lit, flat, h) : new Uint8Array(h * h * 4), bump = new Uint8Array(h * h * 4).fill(128);
  const page: Page = { w, h: w, d: flat ? larger(flat.d, flat, w) : await pointsOf(o.base as Blob, w, w) }, base = o.cut ? leaves(page, o.colours, o.packed) : smaller(page, o.colours, false, o.packed ? bc1 : plain);
  if (o.maps) {
    const from = await pointsOf(o.maps, h * 3, h * 2), row = h * 3 * 4, low = h * row, one = h * 4;
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) {
      const to = (y * h + x) * 4, s = y * row + x * 4;
      bump[to] = from[s]!; bump[to + 1] = from[s + one]!;
      dye[to] = clean(from[low + s]!); dye[to + 1] = clean(from[low + s + one]!); dye[to + 2] = clean(from[low + s + 2 * one]!); dye[to + 3] = o.glow ? 0 : clean(from[s + 2 * one]!);
    }
  }
  return { base, dye: smaller({ w: h, h, d: dye }, o.others, true, o.packed ? bc3 : plain), bump: smaller({ w: h, h, d: bump }, o.others, true, o.packed ? bc5 : two) };
}
