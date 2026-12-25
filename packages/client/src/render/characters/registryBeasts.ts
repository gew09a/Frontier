import type { CharacterDefinition } from './body.ts';
import { boneDragon } from './bodies/dragons/bones.ts';
import { drake, drakeCrested, drakeling, drakeSpined } from './bodies/dragons/drakes.ts';
import { wyrmkin, wyrmkinSeer } from './bodies/dragons/kin.ts';
import { wyrm, wyrmHorned } from './bodies/dragons/wyrm.ts';
import { riderWyvern } from './bodies/dragons/wyvern.ts';
import { BIRDS } from './bodies/birds/index.ts';
import { SHADES } from './bodies/shades/index.ts';
import { UNDEAD } from './bodies/undead/index.ts';
import { HORSES } from './bodies/wilds/horse.ts';

/** The dead, the shades of the Gloam, dragons, great birds and what one rides. See docs/beasts.md. */
export const BEASTS: Readonly<Record<string, CharacterDefinition>> = {
  mount_wyvern: riderWyvern, ...HORSES,
  drakeling, drake, drake_crested: drakeCrested, drake_spined: drakeSpined, wyrm, wyrm_horned: wyrmHorned, bone_dragon: boneDragon, wyrmkin, wyrmkin_seer: wyrmkinSeer,
  ...UNDEAD,
  ...SHADES,
  ...BIRDS,
};
