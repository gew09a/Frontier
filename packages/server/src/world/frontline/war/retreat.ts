import { frontOf, nextSite } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import type { EnemyEntity } from '../../../sim/entities.ts';
import { removeEntity, type Zone } from '../../../sim/zone.ts';
import { nearestTo, type FrontWar } from './state.ts';

/** Whoever of theirs is still about where our line has come to (shared frontline/haunts/theirs.ts) picks up what he has and goes, to the nearest fire that is still theirs; whoever is in a fight first ends it. Once nobody sees him any more he is gone. */
const PACE = 4, GONE_M = 75, FAR_M = 220, /** After so long he goes whoever looks. */ LAST_MS = 120_000, all = new WeakMap<Zone, Map<number, number>>();
const leaving = (zone: Zone): Map<number, number> => { let m = all.get(zone); if (!m) all.set(zone, m = new Map()); return m; };
export function goesHome(f: FrontWar, e: EnemyEntity): void { leaving(f.zone).set(e.id, f.zone.now); e.awakeUntil = Infinity; }
/** Once a second. */
export function tendRetreat(f: FrontWar): void {
  const { zone } = f, m = leaving(zone); if (!m.size) return; const q = frontOf(f.plan, f.war);
  for (const [id, since] of m) {
    const e = zone.enemies.get(id); if (!e || e.state === 'dead') { m.delete(id); continue; }
    if (e.threat.entries.size > 0 || (e.duel && e.duel.until > zone.now)) continue;
    if (nearestTo(zone, e.move.x, e.move.z) > GONE_M || zone.now - since > LAST_MS) { removeEntity(zone, id); m.delete(id); continue; }
    if (e.march && !e.march.arrived) continue;
    const { x, z } = e.move, home = f.plan.portal, d = Math.hypot(x - home.x, z - home.z) || 1, next = q && nextSite(q, x + ((x - home.x) / d) * 60, z + ((z - home.z) / d) * 60, 'theirs', true), to = next && next.far < FAR_M ? next : { x: x + ((x - home.x) / d) * FAR_M, z: z + ((z - home.z) / d) * FAR_M };
    e.march = { path: [{ x, z }, { x: to.x, z: to.z }], next: 1, aside: ((id % 5) - 2) * 1.1, arrived: false, siege: 'busy:gone', patrol: false, run: PACE + (id % 4) * 0.2, gate: 0, yard: null, prowlAt: 0 }; e.home.x = to.x; e.home.z = to.z; requestState(e, 'march');
  }
}
