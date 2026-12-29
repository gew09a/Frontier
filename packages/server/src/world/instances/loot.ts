import { randomUUID } from 'node:crypto';
import { rollLoot, spoilsTable, type DungeonLoot, type FixtureDef } from '@frontier/shared';
import type { Drops, EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { hallOf } from '@frontier/shared/frontline';
import { hallDrops } from '../frontline/halls/loot.ts';
import type { DungeonLife } from './life.ts';
import { shareOfChest, shareOfFoe } from './share.ts';

/** For each player by themselves, by how many have earned it. The one place that knows how items are made. */
function roll(life: DungeonLife, l: DungeonLoot, size: number, p: PlayerEntity, level = l.level): Drops {
  const { rng } = life.zone, goods: Record<string, number> = {}, hall = hallOf(life.def.id);
  if (hall) return hallDrops(hall, l, size, p, level, rng);
  const items = rollLoot(spoilsTable(l, size), { level, classId: p.classId, rng, uid: randomUUID, gear: p.inv.gear });
  for (const [id, chance] of l.goods ?? []) if (rng() < chance) goods[id] = 1;
  return { items, coins: Math.round(l.coins[0] + rng() * (l.coins[1] - l.coins[0])), goods };
}
const NOTHING: Drops = { items: [], coins: 0, goods: {} };

/** What a boss of this dungeon has for this player, on top of what everybody of its kind has; and whoever stands about, instead of it. Null: as anywhere else. */
export function lootOf(life: DungeonLife, e: EnemyEntity, p: PlayerEntity): (Drops & { instead: boolean }) | null {
  const b = e.post?.boss ? life.bosses.get(e.post.boss) : undefined, l = b ? life.def.loot[b.def.loot]! : life.def.loot[e.def.loot];
  if (!l) return null;
  const size = shareOfFoe(life, e, p);
  return { ...(size === null ? NOTHING : roll(life, l, size, p, b ? l.level : e.level)), instead: !b };
}
/** Null: others have won it. */
export function chestOf(life: DungeonLife, f: FixtureDef, p: PlayerEntity): Drops | null {
  const size = shareOfChest(life, f, p);
  return size === null ? null : roll(life, life.def.loot[f.loot!]!, size, p);
}
