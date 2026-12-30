import { atan2, cos, hypot, sin } from '../../exact.ts';
import type { Built } from '../../continent/collision.ts';
import { contHeight, contRoadDistance, contSites, contSlope } from '../../continent/index.ts';
import { structureColliders, type Structure, type StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { depthAt } from '../../realm/ground.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { restOf } from '../../sense/lean.ts';
import { frontCell } from '../install.ts';
import { CELL_M } from '../../continent/api.ts';
import type { NodeId } from '../types.ts';
import { TRACE_M, type Stretch } from './borders.ts';
import type { StretchLook } from './types.ts';

/**
 * What the Vhar put up along a hundred metres of border, and where who of them stands. Laid out once with everything it can ever have; how far they have
 * dug and what has happened to it only says what of that is there. The same on both sides of the wire.
 *
 *   ours →   stakes · two outposts by their fires · the guard before the gate │ wall, decks, towers │ tents, those behind it and whoever leads them
 */
export interface LineView { /** 0 to 4 (tuning.ts, `dug`). */ readonly step: number; readonly look: StretchLook }
type When = (v: LineView) => boolean | StructureKind;
/** A squad: before the gate, left and right of it out in front, behind the wall, those up on the wall, and whoever digs as long as there is something left to dig. */
export type SquadId = 'gate' | 'left' | 'right' | 'back' | 'wall' | 'dig';
export interface LinePost { /** His number in the stretch, always the same. */ readonly man: number; readonly squad: SquadId; readonly x: number; readonly z: number; readonly yaw: number; readonly roam: number; /** There from this step of the digging on, and until that. */ readonly from: number; readonly to?: number; /** Above the ground, on a deck. */ readonly up?: number; readonly route?: readonly { readonly x: number; readonly z: number }[]; /** He sits by this. */ readonly fire?: { readonly x: number; readonly z: number } }
export interface Works {
  readonly posts: readonly LinePost[];
  /** Where the way through is, looking at whoever comes. */ readonly gate: { readonly x: number; readonly z: number; readonly yaw: number };
  readonly items: readonly { readonly it: Structure; readonly when: When }[]; readonly clears: readonly { x: number; z: number; r: number }[]; readonly yards: readonly { x: number; z: number; r: number; grade: number }[];
}
interface Pt { readonly x: number; readonly z: number }
/** The deck of a scaffold. */
const DECK_M = 1.5, HALF_GATE = 4.1, HALF_PORT = 2.6;
/** Who belongs where: five before the gate, five to each side, six behind, three up, and five with spades who are gone when the wall stands. */
export const SQUADS: Readonly<Record<SquadId, readonly number[]>> = { gate: [0, 1, 2, 3, 4], left: [5, 6, 7, 8, 9], right: [10, 11, 12, 13, 14], back: [15, 16, 17, 18, 19, 20], wall: [21, 22, 23], dig: [24, 25, 26, 27, 28] };
export const squadOf = (man: number): SquadId => (man < 5 ? 'gate' : man < 10 ? 'left' : man < 15 ? 'right' : man < 21 ? 'back' : man < 24 ? 'wall' : 'dig');

let land: unknown = null; const made = new Map<string, Works>();
export function worksOf(s: Stretch, held: NodeId): Works {
  if (land !== contSites()) { land = contSites(); made.clear(); }
  const key = `${s.id}:${held === s.a ? 'a' : 'b'}`; let w = made.get(key); if (!w) { if (made.size > 160) made.delete(made.keys().next().value!); made.set(key, w = work(s, held)); } return w;
}

const whole = (step: number): When => (v) => v.step >= step && v.look !== 'ruin', RUBBLE: readonly StructureKind[] = ['host_palisade_burnt', 'rubble', 'host_palisade_burnt', 'bone_pile'];
function work(s: Stretch, held: NodeId): Works {
  const rng = mulberry32(hashString(`line ${s.id} ${held}`)), dice = (a: number, b: number): number => a + (b - a) * rng(), out = held === s.b ? 1 : -1, last = s.points.length - 1, items: { it: Structure; when: When }[] = [], solid: Box[] = [], feet: Pt[] = [], clears: { x: number; z: number; r: number }[] = [], yards: { x: number; z: number; r: number; grade: number }[] = [], posts: LinePost[] = [];
  // Whatever stands there for good is part of the line: nothing is put into it.
  for (let i = Math.floor((s.x - s.r - 40) / CELL_M); i <= Math.floor((s.x + s.r + 40) / CELL_M); i++) for (let k = Math.floor((s.z - s.r - 40) / CELL_M); k <= Math.floor((s.z + s.r + 40) / CELL_M); k++) for (const q of frontCell(i, k).structures) solid.push({ x: q.x, z: q.z, yaw: q.yaw, ...sizeOf(q.kind, q.s) });
  /** `along` metres from the gate (to the right of whoever stands there and looks at us), `ahead` metres before the wall. */
  const g0 = s.gate < 0 ? last >> 1 : s.gate, frame = (along: number): Pt & { fx: number; fz: number; shut: boolean; road: boolean } => { const t = Math.max(0, Math.min(last, g0 - (along * out) / TRACE_M)), i = Math.min(last - 1, Math.floor(t)), k = t - i, p = s.points[i]!, q = s.points[i + 1]!, n = k < 0.5 ? p : q; return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, fx: n.nx * out, fz: n.nz * out, shut: n.shut, road: p.road || q.road }; };
  const at = (along: number, ahead: number): Pt & { yaw: number } => { const f = frame(along); return { x: f.x + f.fx * ahead, z: f.z + f.fz * ahead, yaw: atan2(f.fx, f.fz) }; };
  const from = -((out > 0 ? last - g0 : g0) * TRACE_M), to = (out > 0 ? g0 : last - g0) * TRACE_M;
  const stand = (p: Pt, r: number): boolean => depthAt(p.x, p.z) < 0.25 && contSlope(p.x, p.z, 2) < 0.7 && !solid.some((q) => beyondBox(q, p.x, p.z) < r);
  const near = (p: Pt, r: number, most = 7): Pt | null => { for (let i = 0; i < 40; i++) { const a = i * 2.399963, d = most * Math.sqrt(i / 40), q = i ? { x: p.x + cos(a) * d, z: p.z + sin(a) * d } : p; if (stand(q, r)) return q; } return null; };
  const cm = (v: number): number => Math.round(v * 100) / 100, seed = (): number => Math.floor(rng() * 1e9);
  /** Exactly here, `put` only where the ground allows it and nobody's way is in it. */
  const set = (kind: StructureKind, p: Pt, yaw: number, when: When, size = 1): void => { items.push({ it: { kind, x: cm(p.x), z: cm(p.z), yaw, s: size, seed: seed() }, when }); solid.push({ x: p.x, z: p.z, yaw, ...sizeOf(kind, size) }); };
  const put = (kind: StructureKind, p: Pt, yaw: number, when: When, size = 1): boolean => { const b: Box = { x: p.x, z: p.z, yaw, ...sizeOf(kind, size) }, wide = Math.min(b.hx, b.hz); if (depthAt(p.x, p.z) > 0.3 || contSlope(p.x, p.z, 2) > 0.62 || contRoadDistance(p.x, p.z) < wide + 1 || solid.some((q) => touch(q, b, 0.25)) || feet.some((q) => beyondBox(b, q.x, q.z) < 0.7)) return false; set(kind, p, yaw, when, size); return true; };

  // ── The gate: over the road the tusks of two beasts, elsewhere a gap between posts; stakes across it until somebody has come through ──
  const g = at(0, 0), gate = { ...g }, shutUntil = (step: number): When => (v) => v.step >= step && v.look === 'whole', half = s.road ? HALF_GATE : HALF_PORT;
  if (s.gate >= 0) {
    if (s.road) set('field_gate', g, g.yaw, whole(2)); else for (const k of [-1, 1]) set('vhar_post', at(k * (HALF_PORT + 0.1), 0.3), g.yaw, whole(1), 1.15);
    for (const k of s.road ? [-1, 1] : [0]) set('field_stakes', at(k * (s.road ? 1.25 : 0), -0.5), g.yaw, shutUntil(1), s.road ? 0.48 : 1);
    for (const k of [-1, 1]) if (s.road) items.push({ it: { kind: 'field_barricade', ...at(k * 2, 1.6), s: 1, seed: seed() }, when: shutUntil(0) });
  }
  // ── The wall, length by length, with decks in it for those who shoot, and nothing where the land closes itself ──
  const decks = [half + 7.2, -(half + 7.2), 33].filter((a) => a > from + 3 && a < to - 3 && !frame(a).shut), up: (Pt & { yaw: number })[] = [];
  const side = (dir: 1 | -1): void => {
    const end = dir > 0 ? to : -from; let a = half - 0.1, n = 0; const mine = decks.filter((d) => d * dir > 0).map((d) => d * dir).sort((p, q) => p - q);
    while (a < end - 0.8) {
      const deck = mine[0] !== undefined && a >= mine[0] - 3.6, l = deck ? 4 : Math.min(4.9, Math.max(1.6, end - a)), m = (a + l / 2) * dir; if (deck) mine.shift(); a += l; n++;
      const p0 = frame(m - l / 2), p1 = frame(m + l / 2), p = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2 }, f = frame(m); // A brook no wider than half a length is no water that shuts anything: the wall goes on over it.
      if ([-0.45, 0, 0.45].every((k) => frame(m + k * l).shut) || depthAt(p.x, p.z) > 1.4) continue;
      const dx = p1.x - p0.x, dz = p1.z - p0.z, L = hypot(dx, dz) || 1; let yaw = atan2(-dz / L, dx / L); if (Math.abs(atan2(f.fx, f.fz) - yaw) > 1.6 && Math.abs(atan2(f.fx, f.fz) - yaw) < 4.7) yaw += Math.PI;
      const burnt = n <= 3, late = n % 3 === 0 ? 3 : 2, dug = a < 27 ? 2 : late;
      if (solid.some((q) => beyondBox(q, p.x, p.z) < -0.4)) continue;
      const gone = RUBBLE[n % RUBBLE.length]!, when = (step: number): When => (v) => (v.look === 'ruin' ? (n % 4 === 3 ? false : gone) : v.step < step ? false : v.look === 'burnt' && burnt ? gone : v.look === 'open' && !s.road && n === 1 && dir > 0 ? 'rubble' : true);
      if (deck) { const o = { ...p, yaw }; set('scaffold', o, yaw, when(1)); set('field_stakes', { x: p.x - f.fx * 1.9, z: p.z - f.fz * 1.9 }, yaw, whole(2), 0.9); up.push(o); }
      else set('field_palisade', p, yaw, when(dug), (l / 5) * 1.05);
    }
  };
  side(1); side(-1);
  // Watch towers with a fire on top, seen from the next one: by the gate, and halfway to the next.
  for (const [a, step] of [[half + 13.5, 3], [-(half + 27), 4]] as const) if (a > from + 6 && a < to - 6) for (const back of [-4.6, -6]) if (put('field_lookout', at(a, back), g.yaw, whole(step), 0.92)) break;

  // ── Who is there ──
  const FIRE_AHEAD = 17, wide = Math.min(31, Math.max(20, (to - from) / 3));
  const man = (squad: SquadId, i: number, p: Pt | null, yaw: number, roam: number, step: number, more: Partial<LinePost> = {}): void => { if (!p) return; posts.push({ man: SQUADS[squad][i]!, squad, x: cm(p.x), z: cm(p.z), yaw, roam, from: step, ...more }); if (more.up === undefined) feet.push(p); };
  /** Round a fire, looking into it; one of them is on his feet and goes up and down out in front. */
  const outpost = (squad: 'left' | 'right', a: number): void => {
    if (a < from + 4 || a > to - 4) return; const c = near(at(a, FIRE_AHEAD), 1.6, 9); if (!c) return; const yaw = g.yaw, k = squad === 'left' ? -1 : 1;
    set('campfire', c, 0, whole(0)); yards.push({ ...c, r: 6, grade: 0.4 });
    for (let i = 0; i < 4; i++) { const b = yaw + [-0.9, 0.9, 2.3, -2.3][i]!, p = near({ x: c.x + sin(b) * 2.7, z: c.z + cos(b) * 2.7 }, 0.5, 2.5); man(squad, i, p, b, 1, 1, { fire: c }); }
    const r = [-13, -4, 5, 14].map((d) => near(at(a + d * k, FIRE_AHEAD + 8), 0.6, 4)).filter((q): q is Pt => q !== null); if (r.length > 1) man(squad, 4, r[0]!, yaw, 0, 1, { route: r });
    put('war_tent', at(a + 6 * k, FIRE_AHEAD - 6.5), yaw + dice(-0.3, 0.3), whole(1), dice(0.9, 1.05)); put('vhar_post', at(a - 4 * k, FIRE_AHEAD - 3.4), yaw, whole(1)); put(k > 0 ? 'weapon_rack' : 'log_pile', at(a + 5.4 * k, FIRE_AHEAD - 1), yaw + 1.2, whole(1));
  };
  if (s.gate >= 0) {
    [[-1.6, 5], [1.6, 5.2], [-3.4, 7.2], [3.3, 7], [0, 8.6]].forEach(([a, d], i) => { man('gate', i, near(at(a! * (s.road ? 1.35 : 1), d!), 0.5, 3), g.yaw, 0.8, 0); });
    outpost('left', -wide); outpost('right', wide);
    const c = near(at(dice(-3, 3) + (s.road ? 9 : 0), -19), 1.6, 8);
    if (c) { set('campfire', c, 0, whole(0)); yards.push({ ...c, r: 7, grade: 0.4 }); for (let i = 0; i < 6; i++) { const b = g.yaw + i * 1.047 + 0.4, p = near({ x: c.x + sin(b) * 3, z: c.z + cos(b) * 3 }, 0.5, 2.5); man('back', i, p, b, 1, 0, { fire: c }); } for (const [i, b] of [2.4, 3.5, 4.6].entries()) put('war_tent', { x: c.x + sin(g.yaw + b) * 7.2, z: c.z + cos(g.yaw + b) * 7.2 }, g.yaw + b + Math.PI, whole(i ? 1 : 0), dice(0.95, 1.12)); put('vhar_banner', { x: c.x + sin(g.yaw + 1.2) * 5.2, z: c.z + cos(g.yaw + 1.2) * 5.2 }, g.yaw, whole(1), 1.2); put('loot_pile', { x: c.x + sin(g.yaw - 1.4) * 6, z: c.z + cos(g.yaw - 1.4) * 6 }, g.yaw, whole(1)); put('pelt_rack', { x: c.x + sin(g.yaw - 2) * 7, z: c.z + cos(g.yaw - 2) * 7 }, g.yaw + 1, whole(2)); }
    [-half - 6, -half - 15, half + 8, half + 19, half + 28].forEach((a, i) => { if (a < from + 3 || a > to - 3) return; const w = at(a, -0.4); man('dig', i, near(at(a, 2.6), 0.5, 3), g.yaw + Math.PI, 0, 0, { to: 3, fire: w }); });
    up.slice(0, 3).forEach((o, i) => { man('wall', i, o, o.yaw, 0, 2, { up: DECK_M }); });
  }
  // ── Stakes out in front, two rows with gaps that do not lie behind one another; and no tree left that anybody could stand behind ──
  for (const [ahead, off, step] of [[11.5, 0, 0], [28, 4.3, 1]] as const) for (let a = from + 3 + off; a < to - 2; a += 8.6) { if (Math.abs(a) < (s.road ? 7 : 4)) continue; const p = at(a + dice(-0.5, 0.5), ahead + dice(-0.7, 0.7)); if (!frame(a).shut) put(ahead > 20 ? 'field_stakes' : 'field_stakes', p, p.yaw + dice(-0.12, 0.12), ahead > 20 ? whole(step) : (v) => v.look === 'ruin' ? 'field_stakes' : v.step >= step); }
  for (let a = from; a <= to; a += 9) { const f = frame(a); if (f.shut) continue; const o = at(a, -1), q = at(a, 13 + dice(-2, 2)), e = at(a, 27 + dice(-3, 3)); clears.push({ x: o.x, z: o.z, r: 7.5 }, { x: q.x, z: q.z, r: 8.5 }); if (rng() < 0.7) clears.push({ x: e.x, z: e.z, r: 7 }); }
  { const o = at(0, -19); clears.push({ x: o.x, z: o.z, r: 12 }); yards.push({ x: g.x, z: g.z, r: 7, grade: 0.38 }); }
  for (let k = 0; k < 7; k++) { const p = at(dice(from + 4, to - 4), dice(9, 34)); if (depthAt(p.x, p.z) < 0.2 && contRoadDistance(p.x, p.z) > 2 && !solid.some((q) => beyondBox(q, p.x, p.z) < 1)) items.push({ it: { kind: 'felled', x: cm(p.x), z: cm(p.z), yaw: dice(0, 6), s: dice(0.8, 1.2), seed: seed() }, when: () => true }); }
  return { posts, gate, items, clears, yards };
}

/** What of it stands there now. */
export function standsOf(w: Works, v: LineView): Structure[] { return w.items.flatMap(({ it, when }): Structure[] => { const k = when(v); return k === false ? [] : k === true ? [it] : [{ ...it, kind: k }]; }); }
/** Walls for feet and cleared ground, for `buildOn` on the server and `landBuilt` on the page. */
export const worksBuilt = (w: Works, v: LineView): Built => ({ colliders: structureColliders(standsOf(w, v), restOf(contHeight)), clears: w.clears });
/** Another word when, and only when, something else stands there. */
export const viewKey = (v: LineView): string => `${v.step}${v.look}`;
