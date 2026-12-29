import { atan2 } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, type Box } from '../../realm/boxes.ts';
import { depthAt } from '../../realm/ground.ts';
import { by, far, round, type Desk, type Pt, type Ring, type View, type When } from './desk.ts';

/**
 * What makes a village out of houses: ground that people have walked on for longer than anybody remembers, fences from one house to the next,
 * hides hung up to dry, painted posts by the road. Comes last, when all that has to be kept free is known: nothing here stands in a road, before a
 * door, in a gate or on anybody's toes, and no fence is without a gap that a cart fits through.
 */
export interface Lived { readonly o: Pt & { yaw: number }; /** Room it has. */ readonly r: number; /** Before its door. */ readonly door: Pt }
const yard = (s: Desk, x: number, z: number, r: number, grade: number, when: When): void => { s.yards.push({ it: { x, z, r, grade }, when }); };

/** Beaten by feet and by no plan: from here to there, round whatever stands in between. */
export function path(s: Desk, a: Pt, b: Pt, solid: readonly Box[], w = 1.2, when: When = () => true, grade = 0.35): void {
  const L = far(a, b); if (L < 3.5) return; const nx = (b.z - a.z) / L, nz = -(b.x - a.x) / L, on = (t: number, k: number): Pt => { const q = 4 * t * (1 - t) * k * L; return { x: a.x + (b.x - a.x) * t + nx * q, z: a.z + (b.z - a.z) * t + nz * q }; }, first = s.rng() < 0.5 ? 1 : -1;
  /* Only what the widest of these bends could come near. */ const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, reach = L * 0.5 + L * 0.42 + 10, about = solid.filter((q) => Math.abs(q.x - mx) < reach && Math.abs(q.z - mz) < reach);
  let best = 0.1 * first, least = Infinity; for (const m of [0.08, -0.08, 0.17, -0.17, 0.28, -0.28, 0.42, -0.42]) { let cost = Math.abs(m) * 3; for (let t = 0.08; t < 0.95; t += 0.07) { const p = on(t, m * first); if (about.some((q) => Math.abs(q.x - p.x) < 12 && Math.abs(q.z - p.z) < 12 && beyondBox(q, p.x, p.z) < 0.7)) cost += 2; if (depthAt(p.x, p.z) > 0.15) cost += 4; } if (cost < least) { least = cost; best = m * first; } }
  const n = Math.max(2, Math.round((L * (1 + best * best * 2)) / 1.7)); for (let i = 0; i <= n; i++) { const p = on(i / n, best); if (contRoadDistance(p.x, p.z) < -0.4 || depthAt(p.x, p.z) > 0.1) continue; yard(s, p.x + s.dice(-0.3, 0.3), p.z + s.dice(-0.3, 0.3), w * s.dice(0.78, 1.3), grade, when); }
}
/** Where many stand and few in the same place: a middle, and lobes toward wherever they come from. */
export function trampled(s: Desk, o: Pt, r: number, toward: readonly Pt[], grade = 0.38, when: When = () => true): void {
  yard(s, o.x, o.z, r * 0.62, grade, when); toward.forEach((t, i) => { const a = atan2(t.x - o.x, t.z - o.z) + s.dice(-0.25, 0.25), d = r * s.dice(0.55, 0.85), p = round(o, a, d), q = round(o, a + (i % 2 ? 0.5 : -0.5), r * s.dice(0.9, 1.25)); yard(s, p.x, p.z, r * s.dice(0.3, 0.46), grade - 0.03, when); yard(s, q.x, q.z, r * s.dice(0.12, 0.24), grade - 0.04, when); });
}

export function lived(s: Desk, ring: Ring, homes: readonly Lived[], o: { readonly spots: readonly Pt[]; readonly hearth: Pt | null; readonly solid: readonly Box[]; readonly there: (v: View) => boolean; /** Points of its lanes, if it has any. */ readonly lanes?: readonly Pt[]; /** They stand wall to wall: nobody has room for a fence, and every door is on a lane. */ readonly tight?: boolean; readonly racks: number; readonly mast: number; readonly pens: number }): void {
  const n = s.node, b = n.banner, { spots, hearth, there } = o, gone: When = (v) => there(v);
  // Whoever stands or works somewhere keeps his ground, and so does every door.
  const feet: Pt[] = [...s.foes.flatMap(({ it }) => [it, ...(it.route ?? [])]), ...s.people.map(({ it }) => it), ...homes.map((h) => h.door), ...homes.map((h) => by({ ...h.door, yaw: h.o.yaw }, 0, 1.6))], free = (q: Box): boolean => feet.every((p) => Math.abs(q.x - p.x) > 12 || Math.abs(q.z - p.z) > 12 || beyondBox(q, p.x, p.z) > 0.75);
  const put = (kind: StructureKind, at: Pt, yaw: number, when: When = gone, size = 1): boolean => { const f = sizeOf(kind, size); if (!free({ x: at.x, z: at.z, yaw, ...f })) return false; return s.put(kind, at, yaw, when, size) !== null; };

  // ── The ground ──
  s.part('trodden'); const ways = [...ring.gates].slice(0, 4); trampled(s, b, 9.5, [...ways, n.captain, n.yard, ...(hearth ? [hearth] : [])]);
  const near = (p: Pt): Pt => { const c = [b, ...(hearth ? [hearth] : []), ...spots, ...ways, ...(o.lanes ?? [])]; return c.reduce((m, q) => (far(q, p) < far(m, p) ? q : m), b); };
  path(s, b, by(n.captain, 0, 4), o.solid, 1.6); path(s, b, n.yard, o.solid, 1.5); if (hearth) path(s, b, hearth, o.solid, 1.5); for (const g of ways) if (contRoadDistance(b.x, b.z) > 2) path(s, b, g, o.solid, 1.5);
  for (const p of n.plots) path(s, by(p, 0, p.d / 2), near(p), o.solid, 1.2); for (const c of n.camps) path(s, c, near(c), o.solid, 1.1);
  if (!o.tight) homes.forEach((h, i) => { path(s, h.door, near(h.door), o.solid); yard(s, h.door.x, h.door.z, 1.9, 0.36, () => true); if (i % 2 === 0) { const m = homes.filter((q) => q !== h).sort((p, q) => far(p.o, h.o) - far(q.o, h.o))[0]; if (m && far(m.o, h.o) < 30) path(s, h.door, m.door, o.solid, 0.95); } });

  // ── From house to house ──
  s.part('fences'); const tied = new Set<string>();
  if (!o.tight) homes.forEach((h, i) => {
    const m = homes.map((q, k) => ({ q, k, d: far(q.o, h.o) })).filter(({ k, d }) => k !== i && d < 27 && d > h.r + 3 && !tied.has(`${Math.min(i, k)}.${Math.max(i, k)}`)).sort((p, q) => p.d - q.d)[0]; if (!m) return; tied.add(`${Math.min(i, m.k)}.${Math.max(i, m.k)}`);
    // Between their backs and not between their doors.
    const A = by(h.o, 0, -h.r * 0.35), B = by(m.q.o, 0, -m.q.r * 0.35), L = far(A, B), a = atan2(B.x - A.x, B.z - A.z), from = h.r * 0.62, to = L - m.q.r * 0.62, count = Math.floor((to - from) / 3.95), gap = count > 1 ? Math.floor(s.rng() * count) : -1; for (let k = 0; k < count; k++) if (k !== gap) put('vhar_fence', round(A, a, from + (k + 0.5) * ((to - from) / count)), a + Math.PI / 2 + s.dice(-0.07, 0.07));
  });
  // A corner behind every other house for whatever must not get out at night.
  if (!o.tight) homes.forEach((h, i) => { if (i % 2) return; const e = s.rng() < 0.5 ? 1 : -1, d = h.r + 1.6; put('vhar_fence', by(h.o, e * d, -h.r * 0.5), h.o.yaw + Math.PI / 2 + s.dice(-0.1, 0.1)); put('vhar_fence', by(h.o, e * (d - 2.2), -h.r * 0.5 - 2.6), h.o.yaw + s.dice(-0.12, 0.12)); put((['bone_pile', 'dung_heap', 'haystack', 'trough'] as const)[i % 4]!, by(h.o, e * (d - 2.4), -h.r * 0.5 - 0.6), s.rng() * 6, gone, 0.85); });

  // ── What one sees of it from afar, and by the road ──
  s.part('signs'); for (let i = 0; i < o.mast; i++) { const at = i ? homes[(i * 5) % Math.max(1, homes.length)]?.o ?? b : hearth ?? b; for (let k = 0; k < 40; k++) { const p = round(at, s.rng() * 6.28, (i ? 5.5 : 5) + k * 0.22); if (far(p, b) > 8.5 && contRoadDistance(p.x, p.z) > 2.2 && put('vhar_mast', p, atan2(b.x - p.x, b.z - p.z) + (contRoadDistance(b.x, b.z) > 0 ? 0.3 : 0), (v) => there(v) && v.flag !== 'us')) break; } }
  const beside = (p: Pt, from: number): Pt | null => { for (let k = 0; k < 24; k++) for (const d of [3.4, 4.4, 5.6, 7]) { const q = round(p, from + k * 0.2618, d), e = contRoadDistance(q.x, q.z); if (e > 1.3 && e < 2.5) return q; } return null; };
  spots.filter((p) => far(p, b) > 30).forEach((p, i) => { const a = atan2(p.x - b.x, p.z - b.z), out = far(p, n) > 66, one = beside(p, a + (i % 2 ? 1.2 : -1.6)); if (one) put('vhar_post', one, a + s.dice(-0.4, 0.4)); if (out && one) { const two = beside(p, atan2(p.x - one.x, p.z - one.z) - 0.3); if (two && far(two, one) > 4) { put('vhar_post', two, a + s.dice(-0.4, 0.4)); put('bone_pile', round(two, a + 1.6, 1.8), s.rng() * 6, gone, 0.8); } } });
  // Pens beside the way in, open to the back: the first thing of theirs one comes past is their beasts' and not their soldiers'.
  s.part('pens'); let pens = 0; for (const [i, p] of spots.filter((q) => far(q, b) > 40).entries()) { if (pens >= o.pens) break; for (const turn of [0, 2.6]) {
    const one = beside(p, atan2(p.x - b.x, p.z - b.z) + (i % 2 ? 2.2 : -0.6) + turn); if (!one) continue; const h = 0.7, away = atan2(contRoadDistance(one.x + h, one.z) - contRoadDistance(one.x - h, one.z), contRoadDistance(one.x, one.z + h) - contRoadDistance(one.x, one.z - h)), at = { ...round(one, away, 1.1), yaw: away }; let stood = 0;
    for (const k of [-1, 0, 1]) if (put('vhar_fence', by(at, k * 4.05, Math.abs(k) * 0.35), away + k * 0.16)) stood++; if (stood < 2) continue; for (const k of [-1, 1]) put('vhar_fence', by(at, k * 6.2, 2.6), away + Math.PI / 2 + k * 0.12);
    put(pens % 2 ? 'vhar_hide' : 'haystack', by(at, -2.6, 4.2), away + 2.8); put(pens % 2 ? 'haystack' : 'trough', by(at, 1.6, 3.4), away + 0.3); put('dung_heap', by(at, 3.6, 5.4), 0, gone, 0.8); yard(s, by(at, 0, 3.6).x, by(at, 0, 3.6).z, 4.4, 0.34, () => true); pens++; break;
  } }
  // About the open ground in the middle, on the side away from the road, where it looked as if somebody had mown.
  const open = atan2(b.x - n.captain.x, b.z - n.captain.z); for (let i = 0, k = 0; i < 16 && k < 7; i++) { const a = open + 1.3 + i * 0.29 + s.dice(-0.1, 0.1), p = round(b, a, s.dice(9.4, 13.5)); if (contRoadDistance(p.x, p.z) < 1.6) continue; if (put((['vhar_post', 'vhar_hide', 'vhar_post', 'ember_brazier', 'carved_post', 'vhar_post', 'vhar_hide'] as const)[k]!, p, a + Math.PI + s.dice(-0.3, 0.3), (v) => there(v) && v.flag !== 'us')) k++; }

  // ── Work that hangs about ──
  s.part('racks'); let hung = 0; for (let i = 0; i < 60 && hung < o.racks; i++) { const h = homes[i % Math.max(1, homes.length)]; if (!h) break; const a = s.rng() * 6.28, p = round(h.o, a, h.r + 1.2 + s.rng() * 4); if (far(p, b) < 9 || contRoadDistance(p.x, p.z) < 1.2) continue; if (put((['vhar_hide', 'pelt_rack', 'vhar_hide', 'log_pile', 'vhar_hide', 'sack_heap', 'bone_pile', 'basket_heap'] as const)[hung % 8]!, p, a + s.dice(-0.5, 0.5), gone, 1)) { yard(s, p.x, p.z, 1.6, 0.34, gone); hung++; } }
}
