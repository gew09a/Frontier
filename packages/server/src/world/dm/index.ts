import type { DiffEntry } from '@frontier/shared/admin';
import { checkGuardrails, type DMDirective, type GuardrailContext, type Violation } from '@frontier/shared/dm';
import type { NodeId } from '@frontier/shared';
import { settle, type LivingWorld } from '../living.ts';
import { settleArmies } from '../siegeArmy.ts';
import { isRunning } from '../siegeState.ts';
import { pull } from './actions.ts';
import { compare, factsOf, rumorEntry } from './diff.ts';
import { rehearse } from './rehearsal.ts';

/**
 * The dungeon master's only way into the world. `carryOut` is the single code path: a preview runs
 * it on a copy, applying runs it on a copy first and then, if every action went through, on the
 * real thing. So what a game master approves is what happens, and it happens completely or not at all.
 */

/** What only the database knows. */
export interface DmFacts { activePlayers: number; wipeRate: number; recentSieges: { node: NodeId; endedDay: number }[]; avgLevel: number; /** Game day of the last approved world boss. */ lastBossDay: number | null }

export function guardrailContext(w: LivingWorld, facts: DmFacts): GuardrailContext {
  const { sieges, modifiers } = w.war;
  return {
    gameDay: w.day, states: w.states, activePlayers: facts.activePlayers, wipeRate: facts.wipeRate,
    activeSieges: sieges.filter(isRunning).map((s) => ({ node: s.record.nodeId, intensity: s.record.intensity })),
    // One that has just been decided is over for the players, though its aftermath still runs.
    recentSieges: [...facts.recentSieges, ...sieges.filter((s) => !isRunning(s)).map((s) => ({ node: s.record.nodeId, endedDay: w.day }))],
    avgLevel: facts.avgLevel, lastBossDay: facts.lastBossDay, affixedNodes: modifiers.flatMap((m) => (m.kind === 'affix' && m.node !== null ? [m.node] : [])),
    worldBossAlive: modifiers.some((m) => m.kind === 'boss') || sieges.some((s) => isRunning(s) && s.record.bossSpawned && !s.record.bossKilled),
  };
}

/** Changes `w`. What each action did is read off the state, so it cannot claim anything that did not happen. */
function carryOut(w: LivingWorld, d: DMDirective, by: string): { diff: DiffEntry[]; refused: Violation[] } {
  const diff: DiffEntry[] = [], refused: Violation[] = [];
  let before = factsOf(w);
  d.actions.forEach((a, index) => {
    const reason = pull(w, a, by);
    if (reason !== null) { refused.push({ index, action: a.type, rule: 'refused', message: reason }); return; }
    if (a.type === 'publish_rumor') diff.push(rumorEntry(a.node, a.text, index));
    const after = factsOf(w);
    diff.push(...compare(before, after, index));
    before = after;
  });
  return { diff, refused };
}

/** Pure: works on a copy. */
export function previewDirective(w: LivingWorld, d: DMDirective, facts: DmFacts): { diff: DiffEntry[]; violations: Violation[] } {
  const violations = checkGuardrails(d, guardrailContext(w, facts)), { diff, refused } = carryOut(rehearse(w), d, 'preview');
  // The guardrails explain it better where both object.
  return { diff, violations: [...violations, ...refused.filter((r) => !violations.some((v) => v.index === r.index))] };
}

/** All actions or none. Everything it changes is stored with the next tick, in one transaction. */
export function applyDirective(w: LivingWorld, d: DMDirective, by: string, facts: DmFacts): { ok: true; changes: DiffEntry[] } | { ok: false; reason: string; violations: Violation[] } {
  const { violations } = previewDirective(w, d, facts);
  if (violations.length > 0) return { ok: false, reason: violations.map((v) => v.message).join(' '), violations };
  const { diff } = carryOut(w, d, by);
  settle(w);
  settleArmies(w);
  w.saveSoon = true;
  return { ok: true, changes: diff };
}
