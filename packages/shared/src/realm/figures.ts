import { BOOKS } from './books.ts';
import type { Spot } from './ground.ts';
import { planOf } from './plan.ts';

/**
 * Pictures cut into the turf of a hillside, as strokes: metres to the east of where the author has put the place, and metres up
 * the picture. The same strokes are painted by the client (env/continent/ground.ts), and are where the grass is mown.
 */
type P = readonly [x: number, up: number];
export interface Figure { /** Which way the top of the picture lies from its foot: 1 south, -1 north. */ up: 1 | -1; /** Where its own middle lies, metres towards the top from the middle of the place. */ shift: number; half: readonly [number, number]; strokes: readonly (readonly P[])[] }
const oval = (x: number, y: number, rx: number, ry: number, n: number, from = 0, to = 1): P[] => Array.from({ length: n + 1 }, (_, i): P => { const a = (from + ((to - from) * i) / n) * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

/** Ninety paces from nose to tail. She stands on the slope towards the river, feet down, so the top of her is in the south. */
const EWE: Figure = {
  up: 1, shift: -16, half: [50, 32],
  strokes: [
    // Back and belly in one go, open at the neck.
    oval(-5, 0, 30, 14, 18, 0.045, 0.93),
    // Neck, poll, nose, jaw, and back into the chest.
    [[23.6, 5.4], [28, 13], [33.5, 15.5], [39, 12.4], [45, 6.4], [43.6, 3.2], [37, 3.6], [30, 1.4], [22.4, -5.6]],
    // The ear, and the eye one does not walk across.
    [[30.6, 14.6], [25.6, 18.6], [23.6, 17]], [[37, 9.6], [37.6, 9.8]],
    [[-26, -10], [-28.6, -18], [-28, -27]], [[-16, -13], [-17, -20], [-15.6, -28]], [[8, -13], [8.4, -20], [7, -28]], [[17, -9.6], [20.6, -17], [20, -27]],
    [[-34.4, 4], [-40, 3.6], [-45, -1]],
    // Three curls of fleece.
    oval(-19, 1, 4.6, 4.2, 6, 0.1, 0.8), oval(-5, 3, 5, 4.4, 6, 0.1, 0.8), oval(9, 0.5, 4.6, 4.2, 6, 0.1, 0.8),
  ],
};
const FIGURES = { ewe: EWE } as const;
export type FigureName = keyof typeof FIGURES;

/** Every stroke as world positions, for a figure whose place has its middle here. */
export function strokesAt(name: FigureName, at: Spot): Spot[][] { const f: Figure = FIGURES[name]; return f.strokes.map((s) => s.map(([x, y]) => ({ x: at.x + x, z: at.z + (f.shift + y) * f.up }))); }
/** The ground it needs. */
export function groundOfFigure(name: FigureName, at: Spot): { x: number; z: number; hx: number; hz: number } { const f: Figure = FIGURES[name]; return { x: at.x, z: at.z + f.shift * f.up, hx: f.half[0], hz: f.half[1] }; }

/** All there are on the land. */
export function figuresOnLand(): { box: ReturnType<typeof groundOfFigure>; strokes: Spot[][] }[] {
  return BOOKS.flatMap((b) => Object.entries(b.draft.areas).flatMap(([name, a]) => { const o = a.figure && planOf(b.id)?.places.get(`${b.id}:${name}`)?.outline; return o ? [{ box: groundOfFigure(a.figure!, o), strokes: strokesAt(a.figure!, o) }] : []; }));
}
