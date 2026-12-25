import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import type { TaleDef } from './tale.ts';

/** So far from the level of the quest one may be, and is still meant. The place a quest leads to never has more than one below and one above (test/bounds.test.ts). */
const BELOW = 1, ABOVE = 2;
/**
 * Is this one of those the quest is about? In Briarvale boars live from the first field to the northern moor, from level 1
 * to 8, all under one name: somebody of level 2 is not to take the ones up there for his, nor somebody of level 4 to do his work
 * among those of level 1. The count (server world/vale/tales.ts) and the golden sign (client ui/tracking.ts) both ask here, so
 * the sign says what counts. Whoever has a name of his own is meant at any level; out on the continent places have one level each.
 */
export const isMeant = (d: Pick<TaleDef, 'region' | 'level'>, enemy: EnemyId, level: number): boolean =>
  d.region !== null || ENEMIES[enemy].rank !== 'normal' || (level >= d.level - BELOW && level <= d.level + ABOVE);
