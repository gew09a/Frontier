import {
  AFFIXES, NODES, NODE_IDS, STRONGHOLD_NAMES, TIER_NAMES, type MobAffix, type NodeId, type NodeOwner, type NodeTier, type StrongholdLevel,
} from '@frontier/shared';
import type { DiffEntry, Json } from '@frontier/shared/admin';
import type { LivingWorld } from '../living.ts';
import type { ModifierRecord } from '../types.ts';

/** What a plan changes, in facts and in words. Taken from the state itself, never from the wish. */
export type Facts = ReadonlyMap<string, Json>;

const days = (w: LivingWorld, until: number): number => Math.round((until - w.day) * 100) / 100;

function modifierFacts(w: LivingWorld, m: ModifierRecord): Json {
  const left = days(w, m.untilDay);
  switch (m.kind) {
    case 'affix': return { affix: m.payload.affix ?? null, days: left };
    case 'loot': return { rarityBonus: m.payload.rarityBonus ?? 0, days: left };
    case 'boss': return { name: m.payload.label, node: m.node, days: left };
    case 'patrol': return { groups: m.payload.strength ?? 0, days: left };
    default: return { label: m.payload.label, days: left };
  }
}

export function factsOf(w: LivingWorld): Facts {
  const f = new Map<string, Json>();
  for (const id of NODE_IDS) {
    const s = w.states[id], at = `nodes.${id}`;
    f.set(`${at}.owner`, s.owner);
    f.set(`${at}.tier`, s.tier);
    f.set(`${at}.xp`, Math.round(s.xp));
    f.set(`${at}.stronghold`, s.stronghold);
    f.set(`${at}.growth`, Math.round(s.strongholdGrowth));
    f.set(`${at}.pressure`, Math.round(s.pressure));
    f.set(`${at}.ruined`, s.ruined);
  }
  for (const { record: r, quests } of w.war.sieges) {
    f.set(`sieges.${r.nodeId}`, r.fromNodeId);
    f.set(`sieges.${r.nodeId}.intensity`, r.intensity);
    for (const q of quests) if (q.open) f.set(`sieges.${r.nodeId}.quests.${q.def.kind.replace('siege_', '')}`, q.def.name);
  }
  for (const m of w.war.modifiers) f.set(`modifiers.${m.id}`, modifierFacts(w, m));
  return f;
}

/** Everything that is different, one entry per fact. */
export function compare(before: Facts, after: Facts, action: number): DiffEntry[] {
  const out: DiffEntry[] = [];
  for (const path of new Set([...before.keys(), ...after.keys()])) {
    const from = before.get(path) ?? null, to = after.get(path) ?? null;
    if (JSON.stringify(from) === JSON.stringify(to)) continue;
    // A siege that begins says how fierce it is in its own line.
    if (path.endsWith('.intensity') && from === null) continue;
    out.push({ path, from, to, text: inWords(path, from, to, after), action });
  }
  return out;
}

const OWNERS: Readonly<Record<NodeOwner, string>> = { player: 'the players', ai: 'the enemy', neutral: 'nobody' };
const ERRANDS: Readonly<Record<string, string>> = { supply: 'supply run', sabotage: 'sabotage', clear: 'camp clearing' };
const span = (n: number): string => `${n} game day${n === 1 ? '' : 's'}`;
const place = (id: string): string => NODES[id as NodeId].name;
type Obj = { [k: string]: Json };

function inWords(path: string, from: Json, to: Json, after: Facts): string {
  const [area, id, field, extra] = path.split('.') as [string, string, string?, string?];
  if (area === 'nodes') return nodeInWords(place(id), field!, from, to);
  if (area === 'sieges') {
    if (!field) return to === null ? `${place(id)}: the siege ends.` : `${place(id)}: an army from ${place(String(to))} lays siege to the town, intensity ${String(after.get(`${path}.intensity`))} of 3, for up to a week of game time.`;
    if (field === 'intensity') return `${place(id)}: the siege grows from intensity ${String(from)} to ${String(to)} of 3. More soldiers, more pressure.`;
    return from === null ? `${place(id)}: defenders are offered the errand "${String(to)}" (${ERRANDS[extra!]}).` : `${place(id)}: the ${ERRANDS[extra!]} errand on offer changes from "${String(from)}" to "${String(to)}".`;
  }
  return modifierInWords(id, from as Obj | null, to as Obj | null);
}

function nodeInWords(name: string, field: string, from: Json, to: Json): string {
  switch (field) {
    case 'owner': return `${name}: the land passes from ${OWNERS[from as NodeOwner]} to ${OWNERS[to as NodeOwner]}.`;
    case 'tier': return `${name}: ${TIER_NAMES[from as NodeTier]} becomes ${TIER_NAMES[to as NodeTier]}.`;
    case 'xp': return `${name}: progress toward the next size goes from ${String(from)} to ${String(to)} points.`;
    case 'stronghold': {
      const level = (v: Json): string => STRONGHOLD_NAMES[v as StrongholdLevel];
      return from === 0 ? `${name}: the enemy builds an ${level(to)}.`.replace('an Keep', 'a Keep').replace('an Citadel', 'a Citadel') : `${name}: the enemy ${level(from)} becomes a ${level(to)}.`;
    }
    case 'growth': return `${name}: the stronghold is ${String(to)}% of the way to its next level instead of ${String(from)}%.`;
    case 'pressure': return `${name}: enemy pressure ${Number(to) > Number(from) ? 'rises' : 'falls'} from ${String(from)} to ${String(to)} of 100.`;
    default: return `${name}: ${to ? 'the settlement falls into ruin' : 'the ruins are cleared'}.`;
  }
}

function modifierInWords(id: string, from: Obj | null, to: Obj | null): string {
  const [kind, a, b] = id.split(':') as [string, string?, string?], left = to ? span(Number(to.days)) : '';
  switch (kind) {
    case 'affix': {
      if (!to) return `${place(a!)}: enemies are ordinary again.`;
      return `${place(a!)}: all enemies there except bosses ${AFFIXES[to.affix as MobAffix].effect} for ${left}${from && from.affix !== to.affix ? `. This replaces "${AFFIXES[from.affix as MobAffix].label}"` : ''}.`;
    }
    case 'loot': return to ? `${place(a!)}: loot from enemies there is ${Math.round(Number(to.rarityBonus) * 100)} percentage points luckier for ${left}.` : `${place(a!)}: loot is ordinary again.`;
    case 'boss': return to ? `${place(String(to.node))}: the world boss "${String(to.name)}" appears on open ground near the town. It takes a group to beat him; if nobody does, he leaves after ${left}.` : 'The world boss leaves.';
    case 'patrol': return to ? `Road from ${place(a!)} to ${place(b!)}: ${String(to.groups)} extra enemy patrol${to.groups === 1 ? '' : 's'} for ${left}.` : `Road from ${place(a!)} to ${place(b!)}: the extra patrols leave.`;
    default: return to ? `${String(to.label)} is active for ${left}.` : `${String(from?.label)} ends.`;
  }
}

/** The one thing a directive does that is not a state: something is said. */
export const rumorEntry = (node: NodeId, text: string, action: number): DiffEntry => ({ path: `rumors.${node}`, from: null, to: text, text: `A rumor about ${NODES[node].name} spreads to every player: "${text}"`, action });
