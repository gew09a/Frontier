import type { RegionId } from '../continent/api.ts';
import type { EnemyDef } from '../data/enemies.ts';
import { enemyFrom } from '../realm/archetypes.ts';
import { LORE } from './lore/index.ts';
import { trophyId } from './write.ts';

/** Rare beasts. They have what they have on them, and are not seen again for a while. */
export const RARE_MS = 25 * 60_000;
export const FIND_ENEMIES: readonly EnemyDef[] = Object.entries(LORE).flatMap(([region, l]) => Object.entries(l.beasts).map(([name, b]): EnemyDef => {
  const { trophy: _trophy, ...draft } = b;
  return { ...enemyFrom(region as RegionId, `f_${name}`, { rank: 'elite', ...draft, carries: `find:${region}:${name}` }), respawnMs: RARE_MS };
}));
export const FIND_SPOILS = Object.fromEntries(Object.entries(LORE).flatMap(([region, l]) => Object.keys(l.beasts).map((name) => [`find:${region}:${name}`, { coins: 'some' as const, goods: [[trophyId(region as RegionId, name), 1]] as const }])));
