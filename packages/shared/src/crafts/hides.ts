import type { EnemyDef } from '../data/enemies.ts';
import { kindOfBody, type LifeKind } from '../data/pastimes.ts';
import type { MaterialId } from './types.ts';

/** What has hair on it. How many hides there are on one of them. */
const HAIR: Readonly<Partial<Record<LifeKind, number>>> = { grazer: 1, rooter: 1, pack: 1, loner: 2, ape: 2 };
/** From this level on a beast has this one on. */
const BY_LEVEL: readonly (readonly [number, MaterialId])[] = [[1, 'thin_hide'], [6, 'sound_hide'], [11, 'heavy_hide']];

/** The hide of a beast, or null for whoever has none worth taking. */
export function hideOf(def: Pick<EnemyDef, 'id' | 'body' | 'rank' | 'still'>, level: number): { id: MaterialId; n: number } | null {
  const kind = def.still ? undefined : kindOfBody(def), n = kind ? HAIR[kind] ?? 0 : 0;
  return n > 0 ? { id: BY_LEVEL.findLast(([from]) => level >= from)?.[1] ?? BY_LEVEL[0]![1], n: n + (def.rank === 'champion' || def.rank === 'boss' ? 1 : 0) } : null;
}
