import { enemyStats } from '@frontier/shared';
import { lordScale } from '@frontier/shared/frontline';
import { isActive } from '../../../sim/activity.ts';
import { frontSpawn } from './people.ts';
import type { FrontWar } from './state.ts';

/** Metres round him within which somebody is his business. */
const CROWD_M = 70;
/** Once a second: whoever commands at a place is as tough as those who have come for him. While nobody fights him he is measured anew; in a fight more people make him tougher at the same share of health, and whoever leaves or falls does not make him weaker (as with the old world's bosses, world/siegeBoss.ts). */
export function tendLords(f: FrontWar): void {
  const { zone } = f;
  if (!Object.values(f.war.nodes).some((n) => n.captain === 'out')) return;
  for (const e of zone.enemies.values()) {
    if (e.state === 'dead' || !frontSpawn(e.slot?.spawn)?.captain) continue;
    let people = 0; for (const p of zone.players.values()) if (isActive(zone, p) && Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < CROWD_M) people++;
    people = Math.max(1, people);
    const calm = e.threat.entries.size === 0;
    if (e.measuredFor === people || (!calm && people < e.measuredFor)) continue;
    const k = lordScale(e.def.rank, people), s = enemyStats(e.def, e.level), share = calm ? 1 : e.hp / e.stats.maxHp;
    e.stats = { ...s, maxHp: Math.round(s.maxHp * k.health), power: s.power * k.power };
    e.hp = Math.max(1, share * e.stats.maxHp); e.measuredFor = people;
  }
}
