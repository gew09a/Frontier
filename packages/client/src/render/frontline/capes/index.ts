import { contHeight, NEAR_ON } from '@frontier/shared';
import { capes, onNear } from '@frontier/shared/frontline';
import { structureFeed } from '../../env/continent/feed.ts';
import { marvels } from '../../env/continent/marvels.ts';
import { southStage } from './south.ts';
import { westStage } from './west.ts';

/** The large things of the two capes beside the coast, put up once; they come with the ground of their zone and go with it. */
export function showCapes(): void {
  if (!NEAR_ON) return; marvels.add(southStage()); marvels.add(westStage());
  // Where people live the grass is trodden down, as far as it is level there: none of it runs down a wall of rock.
  const level = (q: { x: number; z: number; r: number }): boolean => { const y = contHeight(q.x, q.z); return Array.from({ length: 8 }, (_, i) => contHeight(q.x + Math.sin(i * 0.785) * q.r * 1.7, q.z + Math.cos(i * 0.785) * q.r * 1.7)).every((h) => Math.abs(h - y) < q.r * 0.9); };
  structureFeed.add({ id: 'capes', structures: () => [], yards: () => capes.capeVillages().flatMap((v) => [{ x: v.x, z: v.z, r: v.high ? 15 : 10, grade: 0.55 }, ...v.houses.filter((_h, i) => i % 2 === 0).map((h) => ({ x: h.x + Math.sin(h.yaw) * 6, z: h.z + Math.cos(h.yaw) * 6, r: 5, grade: 0.5 }))].filter(level)) });
  onNear((_t, n) => { if (n.id === 'southcape') structureFeed.trodden++; });
}
