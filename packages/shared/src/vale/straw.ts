import type { ClassId } from '../data/types.ts';
import type { EnemySpawn } from '../zones.ts';
import { TOWN } from './terrain.ts';

/** One for each trade, where its trainer can see it: the first thing one hits in one's life ought not to hit back. */
export const VALE_STRAW: readonly (EnemySpawn & { classId: ClassId })[] = ([['warrior', 38.4, 6.4], ['mage', -12.2, 16.4], ['ranger', -39.4, -13]] as const)
  .map(([classId, dx, dz]) => ({ classId, enemy: 'straw_man', x: TOWN.x + dx, z: TOWN.z + dz, roam: 0, level: 1, respawnMs: 6000 }));
