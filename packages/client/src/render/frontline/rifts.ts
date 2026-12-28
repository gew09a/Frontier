import { contHeight } from '@frontier/shared';
import { FRONT_PLAN, wildOf, type WireTrouble } from '@frontier/shared/frontline';
import { marvels } from '../env/continent/marvels.ts';
import { createPortal } from './portal.ts';

/** A tear is a piece of the hole we came by, with the same burning town behind it: small, as high as a house, as high as the trees. */
const SIZE = [0.27, 0.42, 0.6] as const, DEEP = 0.15;
const up = new Map<string, string>();
/** Always all the trouble there is. What it is about comes and goes with it. */
export function showRifts(list: readonly WireTrouble[]): void {
  const now = new Map(list.filter((t) => t.kind === 'rift').map((t) => [`rift:${t.id}`, t]));
  for (const id of up.keys()) if (!now.has(id)) { up.delete(id); marvels.remove(id); }
  for (const [id, t] of now) {
    // It narrows with every post that goes.
    const word = `${t.stage}.${t.left}`, p = wildOf(FRONT_PLAN, t.place);
    if (!p || up.get(id) === word) continue;
    up.set(id, word);
    const m = createPortal({ x: p.x, z: p.z, yaw: p.yaw + 0.5 }, contHeight(p.x, p.z) - DEEP), size = SIZE[Math.min(t.stage, SIZE.length - 1)]!;
    m.object.name = 'rift'; m.object.scale.set(size * (0.45 + (0.55 * t.left) / t.of), size, size); m.object.updateMatrixWorld(true);
    marvels.add({ ...m, id });
  }
}
