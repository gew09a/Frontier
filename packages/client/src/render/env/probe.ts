/**
 * For whoever wants to know which part of the scenery has changed the picture: called after each of them, within the same frame.
 * In the game nobody listens. See preview/pops-mode.ts.
 */
export const probe = { after: null as ((layer: Layer) => void) | null };
export type Layer = 'land' | 'things' | 'cards' | 'grass' | 'arrivals' | 'houses' | 'animals' | 'smoke' | 'light';
