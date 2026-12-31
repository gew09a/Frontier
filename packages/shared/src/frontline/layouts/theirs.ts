import type { StructureKind } from '../../frontier/layout.ts';
import { sizeOf, type Box } from '../../realm/boxes.ts';
import { PLACES } from '../places/kinds.ts';
import { placeOf } from '../places/types.ts';
import { groundR, sizesOf } from '../places/grounds.ts';
import { PLACE_SIZE } from '../size.ts';
import { campMen } from '../state.ts';
import type { Spot } from '../types.ts';
import { by, desk, isTown, round, spot, type Desk, type Pt, type Ring, type View, type When } from './desk.ts';
import { trampled } from './lived.ts';
import { natives } from './natives.ts';
import { slotsOn } from './squads.ts';
import type { FrontFoe } from './types.ts';

/**
 * What stands there while the land is theirs. The place itself is in natives.ts; here is what is out against us: the camps before it, their
 * banner, and whoever commands. When a camp has fallen its fire is out and its tents are ash; when wagons have come the ash is swept up.
 */
const swept = (v: View): boolean => v.ours && v.growth >= 1;
/** There while its people are; then what is left of it, until somebody clears it away. */
const until = (gone: (v: View) => boolean, left: StructureKind | null = null): When => (v) => (swept(v) ? false : gone(v) ? left ?? false : true);
const foe = (s: Desk, key: string, camp: number | 'captain', role: FrontFoe['role'], at: Pt, yaw: number, from: 0 | 1 | 2 | 3, roam: number, when: When): void => { s.foes.push({ it: { key, camp, role, x: at.x, z: at.z, yaw, from, roam }, when }); };

function camp(s: Desk, i: number, o: Spot & { r: number }): void {
  const gone = (v: View): boolean => v.ours || v.fallen.has(i), R = Math.max(9, Math.min(17, o.r)), n = R > 13 ? 5 : 4, burnt = until(gone, 'host_tent_burnt'), only = until(gone), here = (v: View): boolean => !gone(v), half = i % 2 ? 1 : -1;
  s.set('campfire', o, 0, until(gone, 'char_ring'), 1.15); s.keep(o.x, o.z, 2.4); s.things.push({ it: { key: `camp.${i}`, kind: 'fire', of: 'them', ...o }, when: here });
  s.put('vhar_post', by(o, half * 3.6, R * 0.86), o.yaw, only); s.put('vhar_banner', by(o, -half * 3.8, R * 0.8), o.yaw, until(gone, 'vhar_burnt_banner')); for (const e of [-1, 1]) s.put('vhar_torch', by(o, e * 2.2, R * 0.98), 0, only); s.put('vhar_cages', by(o, half * R * 0.86, -R * 0.12), o.yaw - half * 1.35, only); s.put('vhar_mask', by(o, -half * R * 0.5, R * 0.62), o.yaw + Math.PI, only);
  for (let k = 0; k < n; k++) { const a = o.yaw + Math.PI + (k - (n - 1) / 2) * (3.9 / n) + s.dice(-0.12, 0.12), at = round(o, a, R * s.dice(0.56, 0.68)); s.put('war_tent', at, a + Math.PI + s.dice(-0.25, 0.25), burnt, s.dice(0.92, 1.12)); }
  // Stakes on the side one comes from, and a gap for whoever belongs here.
  for (const k of [-1, 1]) for (const j of [0, 1]) { const a = o.yaw + k * (0.62 + j * 0.44), at = round(o, a, R * 1.02); s.put('field_stakes', at, a + s.dice(-0.1, 0.1), j ? only : until(gone, 'field_stakes')); }
  const odds: readonly StructureKind[] = ['pelt_rack', 'loot_pile', 'cage', 'bone_pile', 'weapon_rack', 'log_pile', 'gibbet']; for (let k = 0; k < 4; k++) { const a = o.yaw + half * (1.5 + k * 0.5) * (k % 2 ? -1 : 1) + s.dice(-0.2, 0.2); s.put(odds[(i * 3 + k * 2) % odds.length]!, round(o, a, R * s.dice(0.4, 0.9)), a + Math.PI, k % 2 ? only : until(gone, k ? null : 'bone_pile')); }
  foe(s, `c${i}.0`, i, 'foot', round(o, o.yaw + 0.5, 3), o.yaw, 0, 2.5, here); foe(s, `c${i}.1`, i, 'foot', round(o, o.yaw + 3.4, 2.8), o.yaw + 3.4, 0, 2.5, here); foe(s, `c${i}.2`, i, 'shot', by(o, -half * 2.4, R * 0.55), o.yaw, 0, 1.5, here); foe(s, `c${i}.3`, i, i % 2 ? 'beast' : 'foot', by(o, half * 4.4, R * 0.35), o.yaw, 1, 3, here); foe(s, `c${i}.4`, i, 'heavy', round(o, o.yaw + 2.2, 3.4), o.yaw, 1, 2, here); foe(s, `c${i}.5`, i, 'caster', round(o, o.yaw - 2.4, 3.2), o.yaw, 2, 1.5, here); foe(s, `c${i}.6`, i, 'shot', by(o, half * 2.6, R * 0.7), o.yaw, 2, 1.5, here); foe(s, `c${i}.7`, i, 'heavy', by(o, 0, R * 0.9), o.yaw, 3, 1.5, here);
  s.clears.push({ it: { x: o.x, z: o.z, r: R + 2 }, when: () => true }); s.yards.push({ it: { x: o.x, z: o.z, r: R * 0.6, grade: 0.38 }, when: () => true });
  // The first squad has the great fire; every other one lies beside that round one of its own, with its tents behind it. Whoever steals up on one of them has not woken the next.
  const kind = placeOf(s.node), G = groundR(kind), count = sizesOf(campMen(s.node), PLACE_SIZE[kind].squad).length, tents = by(o, half * 2.6, -R * 0.35); s.squads.push({ x: o.x, z: o.z, yaw: o.yaw, r: G, quarter: -1, camp: i, n: 0, kind: 'fire', slots: slotsOn({ x: o.x, z: o.z, yaw: o.yaw, r: G, kind: 'fire', quarter: -1, n: 0 }, []), door: tents });
  for (let k = 1; k < count; k++) {
    s.part(`camp:${i}:${k}`); const side = (k % 2 ? 1 : -1) * half, p = s.room(by(o, side * (R + G * 0.9), -R * 0.3), G + 2, { within: 16, steep: 0.28 }); if (!p) continue; const g = { ...p, yaw: o.yaw + side * 0.35 }, own: Box[] = [], fire = by(g, 0, G * 0.2);
    s.set('campfire', fire, 0, until(gone, 'char_ring'), 0.95); own.push({ ...fire, yaw: 0, ...sizeOf('campfire', 0.95) });
    for (const e of [-1, 0, 1]) { const q = by(g, e * G * 0.86, -G * (e ? 0.62 : 0.98)), yaw = g.yaw + e * -0.7; s.set('war_tent', q, yaw, burnt, s.dice(0.9, 1.05)); own.push({ ...q, yaw, ...sizeOf('war_tent', 1.05) }); }
    s.set(k % 2 ? 'weapon_rack' : 'sack_heap', by(g, -side * G * 0.95, G * 0.35), g.yaw + side * 1.3, only); s.put('field_stakes', by(g, side * G * 0.7, G * 1.05), g.yaw + side * 0.35, until(gone, 'field_stakes'));
    s.squads.push({ ...g, r: G, quarter: -1, camp: i, n: k, kind: 'sleep', slots: slotsOn({ ...g, r: G, kind: 'sleep', quarter: -1, n: k }, own), door: by(g, 0, -G * 0.5) }); s.clears.push({ it: { ...p, r: G + 2.5 }, when: () => true }); s.yards.push({ it: { ...p, r: G * 0.95, grade: 0.37 }, when: () => true });
  }
}

function seat(s: Desk): void {
  const n = s.node, o = n.captain, dead = (v: View): boolean => v.dead || v.ours, only = until(dead), left = until(() => false), here = (v: View): boolean => !dead(v), { kind, s: size = 1, hurt } = PLACES[placeOf(n)].seat, tent = kind === 'war_tent', town = isTown(n);
  // Whatever he sits before; before it fires, and what he has taken.
  const deep = sizeOf(kind).hz; s.set(kind, by(o, 0, tent ? -4.4 : -2.9 - deep), o.yaw, until(dead, hurt), size); s.keep(o.x, o.z, 5.6, 9, o.yaw); if (!tent) { const q = by(o, 0, -2.9 - deep); s.keep(q.x, q.z, sizeOf(kind, size).hx + 0.6, deep + 0.6, o.yaw); }
  for (const k of [-1, 1]) { s.put('ember_brazier', by(o, k * 5.6, 4.5), o.yaw, only, 1.15); s.put('vhar_post', by(o, k * 6.4, -1), o.yaw + k * 0.3, only, 1.2); s.put('vhar_banner', by(o, k * 5.7, 7.4), o.yaw, until(dead, 'vhar_burnt_banner'), 1); if (tent) s.put('field_stakes', by(o, k * 6.8, -6.8), o.yaw + Math.PI - k * 1.1, left); }
  if (tent) { s.put('field_stakes', by(o, -2.6, -9.8), o.yaw + Math.PI, left); s.put('field_stakes', by(o, 2.6, -9.8), o.yaw + Math.PI, left); } s.put('loot_pile', by(o, 7.8, 2), o.yaw - 1.2, only, 1.2); s.put('cage', by(o, -8.2, 2.4), o.yaw + 0.6, left); s.put('cage', by(o, -8.4, -1), o.yaw + 1, left); s.put('gibbet', by(o, 8.4, 5.4), o.yaw - 0.6, left);
  s.things.push({ it: { key: 'captain', kind: 'cage', of: 'them', ...spot(by(o, -7, 3.4), o.yaw + 1.6) }, when: left });
  foe(s, 'captain', 'captain', 'captain', by(o, 0, 1), o.yaw, 0, 1, (v) => !dead(v)); /* In the main place of a land it is not one man but three who have the say. */ foe(s, 'guard.0', 'captain', town ? 'lead' : 'heavy', by(o, 2.8, 4), o.yaw, 0, 1, here); foe(s, 'guard.1', 'captain', town ? 'lead' : 'foot', by(o, -2.8, 4), o.yaw, 0, 1.5, here); foe(s, 'guard.2', 'captain', 'shot', by(o, -4.2, 0.4), o.yaw, 1, 1.5, here); foe(s, 'guard.3', 'captain', 'caster', by(o, 4, 0.2), o.yaw, 2, 1.5, here); foe(s, 'guard.4', 'captain', 'heavy', by(o, 0, 7), o.yaw, 3, 1.5, here);
  s.clears.push({ it: { x: o.x, z: o.z, r: 12 }, when: () => true }); trampled(s, o, 8.5, [by(o, 0, 9), by(o, 7, 3), by(o, -7, 3)], 0.4);
}

/** `stands`: what of it stays when we move in, so that ours is put up round it. */
export function* theirs(node: Desk['node'], ring: Ring): Generator<void, { desk: Desk; stands: readonly Box[] }> {
  const s = desk(node, 'theirs'); if (node.ring === 0) return { desk: s, stands: [] };
  const b = node.banner, held = until((v) => v.ours || v.flag !== 'them'); s.keep(b.x, b.z, 7);
  s.part('banner'); s.set('vhar_banner', b, b.yaw, (v) => v.flag === 'them', 1.8); for (const k of [0, 1, 2]) s.put('vhar_post', round(b, b.yaw + k * 2.1 + 1, 3.6), b.yaw + k * 2.1 + 1, held); s.things.push({ it: { key: 'banner', kind: 'banner', of: 'them', ...b }, when: (v) => v.flag === 'them' }); s.clears.push({ it: { x: b.x, z: b.z, r: 10 }, when: () => true });
  s.part('seat'); seat(s); node.camps.forEach((c, i) => { s.part(`camp:${i}`); camp(s, i, c); });
  yield; return { desk: s, ...(yield* natives(s, ring)) };
}
