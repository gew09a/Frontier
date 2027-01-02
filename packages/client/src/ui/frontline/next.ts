import { PEOPLE, TALES, isNext, type ClassId, type TaleDef } from '@frontier/shared';
import { FRONT_PLAN, depthOf, isForUs } from '@frontier/shared/frontline';
import type { TaleLog } from '../logic/tales.ts';

/**
 * Whom the arrow leads to on the Far Shore when nobody has asked me for anything yet: whoever has the next page, and after the last of them the
 * nearest who has something for me that I can do with as many as are with me (tales/size.ts). What is posted on a board, and small things by the way (`aside`), send nobody across the land.
 */
/** What there is to do within so many metres comes before what leads on. */
const LEADS_M = 300;
const BOARDS: readonly TaleDef[] = Object.values(TALES).filter((t) => t.front?.board);
const OURS: readonly TaleDef[] = Object.values(TALES).filter((t) => t.front && !t.front.board && !t.front.aside);
export function nextOnTheShore(me: TaleLog, c: ClassId, x: number, z: number, /** So many are with me, myself included. */ us = 1): TaleDef | null {
  const has = (id: string): boolean => me.done.has(id) || me.log.some((t) => t.id === id), busy = me.log.some((t) => { const d = TALES[t.id], f = d?.front; return f && !f.board && !f.aside && (t.status === 'ready' || isForUs(d.group, us)); });
  const told = OURS.filter((t) => !has(t.id) && (!t.classId || t.classId === c) && isForUs(t.group, us) && isNext(t, (a) => me.done.has(a), t.level, has));
  // Where somebody still has a word to say about it, he is the one to see first; but whoever has gone on by himself is not led all the way back to be sent there.
  const away = (t: TaleDef): number => Math.hypot(PEOPLE[t.giver].x - x, PEOPLE[t.giver].z - z), // He names one place at a time (chain.ts): whoever has a word to say about another place comes first as well.
    sends = new Set(told.filter((t) => t.front!.not).map((t) => t.giver)), sentBy = (t: TaleDef): boolean => OURS.some((o) => !has(o.id) && o.front!.not?.includes(t.id) && sends.has(o.giver) && away(o) < away(t));
  let best: TaleDef | null = null, least = Infinity;
  for (const t of told) {
    if (sentBy(t)) continue;
    if (t.page === undefined && busy) continue;
    // First what there is to do here; then the next place, and of two places the one nearer to the portal.
    const sent = t.goals.every((g) => g.t === 'talk'), ring = depthOf(FRONT_PLAN, t.front!.node), far = t.page === undefined ? 1e6 + away(t) + (t.front!.leads ? LEADS_M : sent ? ring * 1500 : 0) : t.page;
    if (far < least) { least = far; best = t; }
  }
  return best ?? (busy ? null : nearestBoard(me, x, z, us));
}
/** Nobody has anything for me any more: then to the nearest board on which something hangs that I could do. */
function nearestBoard(me: TaleLog, x: number, z: number, us: number): TaleDef | null {
  const has = (id: string): boolean => me.done.has(id) || me.log.some((t) => t.id === id), far = (t: TaleDef): number => Math.hypot(PEOPLE[t.giver].x - x, PEOPLE[t.giver].z - z);
  if (me.log.some((t) => TALES[t.id]?.front?.board)) return null;
  return BOARDS.filter((t) => !has(t.id) && !(me.resting?.[t.id]) && isForUs(t.group, us) && isNext(t, (a) => me.done.has(a), t.level, has)).reduce<TaleDef | null>((a, b) => (a === null || far(b) < far(a) ? b : a), null);
}
