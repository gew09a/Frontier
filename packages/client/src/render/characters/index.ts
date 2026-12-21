import type { CharacterDesc, CreateCharacter } from '../../contracts.ts';
import { definitionFor } from './registry.ts';
import { createCharacterView, type FrontierCharacter } from './view.ts';

export type { FrontierCharacter } from './view.ts';
export { KNOWN_CHARACTERS } from './registry.ts';

export const createCharacter = ((desc: CharacterDesc): FrontierCharacter => createCharacterView(definitionFor(desc.def, desc.kind), desc)) satisfies CreateCharacter;
