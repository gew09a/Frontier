import type { EnemyDef } from '../data/enemies.ts';
import { kindOfBody, type LifeKind } from '../data/pastimes.ts';
import { FRONT_MATERIALS, HIDE_FROM, STEP_RANKS, frontHides, frontMaterial } from '../frontline/gear/materials.ts';
import { isOldOne } from '../frontline/gear/wild.ts';
import { AT_HOME } from '../which.ts';
import type { MaterialId } from './types.ts';

/** What has hair on it, and what has scales. How many skins there are on one of them. */
const HAIR: Readonly<Partial<Record<LifeKind, number>>> = { grazer: 1, rooter: 1, pack: 1, loner: 2, ape: 2 }, SCALES: Readonly<Partial<Record<LifeKind, number>>> = { lurker: 1, coils: 1, drake: 2 };
/** Over there everybody makes his own gear, and every beast that has a skin has this much more of it: hunting is how one comes by it, not looking for the right herd. */
const MORE = AT_HOME ? 1 : 2;
/** Before that nobody skins a frog: in Briarvale it is hair or nothing. */
const SCALES_FROM = 11;
/** From this level on a beast has this one on. */
const BY_LEVEL: readonly (readonly [number, MaterialId])[] = [[1, 'thin_hide'], [6, 'sound_hide'], [11, 'heavy_hide'], [15, 'scarred_hide'], [19, 'winter_hide'], [23, 'bull_hide'], [27, 'maned_hide'], [31, 'salted_hide'], [35, 'shaggy_hide'], [39, 'grey_hide'], [43, 'singed_hide'], [47, 'elder_hide']];

/** Of this world: at home one list for all, over there one for each land. */
const here = (country?: string | null): typeof BY_LEVEL => (AT_HOME ? BY_LEVEL : frontHides(country));

/** The hide of a beast, or null for whoever has none worth taking. */
export function hideOf(def: Pick<EnemyDef, 'id' | 'body' | 'rank' | 'still'>, level: number, country?: string | null): { id: MaterialId; n: number } | null {
  const kind = def.still ? undefined : kindOfBody(def), n = kind ? HAIR[kind] ?? (level >= SCALES_FROM ? SCALES[kind] : undefined) ?? 0 : 0;
  if (n === 0) return null;
  // One of the old ones: nothing else has that on.
  if (!AT_HOME && isOldOne(def.id)) return { id: frontMaterial('hide', 3, country).id, n: 4 };
  const list = here(country);
  return { id: list.findLast(([from]) => level >= from)?.[1] ?? list[0]![1], n: n * MORE + (def.rank === 'champion' || def.rank === 'boss' ? 1 : 0) };
}
/** From which level on it is this one, for telling somebody who looks for it. */
export const hideFrom = (id: MaterialId): number => (AT_HOME ? BY_LEVEL.find(([, m]) => m === id)?.[0] : HIDE_FROM[STEP_RANKS.findIndex((r) => r === FRONT_MATERIALS.find((m) => m.id === id)?.needs)]) ?? 1;
