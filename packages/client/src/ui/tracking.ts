import type { WireQuest } from '@frontier/shared';
import type { Ui } from './ui.ts';

/** Which quest the arrows follow. Shared by the compass, the tracker and the map. */
export interface Tracking {
  readonly quest: WireQuest | null;
  follow(id: string): void;
  giveUp(id: string): void;
  /** Quests I dropped myself. They leave the log like finished ones, but nobody should congratulate me. */
  readonly gaveUp: ReadonlySet<string>;
}

export function createTracking(ui: Ui): Tracking {
  const { state } = ui.g;
  let id: string | null = null;
  let known = new Set<string>();
  const gaveUp = new Set<string>();
  const settle = () => {
    const log = state.quests.log;
    // Whoever just took a quest wants to be shown the way.
    const fresh = log.find((q) => !known.has(q.def.id));
    if (fresh && known.size > 0) id = fresh.def.id;
    for (const q of log) if (!known.has(q.def.id)) gaveUp.delete(q.def.id);
    if (!log.some((q) => q.def.id === id)) id = (log.find((q) => q.status === 'ready') ?? log[0])?.def.id ?? null;
    known = new Set(log.map((q) => q.def.id));
  };
  settle();
  ui.on('local:quests', settle);
  return {
    get quest() { return state.quests.log.find((q) => q.def.id === id) ?? null; },
    follow(next) { id = next; },
    giveUp(which) { gaveUp.add(which); ui.g.intents.quest('abandon', which); },
    gaveUp,
  };
}
