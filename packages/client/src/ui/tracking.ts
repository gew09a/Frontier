import { nodeAt, type WireQuest } from '@frontier/shared';
import { goalOf, type Goal } from './logic/quests.ts';
import type { ClientEntity } from '../contracts.ts';
import { preyDistance } from './logic/prey.ts';
import type { Ui } from './ui.ts';

/** This close there is no need for an arrow. */
const PREY_M = 12;

/** Which quest the arrows follow. Shared by the compass, the tracker and the map. */
export interface Tracking {
  readonly quest: WireQuest | null;
  /** Where the arrow for this quest points: like goalOf, but once in the right country at the nearest enemy that counts (for beginners: the nearest one without friends). */
  aim(q: WireQuest): Goal;
  follow(id: string): void;
  giveUp(id: string): void;
  /** Quests I dropped myself. They leave the log like finished ones, but nobody should congratulate me. */
  readonly gaveUp: ReadonlySet<string>;
}

export function createTracking(ui: Ui): Tracking {
  const { state } = ui.g;
  let id: string | null = null;
  /** Who the arrow points at, per quest. It stays on them until they are down, or it would swing about in every camp. */
  const prey = new Map<string, number>();
  const near: Goal = { x: 0, z: 0, r: PREY_M };
  const aim = (q: WireQuest): Goal => {
    const goal = goalOf(q), me = state.me, o = q.def.objective;
    if (o.t !== 'kill' || q.status !== 'active' || !me || Math.hypot(goal.x - me.x, goal.z - me.z) > goal.r) return goal;
    const counts = (e: ClientEntity | undefined): e is ClientEntity => !!e && e.hostile && e.state !== 'dead' && (o.enemy === null || e.def === o.enemy) && nodeAt(e.x, e.z) === q.def.node;
    let best = state.entities.get(prey.get(q.def.id) ?? -1);
    if (!counts(best)) {
      best = undefined;
      let bd = Infinity;
      for (const e of state.entities.values()) { if (!counts(e)) continue; const d = preyDistance(e, me, state.entities.values()); if (d < bd) { bd = d; best = e; } }
    }
    if (!best) { prey.delete(q.def.id); return goal; }
    prey.set(q.def.id, best.id);
    near.x = best.x; near.z = best.z;
    return near;
  };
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
    aim,
    follow(next) { id = next; },
    giveUp(which) { gaveUp.add(which); ui.g.intents.quest('abandon', which); },
    gaveUp,
  };
}
