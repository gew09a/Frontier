import type { NodeId } from '../types.ts';
import type { AnswerKind } from './answer.ts';

/** What a page is told of "behind the lines". */
export interface WireRun { /** Of him who runs. */ id: number; /** Where he runs to, and what it is called. */ x: number; z: number; to: string }
/** Men of theirs who are out for us. Large ones are seen from afar, and everybody has them on the map; small ones only whoever is near. */
export interface WireHunt { id: number; kind: AnswerKind; men: number; x: number; z: number; /** The places they are missing from. */ from: readonly NodeId[]; /** They have given it up, or it is done. */ home?: true }
export type DeepServerMsg = /** The switch, who runs for help just now, and who is out for us. */ { t: 'deep'; on: boolean; runs: readonly WireRun[]; hunts: readonly WireHunt[] };

/** The same as the page keeps it. */
export interface DeepView { readonly on: boolean; readonly runs: readonly WireRun[]; readonly hunts: readonly WireHunt[] }
export const NO_DEEP: DeepView = { on: false, runs: [], hunts: [] };
