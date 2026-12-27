import type { AuraDef, EnemyAbilityDef } from '../data/types.ts';
import type { EnemyDef } from '../data/enemies.ts';
import { ABBEY } from './abbey/index.ts';
import { SHAFT } from './griffon_shaft/index.ts';
import { HEART } from './hollow_heart/index.ts';
import { MILL } from './sunken_mill/index.ts';
import { GALE } from './stormglass_light/index.ts';
import type { DungeonDef } from './types.ts';
import { UNDERCROFT } from './undercroft/index.ts';

/** What a dungeon brings along: itself, and who lives there with everything they can do. */
export interface DungeonPiece {
  def: DungeonDef;
  enemies: Readonly<Record<string, EnemyDef>>;
  abilities: readonly EnemyAbilityDef[];
  auras: readonly AuraDef[];
}

/**
 * Every dungeon there is: one line each, and it is in the game. Its zone, its door in the country, the way there for
 * developers, its enemies, abilities and effects, and the quests that wait for it all follow from this list. The key is
 * the id: a ZoneId, a Site of the land, and what `inside` of a quest says.
 *
 * Nothing in here may import data/ or dungeons/index.ts as anything but a type: those read this list.
 */
export const BUILT = {
  drowned_abbey: ABBEY,
  hollow_heart: HEART,
  undercroft: UNDERCROFT,
  griffon_shaft: SHAFT,
  sunken_mill: MILL,
  stormglass_light: GALE,
} satisfies Record<string, DungeonPiece>;

export type DungeonId = keyof typeof BUILT;
/** Whoever lives in any of them. */
export type DungeonEnemyId = { [D in DungeonId]: keyof (typeof BUILT)[D]['enemies'] & string }[DungeonId];

export const DUNGEON_IDS = Object.keys(BUILT) as DungeonId[];
export const PIECES_BUILT: readonly DungeonPiece[] = Object.values(BUILT);
export const isDungeon = (zone: string): zone is DungeonId => Object.hasOwn(BUILT, zone);
/** Does somebody of this name live in there? A quest that leads inside means him, and not a namesake outside. */
export const livesIn = (dungeon: string, enemy: string): boolean => isDungeon(dungeon) && Object.hasOwn(BUILT[dungeon].enemies, enemy);
