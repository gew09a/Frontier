import type { QuestDef } from '@frontier/shared';
import type { QuestLogState } from '../world/types.ts';

/** How a quest log is laid out in `character_quests`: one row per quest, taken or waiting to be offered again. */
export interface QuestRow {
  quest_id: string;
  status: 'active' | 'ready' | 'cooldown';
  def: QuestDef | null;
  progress: number | null;
  cooldown_until: number | null;
}

export function questRows(log: QuestLogState): QuestRow[] {
  const taken = log.active.map((q): QuestRow => ({ quest_id: q.def.id, status: q.status, def: q.def, progress: q.progress, cooldown_until: null }));
  const ids = new Set(taken.map((r) => r.quest_id));
  // Taken again while an old wait was still listed: the quest in progress is what counts.
  const waiting = Object.entries(log.cooldowns).filter(([id]) => !ids.has(id));
  return [...taken, ...waiting.map(([id, until]): QuestRow => ({ quest_id: id, status: 'cooldown', def: null, progress: null, cooldown_until: until }))];
}

export function questLogFrom(rows: readonly QuestRow[]): QuestLogState {
  const active: QuestLogState['active'][number][] = [], cooldowns: Record<string, number> = {};
  for (const r of rows) {
    if (r.status === 'cooldown') cooldowns[r.quest_id] = r.cooldown_until!;
    else active.push({ def: r.def!, progress: r.progress!, status: r.status });
  }
  return { active, cooldowns };
}

export interface QuestChanges { remove: 'others' | string[]; put: QuestRow[] }

/** `stored`: what the database holds, or null when that is not certain; then every row is written and all others go. */
export function diffQuests(stored: QuestLogState | null, now: QuestLogState): QuestChanges {
  if (stored === now) return { remove: [], put: [] };
  const rows = questRows(now);
  if (stored === null) return { remove: 'others', put: rows };
  const before = new Map(questRows(stored).map((r) => [r.quest_id, r]));
  const put = rows.filter((r) => {
    const old = before.get(r.quest_id);
    before.delete(r.quest_id);
    return !old || old.status !== r.status || old.progress !== r.progress || old.cooldown_until !== r.cooldown_until || old.def !== r.def;
  });
  return { remove: [...before.keys()], put };
}
