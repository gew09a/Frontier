import type { GroundId } from './grounds.ts';

/** What one can choose. The pit sets two sides against each other, the field sets one side against whatever has been put there. */
export type ModeId = 'pit_1' | 'pit_3' | 'pit_5' | 'boss_3' | 'boss_5' | 'boss_10' | 'boss_25' | 'alone';
export interface Mode {
  readonly id: ModeId;
  readonly name: string;
  readonly ground: GroundId;
  /** What stands on the other side. */
  readonly against: 'people' | 'boss' | 'foes';
  /** So many to a side. Empty places are for bots. */
  readonly people: number;
  /** How long one round may last; after that nobody has won it. */
  readonly longestMs: number;
  /** At most so many rounds: whoever can no longer be caught has won. */
  readonly rounds: number;
}

const MINUTE = 60_000;
const pit = (people: number, minutes: number): Mode => ({ id: `pit_${people}` as ModeId, name: `${people} against ${people}`, ground: 'pit', against: 'people', people, longestMs: minutes * MINUTE, rounds: 3 });
const boss = (people: number, minutes: number): Mode => ({ id: `boss_${people}` as ModeId, name: `A boss for ${people}`, ground: 'field', against: 'boss', people, longestMs: minutes * MINUTE, rounds: 1 });

export const MODES: readonly Mode[] = [
  pit(1, 4), pit(3, 6), pit(5, 8),
  boss(3, 8), boss(5, 8), boss(10, 10), boss(25, 12),
  { id: 'alone', name: 'Alone', ground: 'field', against: 'foes', people: 1, longestMs: 10 * MINUTE, rounds: 1 },
];
export const MODE_IDS: readonly ModeId[] = MODES.map((m) => m.id);
export const modeOf = (id: ModeId): Mode => MODES.find((m) => m.id === id)!;
