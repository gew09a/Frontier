import type { WireOwnCamp } from '../wild/camp.ts';
import type { WireGreat } from '../wild/great.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { stageNow } from './kinds.ts';
import { partsLeft } from './rules.ts';
import type { Trouble, TroubleKind, Troubles } from './types.ts';

/** Trouble on the wire: always all of it. Where it is says the plan. */
export interface WireTrouble { id: number; kind: TroubleKind; place: string; node: NodeId; stage: number; /** Of what holds it: so many still, of so many. */ left: number; of: number; keeper?: 'out' | 'dead' }
export type TroubleServerMsg = { t: 'trouble'; list: WireTrouble[] } | /** The great ones that are about (wild/great.ts). */ { t: 'great'; list: readonly WireGreat[] } | /** One's own camp; null: there is none. */ { t: 'own_camp'; camp: WireOwnCamp | null };
export const wireTroubles = (q: Troubles): WireTrouble[] => q.list.map((t) => ({ id: t.id, kind: t.kind, place: t.place, node: t.node, stage: t.stage, left: partsLeft(t), of: t.parts.length, ...(t.keeper === 'none' ? {} : { keeper: t.keeper }) }));
/** On the board over it, for whoever stands there. */
export function troubleBoard(t: WireTrouble): { name: string; line: string; bar: number } {
  const s = stageNow(t), done = t.of - t.left, all = t.of + (s.keeper ? 1 : 0);
  return { name: s.name, line: t.keeper === 'out' && t.left === 0 ? 'Whoever has come out has to go down' : `${s.todo}${t.of > 1 ? `: ${t.left} of ${t.of} left` : ''}${s.friends ? '. Better not alone' : ''}`, bar: (done + (t.keeper === 'dead' ? 1 : 0)) / all };
}
export const troubleSpot = (plan: FrontPlan, t: Pick<Trouble, 'place'>): { x: number; z: number; r: number } => plan.wilds.find((w) => w.id === t.place) ?? { x: 0, z: 0, r: 0 };
