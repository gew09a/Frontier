import { FRONT_PLAN, type NodeDef, type NodeId } from '@frontier/shared/frontline';
import type { FrontView } from '../../contracts.ts';
import { isOurs } from '../../ui/frontline/words.ts';
import type { SoundName } from '../bank.ts';

/**
 * Somebody swings a hammer, and at home that is a smith (doings.ts). Out here most of them have wood before them, or stone, and one of theirs
 * stands at a bell. Null: as at home. `gap`: no more than one of them in so many seconds, however many there are.
 */
const BELL_M = 7, FORGE_M = 11;
export function workThere(f: FrontView | null, doing: string, x: number, z: number): { name: SoundName; rate: number; gain: number; gap: number } | null {
  if (!f || doing !== 'hammer') return null;
  let d: NodeDef | null = null, best = Infinity;
  for (const n of FRONT_PLAN.nodes) { const q = Math.hypot(n.x - x, n.z - z) - n.r; if (q < best) { best = q; d = n; } }
  const n = d && f.nodes.get(d.id as NodeId); if (!d || !n || best > 90) return null;
  const by = (kind: string, m: number): boolean => { const p = d.plots.find((q) => q.kind === kind); return p !== undefined && Math.hypot(p.x - x, p.z - z) < m; };
  // He has rung it with all his might (index.ts). Now he only sees to it that nobody falls asleep.
  if (n.phase === 'enemy' && by('board', BELL_M)) return { name: 'village_bell', rate: 1, gain: 0.4, gap: 11 };
  if (by('workshop', FORGE_M) || (d.good === 'iron' && !isOurs(n))) return null;
  if (d.good === 'iron' || d.good === 'stone') return { name: 'pick', rate: 0.95, gain: 0.55, gap: 0.6 };
  return { name: 'mallet', rate: 1, gain: 0.9, gap: 0.35 };
}
