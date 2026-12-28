import { sq } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { COMMON } from './lore/common.ts';
import { LORE } from './lore/index.ts';
import { SPOTS } from './spots.ts';
import { isHere } from '../which.ts';
import type { FindDef, FindId, FindKindId, FindSet, FindText, Yield } from './types.ts';

/** Every find there is: the table of spots, and what the country has to say about each. The same on both sides, known from the start. */

export const findId = (region: RegionId, kind: FindKindId, n: number): FindId => `find:${region}:${kind}_${n}`;
export const FIND_REGIONS = Object.keys(LORE) as RegionId[];

/** What a find leads to that has another end. */
const LEADS: Readonly<Partial<Record<FindKindId, FindKindId>>> = { chart: 'cache', cache: 'chart', rope: 'rope' };
const GATHERED: Readonly<Partial<Record<FindKindId, 'herb' | 'ore' | 'fishing' | 'fruit'>>> = { herb: 'herb', ore: 'ore', fishing: 'fishing', fruit: 'fruit' };
function make(region: RegionId): FindDef[] {
  const book = LORE[region]!, sets: Partial<Record<FindKindId, FindSet>> = Object.fromEntries(book.sets.map((s) => [s.kind, s]));
  return (isHere(region) ? SPOTS[region] ?? [] : []).map(([kind, n, x, z, yaw, level, link]): FindDef => {
    const id = findId(region, kind, n), set = sets[kind], texts = book.texts[kind] ?? COMMON[kind], at = { id, kind, region, n, x, z, yaw, level };
    if (set) { const part = (n - 1) % set.parts.length; return { ...at, name: `${set.name}, ${part + 1} of ${set.parts.length}`, text: { name: set.name, text: set.parts[part]! }, set: { id: set.id, part } }; }
    const what = GATHERED[kind];
    if (what) { const list = book.yields[what], y: Yield = list[(n - 1) % list.length]!; return { ...at, name: y.name, text: { name: y.name }, yields: y }; }
    const text: FindText = texts?.[(n - 1) % texts.length] ?? { name: kind };
    return { ...at, name: text.name, text, ...(kind === 'bees' ? { yields: book.yields.bees } : {}), ...(link ? { link: findId(region, LEADS[kind] ?? 'chart', link) } : {}) };
  });
}
const all: readonly FindDef[] = FIND_REGIONS.flatMap(make);
export const FINDS: Readonly<Record<FindId, FindDef>> = Object.fromEntries(all.map((f) => [f.id, f]));
export const FIND_LIST: readonly FindDef[] = all;
const known: Readonly<Record<string, readonly FindDef[]>> = Object.fromEntries(FIND_REGIONS.map((r) => [r, all.filter((f) => f.region === r)]));
/** All finds of a country, in the order of the table. */
export const findsOf = (region: RegionId): readonly FindDef[] => known[region] ?? [];
export const FIND_SETS: Readonly<Record<string, FindSet & { region: RegionId; members: readonly FindDef[] }>> = Object.fromEntries(FIND_REGIONS.flatMap((region) => LORE[region]!.sets.map((s) => [s.id, { ...s, region, members: findsOf(region).filter((f) => f.set?.id === s.id).sort((a, b) => a.set!.part - b.set!.part) }])));
export const setOf = (f: FindDef): (typeof FIND_SETS)[string] | null => (f.set ? FIND_SETS[f.set.id] ?? null : null);
/** The shrine's gift, or whatever else the country gives in turn. */
export const boonOf = (f: FindDef): string => { const l = LORE[f.region]!.boons; return l[(f.n - 1) % l.length]!; };
/** Luck that belongs to this find and to nothing else. */
export const luckOf = (f: FindDef, salt = ''): (() => number) => mulberry32(hashString(`${f.id} ${salt}`));

// ── Where: by cells, for whoever builds the land bit by bit ─────────────────────
const CELL = 64, keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096, cells = new Map<number, FindDef[]>(), none: readonly FindDef[] = [];
for (const f of all) { const k = keyOf(Math.floor(f.x / CELL), Math.floor(f.z / CELL)), l = cells.get(k); if (l) l.push(f); else cells.set(k, [f]); }
export const findsIn = (cx: number, cz: number): readonly FindDef[] => cells.get(keyOf(cx, cz)) ?? none;
/** All within so many metres. */
export function findsNear(x: number, z: number, r: number): FindDef[] {
  const out: FindDef[] = [];
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let k = Math.floor((z - r) / CELL); k <= Math.floor((z + r) / CELL); k++) for (const f of findsIn(i, k)) if (sq(f.x - x) + sq(f.z - z) <= r * r) out.push(f);
  return out;
}
/** Every find has the ground round it to itself, fourteen metres each way: whoever sees something lying there shall not take it for part of somebody's farm. */
export const FIND_ROOM_M = 14;
export const besideFind = (x: number, z: number): boolean => findsNear(x, z, FIND_ROOM_M * 1.5).some((f) => f.kind !== 'heart' && Math.abs(f.x - x) < FIND_ROOM_M + 0.6 && Math.abs(f.z - z) < FIND_ROOM_M + 0.6);
