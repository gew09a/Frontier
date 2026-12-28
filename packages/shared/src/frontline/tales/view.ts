import { FRONT_PLAN } from '../plan.ts';
import { linksOf } from '../paths.ts';
import { newWar } from '../state.ts';
import { wireNode, type WireConvoy, type WireNode } from '../wire.ts';
import { NODE_IDS, type NodeId } from '../types.ts';
import type { Stand } from './terms.ts';

/**
 * How the land stands, as quests and people see it. The server and the page both have it in the words of the wire (wire.ts), so both
 * come to the same answer about who is there and what he has to say. A process plays one land, so there is one of these; the rules
 * (told.ts) are handed it and never ask for it themselves.
 */
export interface FrontNow { readonly nodes: Readonly<Record<NodeId, WireNode>>; readonly convoys: readonly WireConvoy[] }

/** Until somebody has said something it is the first morning. */
const dawn = (): FrontNow => { const w = newWar(FRONT_PLAN, 0, 1); return { nodes: Object.fromEntries(NODE_IDS.map((id) => [id, wireNode(FRONT_PLAN, w, id)])) as Record<NodeId, WireNode>, convoys: [] }; };
let now: FrontNow | null = null;
export const frontNow = (): FrontNow => (now ??= dawn());
export function tellFront(nodes: Iterable<WireNode>, convoys: readonly WireConvoy[] = frontNow().convoys): void { now = { nodes: { ...frontNow().nodes, ...Object.fromEntries([...nodes].map((n) => [n.id, n])) }, convoys }; }

export function standOf(n: Pick<WireNode, 'phase' | 'keeping'>): Stand {
  switch (n.phase) { case 'enemy': return 'theirs'; case 'staging': return 'taken'; case 'contested': return n.keeping ? 'front' : 'taken'; case 'front': return 'front'; default: return 'peace'; }
}
export const isHeld = (v: FrontNow, id: NodeId): boolean => { const s = standOf(v.nodes[id]); return s === 'front' || s === 'peace'; };
/** One of ours is next door: there is a road by which somebody can have come here. */
export const isNear = (v: FrontNow, id: NodeId): boolean => linksOf(FRONT_PLAN, id).some((l) => isHeld(v, l.to));
