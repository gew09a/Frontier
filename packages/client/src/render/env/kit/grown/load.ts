import type * as THREE from 'three';
import type { CoverId } from '../biomes/types.ts';
import { paint, type Painted } from '../../../models/paint.ts';
import { reads } from '../modelled/packed.ts';
import { bake } from './bake.ts';
import { readLand, type LandIndex, type LandModel, type LandSheet } from './format.ts';
import { ART_AT, grown } from './on.ts';
import { GROWN_COVER, rowOf, type GrownRow } from './table.ts';
import { castThing, type ArtFire, type ArtThing } from './thing.ts';
import type { Prop } from '../prop.ts';

/**
 * Fetches what the delivery has for the land, one model when somebody first wants it, and the pictures it wears. The helper who casts our shapes does it
 * (continent/foundry.worker.ts); without one it is done on the page. Nothing here is remembered as missing for good but what the list does not have.
 */
const address = (f: string): string => `${ART_AT.slice(0, ART_AT.lastIndexOf('/') + 1)}${f}`;
let list: Promise<LandIndex | null> | null = null;
export const landIndex = (): Promise<LandIndex | null> => (list ??= ART_AT === '' ? Promise.resolve(null) : fetch(ART_AT).then(async (r) => (r.ok ? ((await r.json()) as { land?: LandIndex }).land ?? null : null)).catch(() => { list = null; return null; }));

const packs = new Map<string, Promise<ArrayBuffer>>(), sheets = new Map<number, Promise<LandSheet & { p: Painted }>>();
const get = async (f: string): Promise<Response> => { const r = await fetch(address(f)); if (!r.ok || !r.body) throw new Error(`${f}: ${r.status}`); return r; };
const once = <K, V>(m: Map<K, Promise<V>>, k: K, make: () => Promise<V>): Promise<V> => { let p = m.get(k); if (!p) m.set(k, (p = make().catch((e: unknown) => { m.delete(k); throw e; }))); return p; };
const pack = (f: string): Promise<ArrayBuffer> => once(packs, f, async () => new Response((await get(f)).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

/** Points of a page: as it was painted, half of it where the card cannot read it packed or little is wanted, a quarter for both. */
export const pageOf = (small: boolean, packed: boolean): number => (small ? 512 : 1024) / (packed ? 1 : 2);
/** Copies down to four points: bark tiles, and a wood on the horizon is read from the smallest. */
export const sizesOf = (page: number): number => Math.log2(page) - 1;
const sheet = (l: LandIndex, i: number, small: boolean): Promise<LandSheet & { p: Painted }> => once(sheets, i, async () => {
  const s = l.sheets[i]!, packed = reads(), wide = pageOf(small, packed), [base, maps] = await Promise.all([get(s.base).then((r) => r.blob()), s.maps ? get(s.maps).then((r) => r.blob()) : null]);
  return { ...s, p: await paint({ id: i, base, maps, glow: false, wide, colours: sizesOf(wide), others: sizesOf(wide / 2), packed, cut: s.cut }) };
});

/** A page that has been painted, for the card: which one of how many. Handed over once and then forgotten here. */
export interface LandPage { at: number; of: number; wide: number; packed: boolean; p: Painted }
const given = new Set<number>();
/** Of a model, before its shapes are cast: whatever of its pictures nobody has been given yet. */
async function pagesOf(l: LandIndex, m: LandModel, small: boolean): Promise<LandPage[]> {
  const out: LandPage[] = [];
  for (const i of m.sheets) if (i >= 0 && !given.has(i)) { const s = await sheet(l, i, small); if (given.has(i)) continue; given.add(i); sheets.delete(i); const packed = reads(); out.push({ at: i, of: l.sheets.length, wide: pageOf(small, packed), packed, p: s.p }); }
  return out;
}
export interface Grown { pages: LandPage[]; shape(): THREE.BufferGeometry }
/** `d`: 0 near, 2 between, 1 far, as our foundry counts. Null: there is no such model, let ours stand there. */
export async function fetchGrown(kind: string, look: number, d: 0 | 1 | 2, small = grown.small): Promise<Grown | null> {
  const row = rowOf(kind), l = row && (await landIndex()), m = l?.models[row!.looks[look % row!.looks.length]!.model]; if (!row || !l || !m) return null;
  const b = await pack(m.file), pages = await pagesOf(l, m, small), last = m.levels.length - 1, level = m.levels[d === 0 ? 0 : d === 2 ? Math.min(1, last) : last]!;
  return { pages, shape: () => bake(kind, m, readLand(b, level), { row, look, d }) };
}
/** A tuft for the ground's own cover, plain grey: the ground says its colour. */
export async function fetchCover(id: CoverId, d: 0 | 1 | 2, small = grown.small): Promise<Grown | null> {
  const w = GROWN_COVER[id], l = w && (await landIndex()), m = l?.models[w!.model]; if (!w || !l || !m) return null;
  const b = await pack(m.file), row: GrownRow = { looks: [{ model: w.model, is: 1 }], size: [0, 9], fit: 'even', foot: 0.8, wind: w.wind };
  return { pages: await pagesOf(l, m, small), shape: () => bake(id, m, readLand(b, m.levels[Math.min(d, m.levels.length - 1)]!), { row, look: 0, size: w.size, bare: w.light }) };
}
/** Something people have put up (thing.ts), of as many models as it takes. Null: one of them is not there, and half a thing is none. */
export async function fetchThing(t: ArtThing, d: 0 | 1 | 2, flames: (f: ArtFire, d: 0 | 1, seed: number) => Prop[number], small = grown.small): Promise<Grown | null> {
  const l = await landIndex(), ms = t.parts.map((p) => l?.models[p.model]); if (!l || !ms.every((m) => m !== undefined && m.sheets[0] >= 0)) return null;
  const all = await Promise.all((ms as LandModel[]).map(async (m) => ({ m, b: await pack(m.file) }))), pages: LandPage[] = []; for (const { m } of all) pages.push(...await pagesOf(l, m, small));
  return { pages, shape: () => castThing(t, d === 1 ? 1 : 0, all.map(({ m, b }) => { const last = m.levels.length - 1; return { m, c: readLand(b, m.levels[d === 0 ? 0 : d === 2 ? Math.min(1, last) : last]!) }; }), flames) };
}
