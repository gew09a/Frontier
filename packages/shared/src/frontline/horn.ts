import { hypot } from '../exact.ts';
import type { FrontPlan, NodeId, Phase, PlotKind } from './types.ts';

/**
 * The war horn. Whoever blows it is heard at the nearest place of ours, and some of its garrison come to him, march along and fight
 * where he fights. They are taken from there: as long as they are out that place has so many fewer, and whoever falls is gone.
 * What is asked here both sides ask, the page to say who would come, the server to send them.
 */
export const HORN = {
  /** Metres it carries. */ hears: 1100,
  /** Fewer than `least` do not go, more than `most` nobody can look after, and one more comes from where there are barracks; so many stay behind, and more at the portal. */ least: 2, most: 3, barracks: 1, stay: 1, home: 4,
  /** So long they march along, and so long until he may blow again, counted from the last time: for a while he is alone again. */ forMs: 10 * 60_000, againMs: 13 * 60_000,
  /** m/s: at his side, behind him, and when he has left them far behind. */ pace: 5.4, hurry: 7.6,
} as const;
/** What it takes to know of a node; what goes over the wire has it, and so has the war. */
export interface Hears { phase: Phase; keeping?: true; /** Soldiers there. */ gar: number; plots: Partial<Record<PlotKind, number>>; ring: number }
/** Who would come to somebody who blows it here: from the nearest place that can spare anybody. Null: nobody hears it who could. */
export function hornAnswers(plan: FrontPlan, of: (id: NodeId) => Hears | undefined, x: number, z: number): { node: NodeId; men: number } | null {
  let best: { node: NodeId; men: number } | null = null, far: number = HORN.hears;
  for (const n of plan.nodes) {
    const d = hypot(n.x - x, n.z - z); if (d >= far) continue;
    const s = of(n.id); if (!s || (s.phase !== 'front' && s.phase !== 'pacified')) continue;
    const men = Math.min(HORN.most + ((s.plots.barracks ?? 0) >= 1 ? HORN.barracks : 0), Math.floor(s.gar) - (s.ring === 0 ? HORN.home : HORN.stay));
    if (men >= HORN.least) { best = { node: n.id, men }; far = d; }
  }
  return best;
}
/** Those who march with somebody, as he is told of them. Null: nobody does. */
export type WireSquad = { from: NodeId; /** On their feet, lying on the ground, and how many set out. */ up: number; down: number; of: number; /** ms they still have. */ left: number; /** On their way home. */ home?: true } | null;
