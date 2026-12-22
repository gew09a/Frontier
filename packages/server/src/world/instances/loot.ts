import { randomUUID } from 'node:crypto';
import { ITEM_BASES, rollItem, rollLoot, type DungeonLoot, type ItemInstance } from '@frontier/shared';
import type { Drops, EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import type { DungeonLife } from './life.ts';

/** Named things, for each player by themselves. The one place that knows how items are made. */
function roll(life: DungeonLife, l: DungeonLoot, p: PlayerEntity): Drops {
  const { rng } = life.zone, items: ItemInstance[] = [], goods: Record<string, number> = {};
  const usable = l.named.filter((n) => { const b = ITEM_BASES[n.base]; return b && (!b.classes || b.classes.includes(p.classId)) && (!n.classes || n.classes.includes(p.classId)); });
  if (usable.length > 0 && rng() < l.chance) {
    // What they do not have yet comes first.
    const own = new Set([...p.inv.bag, ...p.bank, ...Object.values(p.inv.gear)].map((i) => i?.name)), fresh = usable.filter((n) => !own.has(n.name)), pick = fresh.length > 0 ? fresh : usable, n = pick[Math.floor(rng() * pick.length)]!;
    items.push({ ...rollItem(n.base, n.ilvl, n.rarity, rng, randomUUID()), name: n.name });
  }
  if (l.table) items.push(...rollLoot(l.table, l.tableLevel ?? 10, p.classId, rng, randomUUID));
  for (const [id, chance] of l.goods ?? []) if (rng() < chance) goods[id] = 1;
  return { items: items.slice(0, 3), coins: Math.round(l.coins[0] + rng() * (l.coins[1] - l.coins[0])), goods };
}

/** What a boss of this dungeon has for this player, on top of what everybody of its kind has. */
export function lootOf(life: DungeonLife, e: EnemyEntity, p: PlayerEntity): Drops | null {
  const b = e.post?.boss ? life.bosses.get(e.post.boss) : undefined;
  return b ? roll(life, life.def.loot[b.def.loot]!, p) : null;
}
export const chestOf = (life: DungeonLife, table: string, p: PlayerEntity): Drops => roll(life, life.def.loot[table]!, p);
