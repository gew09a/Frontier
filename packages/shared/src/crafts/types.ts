import type { RegionId } from '../continent/api.ts';
import type { ProfileId } from '../items/profiles.ts';
import type { PER_POINT } from '../items/budget.ts';

/** The words of making things. The rules stand in make.ts, the reasons in docs/CRAFTS.md. */

export type Family = 'metal' | 'timber' | 'hide' | 'fibre' | 'herb';
export type TradeId = 'smith' | 'leatherworker' | 'weaver' | 'woodwright' | 'apothecary';
/** A key of MATERIALS or PATTERNS. For good: they are saved. Text, because countries and peoples bring their own. */
export type MaterialId = string;
export type PatternId = string;

export interface MaterialDef {
  id: MaterialId;
  name: string;
  family: Family;
  /** Before the thing: "Bloom Sword". */
  word: string;
  /** What people say about it. */
  desc: string;
  /** Item level of what is made of it by somebody who has only just learned to; two more for the best hand (see `levelOf`). */
  ilvl: number;
  /** The hand it takes. */
  needs: number;
  /** Colours it brings along, the first that a style has. */
  palettes: readonly string[];
  /** Where a tenth of the points go of their own accord. */
  lean: keyof typeof PER_POINT;
  /** In a word: what that means. */
  good: string;
  /** Where it is found. Null: everywhere (hides). */
  region: RegionId | 'briarvale' | null;
}

export interface TradeDef {
  id: TradeId;
  name: string;
  /** What one is then. */
  one: string;
  /** Where one works. */
  place: string;
  /** Where the first one is that one comes to, if there is none where it is taught. */
  where?: string;
  /** Over the bar. */
  doing: string;
  /** In one line, for whoever is choosing. */
  blurb: string;
  ms: number;
}

/** What something takes: of the family, so many. The first is what it is made of. */
export type Bill = readonly (readonly [Family, number])[];
export interface PatternDef {
  id: PatternId;
  trade: TradeId;
  /** A key of ITEM_BASES. */
  base: string;
  bill: Bill;
  /** Only for whoever has found it: the good that teaches it, see recipes.ts. */
  recipe?: string;
  /** What the thing is called, where that is not the name of its base. */
  name?: string;
  /** Against the usual pattern, 1. */
  quality?: number;
}

/** Kept with a thing somebody has made, for good. */
export interface Made {
  /** The maker's name, as it was. */
  by: string;
  of: MaterialId;
  cut: ProfileId;
  /** Something rare in it, see finishes.ts. */
  finish?: string;
}

/** What somebody knows of making things. Replaced, never mutated; saved with the character. */
export interface CraftState {
  /** Points in each trade ever taken up. Nothing is forgotten when one takes up another. */
  readonly trades: Readonly<Partial<Record<TradeId, number>>>;
  /** What one practises now, two at most. */
  readonly now: readonly TradeId[];
  /** `pattern/material`, made at least once. */
  readonly made: readonly string[];
  /** Nodes one has emptied: when they have grown again, as a date in ms. */
  readonly taken: Readonly<Record<string, number>>;
}
