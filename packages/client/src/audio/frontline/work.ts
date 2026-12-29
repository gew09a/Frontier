import { FRONT_PLAN, type NodeDef, type NodeId } from '@frontier/shared/frontline';
import type { FrontView } from '../../contracts.ts';
import { isOurs } from '../../ui/frontline/words.ts';
import type { SoundName } from '../bank.ts';

/**
 * What people are busy with, where at home it is a smith, a woodcutter, a child with a stick (doings.ts). Out here most hammers meet wood, or
 * stone, and one of theirs stands at a bell. They work in bouts: beside one every blow is heard, a few houses away a dozen of them and then
 * nothing for a while, or a camp is a clock that ticks. Null: as at home; `hush`: he does it, and one does not hear it. `gap`: no more than one
 * of them in so many seconds, however many there are.
 */
export type Beat = { name: SoundName; rate: number; gain: number; gap: number } | 'hush' | null;
const BELL_M = 7, FORGE_M = 11, /** Nearer than this one sees him, and wants to hear what one sees. */ BESIDE_M = 9, BOUT_S = 9, ROUND_S = 31;
export function workThere(f: FrontView | null, doing: string, x: number, z: number, clock: number, away: number): Beat {
  if (!f) return null;
  if (doing === 'play') return { name: 'children', rate: 1, gain: 0.9, gap: 13 };
  if (doing !== 'hammer' && doing !== 'chop' && doing !== 'drill') return null;
  let d: NodeDef | null = null, best = Infinity;
  for (const n of FRONT_PLAN.nodes) { const q = Math.hypot(n.x - x, n.z - z) - n.r; if (q < best) { best = q; d = n; } }
  const n = d && f.nodes.get(d.id as NodeId); if (!d || !n || best > 90) return null;
  const by = (kind: string, m: number): boolean => { const p = d.plots.find((q) => q.kind === kind); return p !== undefined && Math.hypot(p.x - x, p.z - z) < m; };
  // He has rung it with all his might (index.ts). Now he only sees to it that nobody falls asleep.
  if (doing === 'hammer' && n.phase === 'enemy' && by('board', BELL_M)) return { name: 'village_bell', rate: 1, gain: 0.4, gap: 11 };
  const turn = Math.abs(Math.round(x * 7.3) + Math.round(z * 3.1)) % ROUND_S;
  if (away > BESIDE_M && (clock + turn) % ROUND_S > BOUT_S) return 'hush';
  if (doing !== 'hammer') return null;
  if (by('workshop', FORGE_M) || (d.good === 'iron' && !isOurs(n))) return null;
  if (d.good === 'iron' || d.good === 'stone') return { name: 'pick', rate: 0.95, gain: 0.55, gap: 0.6 };
  return { name: 'mallet', rate: 1, gain: 0.9, gap: 0.35 };
}
