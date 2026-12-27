import { type Rng } from '@frontier/shared';
import { RECIPE_CHANCE, recipesFrom } from '@frontier/shared/crafts';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { goodsOf } from '../purse.ts';

/**
 * The recipes this one has with him, for this player: of a trade he practises, and none he has already. Whoever has no use for one
 * never hears of it, so nobody carries paper about and nobody's loot is worse for there being recipes. No dice are thrown then either.
 */
export const recipesOn = (e: EnemyEntity, p: PlayerEntity, rng: Rng): string[] =>
  recipesFrom(e.def.id).filter((r) => p.crafts.now.includes(r.trade) && goodsOf(p.inv, r.good) < 1 && rng() < (RECIPE_CHANCE[e.def.rank] ?? 0)).map((r) => r.good);
