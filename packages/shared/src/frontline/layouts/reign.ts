import { atan2 } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { placeOf, type PlaceKind } from '../places/types.ts';
import { by, far, round, type Desk, type Pt, type Ring, type View, type When } from './desk.ts';
import { mainGate } from './streets.ts';

/**
 * What says whose land it is, for eighty years now: long red cloth at every way in, tusks over the road, fire along it, faces on posts round a stone, cages. It comes on top
 * of whatever a place is built of, and by rank: a watch has a banner and a cage, a village a stone on its square, the war camp a fire that never goes out and a drum, a town
 * a mountain of steps. Every number of how much stands where is in RANK. When our banner goes up the cloth burns; when our wagons have come all of it is gone, but for what
 * is of stone, and that is cold (stepped.ts).
 */
export interface Rank {
  /** Over the road before the gate one comes to first. */ readonly arch: 'vhar_tusk_gate' | 'vhar_great_tusk_gate'; /** Pairs of torches along the road there, and along every other. */ readonly lit: readonly [main: number, other: number];
  /** What they gather round, and how much ground that wants. */ readonly heart: 'vhar_altar' | 'vhar_pyre' | 'vhar_cages'; readonly r: number; /** Posts with faces in a ring round it. */ readonly faces: number;
  readonly cages: number; readonly drum: boolean; /** High fires at the way in. */ readonly towers: number; /** Banners behind its wall, all the way round: one for so many lengths of it. 0: none. */ readonly every: number; /** Lines of teeth and rags over the ways in. */ readonly lines: number; /** Single posts, tusks, chains about the houses. */ readonly odds: number;
}
export const RANK: Readonly<Record<PlaceKind, Rank>> = {
  post: { arch: 'vhar_tusk_gate', lit: [2, 1], heart: 'vhar_cages', r: 4.6, faces: 3, cages: 0, drum: false, towers: 0, every: 7, lines: 1, odds: 3 },
  works: { arch: 'vhar_tusk_gate', lit: [2, 1], heart: 'vhar_altar', r: 4.4, faces: 5, cages: 1, drum: false, towers: 1, every: 8, lines: 2, odds: 5 },
  village: { arch: 'vhar_tusk_gate', lit: [3, 2], heart: 'vhar_altar', r: 4.8, faces: 6, cages: 1, drum: false, towers: 2, every: 0, lines: 3, odds: 8 },
  warcamp: { arch: 'vhar_great_tusk_gate', lit: [4, 3], heart: 'vhar_pyre', r: 11.6, faces: 9, cages: 3, drum: true, towers: 2, every: 5, lines: 2, odds: 8 },
  town: { arch: 'vhar_great_tusk_gate', lit: [5, 3], heart: 'vhar_altar', r: 4.8, faces: 6, cages: 2, drum: true, towers: 1, every: 0, lines: 3, odds: 8 },
};
/** While it is theirs, and until our wagons have come: `burnt` from when our banner stands there. */
export const ruled = (burnt: StructureKind | boolean): When => (v: View) => (v.ours && v.growth >= 1 ? false : v.flag === 'us' ? burnt : true);
type At = Pt & { yaw: number };
export interface Heart { readonly at: At; readonly kind: Rank['heart']; readonly r: number }

/** The ground of what they gather round, and of the drum: before any house is put down, because no house would leave that much. */
export function hearts(s: Desk, ring: Ring): { readonly heart: Heart | null; readonly drum: At | null } {
  const n = s.node, b = n.banner, rank = RANK[placeOf(n)]; s.part('heart');
  const free = (r: number, from: number, within: number): Pt | null => s.room(b, r, { from, within, in: ring.line, steep: 0.24 }), p = free(rank.r, 8.5, 30) ?? free(rank.r, 8.5, 60), at = p && { ...p, yaw: atan2(b.x - p.x, b.z - p.z) }; if (!at) return { heart: null, drum: null };
  s.part('drum'); const d = rank.drum ? s.room(at, 4.6, { from: rank.r + 4, within: rank.r + 26, in: ring.line, steep: 0.24 }) : null; return { heart: { at, kind: rank.heart, r: rank.r }, drum: d && { ...d, yaw: atan2(b.x - d.x, b.z - d.z) } };
}

/** On the road so far out of a gate, and square to it. Null: there is none there. */
function onRoad(g: At, out: number): At | null {
  let o: Pt | null = null, least = -0.6; for (let k = -18; k <= 18; k++) { const p = round(g, g.yaw + k * 0.05, out), e = contRoadDistance(p.x, p.z) + Math.abs(k) * 0.004; if (e < least) { least = e; o = p; } } if (!o) return null;
  const c = o; let yaw = g.yaw, best = Infinity; for (let k = -14; k <= 14; k++) { const a = g.yaw + k * 0.07, e = [-6, -3, 3, 6].reduce((m, r) => { const p = round(c, a, r); return m + contRoadDistance(p.x, p.z); }, 0) + Math.abs(k) * 0.01; if (e < best) { best = e; yaw = a; } } return { ...c, yaw };
}

/** Piece by piece, as everything a place is laid out with (layouts/index.ts). */
export function* reign(s: Desk, ring: Ring, h: ReturnType<typeof hearts>, o: { readonly doors: readonly Pt[]; readonly lanes: readonly Pt[]; readonly homes: readonly (Pt & { r: number })[]; /** Lengths of the wall within, and which of the outer one has come down. */ readonly inner: readonly (At & { s: number })[]; readonly breach: number | null }): Generator<void> {
  const n = s.node, kind = placeOf(n), rank = RANK[kind], on = ruled(true), cloth = ruled('vhar_burnt_banner'), gone = ruled(false), main = mainGate(n, ring.gates);
  const feet: Pt[] = [...s.foes.flatMap(({ it }) => [it, ...(it.route ?? [])]), ...s.people.map(({ it }) => it), ...o.doors, ...s.things.map(({ it }) => it), ...s.squads.flatMap((q) => [...q.slots, q.door])].map(({ x, z }) => ({ x, z }));
  /** Whether something of this size may stand there: on dry ground, on nobody's toes, in no lane, no door and no wall. */
  const open = (b: Box, lane = 1.5): boolean => { const R = b.hx + b.hz + 3; return !s.boxes.some((q) => Math.abs(q.x - b.x) < 30 && Math.abs(q.z - b.z) < 30 && touch(q, b, 0.25)) && feet.every((p) => Math.abs(p.x - b.x) > R || Math.abs(p.z - b.z) > R || beyondBox(b, p.x, p.z) > 0.8) && o.lanes.every((p) => Math.abs(p.x - b.x) > R || Math.abs(p.z - b.z) > R || beyondBox(b, p.x, p.z) > lane) && depthAt(b.x, b.z) < 0.25 && unevenness(b.x, b.z, Math.max(1, b.hx, b.hz)) < 1 + Math.max(b.hx, b.hz) * 0.4; };
  const put = (k: StructureKind, at: Pt, yaw: number, when: When, size = 1, lane = 1.5): boolean => { const b: Box = { x: at.x, z: at.z, yaw, ...sizeOf(k, size) }; if (contRoadDistance(at.x, at.z) < Math.min(b.hx, b.hz) + 0.55 || !open(b, lane)) return false; s.set(k, at, yaw, when, size); s.boxes.push(b); return true; };
  /** Something one goes through: only its feet stand on the ground. */
  const over = (k: 'vhar_tusk_gate' | 'vhar_great_tusk_gate' | 'vhar_streamers', at: At, clear: number, foot: number, when: When): boolean => { const legs = [-1, 1].map((e): Box => ({ ...by(at, e * (clear + foot), 0), yaw: at.yaw, hx: foot, hz: 0.8 })); if (legs.some((q) => contRoadDistance(q.x, q.z) < foot + 0.3 || !open(q, 0.6))) return false; s.set(k, at, at.yaw, when); s.boxes.push(...legs); return true; };

  // ── What they gather round ──
  if (h.heart) {
    const { at, r } = h.heart, great = h.heart.kind === 'vhar_pyre', c = h.heart.kind; s.part('gathering');
    s.set(c, great ? by(at, 0, -1.2) : at, at.yaw, great ? (v) => (v.ours || v.flag === 'us' ? 'vhar_pyre_cold' : true) : c === 'vhar_altar' ? ruled('rubble') : gone);
    // Faces in half a ring behind it, looking at whoever lies there; open to the side from which people come.
    for (let i = 0; i < rank.faces; i++) { const a = at.yaw + Math.PI + (rank.faces > 1 ? (i / (rank.faces - 1) - 0.5) * (great ? 4.6 : 3.7) : 0), p = round(at, a, great ? r + 0.4 : r - 0.6), q: Box = { ...p, yaw: a, hx: 0.4, hz: 0.4 }; if (contRoadDistance(p.x, p.z) > 1 && feet.every((f) => far(f, p) > 1.1)) { s.set('vhar_mask', p, a + Math.PI, gone); s.boxes.push(q); } }
    for (const e of [-1, 1]) { put('vhar_torch', by(at, e * (r - 0.7), r * 0.62), 0, gone, 1.1); put('vhar_banner', by(at, e * (great ? 8.6 : 3.4), -(r + 1.6)), at.yaw, cloth, great ? 1.25 : 1); put('vhar_shackles', by(at, e * (r + 0.6), 1.2), at.yaw + e * 0.5, gone); } if (!great && c !== 'vhar_cages') put('bone_pile', by(at, r * 0.75, -r * 0.45), 1, gone, 0.8);
    s.clears.push({ it: { x: at.x, z: at.z, r: r + 2 }, when: () => true }); s.yards.push({ it: { x: at.x, z: at.z, r: r * 1.05, grade: 0.38 }, when: () => true });
  }
  if (h.drum) { const d = h.drum; s.set('vhar_drum', d, d.yaw, gone); for (const e of [-1, 1]) put('vhar_mask', by(d, e * 4.4, 1.4), d.yaw, gone); s.clears.push({ it: { x: d.x, z: d.z, r: 6 }, when: () => true }); s.yards.push({ it: { x: d.x, z: d.z, r: 4.6, grade: 0.37 }, when: () => true }); }

  yield;
  // ── The ways in ──
  s.part('ways in'); ring.gates.forEach((g, i) => {
    const first = i === main, great = kind === 'town' || kind === 'warcamp'; let hung = 0;
    for (const e of [-1, 1]) for (const [r, a] of [[kind === 'town' ? 8.4 : 7, 3], [kind === 'town' ? 9.6 : 8.4, 4.4], [6.2, 7.6]] as const) if (put('vhar_banner', by(g, e * r, a), g.yaw, cloth, first ? 1.65 : 1.3)) { hung++; break; }
    // The tusks stand where the road is by then: as near as whatever lies before the gate allows. No other place on it is a way in more than this one.
    if (first) for (const d of kind === 'town' ? [31, 34, 37, 28, 41, 45] : [15, 17, 13, 19, 22, 26, 30]) { const p = onRoad(g, d); if (p && (rank.arch === 'vhar_great_tusk_gate' ? over(rank.arch, p, 4.2, 1.1, gone) : over(rank.arch, p, 3.1, 0.65, gone))) { for (const e of [-1, 1]) { put('vhar_spikes', by(p, e * (great ? 9.4 : 7.4), -0.6), p.yaw + e * 0.12, gone); if (great) put('vhar_tusk', by(p, e * 12.8, 1), p.yaw, gone); } s.clears.push({ it: { x: p.x, z: p.z, r: 11 }, when: () => true }); break; } }
    for (let k = 0, d = first ? (kind === 'town' ? 38 : 21) : 11; k < rank.lit[first ? 0 : 1]; k++, d += 9.5) { const p = onRoad(g, d); if (!p) continue; for (const e of [-1, 1]) for (let u = 2.6; u < 7; u += 0.35) { const q = by(p, e * u, 0); if (contRoadDistance(q.x, q.z) > 1.35) { put('vhar_torch', q, p.yaw, gone); break; } } }
    if (hung < 2 && first) put('vhar_tusk', by(g, 9.5, 8), g.yaw, gone);
    // High fires: beside this gate, in a camp on both sides of it; the second one of a village by the gate farthest from here.
    const last = !great && rank.towers > 1 && ring.gates.length > 1 && i === ring.gates.map((q, k) => ({ k, d: far(q, ring.gates[main]!) })).sort((p, q) => q.d - p.d)[0]!.k;
    if (first || last) for (const [k, e] of [1, -1].entries()) if (k < (great ? rank.towers : 1)) for (const [r, a] of [[11.6, -7], [11.6, 9], [14, -8], [9.6, -12], [16, 10]] as const) if (put('vhar_firetower', by(g, e * r, kind === 'town' ? Math.abs(a) + 22 : a), g.yaw, gone, 1.35)) break;
  });
  yield;
  // Lines over the ways that lead in, where nobody's roof is in the way.
  s.part('lines'); let lines = 0; for (const g of [ring.gates[main]!, ...ring.gates.filter((_, i) => i !== main)].filter(Boolean)) for (const d of [-13, -19, -26, -34, 24, 9]) { if (lines >= rank.lines) break; const p = onRoad({ ...g, yaw: d < 0 ? g.yaw + Math.PI : g.yaw }, Math.abs(d)); if (p && over('vhar_streamers', p, 5.2, 0.2, gone)) { lines++; break; } }

  yield;
  // ── Along its walls ──
  // Down a wall of stone, theirs or the old kings': on every third length, inside and out. Where the wall lets nobody through no banner of theirs is missing.
  if (kind === 'town') { s.part('hangings'); [...ring.pieces.map((q, i) => ({ q, i, breach: i === o.breach })), ...o.inner.map((q, i) => ({ q, i, breach: false }))].forEach(({ q, i, breach }) => { if (!breach && i % 3 === 1 && q.s > 0.8 && contRoadDistance(q.x, q.z) > 4) s.set('vhar_hanging', q, q.yaw, gone).seed = i; }); for (const g of ring.gates) for (const e of [-1, 1]) s.set('vhar_hanging', by(g, e * 4.75, 2.75), g.yaw, gone).seed = 3; }
  if (rank.every) { s.part('walls'); ring.pieces.forEach((q, i) => { if (i % rank.every === 2) put('vhar_banner', by(q, 0, -1.9), q.yaw, cloth, 1.15); }); }

  yield;
  // ── Before its walls ── Where an army lies, and where people are driven up in crowds, there is no meadow any more: beaten earth, ash, stumps of what grew there.
  if (kind === 'warcamp' || kind === 'town') {
    s.part('worn'); const worn: When = (v) => !v.peace, wide = kind === 'warcamp' ? 46 : 28, n_ = ring.line.length; let k = 0;
    ring.line.forEach((a, i) => { const b = ring.line[(i + 1) % n_]!, L = far(a, b), m = Math.max(1, Math.round(L / 9.5)), out = atan2(a.x + b.x - 2 * ring.mid.x, a.z + b.z - 2 * ring.mid.z); for (let j = 0; j < m; j++) { const t = (j + 0.5) / m, w = wide * s.dice(0.72, 1.12); for (let d = 5; d < w; d += 9) { const p = round({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, out + s.dice(-0.2, 0.2), d + s.dice(-1.8, 1.8)); if (depthAt(p.x, p.z) > 0 || contRoadDistance(p.x, p.z) < 1) continue; const edge = d + 9 >= w; s.yards.push({ it: { x: p.x, z: p.z, r: s.dice(6.2, 8.2) * (edge ? 0.7 : 1), grade: s.dice(0.33, 0.37) }, when: worn }); s.clears.push({ it: { x: p.x, z: p.z, r: edge ? 5 : 8 }, when: worn }); if (++k % 6 === 0 && !edge) put((['field_stumps', 'char_ring', 'bone_pile', 'field_stumps', 'vhar_mask', 'field_stumps', 'vhar_shackles'] as const)[(k / 6) % 7]!, p, s.rng() * 6.28, gone, s.dice(0.9, 1.3)); } } });
  }

  yield;
  // ── Between the houses ──
  s.part('about'); let cages = 0, odds = 0; const about = (at: Pt, from: number, to: number): Pt => round(at, s.rng() * 6.2832, from + s.rng() * (to - from));
  for (let i = 0; i < 160 && cages < rank.cages; i++) { if (i % 40 === 39) yield; const p = about(cages ? { x: n.x, z: n.z } : n.banner, cages ? 14 : 8, cages ? n.r * 0.5 : 26); if (put('vhar_cages', p, atan2(n.banner.x - p.x, n.banner.z - p.z) + s.dice(-0.3, 0.3), gone, 1, 2)) { cages++; s.yards.push({ it: { ...p, r: 3.6, grade: 0.36 }, when: () => true }); } }
  const what = ['vhar_banner', 'vhar_mask', 'vhar_torch', 'vhar_banner', 'vhar_shackles', 'vhar_tusk', 'vhar_torch', 'vhar_mask'] as const; for (let i = 0; i < 200 && odds < rank.odds; i++) { if (i % 60 === 59) yield; const home = o.homes[(i * 7 + 2) % Math.max(1, o.homes.length)]; if (!home) break; const p = about(home, home.r * 0.8, home.r + 4), k = what[odds % what.length]!; if (put(k, p, atan2(n.banner.x - p.x, n.banner.z - p.z) + s.dice(-0.4, 0.4), k === 'vhar_banner' ? cloth : gone, 1, 1.2)) odds++; }
}
