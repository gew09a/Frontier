import type { EnemyEntity, Entity, NpcEntity } from '../../../../sim/entities.ts';
import { holdUp, isHeld } from '../../../../sim/ai/scuffle.ts';
import { emitFire, launch } from '../../../../sim/combat/effects.ts';
import type { Payload } from '../../../../sim/combat/model.ts';
import { snapshotAttacker } from '../../../../sim/combat/rules.ts';
import type { Zone } from '../../../../sim/zone.ts';
import type { FrontWar, Soldier } from '../../war/state.ts';

/** How somebody fights who stands behind our line: over it, from where he stands. He does not climb out for anybody; whoever has got in he goes for like every other soldier. */
const OVER_M = 5, IN_M = 12, BOW_M = 34, SHARE_BOW = 0.045, near: Entity[] = [];
/** Out of a man's full strength: so much less does he get behind it. */
export const COVER = 0.4;
const turn = (e: NpcEntity, yaw: number, most: number): void => { const t = Math.atan2(Math.sin(yaw - e.move.yaw), Math.cos(yaw - e.move.yaw)); e.move.yaw += Math.max(-most, Math.min(most, t)); };
/** So far beyond the works he is; less than nothing: on our side of them. */
const beyond = (s: Soldier, o: Entity): number => (o.move.x - s.post.x) * Math.sin(s.cover!.yaw) + (o.move.z - s.post.z) * Math.cos(s.cover!.yaw) - s.cover!.in;
export const isOutside = (s: Soldier, o: Entity): boolean => beyond(s, o) > -0.6;
export function foeBehind(f: FrontWar, e: NpcEntity, s: Soldier, isFoe: (o: Entity) => o is EnemyEntity): EnemyEntity | null {
  const bow = s.cover!.bow === true; let best: EnemyEntity | null = null, m = Infinity;
  for (const o of f.zone.grid.query(e.move.x, e.move.z, bow ? BOW_M : IN_M, near)) {
    if (!isFoe(o)) continue; const d = Math.hypot(o.move.x - s.post.x, o.move.z - s.post.z); if (bow ? beyond(s, o) < -9 && d > 9 : isOutside(s, o) && d > OVER_M) continue;
    const q = d + (o.id % 5) * 0.4 + (isHeld(o) && o.duel!.by !== e.id ? 5 : 0); if (q < m) { m = q; best = o; }
  }
  return best;
}
/** Whether he has him from where he stands; if so he does what there is to do. */
export function fightBehind(zone: Zone, e: NpcEntity, s: Soldier, foe: EnemyEntity): boolean {
  const bow = s.cover!.bow === true; if (!bow && !isOutside(s, foe)) return false;
  // Not where he belongs: first he goes there.
  if (Math.hypot(e.move.x - s.post.x, e.move.z - s.post.z) > 0.8) return false;
  e.state = 'combat'; e.lastCombatAt = zone.now; e.spd = 0; e.doing = null; const yaw = Math.atan2(foe.move.x - e.move.x, foe.move.z - e.move.z), d = Math.hypot(foe.move.x - e.move.x, foe.move.z - e.move.z); turn(e, yaw, 0.4); if (!bow) holdUp(zone, foe, e, 20_000, OVER_M);
  if (zone.now < s.strikeAt) return true; s.strikeAt = zone.now + (bow ? 2500 : 1700) * (0.85 + zone.rng() * 0.5); const hitAt = zone.now + (bow ? 420 + d * 26 : 280);
  emitFire(zone, e, bow ? 'quick_shot' : null, foe.id, hitAt); const share = bow ? (foe.def.rank === 'normal' ? SHARE_BOW : 0.008) : foe.def.rank === 'normal' ? 0.055 : foe.def.rank === 'elite' ? 0.022 : 0.005;
  const payload: Payload = { abil: null, school: 'physical', effects: [{ t: 'damage', base: foe.stats.maxHp * share * Math.min(1.3, s.strong), coeff: 0 }], kind: 'auto' }; launch(zone, { at: hitAt, by: { ...snapshotAttacker(e), level: foe.level, crit: 0, threat: 0 }, payload, targets: [foe.id], zone: null }); return true;
}
