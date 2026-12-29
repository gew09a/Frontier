import { lessonsFor } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { school as put } from '../../packages/server/src/world/frontline/gear/dev.ts';

/** How far somebody has got over there, 1 to 20, for bots that dress people: at 1 the four things everybody begins with, at 10 all there is to learn; and as many points for talents, at most fifteen (frontline/gear/learning.ts, firsts.ts). */
export function school(p: PlayerEntity, far: number): void { const all = lessonsFor(p.classId).length; put(p, Math.min(all, Math.round((all * (far - 1)) / 9)), Math.min(15, far)); }
