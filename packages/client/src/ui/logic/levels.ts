import { ENEMIES, type EnemyId } from '@frontier/shared';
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

export type Rank = 'normal' | 'elite' | 'champion' | 'boss';
export const enemyDef = (e: Pick<ClientEntity, 'kind' | 'def'>) => (e.kind === 'enemy' ? ENEMIES[e.def as EnemyId] : undefined);
export const rankOf = (e: Pick<ClientEntity, 'kind' | 'def'>): Rank => enemyDef(e)?.rank ?? 'normal';
export const RANK_NAMES: Readonly<Record<Rank, string>> = { normal: '', elite: 'Elite', champion: 'Champion', boss: 'World boss' };
