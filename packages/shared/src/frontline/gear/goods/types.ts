import type { MaterialDef } from '../../../crafts/types.ts';

/** `lean`: what a thing made of it is a little better at. That is where one land differs from another: never in strength. */
export type GoodRow = readonly [id: string, name: string, word: string, country: string | null, lean: MaterialDef['lean'], palettes: readonly string[], good: string, desc: string];
export type LandFamily = 'metal' | 'timber' | 'fibre' | 'hide';
/** What one land gives, as a list: four families, and in each four steps from what lies about to what only the best of its people have. Hides lie nowhere: they walk. */
export interface LandGoods {
  readonly land: string;
  /** Whatever happens in one of these is this land's. */ readonly countries: readonly string[];
  /** Where the fourth step comes from, in words. */ readonly best: string;
  readonly rows: Readonly<Record<LandFamily, readonly [GoodRow, GoodRow, GoodRow, GoodRow]>>;
}
