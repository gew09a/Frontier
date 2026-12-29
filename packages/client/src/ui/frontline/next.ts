import { PEOPLE, TALES, isNext, type ClassId, type TaleDef } from '@frontier/shared';
import { FRONT_PLAN, depthOf } from '@frontier/shared/frontline';
import type { TaleLog } from '../logic/tales.ts';

/**
 * Whom the arrow leads to on the Far Shore when nobody has asked me for anything yet: whoever has the next page, and after the last of them the
 * nearest who has something for me. What is posted on a board, and small things by the way (`aside`), send nobody across the land.
 */
/** What there is to do within so many metres comes before what leads on. */
const LEADS_M = 300;
const OURS: readonly TaleDef[] = Object.values(TALES).filter((t) => t.front && !t.front.board && !t.front.aside);
export function nextOnTheShore(me: TaleLog, c: ClassId, x: number, z: number): TaleDef | null {
  const has = (id: string): boolean => me.done.has(id) || me.log.some((t) => t.id === id), busy = me.log.some((t) => { const f = TALES[t.id]?.front; return f && !f.board && !f.aside; });
  const told = OURS.filter((t) => !has(t.id) && (!t.classId || t.classId === c) && isNext(t, (a) => me.done.has(a), t.level, has));
  // Where somebody still has a word to say about it, he is the one to see first; but whoever has gone on by himself is not led all the way back to be sent there.
  const away = (t: TaleDef): number => Math.hypot(PEOPLE[t.giver].x - x, PEOPLE[t.giver].z - z), sentBy = (t: TaleDef): boolean => told.some((o) => o.front!.not?.includes(t.id) && away(o) < away(t));
  let best: TaleDef | null = null, least = Infinity;
  for (const t of told) {
    if (sentBy(t)) continue;
    if (t.page === undefined && busy) continue;
    // First what there is to do here; then the next place, and of two places the one nearer to the portal.
    const sent = t.goals.every((g) => g.t === 'talk'), ring = depthOf(FRONT_PLAN, t.front!.node), far = t.page === undefined ? 1e6 + away(t) + (t.front!.leads ? LEADS_M : sent ? ring * 1500 : 0) : t.page;
    if (far < least) { least = far; best = t; }
  }
  return best;
}
