import type { ActionBar, BarEntry } from '../talents/bar.ts';
import type { Talents, TreeId } from '../talents/types.ts';

/** Messages of talents, spellbook and action bar. Joined into the unions in ../protocol.ts. */

export type TalentClientMsg =
  /** The whole set as it should be from now on. Only ever adds to what is there; not in a fight. */
  | { t: 'talents'; talents: Talents }
  /** Forget all of it, for coin. Only while a trainer is open (see ServerMsg 'trainer'). */
  | { t: 'respec' }
  /** The whole action bar as it lies now. */
  | { t: 'bar'; bar: BarEntry[] };

export type TalentDevCommand =
  /** For nothing, anywhere. */
  | { k: 'respec' }
  /** Forget everything, then put so many points into this tree the way fillTree does. Default: all there are. */
  | { k: 'talentTree'; tree: TreeId; points?: number };

/** What the player's own state carries besides. */
export interface TalentSelf {
  talents: Talents;
  bar: ActionBar;
  /** The second world: how long somebody has fought with each kind of weapon (frontline/gear/mastery.ts). */
  mastery?: Readonly<Record<string, number>>;
  /** And what he has done, counted (frontline/gear/did.ts): lessons and points for talents come of it. */
  did?: Readonly<Record<string, number>>;
  /** The second world: what is marked on what he wears, and on how many pieces (frontline/gear/marks). */
  marks?: Readonly<Record<string, number>>;
  /** Entity id of the companion, while there is one. */
  pet: number | null;
}

export type TalentEvent =
  /** Something was left on the ground (see FIELDS). `r` with its owner's talents in it. */
  | { e: 'field'; id: number; src: number; field: string; x: number; z: number; r: number; start: number; end: number }
  /** Gone before its time: a trap that has caught somebody. */
  | { e: 'fieldStop'; id: number; sprung: boolean }
  /** One of the player's talents did something. For them only; what it did comes in its own events. */
  | { e: 'proc'; talent: string };
