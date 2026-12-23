import type { RegionId } from '../../continent/api.ts';
import type { Lore } from '../write.ts';
import { AMBERVELDT_FINDS } from './amberveldt.ts';
import { CINDERLANDS_FINDS } from './cinderlands.ts';
import { DAWNREACH_FINDS } from './dawnreach.ts';
import { ELDERWOOD_FINDS } from './elderwood.ts';
import { FROSTMERE_FINDS } from './frostmere.ts';
import { GLOAMWOOD_FINDS } from './gloamwood.ts';
import { HIGHMARCH_FINDS } from './highmarch.ts';
import { HOLLOWDOWN_FINDS } from './hollowdown.ts';
import { JADEWATER_FINDS } from './jadewater.ts';
import { PALEWASTE_FINDS } from './palewaste.ts';
import { RIVEN_FINDS } from './riven.ts';
import { SALLOWFEN_FINDS } from './sallowfen.ts';
import { SKERROW_FINDS } from './skerrow.ts';
import { STORMCROWN_FINDS } from './stormcrown.ts';
import { SUNSCAR_FINDS } from './sunscar.ts';
import { WYRMSPINE_FINDS } from './wyrmspine.ts';

/** What every country makes of its finds. One without a book of its own has no finds yet, whatever the table says. */
export const LORE: Partial<Record<RegionId, Lore>> = {
  hollowdown: HOLLOWDOWN_FINDS, sallowfen: SALLOWFEN_FINDS, elderwood: ELDERWOOD_FINDS, skerrow: SKERROW_FINDS,
  dawnreach: DAWNREACH_FINDS, highmarch: HIGHMARCH_FINDS, amberveldt: AMBERVELDT_FINDS, jadewater: JADEWATER_FINDS,
  sunscar: SUNSCAR_FINDS, frostmere: FROSTMERE_FINDS, gloamwood: GLOAMWOOD_FINDS, palewaste: PALEWASTE_FINDS,
  cinderlands: CINDERLANDS_FINDS, stormcrown: STORMCROWN_FINDS, wyrmspine: WYRMSPINE_FINDS, riven: RIVEN_FINDS,
};
