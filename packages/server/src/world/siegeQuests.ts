import { siegeQuest, type NodeId, type QuestDef } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import type { LivingWorld } from './living.ts';
import { dropCrate, replaceActive } from './questLog.ts';
import { isRunning, siegeAt, siegeById, type Siege } from './siegeState.ts';
import type { SiegeQuestRecord } from './types.ts';

/** The work a besieged town has for its defenders: one errand of each kind, always. */
export type SiegeTemplate = 'supply' | 'sabotage' | 'clear';
export const TEMPLATES: readonly SiegeTemplate[] = ['supply', 'sabotage', 'clear'];

/** Put a new errand on offer in place of the present one of its kind. Whoever has taken that one may still finish it. */
export function offerSiegeQuest(w: LivingWorld, s: Siege, template: SiegeTemplate, source: SiegeQuestRecord['source'] = 'system', custom?: { title: string; flavor: string }): QuestDef {
  const def = siegeQuest(s.record.id, s.quests.length + 1, template, s.record.nodeId, custom);
  s.quests = s.quests.map((q) => (q.open && q.def.kind === def.kind ? closed(w, q) : q));
  const q: SiegeQuestRecord = { def, source, open: true };
  s.quests.push(q);
  w.war.unsaved.quests.add(q);
  return def;
}

function closed(w: LivingWorld, q: SiegeQuestRecord): SiegeQuestRecord {
  const done = { ...q, open: false };
  // Opened and closed between two saves: only the newer state counts.
  w.war.unsaved.quests.delete(q);
  w.war.unsaved.quests.add(done);
  return done;
}

export function closeQuests(w: LivingWorld, s: Siege): void {
  s.quests = s.quests.map((q) => (q.open ? closed(w, q) : q));
}

/** What the elder offers this player. One errand of a kind at a time: until it is handed in, their own copy is what they see. */
export function siegeQuestsFor(w: LivingWorld, node: NodeId, p: PlayerEntity): QuestDef[] {
  const s = siegeAt(w, node);
  if (!s || !isRunning(s)) return [];
  return s.quests.filter((q) => q.open).map(({ def }) => p.quests.active.find((q) => q.def.siegeId === def.siegeId && q.def.kind === def.kind)?.def ?? def);
}

/** The next errand of the same kind, once somebody has done this one. */
export function renewQuest(w: LivingWorld, s: Siege, def: QuestDef): void {
  if (!s.quests.some((q) => q.open && q.def.id === def.id)) return;
  offerSiegeQuest(w, s, def.kind.slice('siege_'.length) as SiegeTemplate);
}

export const findSiegeQuest = (w: LivingWorld, id: string): QuestDef | null => {
  for (const s of w.war.sieges) for (const q of s.quests) if (q.def.id === id) return q.def;
  return null;
};

/** Errands of a siege that is over cannot be finished. Finished ones can still be handed in. */
export function dropStaleQuests(w: LivingWorld, p: PlayerEntity): void {
  const stale = p.quests.active.filter((q) => { if (!q.def.siegeId || q.status === 'ready') return false; const s = siegeById(w, q.def.siegeId); return !s || !isRunning(s); });
  if (stale.length === 0) return;
  if (stale.some((q) => q.def.id === p.carrying)) dropCrate(p);
  replaceActive(p, p.quests.active.filter((q) => !stale.includes(q)));
}
