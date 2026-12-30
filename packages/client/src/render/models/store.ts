import { PLAIN } from '../graphics.ts';
import { createBook, type Book } from './book.ts';
import { ART_VERSION, readCorners, readTrack, type ArtClip, type ArtIndex, type Corners, type Track } from './format.ts';

/**
 * Models somebody has made by hand, if there are any: they lie in a folder git does not see (scripts/art/pack.ts). Whether it is there is known when
 * the page is built (vite.config.ts): where it is not, `ART_LIST` is empty, nothing is ever asked for, and every body is made as it always was.
 */
declare const __ART__: string | undefined;
export const ART_LIST: string = typeof __ART__ === 'string' ? __ART__ : '';

const off = (): boolean => typeof location !== 'undefined' && new URLSearchParams(location.search).get('models') === 'old';
let index: ArtIndex | null = null, asked: Promise<ArtIndex | null> | null = null, book: Book | null = null;
const files = new Map<string, Promise<ArrayBuffer>>(), here = new Map<string, ArrayBuffer>();
const address = (f: string): string => `${ART_LIST.slice(0, ART_LIST.lastIndexOf('/') + 1)}${f}`;

/** What there is, or null: none, not here yet, or it could not be read. */
export const art = (): ArtIndex | null => index;
/** Asks once. Never fails: without it everybody looks as before. */
export function loadArt(): Promise<ArtIndex | null> {
  if (ART_LIST === '' || off()) return Promise.resolve(null);
  return (asked ??= fetch(ART_LIST).then(async (r) => {
    const v = r.ok ? ((await r.json()) as ArtIndex) : null;
    return (index = v?.v === ART_VERSION ? v : null);
  }).catch(() => null));
}

/** A bundle, unpacked. Kept as long as the page: some hundred kilobytes each. */
export function bundle(file: string): Promise<ArrayBuffer> {
  let p = files.get(file);
  if (!p) files.set(file, (p = fetch(address(file)).then(async (r) => {
    if (!r.ok || !r.body) throw new Error(`${file}: ${r.status}`);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); here.set(file, b);
    return b;
  })));
  return p;
}
export const blob = async (file: string): Promise<Blob> => { const r = await fetch(address(file)); if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.blob(); };

/** Only of a bundle that is here. */
export function cornersOf(piece: string, level: number): Corners {
  const p = index!.pieces[piece]!, l = p.levels[Math.min(level, p.levels.length - 1)]!;
  return readCorners(here.get(p.file)!, l.at, l.verts, l.tris);
}
export const trackOf = (c: ArtClip): Track => readTrack(here.get(c.file)!, c.at, c);

/**
 * Points of a page. On most screens somebody is two hundred points high, five hundred at the closest: then half of what was painted is as sharp as
 * all of it, and four times as many shirts fit into the same memory. Potato looks at people who are fifty points high. `&page=1024` to compare.
 */
const wanted = typeof location === 'undefined' ? 0 : Number(new URLSearchParams(location.search).get('page')), fine = typeof screen !== 'undefined' && screen.height * (globalThis.devicePixelRatio || 1) >= 1400;
const PAGE = wanted >= 256 && wanted <= 1024 ? wanted : PLAIN ? 256 : fine ? 1024 : 512;
export const pages = (): Book => (book ??= createBook(PAGE, PLAIN ? 1 : 4));
/** Its pictures, into the book. */
export async function skinReady(id: string): Promise<void> {
  const s = index!.skins[id]!, b = pages(); if (b.has(id)) return;
  const [base, maps] = await Promise.all([blob(s.base), s.maps ? blob(s.maps) : null]);
  b.add(id, s.size, base, maps, s.glow);
}
