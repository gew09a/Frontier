import type { EntityKind } from '@frontier/shared';
import type { CharacterDefinition } from './body.ts';
import { cinderling, worldboss } from './bodies/beasts.ts';
import { brute } from './bodies/brute.ts';
import { champion, commander } from './bodies/champion.ts';
import { cultist } from './bodies/cultist.ts';
import { mage } from './bodies/mage.ts';
import { elder, guard, merchant, supplies, villager, wanderer } from './bodies/npcs.ts';
import { ranger } from './bodies/ranger.ts';
import { skirmisher } from './bodies/skirmisher.ts';
import { warrior } from './bodies/warrior.ts';

const DEFS: Readonly<Record<string, CharacterDefinition>> = {
  warrior, mage, ranger, skirmisher, cultist, brute, champion, cinderling, commander, worldboss, villager, guard, elder, merchant,
};
export const KNOWN_CHARACTERS: readonly string[] = Object.keys(DEFS);

/**
 * Exact id first, then a known word inside it ('guard_north', 'smith-merchant'), then a readable
 * stand-in by kind, so content can ship an NPC before it has bespoke art.
 */
export function definitionFor(def: string, kind: EntityKind): CharacterDefinition {
  const exact = DEFS[def];
  if (exact) return exact;
  const near = def.toLowerCase().split(/[^a-z]+/).find((w) => w in DEFS);
  if (near) return DEFS[near]!;
  if (kind === 'object') return supplies;
  return kind === 'enemy' ? skirmisher : wanderer;
}
