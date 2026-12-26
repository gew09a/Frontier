import { NODES, type InteractMeta, type NodeId, type QuestDef, type QuestOffer, type WireQuest } from '@frontier/shared';

const THINGS: Readonly<Record<string, string>> = { siege_engine: 'siege engines', war_standard: 'war standards' };

/** What to do next, in a few words. Follows the crate: fetch it, then bring it. */
export function objective(q: WireQuest, carrying: string | null, nodes?: ReadonlyMap<NodeId, { owner: string }> | null): string {
  const o = q.def.objective, at = NODES[q.def.node].name;
  // When the town that asked has fallen, every other elder pays in its stead.
  if (q.status === 'ready') return nodes?.get(q.def.giver)?.owner === 'ai' ? 'Report to any elder' : `Return to ${NODES[q.def.giver].name}`;
  switch (o.t) {
    case 'kill': return `Defeat raiders near ${at}`;
    case 'deliver': return carrying === q.def.id ? `Bring the crate to the storehouse in ${NODES[o.to].name}` : `Take a crate in ${NODES[o.from].name}`;
    case 'interact': return `Destroy ${THINGS[o.object] ?? 'the targets'} near ${at}`;
  }
}

/** The same, as a promise before accepting. */
export function task(def: QuestDef): string {
  const o = def.objective, at = NODES[def.node].name;
  switch (o.t) {
    case 'kill': return `Defeat ${o.count} raiders near ${at}`;
    case 'deliver': return `Carry ${o.count === 1 ? 'a crate' : `${o.count} crates`} from ${NODES[o.from].name} to ${NODES[o.to].name}`;
    case 'interact': return `Destroy ${o.count} ${THINGS[o.object] ?? 'targets'} near ${at}`;
  }
}

export const goalCount = (def: QuestDef): number => def.objective.count;
export const progressText = (q: WireQuest): string => (goalCount(q.def) > 1 ? `${Math.min(q.progress, goalCount(q.def))} of ${goalCount(q.def)}` : '');

export interface Goal { x: number; z: number; /** Inside this you have arrived. */ r: number; /** It lies in a cave: on which sheet (shared/caves/under.ts). */ under?: number }
/** Where to go. Without a point from the server, the whole node is the goal. */
export function goalOf(q: WireQuest): Goal {
  if (q.goal) return q.goal;
  const n = NODES[q.status === 'ready' ? q.def.giver : q.def.node];
  return { x: n.x, z: n.z, r: n.influence };
}
/** The node this quest sends me to now. */
export const placeOf = (q: WireQuest): NodeId => (q.status === 'ready' ? q.def.giver : q.def.node);

export function rewards(def: QuestDef): string[] {
  const out = [`+${def.rewards.xp} experience`];
  if (def.rewards.nodeXp > 0) out.push(`+${def.rewards.nodeXp} growth for ${NODES[def.node].name}`);
  if (def.rewards.item) out.push('A piece of gear');
  return out;
}

// ── The dialog ──────────────────────────────────────────────────────────────────

export type OfferStatus = QuestOffer['status'];
/** `logIsNewer`: my log has changed since the elder answered, so what it says about a quest wins. */
export function statusNow(o: QuestOffer, log: readonly WireQuest[], logIsNewer: boolean): OfferStatus {
  const mine = log.find((q) => q.def.id === o.def.id);
  if (mine) return mine.status;
  if (!logIsNewer) return o.status;
  // Gone from the log since the answer: handed in or given up. The next answer says which.
  return o.status === 'active' || o.status === 'ready' ? 'cooldown' : o.status;
}
const ORDER: readonly OfferStatus[] = ['ready', 'available', 'active', 'full', 'level', 'cooldown'];
/** Index of the offer to open the dialog on: the one with something to do. */
export function firstOffer(list: readonly OfferStatus[]): number {
  let best = 0;
  for (let i = 1; i < list.length; i++) if (ORDER.indexOf(list[i]!) < ORDER.indexOf(list[best]!)) best = i;
  return best;
}
export function waitText(sec: number): string {
  if (sec <= 0) return 'soon';
  if (sec < 60) return `in ${Math.ceil(sec)} sec`;
  const min = Math.ceil(sec / 60);
  return min < 60 ? `in ${min} min` : `in ${Math.ceil(min / 60)} h`;
}

// ── News from the log ───────────────────────────────────────────────────────────

export type QuestNews =
  | { t: 'taken'; q: WireQuest }
  | { t: 'progress'; q: WireQuest }
  | { t: 'ready'; q: WireQuest }
  /** Left the log without my giving it up: handed in, or delivered at the storehouse. */
  | { t: 'done'; def: QuestDef }
  | { t: 'dropped'; q: WireQuest };

export interface Log { log: readonly WireQuest[]; carrying: string | null }
export function questNews(before: Log, now: Log, gaveUp: ReadonlySet<string>): QuestNews[] {
  const out: QuestNews[] = [];
  for (const q of now.log) {
    const old = before.log.find((o) => o.def.id === q.def.id);
    if (!old) out.push({ t: 'taken', q });
    else if (q.status === 'ready' && old.status !== 'ready') out.push({ t: 'ready', q });
    else if (q.progress > old.progress) out.push({ t: 'progress', q });
    else if (before.carrying === q.def.id && now.carrying !== q.def.id && q.status === 'active') out.push({ t: 'dropped', q });
  }
  for (const old of before.log) if (!gaveUp.has(old.def.id) && !now.log.some((q) => q.def.id === old.def.id)) out.push({ t: 'done', def: old.def });
  return out;
}

// ── People and things ───────────────────────────────────────────────────────────

interface Usable { kind: string; def: string; name: string; meta: Readonly<Record<string, unknown>> }
/** Mark over somebody or something I can use. Icon id in the "mk" family, '' for none. */
export type Mark = '' | 'offer' | 'ready' | 'active' | 'crate' | 'hand' | 'travel' | 'fire' | 'bank';
/** What a person with a name is there for, most useful first. */
export const servicesOf = (m: Readonly<Record<string, unknown>>): string[] => (typeof m.services === 'string' && m.services ? m.services.split(',') : []);
/** Things to destroy, and what doing it is called. */
const BREAK: Readonly<Record<string, string>> = { siege_engine: 'Burn the siege engine', war_standard: 'Tear down the war standard' };
/** `busy`: I am still working on something this person asked for. */
export function markOf(e: Usable, carrying: boolean, busy: boolean): Mark {
  const m = e.meta as Partial<InteractMeta>;
  if (m.mark) return m.mark === '?' ? 'ready' : 'offer';
  if (m.use && e.def in BREAK) return 'fire';
  switch (m.use) {
    case 'bank': return 'bank';
    case 'take': return carrying ? '' : 'crate';
    case 'deliver': case 'work': return 'hand';
    case 'travel': return 'travel';
    case 'fixture': return e.def === 'fixture_exit' ? 'travel' : e.def === 'fixture_book' ? '' : 'hand';
    default: return e.def === 'elder' && busy ? 'active' : '';
  }
}

export function promptText(e: Usable & { lootable: boolean; hide?: boolean }): string {
  if (e.lootable) return `Loot ${e.name}`;
  if (e.hide) return 'Take the hide';
  const task = BREAK[e.def], own = (e.meta as Partial<InteractMeta>).prompt;
  if (own) return own;
  if (task) return task;
  switch ((e.meta as Partial<InteractMeta>).use) {
    case 'bank': return 'Open your storehouse';
    case 'take': return 'Lift the crate';
    case 'deliver': return 'Put the crate in the storehouse';
    case 'travel': return `Travel to ${e.name.replace(/^Waystone to /, '')}`;
    case 'talk': return `Talk to ${e.name}`;
    default: return e.name;
  }
}
