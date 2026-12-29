import type { AuraDef, EnemyAbilityDef } from '../data/types.ts';
import type { EnemyDef } from '../data/enemies.ts';
import { ABBEY } from './abbey/index.ts';
import { MILL } from './sunken_mill/index.ts';
import { GALE } from './stormglass_light/index.ts';
import { hallPieces } from '../frontline/halls/pieces.ts';
import type { HallZone } from '../frontline/halls/types.ts';
import { AT_HOME } from '../which.ts';
import type { DungeonDef } from './types.ts';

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
const OF_THE_ALDERMARK = {
  drowned_abbey: ABBEY,
  sunken_mill: MILL,
  stormglass_light: GALE,
} satisfies Record<string, DungeonPiece>;
type Old = typeof OF_THE_ALDERMARK;
/** The second world has halls of its own (frontline/halls/), made of these; the Aldermark never hears of them. */
export const BUILT = (AT_HOME ? OF_THE_ALDERMARK : { ...OF_THE_ALDERMARK, ...hallPieces() }) as Old & Readonly<Record<HallZone, DungeonPiece>>;

export type DungeonId = keyof Old | HallZone;
/** Whoever lives in any of them. */
export type DungeonEnemyId = { [D in keyof Old]: keyof Old[D]['enemies'] & string }[keyof Old];

export const DUNGEON_IDS = Object.keys(BUILT) as DungeonId[];
export const PIECES_BUILT: readonly DungeonPiece[] = Object.values(BUILT);
export const isDungeon = (zone: string): zone is DungeonId => Object.hasOwn(BUILT, zone);
/** Does somebody of this name live in there? A quest that leads inside means him, and not a namesake outside. */
export const livesIn = (dungeon: string, enemy: string): boolean => isDungeon(dungeon) && Object.hasOwn(BUILT[dungeon].enemies, enemy);
