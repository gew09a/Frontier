import { AURAS, type Ability } from '@frontier/shared';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { saveSelf } from './alone.ts';
import type { Arena, SimPlayer } from './arena.ts';
import { gap, mine, open, ready, type Skill } from './rotations.ts';

/**
 * Somebody who shoots and has nobody in front of him, as people play that after an evening or two: the long draw first, while they do not know
 * of him yet; one thing after the other that keeps them off, never two at once; a few steps back while his feet are quicker than theirs, with
 * whatever needs no standing still; and as soon as there is time for a long one, he stands and lets it go. He knows no numbers by heart.
 * Whoever never steps aside (skill.dodge) presses the same things and stays where he is: that is saveSelf, as it always was.
 */
/** Somebody who sleeps is let sleep, and nothing wide goes off beside him. */
export const sleeps = (o: EnemyEntity): boolean => o.activeAuras.some((x) => x.def.id === 'lulled');
export const wakeful = (all: readonly EnemyEntity[]): readonly EnemyEntity[] => { const up = all.filter((o) => !sleeps(o)); return up.length ? up : all; };
const WIDE_M = 7.5;
export function wouldWake(a: Arena, s: SimPlayer, e: EnemyEntity, all: readonly EnemyEntity[]): (def: Ability) => boolean {
  const beds = all.filter((o) => o !== e && sleeps(o));
  const { p } = s, mana = p.classId === 'mage' ? p.self.res / p.self.mres : 1;
  // Below a third of her Mana she keeps the dear things for when there is more of it again.
  // With an orb in her hand she has no need to stand and draw while one of them is on his feet and after her.
  const goes = !!p.build.known.cold_needles && all.some((o) => o.target === p.id && !o.mods.stunned && gap(s, o) < 14);
  // Whoever means to sing one of them to sleep keeps the wide things for when that is done with.
  const sings = !!p.build.known.lull && all.length === 2 && beds.length === 0 && (p.self.cds.lull ?? 0) <= a.now;
  // Nobody knocks down whoever lies there already: one after the other. And whoever can run at them runs before he hooks.
  const runs = !!p.build.known.rush && (p.self.cds.rush ?? 0) <= a.now && gap(s, e) > 4;
  if (p.classId === 'warrior') return (def) => (e.mods.stunned && all.length < 3 && def.effects.some((f) => f.t === 'aura' && f.on === 'target' && AURAS[f.aura]?.stun)) || ((runs || (p.self.cds.rush ?? 0) > a.now + 12_500) && def.id === 'hook_and_haul');
  return (def) => (mana < 0.34 && def.cost > 18) || (goes && def.castMs > 500) ? true : def.area.k !== 'single' || def.effects.some((f) => f.t === 'field') ? sings || beds.some((o) => Math.min(gap(s, o), Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z)) < WIDE_M) : false;
}
interface Feet { back: boolean; /** Bearing he keeps while he goes, so that he does not run zigzag. */ way: number }
const feet = new WeakMap<SimPlayer, Feet>();
const slowedTo = (o: EnemyEntity): number => o.mods.speed;
/** Instants, best first, by class. */
const ON_THE_MOVE = { warrior: [], mage: ['arcane_blast', 'cold_needles', 'ember_brand', 'hoarfrost'], ranger: ['poison_arrow', 'volley', 'last_word', 'quick_shot'] } as const;

/** True: that is what he is doing now. 'steps': he is on the move, and his hands are free. */
export function lone(a: Arena, s: SimPlayer, e: EnemyEntity, all: readonly EnemyEntity[], skill: Skill, walkable: (from: { x: number; z: number }, to: { x: number; z: number }) => boolean = () => true): boolean | 'steps' {
  const { p } = s;
  const can = (id: string): boolean => !!p.build.known[id] && ready(a, s, id) && !p.queued;
  if (p.classId === 'warrior') {
    // The rim of the shield is for whoever casts. Where nobody does, it is for whoever stands nearest: two seconds are two seconds.
    if (can('shield_bash') && gap(s, e) < 3 && !e.mods.stunned && !all.some((o) => o.def.preferredRange > 6 && o.def.id === 'front:singer') && a.now % 250 === 0) s.cast('shield_bash', e.id);
    if (saveSelf(a, s, e, all, walkable)) return true;
    // One before him and one behind: a step back, until both are before his blade again.
    const at = (o: EnemyEntity): number => Math.atan2(o.move.x - p.move.x, o.move.z - p.move.z), mineNow = all.filter((o) => o.target === p.id && gap(s, o) < 4), other = mineNow.find((o) => o !== e && Math.cos(at(o) - at(e)) < 0.35);
    if (!skill.dodge || !other || gap(s, e) > 3 || skill.misses?.(`step${Math.floor(a.now / 2500)}`)) return false;
    const x = Math.sin(at(e)) + Math.sin(at(other)), z = Math.cos(at(e)) + Math.cos(at(other)), out = Math.hypot(x, z) < 0.3 ? at(e) + Math.PI / 2 : Math.atan2(-x, -z), to = { x: p.move.x + Math.sin(out) * 3, z: p.move.z + Math.cos(out) * 3 };
    if (!walkable(p.move, to)) return false;
    s.walkTo(to.x, to.z); return 'steps';
  }
  if (!skill.dodge) return saveSelf(a, s, e, all, walkable);
  const has = (o: EnemyEntity, id: string): boolean => o.activeAuras.some((x) => x.def.id === id && x.end > a.now + 400);
  const hp = p.hp / p.stats.maxHp, on = all.filter((o) => o.target === p.id && o.state !== 'dead'), foot = on.filter((o) => o.def.preferredRange < 6), up = foot.filter((o) => !o.mods.stunned), near = up.length ? Math.min(...up.map((o) => gap(s, o))) : Infinity;
  const f = feet.get(s) ?? { back: false, way: 0 }; feet.set(s, f);
  // Nobody has noticed him yet: the long one first.
  if (on.length === 0 && e.state !== 'combat') { const other = p.classId === 'mage' && all.length > 1 && can('lull') ? all.filter((o) => o !== e && !sleeps(o)).sort((x, y) => gap(s, x) - gap(s, y))[0] : undefined; if (other) { if (gap(s, other) > 23) { s.walkTo(other.move.x, other.move.z); return true; } if (!p.casting && open(a, s)) { s.halt(); s.cast('lull', other.id); } return true; } const long = p.classId === 'mage' ? (can('meteor') ? 'meteor' : 'firebolt') : 'aimed_shot'; if (!p.casting && gap(s, e) < 23 && can(long) && open(a, s)) { s.halt(); s.cast(long, e.id); return true; } return p.casting !== null; }
  // Milliseconds until the first of them stands before him, as anybody would guess it.
  const comes = up.length ? Math.min(...up.map((o) => (Math.max(0, gap(s, o) - 2.6) / ((o.def.chaseSpeed ?? o.def.speed) * slowedTo(o))) * 1000)) : Infinity, sees = !skill.misses?.(`back${Math.floor(a.now / 2500)}`);
  const wakes = wouldWake(a, s, e, all), wide = (id: string): boolean => { const d = mine(s, id); return d !== null && wakes(d); };
  const quick = up.filter((o) => slowedTo(o) > 0.8);
  if (p.casting) return false;
  if (p.classId === 'mage') {
    if (on.length > 0 && can('glass_ward') && open(a, s) && (near < 6 || (near === Infinity && hp < 0.9)) && !p.activeAuras.some((x) => x.def.absorb)) { s.cast('glass_ward'); return true; }
    if (quick.filter((o) => gap(s, o) < 5.6).length >= Math.min(quick.length, 2) && near < 5.6 && !wide('frost_nova') && can('frost_nova') && open(a, s)) { s.cast('frost_nova'); return true; }
    if (sees && quick.length > 0 && near < 3.4 && can('blink') && !can('frost_nova')) { away(a, s, up, f, walkable, true); s.cast('blink', null); f.back = false; return true; }
    const rest = all.filter((o) => o !== e && !o.mods.stunned && gap(s, o) < 23 && o.def.rank !== 'boss' && o.def.rank !== 'champion' && !['ember_brand', 'ablaze', 'smoulder', 'hoarfrost'].some((q) => has(o, q)))[0];
    if (rest && can('lull') && open(a, s) && comes > 1700) { s.halt(); s.cast('lull', rest.id); return true; }
  } else {
    if (hp < 0.62 && can('field_dressing') && open(a, s)) { s.cast('field_dressing'); return true; }
    if (hp < 0.35 && can('smoke_pot')) { s.cast('smoke_pot'); return true; }
    const first = [...quick].sort((x, y) => gap(s, x) - gap(s, y))[0];
    if (first && gap(s, first) < (quick.length > 1 ? 4 : 7) && can('pinning_shot') && open(a, s)) { s.cast('pinning_shot', first.id); return true; }
    if (near < 3 && quick.length > 0 && can('disengage')) { s.face(up.sort((x, y) => gap(s, x) - gap(s, y))[0]!.id); s.cast('disengage', null); f.back = false; return true; }
    if (near < 6 && !wide('jaw_trap') && can('jaw_trap') && open(a, s)) { s.cast('jaw_trap', null); return true; }
    if (quick.length > 1 && near < 8 && can('volley') && open(a, s)) { s.cast('volley', e.id); return true; }
  }
  // As long as all who are near wade, he goes; and he goes on until there is time for something long.
  const wades = up.length > 0 && up.every((o) => slowedTo(o) < 0.8 || gap(s, o) > 9);
  if (!f.back && wades && near < 6.5 && sees) f.back = true;
  if (f.back && (!wades || comes > 2300 || up.length === 0)) f.back = false;
  // One of them is nailed down beside him: out of his reach at least, and let the other one come along.
  const nailed = f.back || !sees ? [] : up.filter((o) => slowedTo(o) < 0.45 && gap(s, o) < 3.7);
  if (!f.back && nailed.length === 0) return false;
  away(a, s, f.back ? up : nailed, f, walkable);
  s.face(e.id);
  if (!s.p.self.auto || s.p.target !== e.id) s.attack(e.id);
  if (open(a, s)) for (const id of ON_THE_MOVE[p.classId]) {
    const def = mine(s, id); if (!def || !can(id) || wakes(def)) continue;
    const at = id === 'ember_brand' ? [e, ...up].find((o) => !sleeps(o) && !has(o, 'ember_brand') && gap(s, o) < 23) : id === 'poison_arrow' ? [e, ...up].find((o) => !sleeps(o) && !has(o, 'poison_arrow') && gap(s, o) < 23) : gap(s, e) < 23 ? e : undefined;
    if (at) { s.cast(id, at.id); break; }
  }
  return true;
}
/** Away from all who are near, and round rather than into the next hedge. */
function away(a: Arena, s: SimPlayer, from: readonly EnemyEntity[], f: Feet, walkable: (u: { x: number; z: number }, v: { x: number; z: number }) => boolean, jump = false): void {
  const { x, z } = s.p.move; let wx = 0, wz = 0;
  for (const o of from) { const d = Math.max(0.5, Math.hypot(x - o.move.x, z - o.move.z)); wx += (x - o.move.x) / (d * d); wz += (z - o.move.z) / (d * d); }
  const out = Math.atan2(wx, wz);
  // He keeps near to where they live, or they give him up and are whole again: from eighteen metres on he bends round, and behind him stand the next ones anyway.
  const home = from[0]?.home, far = home ? Math.hypot(x - home.x, z - home.z) : 0, inward = home ? Math.atan2(home.x - x, home.z - z) : 0;
  let best = -Infinity, way = out;
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2, step = jump ? 11 : 4, to = { x: x + Math.sin(t) * step, z: z + Math.cos(t) * step };
    if (!walkable({ x, z }, to)) continue;
    const score = Math.cos(t - out) * 2 + Math.cos(t - f.way) * 0.5 + (far > 18 ? Math.cos(t - inward) * Math.min(5, (far - 18) / 3) : 0);
    if (score > best) { best = score; way = t; }
  }
  f.way = way; s.walkTo(x + Math.sin(way) * 4, z + Math.cos(way) * 4);
}
