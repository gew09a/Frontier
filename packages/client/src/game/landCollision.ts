import { CONTINENT, collisionForZone, dungeonDoors, type Built, type LandCollision } from '@frontier/shared';

/**
 * What one bumps into on the continent. One for the whole session: it works itself out around the player
 * and forgets the rest, and whatever has been built since we came stays in it across a visit elsewhere.
 */
let land: LandCollision | null = null;
const watching = new Set<() => void>();

export function landCollision(): LandCollision {
  if (land) return land;
  land = collisionForZone(CONTINENT) as LandCollision;
  // The fronts of the dungeons never change: the server puts them there when it starts.
  for (const d of dungeonDoors()) land.put(d.key, d.built);
  return land;
}

/**
 * Something was built, changed or (null) torn down. Call it when the message about it comes in, with the
 * very list the server used (see buildOn in server/src/sim/building.ts). Safe wherever the player is.
 */
export function landBuilt(key: string, built: Built | null): void {
  landCollision().put(key, built);
  for (const w of watching) w();
}
export function onLandBuilt(fn: () => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; }

/** Metres around, seconds ahead, and how many frames between two rounds of forgetting. */
const NEAR_M = 70, AHEAD_S = 1.4, TIDY_FRAMES = 1800;
let frames = 0;
/** Once per frame on the continent: one cell at most, because planting one takes milliseconds. */
export function keepLandReady(x: number, z: number, vx: number, vz: number): void {
  const w = landCollision();
  if (w.warm(x, z, NEAR_M, 1) === 0) w.warm(x + vx * AHEAD_S, z + vz * AHEAD_S, 0, 1);
  if (++frames % TIDY_FRAMES === 0) w.tidy(2);
}
