import { cos, sin } from '../../exact.ts';
import type { ScatterKind, StructureKind } from '../../frontier/layout.ts';
import type { Rng } from '../../rng.ts';
import type { Piece } from '../draft.ts';
import { TOOLS } from '../grounds.ts';

/** What the hearts of all countries are laid with, besides the tools of the ordinary grounds. */
const { j } = TOOLS;
export const ringOf = (kind: StructureKind, n: number, d: number, s: number, from = 0, r?: Rng, lost = 0): Piece[] => Array.from({ length: n }, (_, i): Piece => { const a = from + (i / n) * Math.PI * 2; return [kind, sin(a) * d, cos(a) * d, a, s]; }).filter(() => !r || r() >= lost);

export type Tree = readonly [ScatterKind, number, number, number];
/** Rows of trees with a pace or two of wandering, and a few of them gone. */
export const rows = (kind: ScatterKind, xs: readonly number[], zs: readonly number[], r: Rng, s = 1, lost = 0.1): Tree[] => xs.flatMap((x) => zs.map((z): Tree => [kind, x + j(r, 0.5), z + j(r, 0.5), s * (0.88 + r() * 0.24)])).filter(() => r() >= lost);


/** The same on either side. */
export const both = (of: (side: -1 | 1) => readonly Piece[]): Piece[] => [...of(-1), ...of(1)];
/** The way up to it, trodden from so far to so far before the middle. */
export const way = (from: number, to: number, r = 2.6): [number, number, number][] => Array.from({ length: Math.round((to - from) / 6) + 1 }, (_, i): [number, number, number] => [0, from + i * 6, r]);
