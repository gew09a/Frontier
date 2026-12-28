import type { NodeId, Phase } from '../frontline/types.ts';

export type { FrontServerMsg } from '../frontline/wire.ts';
/** `/node`: about the one with this number or name, or the one I stand at. `/war`: the whole of it; `n`: how much, how fast, how many. */
export type FrontDevCommand =
  | { k: 'node'; do: 'list' | 'goto' | 'phase' | 'camps' | 'captain'; id?: string; to?: Phase }
  | { k: 'war'; do: 'alert' | 'fast' | 'reset' | 'raid' | 'attack' | 'goods'; id?: string; n?: number };
export type { NodeId };
