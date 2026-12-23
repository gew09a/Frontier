import { randomUUID } from 'node:crypto';
import { rollTable, type DungeonLoot } from '@frontier/shared';
import type { Drops, EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import type { DungeonLife } from './life.ts';

/** For each player by themselves. The one place that knows how items are made. */
function roll(life: DungeonLife, l: DungeonLoot, p: PlayerEntity): Drops {
  const { rng } = life.zone, goods: Record<string, number> = {};
  const items = rollTable(l.table, { level: l.level, classId: p.classId, rng, uid: randomUUID, gear: p.inv.gear });
  for (const [id, chance] of l.goods ?? []) if (rng() < chance) goods[id] = 1;
  return { items, coins: Math.round(l.coins[0] + rng() * (l.coins[1] - l.coins[0])), goods };
}

/** What a boss of this dungeon has for this player, on top of what everybody of its kind has. */
export function lootOf(life: DungeonLife, e: EnemyEntity, p: PlayerEntity): Drops | null {
  const b = e.post?.boss ? life.bosses.get(e.post.boss) : undefined;
  return b ? roll(life, life.def.loot[b.def.loot]!, p) : null;
}
export const chestOf = (life: DungeonLife, table: string, p: PlayerEntity): Drops => roll(life, life.def.loot[table]!, p);
