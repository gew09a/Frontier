import type { CharacterDefinition } from './body.ts';
import { riderWyvern } from './bodies/dragons/wyvern.ts';

/** The dead, the shades of the Gloam, dragons, great birds and what one rides. See docs/beasts.md. */
export const BEASTS: Readonly<Record<string, CharacterDefinition>> = {
  mount_wyvern: riderWyvern,
};
