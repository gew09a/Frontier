import { CELL_M } from '@frontier/shared';
import { SOLDIER_BODIES, homeOf, reserveMen, wornIn } from '@frontier/shared/frontline';
import { createNpc } from '../../../../sim/entities.ts';
import { stir, type LifeSource } from '../../../../sim/regions.ts';
import { nameOfPerson } from '../../../settlements/people.ts';
import { freshSoldier } from '../../war/soldiers.ts';
import { giveRole, type FrontWar } from '../../war/state.ts';

/** Who waits at the portal (shared outposts/ours/reserve.ts), as many as there are: who has gone to the line is missing here until others have come through. */
const shown = new WeakMap<FrontWar, number>(), NUMBERS = 1_000_000;
const there = (f: FrontWar): number => Math.min(reserveMen().length, Math.floor(f.war.front?.reserve ?? 0));
export const reserveLife = (f: FrontWar): LifeSource => ({
  id: 'our reserve',
  cell(cx, cz) {
    const home = homeOf(f.plan).id, figures = reserveMen().slice(0, there(f)).flatMap((p, i) => (Math.floor(p.x / CELL_M) !== cx || Math.floor(p.z / CELL_M) !== cz ? [] : [{ key: `reserve.${i}`, make: (zone: FrontWar['zone']) => {
      const e = createNpc(zone.nextId(), 'guard', nameOfPerson('reserve', `${i}`), null, p.x, p.z, p.yaw, zone.collision, { body: SOLDIER_BODIES[i % SOLDIER_BODIES.length]! }); e.worn = wornIn('crude'); e.doing = p.doing; f.soldiers.set(e.id, freshSoldier({ post: { x: p.x, z: p.z, yaw: p.yaw }, node: home, convoy: null, no: NUMBERS + i, doing: p.doing })); return giveRole(e, { job: 'soldier', node: home, key: `reserve.${i}` });
    } }])); return figures.length ? { figures } : null;
  },
});
/** Once a second. */
export function tendReserve(f: FrontWar): void { const n = there(f), was = shown.get(f); if (n === was) return; shown.set(f, n); if (was !== undefined) for (const p of reserveMen().slice(Math.min(n, was), Math.max(n, was))) stir(f.zone, p.x, p.z, 2); }
