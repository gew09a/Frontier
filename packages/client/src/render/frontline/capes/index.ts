import { NEAR_ON } from '@frontier/shared';
import { capes, onNear } from '@frontier/shared/frontline';
import { structureFeed } from '../../env/continent/feed.ts';
import { marvels } from '../../env/continent/marvels.ts';
import { southStage } from './south.ts';

/** The large things of the two capes beside the coast, put up once; they come with the ground of their zone and go with it. */
export function showCapes(): void {
  if (!NEAR_ON) return; marvels.add(southStage());
  // Where people live the grass is trodden down.
  structureFeed.add({ id: 'capes', structures: () => [], yards: () => capes.capeVillages().flatMap((v) => [{ x: v.x, z: v.z, r: v.high ? 15 : 10, grade: 0.55 }, ...v.houses.filter((_h, i) => i % 2 === 0).map((h) => ({ x: h.x + Math.sin(h.yaw) * 6, z: h.z + Math.cos(h.yaw) * 6, r: 6, grade: 0.5 }))]) });
  onNear((_t, n) => { if (n.id === 'southcape') structureFeed.trodden++; });
}
