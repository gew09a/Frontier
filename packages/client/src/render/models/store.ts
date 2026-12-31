import { said } from '../../game/said.ts';
import { reads } from '../env/kit/modelled/packed.ts';
import { OPENED, PLAIN, type Graphics } from '../graphics.ts';
import { createBook, type Book, type BookPlan } from './book.ts';
import { ART_VERSION, readCorners, readTrack, type ArtClip, type ArtIndex, type Corners, type Piece, type Track } from './format.ts';
import { SMALLEST, type Flat } from './paint.ts';

/**
 * Models somebody has made by hand, if there are any: they lie in a folder git does not see (scripts/art/pack.ts). Whether it is there is known when
 * the page is built (vite.config.ts): where it is not, `ART_LIST` is empty, nothing is ever asked for, and every body is made as it always was.
 */
declare const __ART__: string | undefined;
export const ART_LIST: string = typeof __ART__ === 'string' ? __ART__ : '';

const off = (): boolean => typeof location !== 'undefined' && new URLSearchParams(location.search).get('models') === 'old' || said().old === true;
let none = false, index: ArtIndex | null = null, asked: Promise<ArtIndex | null> | null = null, book: Book | null = null;
const files = new Map<string, Promise<ArrayBuffer>>(), here = new Map<string, ArrayBuffer>();
const address = (f: string): string => `${ART_LIST.slice(0, ART_LIST.lastIndexOf('/') + 1)}${f}`;

/** What there is, or null: none, not here yet, or it could not be read. */
export const art = (): ArtIndex | null => index;
/** There may be something, and nobody knows yet: the list has not come. */
export const coming = (): boolean => index === null && !none && ART_LIST !== '' && !off();
/** Asks once. Never fails: without it everybody looks as before. */
export function loadArt(): Promise<ArtIndex | null> {
  if (ART_LIST === '' || off()) return Promise.resolve(null);
  return (asked ??= fetch(ART_LIST).then(async (r) => {
    const v = r.ok ? ((await r.json()) as ArtIndex) : null;
    return (index = v?.v === ART_VERSION ? v : null);
  }).catch(() => null).then((v) => { none = v === null; return v; }));
}

/** A bundle, unpacked. Kept until nobody wears anything of it (dress.ts). */
export function bundle(file: string): Promise<ArrayBuffer> {
  let p = files.get(file);
  if (!p) files.set(file, (p = fetch(address(file)).then(async (r) => {
    if (!r.ok || !r.body) throw new Error(`${file}: ${r.status}`);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); here.set(file, b);
    return b;
  }).catch((e: unknown) => { files.delete(file); throw e; })));
  return p;
}
export function forgetBundle(file: string): void { files.delete(file); here.delete(file); }
export const blob = async (file: string): Promise<Blob> => { const r = await fetch(address(file)); if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.blob(); };

/** Things that are not in the delivery but made here, and used like any other piece (oldArms.ts). */
const lent = new Map<string, { levels: readonly Corners[]; picture: Flat }>();
export function lend(id: string, piece: Piece, levels: readonly Corners[], picture: Flat): void {
  index!.pieces[id] = piece; index!.skins[id] = { size: 256, base: '', maps: null, glow: picture.lit !== undefined, neutral: 1, colours: {} }; lent.set(id, { levels, picture });
}

/** Only of a bundle that is here. */
export function cornersOf(piece: string, level: number): Corners {
  const own = lent.get(piece); if (own) return own.levels[Math.min(level, own.levels.length - 1)]!;
  const p = index!.pieces[piece]!, l = p.levels[Math.min(level, p.levels.length - 1)]!;
  return readCorners(here.get(p.file)!, l.at, l.verts, l.tris);
}
export const trackOf = (c: ArtClip): Track => readTrack(here.get(c.file)!, c.at, c);

/**
 * What the pictures of all bodies together may take on the card. A page is a thousand points wide, as it was painted, and half as many at `low`; Potato
 * looks at people who are fifty points high. Most creatures need a page and a third, so there is room for some thirty kinds at once, and a
 * country has fewer. Cards that cannot read them packed (phones) get one size less: `&page=1024`, `&pages=8` to compare.
 */
const PLANS: Readonly<Record<Graphics, readonly [packed: BookPlan, plain: BookPlan]>> = {
  // 64 MB, else 59.
  auto: [{ page: 1024, layers: 48, packed: true, sharp: 4 }, { page: 512, layers: 32, packed: false, sharp: 4 }],
  // 16 MB, else 22.
  low: [{ page: 512, layers: 48, packed: true, sharp: 4 }, { page: 256, layers: 48, packed: false, sharp: 4 }],
  // 4 MB, else 15.
  potato: [{ page: 256, layers: 48, packed: true, sharp: 1 }, { page: 256, layers: 32, packed: false, sharp: 1 }],
};
const told = (name: string): number => (typeof location === 'undefined' ? 0 : Number(new URLSearchParams(location.search).get(name)));
function plan(): BookPlan {
  const p = PLANS[PLAIN ? 'potato' : OPENED][reads() && !(told('packed') < 0) ? 0 : 1], page = told('page'), layers = told('pages');
  return { ...p, ...(page >= 256 && page <= 1024 ? { page } : {}), ...(layers > 0 ? { layers } : {}) };
}
export const pages = (): Book => (book ??= createBook(plan()));
/**
 * Its pictures, into the book. `room`: gives a place back that somebody had; false if there is nobody left who could. `smaller`: then half as wide will do, or less, for
 * as long as somebody wears it: a coarse coat is better than an old body.
 */
export async function skinReady(id: string, room: () => boolean, smaller = false): Promise<void> {
  const s = index!.skins[id]!, b = pages(); if (b.has(id)) return;
  const own = lent.get(id)?.picture, [base, maps] = own ? [own, null] : await Promise.all([blob(s.base), s.maps ? blob(s.maps) : null]);
  for (let size = s.size; !left(b, size) || !b.add(id, size, base, maps, s.glow);) if (!room()) { if (!smaller || size <= 1024 * SMALLEST) throw new NoRoom(); size /= 2; }
}
/** The last quarter of the book is kept for what is small, and a tenth of it for what is smaller than half a page: whoever comes when it is as good as full still finds a corner. A book of 48 pages
 * takes some 130 skins of a whole page that way, and people have hardly more than that in all. */
const CORNERS = [[1, 0.25], [0.5, 0.1]] as const;
function left(b: Book, size: number): boolean { const part = size / 1024, { full, most } = b.stats, kept = CORNERS.find(([p]) => part >= p)?.[1] ?? 0; return kept === 0 || full * most + part * part <= most - Math.floor(most * kept) + 1e-6; }
/** Everybody who has a place in the book is in sight, and there is not even a corner left. */
export class NoRoom extends Error {}
