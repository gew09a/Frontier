import { lessonsFor } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { school as put } from '../../packages/server/src/world/frontline/gear/dev.ts';

/** How far somebody has got over there, 1 to 20, for bots that dress people (frontline/gear/learning.ts, firsts.ts): at 1 the four things everybody begins with and no point, at 10 all there is to learn, at 16 every point there is. */
export const pointsAt = (far: number): number => Math.min(15, Math.max(0, far - 1));
export function school(p: PlayerEntity, far: number): void { const all = lessonsFor(p.classId).length; put(p, Math.min(all, Math.round((all * (far - 1)) / 9)), pointsAt(far)); }
