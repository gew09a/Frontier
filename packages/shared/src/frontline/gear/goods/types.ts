import type { MaterialDef } from '../../../crafts/types.ts';
import type { EnemyDraft } from '../../../realm/draft.ts';

/** `lean`: what a thing made of it is a little better at. That is where one land differs from another: never in strength. */
export type GoodRow = readonly [id: string, name: string, word: string, country: string | null, lean: MaterialDef['lean'], palettes: readonly string[], good: string, desc: string];
export type LandFamily = 'metal' | 'timber' | 'fibre' | 'hide';
/** What runs about in a country, with a hide on it. `herd`: so many at once. `mild`: it minds its own business until somebody else does not. */
export interface BeastRow { readonly id: string; readonly in: readonly string[]; readonly herd: readonly [number, number]; readonly mild?: true; readonly draft: Omit<EnemyDraft, 'level' | 'carries'> }
/** One of a kind: somewhere in its country, today here and tomorrow there. It alone wears the fourth step of hides. */
export interface OldOne { readonly id: string; readonly in: string; /** The rare thing only it has on it (gear/marks/stuff.ts). */ readonly has?: string; readonly draft: Omit<EnemyDraft, 'level' | 'carries'> }
/** What one land gives, as a list: four families, and in each four steps from what lies about to what only the best of its people have. Hides lie nowhere: they walk. */
export interface LandGoods {
  readonly land: string;
  /** Whatever happens in one of these is this land's. */ readonly countries: readonly string[];
  /** Where the fourth step comes from, in words. */ readonly best: string;
  readonly beasts: readonly BeastRow[]; readonly old: readonly OldOne[];
  /** What lies about in a country besides what is at home there: by country, ids out of `rows`, never the fourth step. */ readonly also?: Readonly<Record<string, readonly string[]>>;
  readonly rows: Readonly<Record<LandFamily, readonly [GoodRow, GoodRow, GoodRow, GoodRow]>>;
}
