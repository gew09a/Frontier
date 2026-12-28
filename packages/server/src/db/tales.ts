import { DUNGEON_MARKS, GOODS, LESSONS, MAX_COINS, PLACE_IDS, STARTING_ABILITIES, TALES, goalCountOf, type PlaceId, type ClassId, type Goods, type Known } from '@frontier/shared';
import type { FindLog } from '../world/finds/log.ts';
import type { TaleLog } from '../world/vale/tales.ts';

/** How the quests of Briarvale are laid out in `character_tales`: one row per tale, under way or done. */
export interface TaleRow { tale_id: string; status: 'active' | 'done' | 'resting'; parts: number[] | null; /** Only for what is resting: when it is posted again. */ again_at?: Date | string | null }

const rowsOf = (log: TaleLog): TaleRow[] => [...log.done.map((id): TaleRow => ({ tale_id: id, status: 'done', parts: null })), ...log.active.map((t): TaleRow => ({ tale_id: t.id, status: 'active', parts: [...t.parts] })),
  // Done before and taken again: one row a tale, and what is under way counts.
  ...Object.entries(log.resting ?? {}).filter(([id]) => !log.active.some((t) => t.id === id)).map(([id, at]): TaleRow => ({ tale_id: id, status: 'resting', parts: null, again_at: new Date(at).toISOString() }))];

export interface TaleChanges { remove: 'others' | string[]; put: TaleRow[] }
/** `stored`: what the database holds, or null when that is not certain; then every row is written and all others go. */
export function diffTales(stored: TaleLog | null, now: TaleLog): TaleChanges {
  if (stored === now) return { remove: [], put: [] };
  const rows = rowsOf(now);
  if (stored === null) return { remove: 'others', put: rows };
  const before = new Map(rowsOf(stored).map((r) => [r.tale_id, r]));
  const put = rows.filter((r) => {
    const old = before.get(r.tale_id);
    before.delete(r.tale_id);
    return !old || old.status !== r.status || String(old.parts) !== String(r.parts) || old.again_at !== r.again_at;
  });
  return { remove: [...before.keys()], put };
}

/** A tale that no longer exists, or has other goals now, is left out; one under way starts over then. Nothing is lost but progress on it. */
export function taleLogFrom(rows: readonly TaleRow[]): TaleLog {
  const done: string[] = [], active: TaleLog['active'][number][] = [], resting: Record<string, number> = {};
  for (const r of rows) {
    // What somebody decided is a row of its own beside the quest, and goes when the quest no longer asks.
    const [id, mark] = r.tale_id.split('#') as [string, string?], def = Object.hasOwn(TALES, id) ? TALES[id] : undefined;
    if (!def || (mark !== undefined && (r.status !== 'done' || !def.goals.some((g) => g.mark === mark) && !DUNGEON_MARKS.has(r.tale_id)))) continue;
    if (r.status === 'done') { done.push(r.tale_id); continue; }
    if (r.status === 'resting') { const at = new Date(r.again_at ?? 0).getTime(); if (at > Date.now()) resting[r.tale_id] = at; continue; }
    const parts = r.parts ?? [], fits = parts.length === def.goals.length && parts.every((n) => Number.isInteger(n) && n >= 0);
    active.push({ id: r.tale_id, parts: def.goals.map((g, i) => (fits ? Math.min(goalCountOf(g), parts[i]!) : 0)) });
  }
  return { active, done, ...(Object.keys(resting).length ? { resting } : {}) };
}

/** The other columns are JSON or arrays: what is not known to the game is dropped when they are read, not played with. */
export const goodsFrom = (raw: unknown): Goods => Object.fromEntries(Object.entries((raw ?? {}) as Record<string, unknown>).filter((e): e is [string, number] => Object.hasOwn(GOODS, e[0]) && Number.isInteger(e[1]) && (e[1] as number) > 0));
export const coinsFrom = (raw: number): number => Math.max(0, Math.min(MAX_COINS, Math.round(raw) || 0));
export const seenFrom = (raw: readonly string[]): PlaceId[] => PLACE_IDS.filter((a) => raw.includes(a));
/** A stone that is no longer on the map is kept: maps change back, and a journey there is refused anyway. */
export const waysFrom = (raw: readonly string[] | null | undefined): string[] => [...new Set((raw ?? []).filter((w) => /^[a-z0-9_:-]{1,48}$/i.test(w)))];
/** Finds by id, and `id#n` for what has been chosen there. One that is no longer on the map is kept: the next time somebody lays them out it may be back. */
export const findsFrom = (raw: unknown): FindLog => Object.fromEntries(Object.entries((raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>).filter((e): e is [string, number] => /^find:[a-z0-9_:#]{1,64}$/.test(e[0]) && typeof e[1] === 'number' && Number.isInteger(e[1]) && e[1] >= 0));
/** Lessons the trainers no longer give, and what whoever paid for them knows instead. */
const TAUGHT_INSTEAD: Readonly<Record<string, string>> = { renewing_light: 'blink', group_mend: 'meteor', /* Mending is a talent now. */ arcane_mend: 'arcane_blast' };
export function skillsFrom(raw: unknown, classId: ClassId): Known | null {
  if (raw === null || raw === undefined) return null;
  const learned: Record<string, unknown> = { ...(raw as Record<string, unknown>) };
  for (const [old, now] of Object.entries(TAUGHT_INSTEAD)) learned[now] ??= learned[old];
  const known: Record<string, number> = Object.fromEntries(STARTING_ABILITIES[classId].map((a) => [a, 1]));
  for (const { abil, rank } of LESSONS[classId]) { const have = learned[abil]; if (typeof have === 'number' && have >= rank) known[abil] = Math.max(known[abil] ?? 0, rank); }
  return known;
}
