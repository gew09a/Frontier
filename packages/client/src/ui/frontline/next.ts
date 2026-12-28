import { PEOPLE, TALES, isNext, type ClassId, type TaleDef } from '@frontier/shared';
import { FRONT_PLAN } from '@frontier/shared/frontline';
import type { TaleLog } from '../logic/tales.ts';

/**
 * Whom the arrow leads to on the Far Shore when nobody has asked me for anything yet: whoever has the next page, and after the last of them the
 * nearest who has something for me. What is posted on a board, and small things by the way (`aside`), send nobody across the land.
 */
const OURS: readonly TaleDef[] = Object.values(TALES).filter((t) => t.front && !t.front.board && !t.front.aside);
export function nextOnTheShore(me: TaleLog, c: ClassId, x: number, z: number): TaleDef | null {
  const has = (id: string): boolean => me.done.has(id) || me.log.some((t) => t.id === id), busy = me.log.some((t) => { const f = TALES[t.id]?.front; return f && !f.board && !f.aside; });
  let best: TaleDef | null = null, least = Infinity;
  for (const t of OURS) {
    if (has(t.id) || (t.classId && t.classId !== c) || !isNext(t, (a) => me.done.has(a), t.level, has)) continue;
    if (t.page === undefined && busy) continue;
    // First what there is to do here; then the next place, and of two places the one nearer to the portal.
    const who = PEOPLE[t.giver], sent = t.goals.every((g) => g.t === 'talk'), ring = FRONT_PLAN.nodes.find((n) => n.id === t.front!.node)?.ring ?? 0, far = t.page === undefined ? 1e6 + Math.hypot(who.x - x, who.z - z) + (sent ? ring * 1500 : 0) : t.page;
    if (far < least) { least = far; best = t; }
  }
  return best;
}
