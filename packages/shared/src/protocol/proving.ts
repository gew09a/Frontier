import type { ClassId } from '../data/types.ts';
import type { FoeChoice } from '../proving/foes.ts';
import type { Side } from '../proving/grounds.ts';
import type { BotSkill, Kit, LineUp } from '../proving/kits.ts';
import type { Phase, RoundEnd, Why, Winner } from '../proving/match.ts';
import type { Report } from '../proving/meter.ts';
import type { ModeId } from '../proving/modes.ts';
import type { RoomLine } from '../proving/rooms.ts';

/** Messages of the Proving Ground. Only a server that runs it (world/proving/) listens to them or sends them. Whoever has been in a room longest decides what is played there and against which bots; everybody decides about himself. */
export type ProvingClientMsg =
  /** What I fight as. In the middle of a round it counts from the next one. */
  | { t: 'proving'; do: 'kit'; kit: Kit }
  /** Null: I watch. */
  | { t: 'proving'; do: 'side'; side: Side | null }
  | { t: 'proving'; do: 'mode'; mode: ModeId }
  | { t: 'proving'; do: 'bots'; fill: boolean; skill: BotSkill; lineUp: LineUp }
  /** Which boss, or which enemies, the field is for. In the middle of a fight it counts from the next one. */
  | { t: 'proving'; do: 'foes'; foes: FoeChoice }
  /** From the beginning, whatever is going on. */
  | { t: 'proving'; do: 'start' }
  /** Everybody walks about in peace. */
  | { t: 'proving'; do: 'stop' }
  /** Into another room, or into a new one of this name. */
  | { t: 'proving'; do: 'room'; room: string }
  /** The server was renewed, and with it everything was forgotten: what had been chosen in this room, from the page of whoever is back first. `go`: they were in the middle of it. */
  | { t: 'proving'; do: 'anew'; mode: ModeId; fill: boolean; skill: BotSkill; lineUp: LineUp; foes: FoeChoice; go: boolean };

export interface ProvingPerson { readonly id: number; readonly name: string; readonly bot: boolean; /** Null: he watches. */ readonly side: Side | null; readonly kit: Kit; /** He takes part in what is going on now. */ readonly in: boolean }
/** Everything there is to know about how things stand, whole, whenever any of it changes. */
export interface ProvingState {
  readonly room: string;
  /** Who decides what is played: whoever has been here longest. */
  readonly host: number | null;
  readonly mode: ModeId; readonly phase: Phase;
  /** Server time at which this phase began, and ends by itself. Null: it does not. */
  readonly since: number; readonly until: number | null;
  readonly round: number; readonly won: readonly [number, number]; readonly rounds: readonly RoundEnd[];
  readonly result: { readonly winner: Winner; readonly why: Why } | null;
  /** The gates are shut. Both sides of the line walk by it. */
  readonly shut: boolean;
  readonly people: readonly ProvingPerson[];
  readonly fill: boolean; readonly skill: BotSkill; readonly lineUp: LineUp;
  readonly foes: FoeChoice;
  /** On the field, while there is a fight: which of how many waves. */
  readonly wave: { readonly n: number; readonly of: number } | null;
}
/** Who somebody was in a round that is over: he may have left since, or changed. */
export interface ProvingName { readonly id: number; readonly name: string; readonly side: Side; readonly classId: ClassId }
/** Somebody who was no player: what he did stands in the report of whoever he did it to. */
export interface ProvingFoe { readonly id: number; readonly name: string }
export type ProvingServerMsg =
  | { t: 'proving'; s: ProvingState }
  | { t: 'provingRooms'; rooms: RoomLine[] }
  /** What everybody did in a round, when it is over. */
  | { t: 'provingReport'; round: number; end: RoundEnd; people: ProvingName[]; foes: ProvingFoe[]; reports: Report[] };
