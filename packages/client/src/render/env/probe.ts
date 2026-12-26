/**
 * For whoever wants to know which part of the scenery has changed the picture: called after each of them, within the same frame.
 * In the game nobody listens. See preview/pops-mode.ts.
 */
export const probe = {
  after: null as ((layer: Layer) => void) | null,
  /** Something comes while one already ought to have seen it: what, how many metres off, and from how many on it is seen. See scripts/late.ts. */
  late: null as ((what: string, metres: number, seen: number) => void) | null,
};
export type Layer = 'land' | 'things' | 'cards' | 'grass' | 'arrivals' | 'houses' | 'animals' | 'smoke' | 'light';
