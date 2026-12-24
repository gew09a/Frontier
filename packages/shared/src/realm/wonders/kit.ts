import type { StructureKind } from '../../frontier/layout.ts';
import type { Rng } from '../../rng.ts';

/** [kind, right of the middle, before it, turn, size, which look]. Metres and radians, as the hearts are laid. */
export type Piece = readonly [kind: StructureKind, right: number, before: number, turn?: number, s?: number, look?: number];
export interface Wonder {
  /** What the plan has put there becomes something else, at the same spot: [kind, size or as it was, how far from the middle that holds]. */
  as?: Readonly<Partial<Record<StructureKind, readonly [StructureKind, number?, number?]>>>;
  /** What the plan has put there goes: circles round [right, before, metres], and of which kinds. */
  gone?: readonly (readonly [right: number, before: number, r: number, kinds: readonly StructureKind[]])[];
  pieces(r: Rng): readonly Piece[];
  /** What is underfoot: [right, before, metres, grade]. 0 mud, a third trodden earth, from two thirds on cobbles, 1 flagstones. */
  floor?: readonly (readonly [right: number, before: number, r: number, grade: number])[];
}
export const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI, both = (f: (s: -1 | 1) => readonly Piece[]): Piece[] => [...f(-1), ...f(1)];
