import type { NodeId } from '../types.ts';
import type { AnswerKind } from './answer.ts';

/** What a page is told of "behind the lines". */
export interface WireRun { /** Of him who runs. */ id: number; /** Where he runs to, and what it is called. */ x: number; z: number; to: string }
/** Men of theirs who are out for us. Large ones are seen from afar, and everybody has them on the map; small ones only whoever is near. */
export interface WireHunt { id: number; kind: AnswerKind; men: number; x: number; z: number; /** The places they are missing from. */ from: readonly NodeId[]; /** They have given it up, or it is done. */ home?: true }
export type DeepServerMsg =
  /** The switch, who runs for help just now, and who is out for us. */ | { t: 'deep'; on: boolean; runs: readonly WireRun[]; hunts: readonly WireHunt[] }
  /** Behind their line, or crouched: how much of me is seen by whoever sees most, 0 to 100, and whether I go low. */ | { t: 'seen'; v: number; low: boolean }
  /** What I have gathered since I crossed their line, and would lose a part of. Null: I am not over there. */ | { t: 'trip'; goods: Readonly<Record<string, number>> | null };

/** The same as the page keeps it. */
export interface DeepView { readonly on: boolean; readonly runs: readonly WireRun[]; readonly hunts: readonly WireHunt[]; readonly seen: number; readonly low: boolean; readonly trip: Readonly<Record<string, number>> | null }
export const NO_DEEP: DeepView = { on: false, runs: [], hunts: [], seen: 0, low: false, trip: null };
/** What has come over the wire, put into what was there. */
export function tellDeep(was: DeepView, m: DeepServerMsg): DeepView {
  switch (m.t) {
    case 'deep': return m.on ? { ...was, on: true, runs: m.runs, hunts: m.hunts } : { ...NO_DEEP };
    case 'seen': return { ...was, seen: m.v, low: m.low };
    case 'trip': return { ...was, trip: m.goods };
  }
}
