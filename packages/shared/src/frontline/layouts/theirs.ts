import { atan2 } from '../../exact.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import type { Good, Spot } from '../types.ts';
import { by, desk, far, keepAt, round, spot, type Desk, type Pt, type Ring, type View, type When } from './desk.ts';

/**
 * What stands there while the land is theirs: hides over tusks, stakes with the bark burnt off, skulls with a light in them. Nothing in rows,
 * everything with its mouth to a fire. When a camp has fallen its fire is out and its tents are ash; when wagons have come the ash is swept up.
 */
const swept = (v: View): boolean => v.ours && v.growth >= 1;
/** There while its people are; then what is left of it, until somebody clears it away. */
const until = (gone: (v: View) => boolean, left: StructureKind | null = null): When => (v) => (swept(v) ? false : gone(v) ? left ?? false : true);
const foe = (s: Desk, key: string, camp: number | 'captain', role: 'foot' | 'shot' | 'heavy' | 'caster' | 'beast' | 'captain', at: Pt, yaw: number, from: 0 | 1 | 2 | 3, roam: number, when: When): void => { s.foes.push({ it: { key, camp, role, x: at.x, z: at.z, yaw, from, roam }, when }); };

function camp(s: Desk, i: number, o: Spot & { r: number }): void {
  const gone = (v: View): boolean => v.ours || v.fallen.has(i), R = Math.max(9, Math.min(17, o.r)), n = R > 13 ? 5 : 4, burnt = until(gone, 'host_tent_burnt'), only = until(gone), here = (v: View): boolean => !gone(v), half = i % 2 ? 1 : -1;
  s.set('campfire', o, 0, until(gone, 'char_ring'), 1.15); s.keep(o.x, o.z, 2.4); s.things.push({ it: { key: `camp.${i}`, kind: 'fire', of: 'them', ...o }, when: here });
  s.put('bone_totem', by(o, half * 3.6, R * 0.86), o.yaw, only); s.put('war_banner', by(o, -half * 3.8, R * 0.8), o.yaw, only);
  for (let k = 0; k < n; k++) { const a = o.yaw + Math.PI + (k - (n - 1) / 2) * (3.9 / n) + s.dice(-0.12, 0.12), at = round(o, a, R * s.dice(0.56, 0.68)); s.put('war_tent', at, a + Math.PI + s.dice(-0.25, 0.25), burnt, s.dice(0.92, 1.12)); }
  // Stakes on the side one comes from, and a gap for whoever belongs here.
  for (const k of [-1, 1]) for (const j of [0, 1]) { const a = o.yaw + k * (0.62 + j * 0.44), at = round(o, a, R * 1.02); s.put('spike_wall', at, a + s.dice(-0.1, 0.1), j ? only : until(gone, 'spike_wall')); }
  const odds: readonly StructureKind[] = ['pelt_rack', 'loot_pile', 'cage', 'bone_pile', 'weapon_rack', 'log_pile', 'gibbet']; for (let k = 0; k < 4; k++) { const a = o.yaw + half * (1.5 + k * 0.5) * (k % 2 ? -1 : 1) + s.dice(-0.2, 0.2); s.put(odds[(i * 3 + k * 2) % odds.length]!, round(o, a, R * s.dice(0.4, 0.9)), a + Math.PI, k % 2 ? only : until(gone, k ? null : 'bone_pile')); }
  foe(s, `c${i}.0`, i, 'foot', round(o, o.yaw + 0.5, 3), o.yaw, 0, 2.5, here); foe(s, `c${i}.1`, i, 'foot', round(o, o.yaw + 3.4, 2.8), o.yaw + 3.4, 0, 2.5, here); foe(s, `c${i}.2`, i, 'shot', by(o, -half * 2.4, R * 0.55), o.yaw, 0, 1.5, here); foe(s, `c${i}.3`, i, i % 2 ? 'beast' : 'foot', by(o, half * 4.4, R * 0.35), o.yaw, 1, 3, here); foe(s, `c${i}.4`, i, 'heavy', round(o, o.yaw + 2.2, 3.4), o.yaw, 1, 2, here); foe(s, `c${i}.5`, i, 'caster', round(o, o.yaw - 2.4, 3.2), o.yaw, 2, 1.5, here); foe(s, `c${i}.6`, i, 'shot', by(o, half * 2.6, R * 0.7), o.yaw, 2, 1.5, here); foe(s, `c${i}.7`, i, 'heavy', by(o, 0, R * 0.9), o.yaw, 3, 1.5, here);
  s.clears.push({ it: { x: o.x, z: o.z, r: R + 2 }, when: () => true }); s.yards.push({ it: { x: o.x, z: o.z, r: R * 0.6, grade: 0.38 }, when: () => true });
}

/** What the good of the place looks like in hands that do not ask how it grows back. */
const TAKEN: Readonly<Record<Good, readonly StructureKind[]>> = { timber: ['felled', 'log_pile', 'cord_wood'], iron: ['lava_forge', 'ore_cart', 'coal_sacks'], hides: ['pelt_rack', 'pelt_rack', 'bone_pile'], stone: ['cut_stones', 'stone_sled', 'rubble'], herbs: ['basket_heap', 'herb_patch', 'watch_kettle'], grain: ['haystack', 'haystack', 'sack_heap'], salt: ['sack_heap', 'barrels', 'cart'], horn: ['bone_pile', 'pelt_rack', 'bone_pile'] };

function seat(s: Desk): void {
  const n = s.node, o = n.captain, dead = (v: View): boolean => v.dead || v.ours, only = until(dead), left = until(() => false), here = (v: View): boolean => !dead(v), high = n.ring === 4;
  // The hide of something large, on tusks; before it fires, and what he has taken.
  s.set('war_tent', by(o, 0, -4.4), o.yaw, until(dead, 'host_tent_burnt'), high ? 2 : 1.6); s.keep(o.x, o.z, 5, 8, o.yaw);
  for (const k of [-1, 1]) { s.put('ember_brazier', by(o, k * 5.6, 4.5), o.yaw, only, 1.15); s.put('bone_totem', by(o, k * 5.8, -1), o.yaw + k * 0.3, only, 1.2); s.put('war_banner', by(o, k * 5.7, 7.4), o.yaw, only, 1.1); s.put('spike_wall', by(o, k * 6.8, -6.8), o.yaw + Math.PI - k * 1.1, left); }
  s.put('spike_wall', by(o, -2.6, -9.8), o.yaw + Math.PI, left); s.put('spike_wall', by(o, 2.6, -9.8), o.yaw + Math.PI, left); s.put('loot_pile', by(o, 7.8, 2), o.yaw - 1.2, only, 1.2); s.put('cage', by(o, -8.2, 2.4), o.yaw + 0.6, left); s.put('cage', by(o, -8.4, -1), o.yaw + 1, left); s.put('gibbet', by(o, 8.4, 5.4), o.yaw - 0.6, left);
  s.things.push({ it: { key: 'captain', kind: 'cage', of: 'them', ...spot(by(o, -7, 3.4), o.yaw + 1.6) }, when: left });
  foe(s, 'captain', 'captain', 'captain', by(o, 0, 1), o.yaw, 0, 1, (v) => !dead(v)); foe(s, 'guard.0', 'captain', 'heavy', by(o, 2.8, 4), o.yaw, 0, 1, here); foe(s, 'guard.1', 'captain', 'foot', by(o, -2.8, 4), o.yaw, 0, 1.5, here); foe(s, 'guard.2', 'captain', 'shot', by(o, -4.2, 0.4), o.yaw, 1, 1.5, here); foe(s, 'guard.3', 'captain', 'caster', by(o, 4, 0.2), o.yaw, 2, 1.5, here); foe(s, 'guard.4', 'captain', 'heavy', by(o, 0, 7), o.yaw, 3, 1.5, here);
  s.clears.push({ it: { x: o.x, z: o.z, r: 12 }, when: () => true }); s.yards.push({ it: { x: o.x, z: o.z, r: 9, grade: 0.4 }, when: () => true });
}

export function theirs(node: Desk['node'], ring: Ring): Desk {
  const s = desk(node, 'theirs'), b = node.banner, held = until((v) => v.ours || v.flag !== 'them'), stands = until(() => false), strong = node.ring === 4, walled = node.ring >= 3; s.keep(b.x, b.z, 7);
  s.part('banner'); s.set('war_banner', b, b.yaw, (v) => v.flag === 'them', 1.5); for (const k of [0, 1, 2]) s.put('bone_totem', round(b, b.yaw + k * 2.1 + 1, 3.6), b.yaw + k * 2.1 + 1, held); s.things.push({ it: { key: 'banner', kind: 'banner', of: 'them', ...b }, when: (v) => v.flag === 'them' }); s.yards.push({ it: { x: b.x, z: b.z, r: 8, grade: 0.38 }, when: () => true }); s.clears.push({ it: { x: b.x, z: b.z, r: 10 }, when: () => true });
  s.part('seat'); seat(s); node.camps.forEach((c, i) => { s.part(`camp:${i}`); camp(s, i, c); });
  // Near the gates everywhere, all the way round where they mean to stay.
  s.part('wall'); const share = walled ? 1 : 0.4;
  for (const q of ring.pieces) if (q.rank < share) s[walled ? 'set' : 'put'](strong ? 'obsidian_wall' : 'spike_wall', q, q.yaw, strong ? (v) => !v.ours || v.wall === 0 || q.rank >= v.wall / 8 : (v) => (swept(v) ? false : v.flag === 'them' || q.rank * 7 % 1 < 0.55), q.s); ring.gates.forEach((g, i) => { s.set(strong ? 'obsidian_gate' : 'spike_gate', g, g.yaw, strong ? (v) => !v.ours || v.wall === 0 : stands); s.things.push({ it: { key: `foe-gate.${i}`, kind: 'gate', of: 'them', ...spot(g, g.yaw) }, when: (v) => !v.ours }); foe(s, `gate.${i}.0`, 'captain', 'foot', by(g, 2.2, 3.5), g.yaw, i ? 1 : 0, 1.5, (v) => v.flag === 'them'); foe(s, `gate.${i}.1`, 'captain', 'shot', by(g, -2.2, 3), g.yaw, i ? 2 : 1, 1.5, (v) => v.flag === 'them'); });
  if (strong) { const stood: Pt[] = []; for (const q of ring.line) { if (stood.some((p) => far(p, q) < 24) || ring.gates.some((g) => far(g, q) < 9)) continue; const d = far(ring.mid, q), t = { x: q.x + ((ring.mid.x - q.x) / d) * 2.5, z: q.z + ((ring.mid.z - q.z) / d) * 2.5 }; if (s.put('obsidian_tower', t, 0, () => true)) stood.push(q); }
    s.part('keep'); const k = keepAt(node); s.set('dark_keep', k, k.yaw, () => true, 1.15); s.keep(k.x, k.z, 9, 9, k.yaw); s.clears.push({ it: { x: k.x, z: k.z, r: 12 }, when: () => true }); }
  // Those who are not on watch: tents where there is room, each lot round its own fire.
  for (let i = 0, n = strong ? 5 : walled ? 4 : 3; i < n; i++) {
    s.part(`lot:${i}`); const at = s.room(ring.mid, 6.4, { in: ring.line, within: node.r }) ?? s.room(ring.mid, 6.4, { from: 10, within: node.r + 14 }); if (!at) continue; const open = atan2(b.x - at.x, b.z - at.z), burnt = until((v) => v.ours && v.dead, i % 2 ? 'host_tent_burnt' : null);
    s.set(i % 2 ? 'campfire' : 'ember_brazier', at, open, until((v) => v.flag !== 'them')); for (const k of [-1, 0, 1]) s.set('war_tent', round(at, open + Math.PI + k * 1.25, 4.3), open + k * 1.25, burnt, s.dice(0.9, 1.05)); s.set(TAKEN[node.good][i % 3]!, by({ ...at, yaw: open }, 4.4, 2.6), open + 0.4, stands);
    foe(s, `lot${i}.0`, 'captain', 'foot', round(at, open, 2.6), open, i ? 1 : 0, 2.5, (v) => v.flag === 'them'); foe(s, `lot${i}.1`, 'captain', i % 2 ? 'beast' : 'shot', round(at, open + 1, 3), open, i ? 2 : 1, 3, (v) => v.flag === 'them');
    s.clears.push({ it: { ...at, r: 7.4 }, when: () => true }); s.yards.push({ it: { ...at, r: 5.4, grade: 0.36 }, when: () => true });
  }
  return s;
}
