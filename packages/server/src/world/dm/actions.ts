import { AFFIXES, NODES, raiseStronghold, type NodeId } from '@frontier/shared';
import type { DMAction } from '@frontier/shared/dm';
import { cry, cryStronghold, mutateNodes, type LivingWorld } from '../living.ts';
import { addModifier } from '../modifiers.ts';
import { declareSiege, escalateSiege } from '../siege.ts';
import { offerSiegeQuest } from '../siegeQuests.ts';
import { isRunning, siegeAt } from '../siegeState.ts';

/**
 * The levers, one function for each kind of action. They run twice, first on a rehearsal and then
 * on the real world, so they may change nothing but the living world's own state, through the same
 * doors as everybody else. A string is a refusal; until it is returned, nothing may have changed.
 */
type Lever<T extends DMAction['type']> = (w: LivingWorld, a: Extract<DMAction, { type: T }>, by: string) => string | null;

/** What one step of strength is worth. */
const PRESSURE_PER_STRENGTH = 15;
const GROWTH_PER_STRENGTH = 12;
/** At 100 a node would fall, or a stronghold grow, moments later. That is a decision of its own, not a side effect of this one. */
const BRINK = 95;
const PATROL_DAYS = 1;
const BOSS_DAYS = 2;

const push = (now: number, by: number): number => Math.max(now, Math.min(BRINK, now + by));
const near = (id: NodeId): string => `near ${NODES[id].name}`;

const raise = (w: LivingWorld, node: NodeId, built: boolean): string | null => {
  if (!mutateNodes(w, (states) => raiseStronghold(states, node))) return `The enemy cannot hold ${NODES[node].name} now.`;
  cryStronghold(w, node, !built);
  return null;
};

const LEVERS: { [T in DMAction['type']]: Lever<T> } = {
  move_forces(w, { from, to, strength }) {
    mutateNodes(w, (states) => {
      const s = states[to];
      // Among their own the reinforcements build; anywhere else they press on the border.
      if (s.owner === 'ai') s.strongholdGrowth = push(s.strongholdGrowth, strength * GROWTH_PER_STRENGTH);
      else s.pressure = push(s.pressure, strength * PRESSURE_PER_STRENGTH);
    });
    addModifier(w, { id: `patrol:${from}:${to}`, node: to, kind: 'patrol', untilDay: w.day + PATROL_DAYS, payload: { label: 'Enemy patrols', from, strength } });
    cry(w, `Ashen columns have been seen on the road from ${NODES[from].name} to ${NODES[to].name}. Travel with company.`);
    return null;
  },
  build_stronghold: (w, { node }) => raise(w, node, true),
  upgrade_stronghold: (w, { node }) => raise(w, node, false),
  declare_siege(w, { node, intensity }, by) {
    const r = declareSiege(w, node, intensity as 1 | 2 | 3, by);
    return r.ok ? null : r.reason;
  },
  escalate_siege(w, { node }) {
    const r = escalateSiege(w, siegeAt(w, node)?.record.id ?? '');
    return r.ok ? null : r.reason;
  },
  spawn_siege_quest(w, { node, template, title, flavor }) {
    const s = siegeAt(w, node);
    if (!s || !isRunning(s)) return `${NODES[node].name} is not under siege.`;
    offerSiegeQuest(w, s, template, 'dm', { title, flavor });
    return null;
  },
  spawn_world_boss(w, { node, name }) {
    if (w.war.modifiers.some((m) => m.kind === 'boss')) return 'There is a world boss in the open already.';
    addModifier(w, { id: 'boss', node, kind: 'boss', untilDay: w.day + BOSS_DAYS, payload: { label: name } });
    cry(w, `${name} has been sighted in the open ${near(node)}. Gather your friends!`);
    return null;
  },
  set_mob_affix(w, { node, affix, days }) {
    addModifier(w, { id: `affix:${node}`, node, kind: 'affix', untilDay: w.day + days, payload: { label: AFFIXES[affix].label, affix } });
    cry(w, `Beware ${near(node)}: the enemies there now ${AFFIXES[affix].effect}.`);
    return null;
  },
  set_loot_modifier(w, { node, rarityBonus, days }) {
    addModifier(w, { id: `loot:${node}`, node, kind: 'loot', untilDay: w.day + days, payload: { label: 'Richer spoils', rarityBonus } });
    cry(w, `Word has it that the enemies ${near(node)} carry better spoils these days.`);
    return null;
  },
  publish_rumor(w, { text }) {
    // Not from the town crier: clients tell the two apart, and show the text as it is, never as markup.
    w.announcements.push({ t: 'chat', from: 'Rumor', text, ch: 'crier' });
    return null;
  },
};

export const pull = (w: LivingWorld, a: DMAction, by: string): string | null => (LEVERS[a.type] as Lever<DMAction['type']>)(w, a as never, by);
