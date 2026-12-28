import { CELL_M, PEOPLE } from '@frontier/shared';
import { CAMP_FOLK, FRONT_HOME, FRONT_PLAN } from '@frontier/shared/frontline';
import { createNpc } from '../../sim/entities.ts';
import { addLife } from '../../sim/regions.ts';
import type { FrontPart } from './settle.ts';

/** Metres round the banner of the camp where nobody of theirs comes. */
const PEACE_M = 75;
/** The people of the camp before the portal (shared/frontline/camp.ts), and the peace round it. */
export const firstCamp: FrontPart = {
  id: 'first camp',
  settle(zone) {
    const home = FRONT_HOME;
    zone.safe = [{ node: null, x: home.banner.x, z: home.banner.z, r: PEACE_M, town: true }, { node: null, x: FRONT_PLAN.portal.x, z: FRONT_PLAN.portal.z, r: 30, town: true }];
    addLife(zone, {
      id: 'first camp',
      cell: (cx, cz) => {
        const figures = CAMP_FOLK.filter((d) => Math.floor(d.x / CELL_M) === cx && Math.floor(d.z / CELL_M) === cz)
          .map((d) => ({ key: d.id, make: (z: typeof zone) => createNpc(z.nextId(), 'person', d.name, null, d.x, d.z, d.yaw, z.collision, { person: PEOPLE[d.id] }) }));
        return figures.length ? { figures } : null;
      },
    });
  },
};
