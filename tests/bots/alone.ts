import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import type { Arena, SimPlayer } from './arena.ts';
import { gap, open, ready } from './rotations.ts';

/** Whom one goes for who is alone: whoever is near; but first of all whoever shoots or sings, because he falls fast and nobody else will see to him. */
export const firstFor = (e: EnemyEntity, s: SimPlayer): number => Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z) + e.hp * 0.002 - (!process.env.BARE && (e.def.id === 'front:slinger' || e.def.id === 'front:singer') ? 14 : 0);
/**
 * What somebody does who has nobody to hold them off: a ward before it breaks him, cold round his feet and then a few steps back, the biggest one
 * put to sleep, teeth together, a bandage. True: that is what he is at in this moment. Without it a bot stands in the middle of four spears and casts.
 */
export function saveSelf(a: Arena, s: SimPlayer, e: EnemyEntity, all: readonly EnemyEntity[], walkable: (from: { x: number; z: number }, to: { x: number; z: number }) => boolean = () => true): boolean {
  const { p } = s, hp = p.hp / p.stats.maxHp, mineNow = all.filter((o) => o.target === p.id && o.state !== 'dead'), close = mineNow.filter((o) => gap(s, o) < 6 && !o.mods.stunned), has = (id: string): boolean => p.activeAuras.some((x) => x.def.id === id), can = (id: string): boolean => !!p.build.known[id] && ready(a, s, id) && !p.queued;
  if (p.classId === 'warrior') {
    const hard = mineNow.length >= 3 || hp < 0.5;
    if (can('defensive_stance') && has('defensive_stance') !== hard && a.now % 500 === 0) s.cast('defensive_stance');
    if (hp < 0.55 && mineNow.length > 0 && can('grit')) s.cast('grit');
    return false;
  }
  if (p.classId === 'ranger') {
    if (hp < 0.6 && can('field_dressing') && open(a, s)) { s.cast('field_dressing'); return true; }
    if (close.length > 0 && gap(s, close[0]!) < 3 && can('disengage') && !p.casting) { s.face(close[0]!.id); s.cast('disengage'); return true; }
    return false;
  }
  if (mineNow.length > 0 && hp < 0.92 && !has('glass_ward') && can('glass_ward') && open(a, s) && !p.casting) { s.cast('glass_ward'); return true; }
  if (close.length > 0 && (close.length > 1 || hp < 0.8) && can('frost_nova') && open(a, s) && !p.casting) { s.cast('frost_nova'); return true; }
  const rest = all.filter((o) => o !== e && !o.mods.stunned && gap(s, o) < 24 && o.def.rank !== 'boss' && o.def.rank !== 'champion').sort((x, y) => y.hp - x.hp)[0];
  if (rest && all.length > 1 && can('lull') && open(a, s) && !p.casting && close.length === 0) { s.halt(); s.cast('lull', rest.id); return true; }
  // Whoever is slowed is left standing, as far as there is ground behind one.
  const slow = close.filter((o) => gap(s, o) < 5.5 && o.activeAuras.some((x) => (x.def.id === 'frost_nova' || x.def.id === 'chilled' || x.def.id === 'rimed') && x.end > a.now + 600));
  if (slow.length > 0 && slow.length === close.length && !p.casting) {
    const cx = slow.reduce((v, o) => v + o.move.x, 0) / slow.length, cz = slow.reduce((v, o) => v + o.move.z, 0) / slow.length, away = Math.atan2(p.move.x - cx, p.move.z - cz);
    for (const t of [0, 0.5, -0.5, 1, -1]) { const to = { x: p.move.x + Math.sin(away + t) * 4, z: p.move.z + Math.cos(away + t) * 4 }; if (!walkable(p.move, to)) continue; s.walkTo(to.x, to.z); s.face(e.id); if (open(a, s)) for (const id of ['arcane_blast', 'cold_needles', 'ember_brand']) if (can(id) && gap(s, e) < 23 && !(id === 'ember_brand' && e.activeAuras.some((x) => x.def.id === id))) { s.cast(id, e.id); break; } return true; }
  }
  return false;
}
