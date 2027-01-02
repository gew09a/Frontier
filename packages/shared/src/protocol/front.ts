import type { NodeId, Phase } from '../frontline/types.ts';

export type { FrontServerMsg } from '../frontline/wire.ts';
export type { TroubleServerMsg } from '../frontline/incidents/wire.ts';
export type { HallServerMsg } from '../frontline/halls/wire.ts';
export type { DeepServerMsg } from '../frontline/deep/wire.ts';
export type { AwayServerMsg } from '../frontline/away.ts';
export type { CouncilServerMsg } from '../frontline/master/types.ts';
/** `horn`: blown, or with men at one's side they go home (frontline/horn.ts). The others at the yard master, the stores or the barracks of a place of ours: so many pieces of a material, or a piece of gear out of the bag for the soldiers. */
export type FrontClientMsg =
  | { t: 'front'; do: 'horn' }
  /** Down on one's knees, or up again (frontline/deep/sneak.ts). */
  | { t: 'front'; do: 'crouch'; on: boolean }
  | { t: 'front'; do: 'give'; npc: number; id: string; n: number }
  | { t: 'front'; do: 'spare'; npc: number; uid: string };
/** `/node`: about the one with this number or name, or the one I stand at. `/war`: the whole of it; `n`: how much, how fast, how many. */
export type FrontDevCommand =
  | { k: 'node'; do: 'list' | 'goto' | 'phase' | 'camps' | 'captain' | 'wake' | 'pitch' | 'street' | 'siege' | 'quarter'; id?: string; to?: Phase; /** `wake`: how awake, 0 to 3; `street`: so many stages of a town are ours; `siege`: our camp before it, from marked out (0) to standing with its rams (3); `quarter`: so many of its quarters have fallen. */ n?: number }
  /** A picket: the nearest one, or the one with this id. */
  | { k: 'picket'; do: 'goto' | 'them' | 'ours' | 'none' | 'attack'; id?: string }
  /** The front that moves: what the nearest outpost is; `goto` the nearest of theirs with somebody in it, or number `n` after that; whose it is, without the fight; `attack`: they come for it, `n` of them; `grow`: one stage more; `wagon`: beside the nearest on the road. */
  | { k: 'post'; do: 'list' | 'goto' | 'them' | 'ours' | 'none' | 'attack' | 'grow' | 'wagon' | 'camp' | 'patrol' | 'ring' | 'push'; n?: number }
  /** Trouble behind the lines: `id` a kind or the number of one, `n` its stage. */
  | { k: 'trouble'; do: 'list' | 'open' | 'goto' | 'grow' | 'end' | 'soon' | 'breach'; id?: string; n?: number }
  /** The game master, for whoever has no desk at hand: he proposes; `yes` and `no` to the one that waits longest, or the one with this number. */
  | { k: 'master'; do: 'list' | 'propose' | 'yes' | 'no'; n?: number }
  /** The halls: `id` one of them, or the nearest. `in`: straight inside. `clear`: as if somebody had cleared it, `n` times by others. */
  | { k: 'hall'; do: 'list' | 'goto' | 'in' | 'clear' | 'warm' | 'break' | 'mend'; id?: string; n?: number }
  /** The line of the Vhar: `goto` before the gate nearest to me, or number `n` of those there are; `open`, `burn`, `shut` the one I stand at; `ours`: before the nearest thing of our own along the border, or number `n`; `meet`: beside the nearest people who work somewhere, or the `n`th lot there is about me. */
  | { k: 'line'; do: 'list' | 'goto' | 'open' | 'burn' | 'shut' | 'ours' | 'meet'; n?: number }
  /** Behind the lines: the switch; `goto` a spot behind their line with some of theirs about, or number `n`; `run`: the nearest of them runs for help now; `alarm`: as if one had got through, with `n` of us seen; `hide`: what hides me here, and who sees how far; `trip`: what I would lose now; `die`: I fall here. */
  | { k: 'deep'; do: 'on' | 'off' | 'list' | 'goto' | 'run' | 'alarm' | 'hide' | 'trip' | 'die'; n?: number }
  | { k: 'war'; do: 'alert' | 'fast' | 'reset' | 'raid' | 'wreck' | 'attack' | 'goods' | 'before' | 'away'; id?: string; n?: number };
export type { NodeId };
