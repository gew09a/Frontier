import { enemyStats } from '@frontier/shared';
import { chiefOf, PLACE_SIZE, SLIGHTLY, WAR, kindAt, lordScale, nodeOf, type NodeId, type OutpostId } from '@frontier/shared/frontline';
import { isActive } from '../../../sim/activity.ts';
import type { EnemyEntity } from '../../../sim/entities.ts';
import { outpostSpawn } from '../outposts/state.ts';
import { frontSpawn } from './people.ts';
import type { FrontWar } from './state.ts';

/**
 * Every fight of the war is made for a size of group (shared/src/frontline/size.ts). What a man of theirs is worth there stands in WAR.men, and it goes a little by who is really in the
 * fight: never below four fifths of what it is made for, never above one and a quarter. Two people do not get a village for two, and eight good ones get one.
 */
const FIGHT_M = 75;
/** For how many each is made, by what stands there: a fire is there for one alone, earthworks want three. */
const AT_POST: readonly number[] = [1, 1, 2, 3, 5];
const by = (list: readonly number[], people: number): number => { const { by: at } = WAR.men, i = at.findIndex((n) => people <= n); return list[i < 0 ? list.length - 1 : i]!; };
export const slightly = (here: number, made: number): number => Math.max(SLIGHTLY[0], Math.min(SLIGHTLY[1], here / made));
/** For whom the fight there is made in which he stands; null: he is none of ours to measure. */
function madeFor(f: FrontWar, e: EnemyEntity): { people: number; what: 'man' | 'officer' | 'captain' } | null {
  const s = frontSpawn(e.slot?.spawn), r = f.foes.get(e.id), size = (id: NodeId): number => PLACE_SIZE[kindAt(f.plan, id)].people;
  if (s) return s.picket !== undefined ? { people: PLACE_SIZE.picket.people, what: 'man' } : f.war.nodes[s.front].phase !== 'enemy' ? null : { people: s.key.startsWith('guard.') || s.captain || s.officer ? size(s.front) : size(s.front), what: s.captain ? 'captain' : s.officer || s.key.startsWith('guard.') ? 'officer' : 'man' };
  const q = outpostSpawn(e.slot?.spawn), at = (id: OutpostId): number => AT_POST[Math.min(4, Math.floor(f.war.front?.posts[id]?.built ?? 1))]!; if (q) { const c = q.chief ? chiefOf(q.outpost, Math.floor(f.war.front?.posts[q.outpost]?.built ?? 2)) : null; return c ? { people: c.people, what: 'captain' } : { people: at(q.outpost), what: 'man' }; }
  if (!r) return null;
  if (r.t === 'outpost') return { people: Math.max(1, Math.min(5, Math.round((f.war.front?.posts[r.id]?.fight?.came ?? 4) / 2.4))), what: 'man' };
  if (r.t === 'band') { const b = f.war.front?.bands.find((o) => o.id === r.band); return { people: b ? Math.max(1, Math.min(5, Math.round(b.came / 2.4))) : 2, what: 'man' }; }
  if (r.t === 'picket') return { people: PLACE_SIZE.picket.people, what: 'man' };
  if (r.t === 'raid') return { people: 3, what: 'man' };
  if (r.t === 'march') { const c = f.war.convoys.find((o) => o.id === r.convoy); return { people: c && c.count >= WAR.press.ten * 0.8 ? 10 : 5, what: 'man' }; }
  if (r.t === 'banner') { const c = f.war.nodes[r.node].contest; return { people: c?.why === 'keeping' ? (c.came ?? 0) >= WAR.press.ten ? 10 : 5 : size(r.node), what: 'man' }; }
  return r.t === 'loot' ? null : { people: nodeOf(f.plan, r.node).ring ? size(r.node) : 5, what: 'man' };
}
/** Once a second. While nobody fights him he is measured anew; in a fight more people make him tougher at the same share of health, and whoever leaves or falls does not make him weaker. */
export function measure(f: FrontWar): void {
  const { zone } = f, people = [...zone.players.values()].filter((p) => isActive(zone, p) && p.state !== 'dead'); if (!people.length) return;
  for (const e of zone.enemies.values()) {
    if (e.state === 'dead' || (e.slot === null && !f.foes.has(e.id))) continue;
    const m = madeFor(f, e); if (!m) continue;
    let here = 0, near = Infinity; for (const p of people) { const d = Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z); if (d < FIGHT_M) here++; if (d < near) near = d; }
    if (near > 160) continue;
    const k = slightly(Math.max(1, here), m.people), key = m.people * 1000 + Math.round(k * 100), calm = e.threat.entries.size === 0; if (e.measuredFor === key || (!calm && e.measuredFor !== 0 && key < e.measuredFor)) continue;
    const s = enemyStats(e.def, e.level), share = e.hp / e.stats.maxHp, q = m.what === 'man' ? { health: by(WAR.men.tough, m.people) * k, power: by(WAR.men.fierce, m.people) * Math.sqrt(k) } : lordScale(e.def.rank, m.people * k), less = m.what === 'officer' ? WAR.men.officer : { health: 1, power: 1 };
    e.stats = { ...s, maxHp: Math.round(s.maxHp * q.health * less.health), power: s.power * q.power * less.power };
    e.hp = Math.max(1, share * e.stats.maxHp); e.measuredFor = key;
  }
}
