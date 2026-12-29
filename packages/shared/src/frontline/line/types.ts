import type { NodeId } from '../types.ts';

/** Two places whose ground touches, the one that comes first in the plan first: `shore.0|shore.1`. */
export type BorderId = `${NodeId}|${NodeId}`;
/** `<border>/<n>`: a hundred metres of it. */
export type StretchId = `${BorderId}/${number}`;
/** What has happened to one stretch. Only those that somebody has touched are written down; plain JSON, replaced and never written into. */
export interface StretchState {
  /** Who has fallen, by his number (works.ts). */ readonly fallen: readonly number[];
  /** Last time one of them fell. */ readonly hitAt: number;
  /** There is a way through until then; null: it is shut. */ readonly openUntil: number | null;
  /** Those before the gate are down: since then it is open, and those behind it are out. */ readonly out?: number;
  /** Somebody has burnt what stood there. */ readonly burnt?: true;
}
/** A border along which they stand against us: who of the two it is, and since when they dig. */
export interface FrontState { readonly held: NodeId; readonly at: number }
/** All of it, for the war (state.ts). */
export interface LineState {
  readonly fronts: Readonly<Record<BorderId, FrontState>>;
  readonly stretches: Readonly<Record<StretchId, StretchState>>;
  /** Lines nobody needs any more: whose they were, and until when they lie there. */ readonly ruins: Readonly<Record<BorderId, { readonly held: NodeId; readonly until: number }>>;
}
/** How a stretch stands there: whole, as far as they have dug; `sally`: the gate is open and they are out; `open`: one gets through; `burnt`: and it is black; `ruin`: nobody wants it any more. */
export type StretchLook = 'whole' | 'sally' | 'open' | 'burnt' | 'ruin';
/** On the wire: a line that stands somewhere. `held`: whose it is. Those stretches that are not whole, by number. */
export interface WireLine { id: BorderId; held: NodeId; /** 0 to 4: how far they have dug. */ step: number; ruin?: true; open?: readonly (readonly [n: number, look: 'sally' | 'open' | 'burnt'])[] }
