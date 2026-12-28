import type { EnemyDef } from '../data/enemies.ts';
import { kindOfBody, type LifeKind } from '../data/pastimes.ts';
import { FRONT_HIDES } from '../frontline/gear/materials.ts';
import { AT_HOME } from '../which.ts';
import type { MaterialId } from './types.ts';

/** What has hair on it, and what has scales. How many skins there are on one of them. */
const HAIR: Readonly<Partial<Record<LifeKind, number>>> = { grazer: 1, rooter: 1, pack: 1, loner: 2, ape: 2 }, SCALES: Readonly<Partial<Record<LifeKind, number>>> = { lurker: 1, coils: 1, drake: 2 };
/** Before that nobody skins a frog: in Briarvale it is hair or nothing. */
const SCALES_FROM = 11;
/** From this level on a beast has this one on. */
const BY_LEVEL: readonly (readonly [number, MaterialId])[] = [[1, 'thin_hide'], [6, 'sound_hide'], [11, 'heavy_hide'], [15, 'scarred_hide'], [19, 'winter_hide'], [23, 'bull_hide'], [27, 'maned_hide'], [31, 'salted_hide'], [35, 'shaggy_hide'], [39, 'grey_hide'], [43, 'singed_hide'], [47, 'elder_hide']];

/** Of this world. */
const HERE = AT_HOME ? BY_LEVEL : FRONT_HIDES;

/** The hide of a beast, or null for whoever has none worth taking. */
export function hideOf(def: Pick<EnemyDef, 'id' | 'body' | 'rank' | 'still'>, level: number): { id: MaterialId; n: number } | null {
  const kind = def.still ? undefined : kindOfBody(def), n = kind ? HAIR[kind] ?? (level >= SCALES_FROM ? SCALES[kind] : undefined) ?? 0 : 0;
  return n > 0 ? { id: HERE.findLast(([from]) => level >= from)?.[1] ?? HERE[0]![1], n: n + (def.rank === 'champion' || def.rank === 'boss' ? 1 : 0) } : null;
}
/** From which level on it is this one, for telling somebody who looks for it. */
export const hideFrom = (id: MaterialId): number => HERE.find(([, m]) => m === id)?.[0] ?? 1;
