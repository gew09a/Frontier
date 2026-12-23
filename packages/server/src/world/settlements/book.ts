import type { TownBook, WireTown } from '@frontier/shared';
import { DAY_MS, canClaim, handsOf, incomeOf, liveliness, neighboursOf, progressOf, sayOf, stageCap, stageDef, upkeepOf } from '@frontier/shared/settlements';
import type { PlayerEntity } from '../../sim/entities.ts';
import { inReach } from '../questGiver.ts';
import { clockOf, folkOf, idOf } from './towns.ts';
import type { Town, Towns } from './types.ts';
import { boardAt, tellWork, wireTask } from './work.ts';

/** What clients are told: a line about every settlement for everybody, and the whole book for whoever reads it. */

export function wireTown(w: Towns, t: Town): WireTown {
  const { s } = t, { have, need } = progressOf(s.xp, s.stage), { cap, by } = stageCap(neighboursOf(w.seats.get(s.id)!, w.seats.values()));
  // In whole steps, or it would be news with every wolf that falls.
  const step = Math.max(1, Math.round(need / 200));
  return {
    id: s.id, origin: s.origin, x: s.x, z: s.z, yaw: s.yaw, region: s.region, name: s.name, stage: s.stage, peak: s.peak, built: s.built, policy: s.policy, ...(s.keeps?.length ? { keeps: s.keeps } : {}), works: s.works.map(({ kind, lot }) => ({ kind, lot })),
    have: Math.floor(have / step) * step, need, steward: s.steward?.name ?? null, founder: s.founder?.name ?? null, capBy: by !== null && cap <= s.stage ? by : null, cap, life: Math.round(liveliness(s) * 10) / 10,
  };
}
/** Everybody on the continent hears what has changed. `to`: only this one, and everything. */
export function tellTowns(w: Towns, to: PlayerEntity | null = null): void {
  const real = [...w.all.values()].filter((t) => t.s.stage > 0 || t.told !== '');
  if (to) {
    to.outbox.push({ t: 'towns', full: true, towns: real.filter((t) => t.s.stage > 0).map((t) => wireTown(w, t)) });
    tellWork(w, to);
    return;
  }
  const news: WireTown[] = [], gone: string[] = [];
  for (const t of real) {
    if (t.s.stage === 0) { gone.push(t.s.id); t.told = ''; continue; }
    const wire = wireTown(w, t), text = JSON.stringify(wire);
    if (text === t.told) continue;
    t.told = text;
    news.push(wire);
  }
  gone.push(...w.gone);
  if (news.length === 0 && gone.length === 0) return;
  for (const p of w.zone.players.values()) p.outbox.push({ t: 'towns', full: false, towns: news, ...(gone.length ? { gone } : {}) });
}

export function openBook(w: Towns, p: PlayerEntity, t: Town, board: number | null, page: 'town' | 'work'): void {
  w.readers.set(p.id, { town: t.s.id, board, told: '' });
  sendBook(w, p, page);
}
export const closeBook = (w: Towns, p: PlayerEntity): void => { w.readers.delete(p.id); };

function sendBook(w: Towns, p: PlayerEntity, page?: 'town' | 'work'): void {
  const r = w.readers.get(p.id), t = r && w.all.get(r.town);
  if (!r || !t || t.s.stage === 0) { if (r) { w.readers.delete(p.id); p.outbox.push({ t: 'townbook', book: null }); } return; }
  // The notices can only be read where they hang.
  if (r.board !== null) { const e = w.zone.npcs.get(r.board); if (!e || !inReach(p, e)) r.board = null; }
  const book = bookOf(w, p, t, r.board !== null), text = JSON.stringify({ ...book, news: book.news.map((n) => n.text), works: book.works.map((q) => q.kind), study: book.study?.track, board: book.board?.map((q) => ({ ...q, wait: 0 })) });
  if (page === undefined && text === r.told) return;
  r.told = text;
  p.outbox.push({ t: 'townbook', book, ...(page ? { page } : {}) });
}
/** Once a second: whoever has a book open sees what changes in it. */
export function runReaders(w: Towns): void {
  for (const id of [...w.readers.keys()]) { const p = w.zone.players.get(id); if (p) sendBook(w, p); else w.readers.delete(id); }
}

export function bookOf(w: Towns, p: PlayerEntity, t: Town, atBoard: boolean): TownBook {
  const { s } = t, id = idOf(p), now = clockOf(w), day = Math.floor(now / DAY_MS), f = folkOf(w, p), deed = t.deeds.get(id);
  let runs: string | null = null, citizens = 0;
  for (const o of w.all.values()) if (o.s.steward?.id === id) runs = o.s.name;
  for (const q of w.folk.values()) if (q.home === s.id) citizens++;
  const c = canClaim(s, { id, standing: deed?.total ?? 0, coins: p.inv.coins, runs }, now);
  return {
    id: s.id, treasury: Math.floor(s.treasury), tax: s.tax, income: incomeOf(s), upkeep: upkeepOf(s), owed: Math.round(s.owed * 10) / 10, built: s.built, works: s.works, study: s.study, helpers: s.helpers.map((h) => h.name),
    news: s.news.map((n) => ({ ago: Math.max(0, now - n.at), text: n.text })), hands: handsOf(t.deeds.values(), day), citizens, residents: stageDef(s.stage).residents,
    standing: Math.floor(deed?.total ?? 0), say: sayOf(s, id), home: f.home === s.id, claim: { ok: c.ok, cost: c.cost, text: c.text },
    best: [...t.deeds.values()].sort((a, b) => b.total - a.total).slice(0, 8).map((d) => ({ name: d.name, points: Math.floor(d.total) })), absent: s.steward ? Math.max(0, Math.floor((now - s.steward.seenAt) / DAY_MS)) : 0,
    // What one has brought from elsewhere hangs there as well.
    board: atBoard ? [...f.tasks.filter((a) => a.task.town !== s.id && a.task.to === s.id).map((a) => ({ ...wireTask(w, p, f, a.task), state: 'ready' as const })), ...boardAt(w, t).map((q) => wireTask(w, p, f, q)), ...f.tasks.filter((a) => a.task.town === s.id && !boardAt(w, t).some((q) => q.id === a.task.id)).map((a) => wireTask(w, p, f, a.task))] : null,
  };
}
