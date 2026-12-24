import { AFFIXES, AURAS, ENEMIES, type EnemyId, type MobAffix } from '@frontier/shared';
import type { ClientEntity } from '../../contracts.ts';

/** How dangerous an enemy's level is to me; the colour of its level number. */
export type Con = 'trivial' | 'easy' | 'even' | 'hard' | 'deadly';
export function consider(enemyLevel: number, myLevel: number): Con {
  const d = enemyLevel - myLevel;
  if (d <= -7) return 'trivial';
  if (d <= -3) return 'easy';
  if (d <= 2) return 'even';
  return d <= 4 ? 'hard' : 'deadly';
}

/**
 * What somebody hostile means to me, as one colour for its plate and its dot: `foe` red, comes for me when I come near;
 * `mild` yellow, starts nothing; `low` grey, far below me and hardly worth the walk. Whoever is fighting is red, whatever it was before.
 */
export type Temper = 'foe' | 'mild' | 'low';
export function temperOf(e: Pick<ClientEntity, 'kind' | 'def' | 'level' | 'state' | 'meta'>, myLevel: number): Temper {
  if (e.state === 'combat') return 'foe';
  if (consider(e.level, myLevel) === 'trivial') return 'low';
  return e.meta.mild === true || enemyDef(e)?.aggroRadius === 0 ? 'mild' : 'foe';
}

export type Rank = 'normal' | 'elite' | 'champion' | 'boss';
export const enemyDef = (e: Pick<ClientEntity, 'kind' | 'def'>) => (e.kind === 'enemy' ? ENEMIES[e.def as EnemyId] : undefined);
export const rankOf = (e: Pick<ClientEntity, 'kind' | 'def'>): Rank => enemyDef(e)?.rank ?? 'normal';
export const RANK_NAMES: Readonly<Record<Rank, string>> = { normal: '', elite: 'Elite', champion: 'Champion', boss: 'World boss' };

/** What the dungeon master has made of this enemy, or null. */
export const affixOf = (e: Pick<ClientEntity, 'meta'>): MobAffix | null => (typeof e.meta.affix === 'string' && Object.hasOwn(AFFIXES, e.meta.affix) ? e.meta.affix as MobAffix : null);
/** One word, for the plate and the frame: "Burning". */
export const affixWord = (a: MobAffix): string => AURAS[AFFIXES[a].aura]?.name ?? a;
