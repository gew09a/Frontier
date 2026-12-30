import type { Collider } from '../../world.ts';
import { standing } from '../install.ts';
import type { Frame } from './anchor.ts';
import { handsAt, lairOf, trailOf, walkAt } from './lay.ts';
import { JOBS } from './list.ts';
import { HANDLES, type HandleId } from './types.ts';

/** What the jobs want of the land: that nothing grows where somebody is to stand by something, and that one does not walk through a tent. The things themselves are the server's. */
const HOLD_M = 11, WAIT_M = 5, MARK_M = 2.5, LAIR_M = 11;
const solid = (f: Frame, look: HandleId): Collider[] => (HANDLES[look].solid > 0 ? [{ k: 'circle', x: f.x, z: f.z, r: HANDLES[look].solid, h: 1.2, tag: 'job' }] : []);
standing('jobs', () => {
  const clears: { x: number; z: number; r: number }[] = [], solids: Collider[] = [], clear = (f: { x: number; z: number }, r: number): void => { clears.push({ x: f.x, z: f.z, r }); };
  for (const j of JOBS) switch (j.kind) {
    case 'free': case 'burn': for (const f of handsAt(j)) solids.push(...solid(f, j.look)); break;
    case 'hold': clear(j.spot, j.bare ?? HOLD_M); solids.push(...solid(j.spot, j.look)); break;
    case 'walk': clear(walkAt(j, 0), WAIT_M); break;
    case 'trail': { trailOf(j).forEach((f, i, all) => { clear(f, MARK_M); if (j.last && i === all.length - 1) solids.push(...solid(f, j.last)); }); const lair = lairOf(j); if (lair) clear(lair.at, LAIR_M); break; }
  }
  return { structures: [], clears, solids };
});
