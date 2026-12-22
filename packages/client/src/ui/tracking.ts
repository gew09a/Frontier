import { nodeAt, TALES, type TaleDef, type WireQuest, type WireTale } from '@frontier/shared';
import type { ClientEntity } from '../contracts.ts';
import { preyDistance } from './logic/prey.ts';
import { goalOf, type Goal } from './logic/quests.ts';
import { nearestGoal, wantedBy } from './logic/tales.ts';
import type { Ui } from './ui.ts';

/** This close there is no need for an arrow. */
const PREY_M = 12, THING_M = 4;
/** Further off than this, somebody nearer may take over, but not more often than this. */
const SURE_M = 24, LOOK_MS = 700;
/** No arrow points at something that is not there: with no goal at all, one would lead to the middle of the world. */
const NOWHERE: Goal = { x: 0, z: 0, r: Infinity };

/** Something I have promised to do: a quest of the frontier, or a tale of Briarvale. */
export type Task = {
  readonly id: string; readonly name: string; readonly ready: boolean;
  /** Enemies and things that count. Empty when it is not about any. */
  readonly foes: ReadonlySet<string>; readonly things: ReadonlySet<string>;
} & ({ readonly kind: 'quest'; readonly q: WireQuest } | { readonly kind: 'tale'; readonly t: WireTale; readonly d: TaleDef });

/** Which task the arrows follow. Shared by the compass, the tracker, the plates and the maps. */
export interface Tracking {
  /** What can be done in the country I am in. A new array after every change. */
  readonly tasks: readonly Task[];
  /** Those that wait in the other one. No arrow leads there; they are only not forgotten. */
  readonly elsewhere: readonly Task[];
  readonly followed: Task | null;
  /** The same, while it is a quest of the frontier. */
  readonly quest: WireQuest | null;
  /** Where the arrow for this task points: to its goal, but once there at the nearest enemy or thing that counts (for beginners: the nearest one without friends). */
  aim(task: Task): Goal;
  /** This enemy counts for something I am doing. */
  wants(e: ClientEntity): boolean;
  follow(id: string): void;
  giveUp(id: string): void;
  /** Tasks I dropped myself. They leave the log like finished ones, but nobody should congratulate me. */
  readonly gaveUp: ReadonlySet<string>;
}

const NONE: ReadonlySet<string> = new Set();
const questTask = (q: WireQuest): Task => ({ kind: 'quest', q, id: q.def.id, name: q.def.name, ready: q.status === 'ready', foes: NONE, things: NONE });
const taleTask = (t: WireTale): Task[] => { const d = TALES[t.id]; return d ? [{ kind: 'tale', t, d, id: t.id, name: d.name, ready: t.status === 'ready', ...wantedBy(t, d) }] : []; };

export function createTracking(ui: Ui): Tracking {
  const { state } = ui.g;
  let id: string | null = null;
  let quests = state.quests, tales = state.tales, zone = state.zone;
  let tasks: readonly Task[] = [], elsewhere: readonly Task[] = [], followed: Task | null = null, begun = false;
  let known = new Set<string>();
  const gaveUp = new Set<string>();

  const settle = () => {
    quests = state.quests; tales = state.tales; zone = state.zone;
    const q = quests.log.map(questTask), t = tales.log.flatMap(taleTask), vale = zone === 'briarvale';
    tasks = vale ? t : zone === 'frontier' ? q : [];
    elsewhere = vale ? q : zone === 'frontier' ? t : [];
    // Whoever just took a task wants to be shown the way.
    const fresh = tasks.filter((x) => !known.has(x.id)).at(-1);
    if (fresh && begun) id = fresh.id;
    for (const x of tasks) if (!known.has(x.id)) gaveUp.delete(x.id);
    if (!tasks.some((x) => x.id === id)) id = (tasks.find((x) => x.ready) ?? tasks[0])?.id ?? null;
    followed = tasks.find((x) => x.id === id) ?? null;
    known = new Set([...q, ...t].map((x) => x.id));
    begun = true;
  };
  /** The log can have changed without its event having come round to me yet. */
  const fresh = () => { if (quests !== state.quests || tales !== state.tales || zone !== state.zone) settle(); };
  settle();
  ui.on('local:quests', settle);
  ui.on('local:tales', settle);
  ui.on('local:zone', () => { prey.clear(); settle(); });

  /** Who the arrow points at, per task. Up close it stays on them until they are down, or it would swing about in every camp. */
  const prey = new Map<string, { id: number; at: number }>();
  const near: Goal = { x: 0, z: 0, r: PREY_M };

  const questWants = (q: WireQuest, e: ClientEntity): boolean => { const o = q.def.objective; return o.t === 'kill' && q.status === 'active' && (o.enemy === null || e.def === o.enemy) && nodeAt(e.x, e.z) === q.def.node; };
  const counts = (task: Task, e: ClientEntity | undefined): e is ClientEntity => {
    if (!e) return false;
    if (e.kind === 'object') return task.things.has(e.def) && e.meta.use === 'work';
    if (!e.hostile || e.state === 'dead') return false;
    return task.kind === 'quest' ? questWants(task.q, e) : task.foes.has(e.def);
  };
  const aim = (task: Task): Goal => {
    const me = state.me, goal = task.kind === 'quest' ? goalOf(task.q) : nearestGoal(task.t.goals, me?.x ?? 0, me?.z ?? 0) ?? NOWHERE;
    if (task.ready || !me) return goal;
    // In the frontier only the raiders of one place count. What a tale is after counts wherever I meet it.
    if (task.kind === 'quest' && (task.q.def.objective.t !== 'kill' || Math.hypot(goal.x - me.x, goal.z - me.z) > goal.r)) return goal;
    const was = prey.get(task.id), now = performance.now();
    let best = was && state.entities.get(was.id);
    if (!was || !counts(task, best) || (now - was.at > LOOK_MS && Math.hypot(best.x - me.x, best.z - me.z) > SURE_M)) {
      best = undefined;
      let bd = Infinity;
      for (const e of state.entities.values()) { if (!counts(task, e)) continue; const d = e.hostile ? preyDistance(e, me, state.entities.values()) : Math.hypot(e.x - me.x, e.z - me.z); if (d < bd) { bd = d; best = e; } }
      if (best) prey.set(task.id, { id: best.id, at: now });
    }
    if (!best) { prey.delete(task.id); return goal; }
    near.x = best.x; near.z = best.z; near.r = best.hostile ? PREY_M : THING_M;
    return near;
  };

  return {
    get tasks() { fresh(); return tasks; },
    get elsewhere() { fresh(); return elsewhere; },
    get followed() { fresh(); return followed; },
    get quest() { fresh(); return followed?.kind === 'quest' ? followed.q : null; },
    aim,
    wants(e) { for (let i = 0; i < tasks.length; i++) if (counts(tasks[i]!, e)) return true; return false; },
    follow(next) { id = next; followed = tasks.find((x) => x.id === id) ?? followed; },
    giveUp(which) { gaveUp.add(which); ui.g.intents.quest('abandon', which); },
    gaveUp,
  };
}
