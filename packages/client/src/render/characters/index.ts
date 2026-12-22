import { ENEMIES } from '@frontier/shared';
import type { CharacterDesc, CreateCharacter } from '../../contracts.ts';
import { definitionFor } from './registry.ts';
import { createCharacterView, type FrontierCharacter } from './view.ts';

export type { FrontierCharacter } from './view.ts';
export { KNOWN_CHARACTERS } from './registry.ts';

export const createCharacter = ((desc: CharacterDesc): FrontierCharacter => createCharacterView(definitionFor((ENEMIES as Readonly<Record<string, { body?: string }>>)[desc.def]?.body ?? desc.def, desc.kind), desc)) satisfies CreateCharacter;
