import { AFFIXES as AFFIX, NODES, type MobAffix, type NodeId } from '@frontier/shared';
import type { DMAction, DMDirective } from '@frontier/shared/dm';
import { AFFIXES, LIMITS, TEMPLATES } from './limits.ts';

/** Everything the dashboard knows about the ten levers of the DM: how to name them, edit them, and what they cannot take back. */
export type ActionType = DMAction['type'];
export type Field =
  | { k: 'node'; key: string; label: string }
  | { k: 'level'; key: string; label: string; words: readonly string[] }
  | { k: 'slider'; key: string; label: string; min: number; max: number; step: number; say(v: number): string }
  | { k: 'choice'; key: string; label: string; options: readonly { id: string; label: string }[] }
  | { k: 'text'; key: string; label: string; min: number; max: number; long?: boolean; hint?: string };

const nameOf = (id: string): string => (id in NODES ? NODES[id as NodeId].name : id);
export const inName = (id: string): string => nameOf(id).replace(/^The /, 'the ');
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const dayText = (d: number): string => `${Number(d.toFixed(1))} ${d === 1 ? 'day' : 'days'}`;

const node = (label = 'Place', key = 'node'): Field => ({ k: 'node', key, label });
const text = (key: keyof typeof LIMITS, label: string, more: { long?: boolean; hint?: string } = {}): Field => ({ k: 'text', key, label, min: LIMITS[key][0], max: LIMITS[key][1], ...more });
const days: Field = { k: 'slider', key: 'days', label: 'Lasts', min: LIMITS.days[0], max: LIMITS.days[1], step: 0.5, say: dayText };
const HEAT = ['Small', 'Strong', 'Overwhelming'] as const;

const effectOf = (id: string): string => AFFIX[id as MobAffix]?.effect ?? id;
const TEMPLATE_TEXT: Readonly<Record<string, string>> = { supply: 'Supply run', sabotage: 'Sabotage', clear: 'Camp clearing' };

interface Lever {
  label: string;
  fields: readonly Field[];
  blank(at: NodeId): DMAction;
  /** One plain sentence. Used wherever there is no diff line for it: trimmed actions, card titles, comparisons. */
  say(a: DMAction): string;
}
type Of<T extends ActionType> = Extract<DMAction, { type: T }>;
const lever = <T extends ActionType>(l: { label: string; fields: readonly Field[]; blank(at: NodeId): Of<T>; say(a: Of<T>): string }): Lever => l as unknown as Lever;

export const LEVERS: Readonly<Record<ActionType, Lever>> = {
  move_forces: lever<'move_forces'>({
    label: 'Move forces', fields: [node('From', 'from'), node('To', 'to'), { k: 'level', key: 'strength', label: 'Strength', words: HEAT }],
    blank: (at) => ({ type: 'move_forces', from: 'cinder_throne', to: at, strength: 1 }),
    say: (a) => `Send forces from ${inName(a.from)} to ${inName(a.to)}, strength ${a.strength} of 3`,
  }),
  build_stronghold: lever<'build_stronghold'>({ label: 'Build a stronghold', fields: [node()], blank: (at) => ({ type: 'build_stronghold', node: at }), say: (a) => `Build an Outpost at ${inName(a.node)}` }),
  upgrade_stronghold: lever<'upgrade_stronghold'>({ label: 'Upgrade a stronghold', fields: [node()], blank: (at) => ({ type: 'upgrade_stronghold', node: at }), say: (a) => `Raise the stronghold at ${inName(a.node)} by one level` }),
  declare_siege: lever<'declare_siege'>({
    label: 'Declare a siege', fields: [node('Town'), { k: 'level', key: 'intensity', label: 'Intensity', words: HEAT }, text('reason', 'Why', { hint: 'For the record. Players do not see it.' })],
    blank: (at) => ({ type: 'declare_siege', node: at, intensity: 1, reason: '' }), say: (a) => `Declare a siege on ${inName(a.node)}, intensity ${a.intensity} of 3`,
  }),
  escalate_siege: lever<'escalate_siege'>({
    label: 'Escalate a siege', fields: [node('Town'), text('reason', 'Why', { hint: 'For the record. Players do not see it.' })],
    blank: (at) => ({ type: 'escalate_siege', node: at, reason: '' }), say: (a) => `Raise the intensity of the siege of ${inName(a.node)}`,
  }),
  spawn_siege_quest: lever<'spawn_siege_quest'>({
    label: 'Add a siege quest', fields: [node('Town'), { k: 'choice', key: 'template', label: 'Kind', options: TEMPLATES.map((id) => ({ id, label: TEMPLATE_TEXT[id]! })) }, text('title', 'Title'), text('flavor', 'What the elder says', { long: true })],
    blank: (at) => ({ type: 'spawn_siege_quest', node: at, template: 'supply', title: '', flavor: '' }), say: (a) => `Offer a siege quest in ${inName(a.node)}: “${a.title}”`,
  }),
  spawn_world_boss: lever<'spawn_world_boss'>({ label: 'Spawn a world boss', fields: [node(), text('name', 'Name')], blank: (at) => ({ type: 'spawn_world_boss', node: at, name: '' }), say: (a) => `Bring the world boss “${a.name}” to ${inName(a.node)}` }),
  set_mob_affix: lever<'set_mob_affix'>({
    label: 'Change the enemies', fields: [node(), { k: 'choice', key: 'affix', label: 'Enemies there', options: AFFIXES.map((id) => ({ id, label: `${cap(id)}: ${effectOf(id)}` })) }, days],
    blank: (at) => ({ type: 'set_mob_affix', node: at, affix: 'swift', days: 2 }), say: (a) => `Enemies near ${inName(a.node)} ${effectOf(a.affix)} for ${dayText(a.days)}`,
  }),
  set_loot_modifier: lever<'set_loot_modifier'>({
    label: 'Better loot', fields: [node(), { k: 'slider', key: 'rarityBonus', label: 'Chance of better items', min: LIMITS.rarityBonus[0], max: LIMITS.rarityBonus[1], step: 0.01, say: (v) => `+${Math.round(v * 100)}%` }, days],
    blank: (at) => ({ type: 'set_loot_modifier', node: at, rarityBonus: 0.05, days: 2 }), say: (a) => `+${Math.round(a.rarityBonus * 100)}% chance of better loot near ${inName(a.node)} for ${dayText(a.days)}`,
  }),
  publish_rumor: lever<'publish_rumor'>({ label: 'Spread a rumor', fields: [node('About'), text('text', 'What people hear', { long: true })], blank: (at) => ({ type: 'publish_rumor', node: at, text: '' }), say: (a) => `Spread a rumor about ${inName(a.node)}: “${a.text}”` }),
};
export const ACTION_TYPES = Object.keys(LEVERS) as ActionType[];

/** Also for what a model or a hand-written JSON made up: never throws. */
export function sayAction(a: DMAction): string {
  try { return LEVERS[a.type]?.say(a) ?? String((a as { type?: unknown }).type); } catch { return String((a as { type?: unknown }).type); }
}
/** Where an action happens. */
export const placeOf = (a: DMAction | undefined): NodeId | null => (!a ? null : 'node' in a && a.node in NODES ? a.node : 'to' in a && a.to in NODES ? a.to : null);

/** What approving does for good, in words that belong in front of the button. */
export function irreversible(d: DMDirective): string[] {
  const out: string[] = [];
  for (const a of d.actions) {
    switch (a.type) {
      case 'declare_siege': out.push(`A siege of ${inName(a.node)} begins now and runs for a week of game time. Everyone in the game is told. If the players lose, the town shrinks or falls.`); break;
      case 'escalate_siege': out.push(`The siege of ${inName(a.node)} becomes harder for the rest of its week.`); break;
      case 'build_stronghold': out.push(`The enemy builds an Outpost at ${inName(a.node)}. It stays until players raze it.`); break;
      case 'upgrade_stronghold': out.push(`The stronghold at ${inName(a.node)} grows by one level. It stays that way until players raze it.`); break;
      case 'spawn_world_boss': out.push(`The world boss “${a.name}” appears at ${inName(a.node)} at once.`); break;
      case 'publish_rumor': out.push(`Everyone in the game reads this at once: “${a.text}”`); break;
      default: break;
    }
  }
  return out;
}
/** How many of its actions run out by themselves. */
export const passing = (d: DMDirective): number => d.actions.filter((a) => a.type === 'set_mob_affix' || a.type === 'set_loot_modifier').length;

/**
 * Same content, same text: the keys in the order of the form, so a comparison shows what somebody
 * changed and not in which order somebody's software happens to write objects.
 */
export function tidyDirective(d: DMDirective): DMDirective {
  const order = (o: object, first: readonly string[]): Record<string, unknown> => {
    const src = o as Record<string, unknown>, out: Record<string, unknown> = {};
    for (const k of [...first, ...Object.keys(src)]) if (k in src && !(k in out)) out[k] = src[k];
    return out;
  };
  const actions = Array.isArray(d.actions) ? d.actions.map((a) => (a && typeof a === 'object' ? order(a, ['type', ...(LEVERS[a.type]?.fields.map((f) => f.key) ?? [])]) : a)) : d.actions;
  return order({ ...d, actions }, ['version', 'summary', 'tension', 'reasoning', 'actions']) as unknown as DMDirective;
}
