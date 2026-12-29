import type { Nature } from '@frontier/shared/frontline';

/** What a hill is made of, and what light there is in it. Left out: the chalk of the Underfold, tallow and rushes. */
export interface Rock {
  /** Walls and roof: what it is, darker veins, paler ones. */ readonly stone: readonly [string, string, string];
  /** The floor where one walks, and what is damp overhead. */ readonly trodden: string; readonly damp: string;
  /** What washes in at the mouth. */ readonly soil: string;
  /** What a flame in there gives, and what there is without one. */ readonly wax: readonly [number, number, number]; readonly dusk: readonly [number, number, number];
  /** Into what the far end is lost. */ readonly haze: string;
  /** The day before its mouth: how bright, and how far in it comes. */ readonly sun: readonly [bright: number, reach: number];
}
const CHALK: Rock = { stone: ['#c9c3b2', '#b3ac9b', '#dcd7c9'], trodden: '#8d8573', damp: '#6f6a5e', soil: '#5b4f3a', wax: [1.0, 0.70, 0.40], dusk: [0.082, 0.087, 0.097], haze: '#131518', sun: [1.35, 13] };
const of = (o: Partial<Rock>): Rock => ({ ...CHALK, ...o });
/** By the sort of country over it (shared/src/frontline/wild/natures.ts): one knows by the walls where one is. */
export const ROCKS: Readonly<Record<Nature, Rock>> = {
  strand: of({ stone: ['#8f9a92', '#6f7f7c', '#b4b9a6'], trodden: '#6d6a58', damp: '#3f5450', soil: '#5a5642', wax: [0.98, 0.76, 0.46], dusk: [0.066, 0.094, 0.104], haze: '#0f1a1c', sun: [1.05, 12] }),
  salt: of({ stone: ['#ddd8d2', '#c2b4b0', '#f0ece4'], trodden: '#b1a79a', damp: '#a58f8c', soil: '#8a7f68', wax: [1.0, 0.78, 0.54], dusk: [0.10, 0.10, 0.108], haze: '#1a1a1e', sun: [0.7, 11] }),
  grass: of({ stone: ['#b98a58', '#9a6d42', '#d0a874'], trodden: '#8a6238', damp: '#6b4a2e', soil: '#6a4c2a', dusk: [0.094, 0.080, 0.066], haze: '#1a130d' }),
  fen: of({ stone: ['#6f6a4e', '#54543c', '#8a8562'], trodden: '#4a4430', damp: '#37402c', soil: '#3d3a26', wax: [0.92, 0.80, 0.42], dusk: [0.070, 0.092, 0.066], haze: '#10160f' }),
  fire: of({ stone: ['#5c4a48', '#40343a', '#7a5a4e'], trodden: '#4a3a34', damp: '#2f2628', soil: '#4a3026', wax: [1.18, 0.60, 0.28], dusk: [0.128, 0.070, 0.056], haze: '#1c0d09' }),
  wood: of({ stone: ['#8a7a5a', '#6a6044', '#a39a72'], trodden: '#5e4e34', damp: '#4a5434', soil: '#40361f', wax: [1.0, 0.76, 0.40], dusk: [0.074, 0.090, 0.066], haze: '#11160e' }),
  falls: of({ stone: ['#7f8f98', '#62757f', '#a5b2b4'], trodden: '#5f6a6a', damp: '#3c5560', soil: '#4c5240', wax: [0.94, 0.78, 0.54], dusk: [0.064, 0.094, 0.120], haze: '#0d181f' }),
  steps: of({ stone: ['#a8a070', '#85825a', '#c4bc8c'], trodden: '#7a6e46', damp: '#5c6440', soil: '#564a2a', wax: [1.0, 0.78, 0.38], dusk: [0.088, 0.094, 0.068], haze: '#15170e' }),
  high: of({ stone: ['#a9b4c4', '#8494aa', '#d2dbe4'], trodden: '#8a93a0', damp: '#6a7f9c', soil: '#8d959c', wax: [0.94, 0.80, 0.60], dusk: [0.080, 0.100, 0.138], haze: '#101824', sun: [0.75, 11] }),
  drums: of({ stone: ['#a5614a', '#824638', '#c07c5c'], trodden: '#7c4a34', damp: '#5a2f2a', soil: '#6a3f28', wax: [1.08, 0.66, 0.36], dusk: [0.110, 0.074, 0.066], haze: '#1c0f0c' }),
  seat: of({ stone: ['#8d8880', '#6c6a68', '#aaa596'], trodden: '#6a645a', damp: '#4c4a50', soil: '#4e4636', wax: [1.0, 0.74, 0.46], dusk: [0.084, 0.080, 0.100], haze: '#141219' }),
  field: of({ stone: ['#a5906a', '#86734f', '#bfae88'], trodden: '#7a6644', damp: '#5c5238', soil: '#54452a' }),
};
export { CHALK };
