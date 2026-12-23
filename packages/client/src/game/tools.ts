import { TALES, TOOL, goalOpen, type TaleGoal } from '@frontier/shared';
import type { TaleView } from '../contracts.ts';
import type { GameEntity } from './State.ts';

/** What quests have given me to use on enemies: salt for a body, a name to read to somebody who is nearly done walking. */
type UseOn = Extract<TaleGoal, { t: 'useOn' }>;
export interface OpenTool { readonly tale: string; readonly goal: UseOn }

let of: TaleView | null = null, open: readonly OpenTool[] = [];
/** Asked for every enemy near by, many times a second: worked out once per log. */
export function openTools(tales: TaleView): readonly OpenTool[] {
  if (of === tales) return open;
  of = tales;
  return open = tales.log.flatMap((w): OpenTool[] => { const d = TALES[w.id]; return d ? d.goals.flatMap((g, i): OpenTool[] => (g.t === 'useOn' && goalOpen(d, w.parts, i) ? [{ tale: w.id, goal: g }] : [])) : []; });
}
/** Bodies I have used something on. The server knows better; this only keeps the prompt from asking twice. */
const seenTo = new Set<number>();
export function usedToolOn(id: number): void { if (seenTo.size > 200) seenTo.clear(); seenTo.add(id); }

/** The tool that would do something to this enemy right now, from where I stand. */
export function toolFor(e: GameEntity, reach: number, tales: TaleView): OpenTool | null {
  if (e.kind !== 'enemy') return null;
  const all = openTools(tales);
  for (let i = 0; i < all.length; i++) {
    const { goal } = all[i]!;
    if (!(goal.enemies as readonly string[]).includes(e.def)) continue;
    if (goal.when === 'dead' ? e.state === 'dead' && reach <= TOOL.reachDead && !seenTo.has(e.id) : e.state === 'combat' && e.hp > 0 && e.hp <= e.maxHp * TOOL.weak && reach <= TOOL.reachWeak) return all[i]!;
  }
  return null;
}
