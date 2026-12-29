/** Whatever lives over here and belongs to nobody: docs/FRONTLINE.md, "The country lives". */
export type { Nature, WildRow, WildWay } from './types.ts';
export { MADE_FOR, WILD_KINDS, type WildKind } from './beasts.ts';
export { WILD_POWER, natureOf, packsOf, wildPower, wildStrength } from './natures.ts';
export { TILE_M, wildTile, type Ground, type WildGroup, type WildOne } from './country.ts';
export * from './takings.ts';
export { OWN_CAMP, campSpots, whyNoCamp, type WireOwnCamp } from './camp.ts';
export { THE_GROUND } from './ground.ts';
export { GREAT_FOR, GREAT_ONES, GREAT_SPAN_MS, greatAbout, greatId, greatOf, type GreatOne, type WireGreat } from './great.ts';
export { layTrail } from './trails.ts';
export { CAVE_KINDS, FRONT_CAVES, delveLong, type CaveKind, type DelveDef, type DelvePlan } from './caves.ts';
export { dwellerId, lastId, type CavePeople } from './caveFoes.ts';
export { DELVE, FOR_SO_MANY, delveById, theDelves, type Delve } from './delves.ts';
