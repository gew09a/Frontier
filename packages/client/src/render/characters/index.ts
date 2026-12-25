import { ENEMIES, THINGS, type ThingId } from '@frontier/shared';
import type { CharacterDesc, CreateCharacter } from '../../contracts.ts';
import { definitionFor } from './registry.ts';
import { createCharacterView, type FrontierCharacter } from './view.ts';

export type { FrontierCharacter } from './view.ts';
export { hurryTailors } from './outfits/dress.ts';
export { KNOWN_CHARACTERS } from './registry.ts';

type Look = { body?: string; tint?: readonly [hex: string, k: number] };
/** An enemy may borrow a body and wear it in another colour: EnemyDef `body`, `scale` and `tint`. The scale arrives in `desc`. */
export const createCharacter = ((desc: CharacterDesc): FrontierCharacter => {
  // What a quest sends people to has a name of its own in every region, and looks like something there is a body for.
  const look = Object.hasOwn(ENEMIES, desc.def) ? (ENEMIES as Readonly<Record<string, Look>>)[desc.def] : desc.kind === 'object' ? { body: THINGS[desc.def as ThingId]?.look } : undefined;
  return createCharacterView(definitionFor(look?.body ?? desc.def, desc.kind), desc, desc.tint ?? look?.tint);
}) satisfies CreateCharacter;
