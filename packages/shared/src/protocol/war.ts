import type { HoldId, HoldOwner, HoldStrength } from '../war/types.ts';

/** The occupation on the wire. */
export interface WireHold {
  id: HoldId; owner: HoldOwner; strength: HoldStrength;
  /** How far the taking has come, in twentieths, 0 to 1. Left out: nobody is at it. */
  held?: number;
  /** Its captain is down, for now. */
  down?: boolean;
  /** Milliseconds since it changed hands. Left out: it never has. */
  ago?: number;
}
/** A war party on its way. Patrols and wagons are met, not reported. */
export interface WireMarch {
  id: string; from: HoldId; to: HoldId;
  /** Where they are, to ten metres or so. */
  x: number; z: number;
  /** How many are left of them, and seconds until they arrive at this pace. */
  men: number; eta: number;
}
export type WarServerMsg =
  /** All holds that are not as they were on the first day, when one comes to the continent; then those that changed. */
  | { t: 'war'; full: boolean; holds: WireHold[] }
  /** Always all of them. */
  | { t: 'marches'; list: WireMarch[] };

/** `/hold`: about the one with this name or id, or the one I stand at, or the nearest. `n`: strength. */
export type WarDevCommand = { k: 'hold'; do: 'list' | 'goto' | 'free' | 'lose' | 'march' | 'captain' | 'strength'; id?: string; n?: number };
