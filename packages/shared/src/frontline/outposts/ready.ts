import type { War } from '../state.ts';
import { nodeOf, placeSize } from '../theatre.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { MEN } from './tuning.ts';

/** So many of theirs lie ready round a place, to go to the front from there, or wherever else one of them is sent. Shut in they go hungry with the others. */
export const fieldAt = (plan: FrontPlan, w: Pick<War, 'front' | 'nodes'>, id: NodeId): number => (w.front && w.nodes[id].phase === 'enemy' ? Math.min(w.front.field?.[id] ?? Infinity, roomAt(plan, id) * (w.front.towns?.[id]?.cut === undefined ? 1 : w.front.food?.[id] ?? 1)) : 0);
/** So many of them there are at most: the deeper in the land, the more. */
export const roomAt = (plan: FrontPlan, id: NodeId): number => { const d = nodeOf(plan, id); return placeSize(d).stands * MEN.field * MEN.fieldDeep[Math.min(d.ring, MEN.fieldDeep.length - 1)]!; };
/** Whether a place of theirs can send so many away. With the front (outposts/) only those go who lie ready round it: nobody empties its streets for an ambush or a neighbour. Without it, as `else_` says. */
export const maySend = (plan: FrontPlan, w: War, id: NodeId, men: number, else_: boolean): boolean => (w.front ? fieldAt(plan, w, id) >= men : else_);
/** They leave. Writes to `w`. */
export function sendFrom(plan: FrontPlan, w: War, id: NodeId, men: number): void { if (w.front && w.nodes[id].phase === 'enemy') (w.front.field ??= {})[id] = Math.max(0, fieldAt(plan, w, id) - men); else w.budget[id] = Math.max(0, (w.budget[id] ?? 0) - men); }
