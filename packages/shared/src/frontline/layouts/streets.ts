import { atan2, sin } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { linksOf, pointsFrom } from '../paths.ts';
import { QUARTERS, lobesOf } from '../places/grounds.ts';
import { placeOf } from '../places/types.ts';
import { FRONT_PLAN } from '../plan.ts';
import { streetsOf, type Stage, type ThingKey } from '../places/streets.ts';
import { depthOf, isNode } from '../theatre.ts';
import type { NodeDef } from '../types.ts';
import { inside } from '../../war/layoutGround.ts';
import { by, far, isTown, keepAt, round, spot, type Crossing, type Desk, type Pt, type Ring, type View, type When } from './desk.ts';
import type { FrontFoe } from './types.ts';

/**
 * The way through a town on the ground (places/streets.ts): from the gate one comes to first, along the road, to the open middle, to whoever sits
 * at the far end. Measured out from what the town has anyway, so a further one needs nothing. Comes before the houses, which leave it room.
 */
type At = Pt & { yaw: number };
/** The road by which we come: from the nearest place that lies nearer to the portal. */
const roadIn = (n: NodeDef): readonly Pt[] => {
  if (!isNode(FRONT_PLAN, n.id)) return [];
  const l = [...linksOf(FRONT_PLAN, n.id)].sort((a, b) => depthOf(FRONT_PLAN, a.to) - depthOf(FRONT_PLAN, b.to) || a.length - b.length)[0]; return l ? pointsFrom(FRONT_PLAN, l.way, n.id).map(([x, z]) => ({ x, z })) : [];
};
/** The gate in that road: there hangs the ward, and there the way through the town begins. */
export function mainGate(n: NodeDef, gates: readonly Crossing[]): number {
  const road = roadIn(n), /* Without one: whoever commands sits at the far end of it. */ off = (g: Pt): number => (road.length ? Math.min(...road.map((p) => far(p, g))) : -far(g, n.captain)); let best = 0; gates.forEach((g, i) => { if (off(g) < off(gates[best]!) - 0.01) best = i; }); return best;
}
/** How many can have a post at one corner of a stage; in how many corners they stand. */
export const CORNERS_OF = 4, POSTS_AT = 8;
/** Where man `i` of a stage stands: in twos for one who comes alone, in fours for a party. */
export const postOf = (i: number, few: boolean): string => (few ? `${(i >> 1) % CORNERS_OF}.${(i & 1) + 2 * ((i >> 3) % 4)}` : `${(i >> 2) % CORNERS_OF}.${(i & 3) + 4 * ((i >> 4) % 2)}`);
const SLOTS: readonly (readonly [right: number, ahead: number])[] = [[-1.5, 0], [1.5, 0.2], [-3.2, -1.8], [3.2, -1.6], [0, -2.6], [-1.8, -4.4], [1.8, -4.6], [0, -6.4]];
/** The deck of a scaffold, above the ground. */
const DECK_M = 1.5;

export interface Laid { /** Of the pieces of the wall, the one that has fallen in; null: none could. */ readonly breach: number | null }
export function streets(s: Desk, ring: Ring): Laid {
  const n = s.node, def = streetsOf(n), g = ring.gates[mainGate(n, ring.gates)]; if (!def || !g) return { breach: null };
  const b = n.banner, c = n.captain, theirs = (v: View): boolean => !v.ours && v.flag === 'them', awake = (v: View): boolean => theirs(v) && v.ready >= 1;
  /** There while the stage is theirs; then what is left of it, until our wagons come. */
  const upTo = (k: Stage, left: StructureKind | null = null, from: (v: View) => boolean = awake): When => (v) => (v.ours && v.growth >= 1 ? false : v.ours || v.won > k ? left ?? false : from(v));
  if (isTown(n)) { const k = keepAt(n); s.keep(k.x, k.z, 8.5, 8.5, k.yaw); }
  const solid: Box[] = [...s.boxes, ...ring.pieces.map((q): Box => ({ x: q.x, z: q.z, hx: 2.6 * q.s, hz: 1, yaw: q.yaw }))];
  /** Everything of a town's fight stands behind its wall. */
  const good = (p: Pt, r: number): boolean => inside(ring.line, p.x, p.z) && depthAt(p.x, p.z) < 0.12 && unevenness(p.x, p.z, Math.max(1, r)) < 0.9 + r * 0.5 && !solid.some((q) => beyondBox(q, p.x, p.z) < r);
  const near = (p: Pt, r: number, most = 9): Pt => { for (const far_ of [most, most * 2.5]) for (let i = 0; i < 60; i++) { const q = i ? round(p, i * 2.399963, far_ * Math.sqrt(i / 60)) : p; if (good(q, r)) return q; } return p; };
  /** Whatever drives through here has to get past it, on every road there is. */
  const wheels: Pt[] = FRONT_PLAN.ways.flatMap((w) => w.points.flatMap((a, i): Pt[] => { const o = w.points[i + 1]; return !o || far({ x: a[0], z: a[1] }, n) > n.r ? [] : [0, 0.2, 0.4, 0.6, 0.8].map((t) => ({ x: a[0] + (o[0] - a[0]) * t, z: a[1] + (o[1] - a[1]) * t })); })), open = (q: Box): boolean => wheels.every((p) => beyondBox(q, p.x, p.z) >= 1.55);
  /** Where somebody stands: nothing is put on his toes afterwards. */ const feet: Pt[] = [];
  const set = (kind: StructureKind, at: Pt, yaw: number, when: When, size = 1): boolean => { const box: Box = { x: at.x, z: at.z, yaw, ...sizeOf(kind, size) }; if (solid.some((q) => touch(q, box, 0.15)) || depthAt(at.x, at.z) > 0.3 || !open(box) || feet.some((q) => beyondBox(box, q.x, q.z) < 0.8)) return false; s.set(kind, at, yaw, when, size); solid.push(box); s.boxes.push(box); return true; };
  /** Somewhere about there, and if need be anywhere: the fight hangs on it. */
  const must = (kind: StructureKind, at: Pt, r: number, yaw: (p: Pt) => number, when: When, size = 1): At => { for (let i = 0; i < 160; i++) { const p = i ? round(at, i * 2.399963, 24 * Math.sqrt(i / 160)) : at; if (good(p, r) && ring.gates.every((o) => far(o, p) > 11) && set(kind, p, yaw(p), when, size)) return { ...p, yaw: yaw(p) }; } s.set(kind, at, yaw(at), when, size); return { ...at, yaw: yaw(at) }; };
  /** One more lot, as far as may be from those there are: whoever comes alone takes one after the other, and nobody else hears it. */
  const apart = (from: readonly Pt[], ground: readonly Pt[], or: Pt): Pt => { const room = (p: Pt): number => Math.min(...from.map((q) => far(p, q))), all = ground.filter((p) => good(p, 1.6)); return all.length ? all.reduce((a, p) => (room(p) > room(a) + 0.01 ? p : a)) : near(or, 1.6, 7); };
  const about = (o: Pt, from: number, ds: readonly number[], wide: number): Pt[] => ds.flatMap((d) => Array.from({ length: 25 }, (_, i) => round(o, from + ((i - 12) / 12) * wide, d)));
  /** Where squads have ground of their own (quarters.ts) only those on a deck are put up here; the others stand with them (natives.ts). */ const own = lobesOf(n).length > 0;
  const posts = (k: Stage, corners: readonly At[], up: ReadonlyMap<number, At> = new Map()): void => corners.forEach((o, i) => {
    if (own) { const high = up.get(i); if (high) s.foes.push({ it: { key: `st${k}.${i}.0`, camp: 'captain', role: 'foot', x: high.x, z: high.z, yaw: high.yaw, from: 0, roam: 0, stage: k, up: DECK_M } satisfies FrontFoe, when: theirs }); return; }
    SLOTS.forEach(([r, a], j) => { const high = j === 0 ? up.get(i) : undefined, p = high ?? near(by(o, r, a), 0.75, 5); if (!high) { feet.push(p); s.keep(p.x, p.z, 0.7); } s.foes.push({ it: { key: `st${k}.${i}.${j}`, camp: 'captain', role: 'foot', x: p.x, z: p.z, yaw: (high ?? o).yaw, from: 0, roam: high ? 0 : 1.2, stage: k, ...(high ? { up: DECK_M } : {}) } satisfies FrontFoe, when: theirs }); });
    s.keep(o.x, o.z, 2.8);
  });
  /** One does something with it from where one can stand: `out` from the middle of what stands there, on the side that is free. */
  const thing = (key: ThingKey, o: At, out: number): void => { const at = out ? [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.14].map((a) => round(o, o.yaw + a, out + 0.5)).find((p) => !solid.some((q) => beyondBox(q, p.x, p.z) < 0.2) && depthAt(p.x, p.z) < 0.3) ?? o : o; s.things.push({ it: { key: `street.${key}`, kind: 'street', of: 'them', ...spot(at, o.yaw) }, when: (v) => awake(v) && !v.done.has(key) && v.won <= def.things.find((t) => t.key === key)!.stage }); };
  const doneOr = (key: ThingKey, left: StructureKind | null): When => (v) => (v.ours && v.growth >= 1 ? false : v.done.has(key) || v.ours || v.won > def.things.find((t) => t.key === key)!.stage ? left ?? false : theirs(v));

  // ── The street: along the road from the gate to the middle, and on to the banner ──
  s.part('street'); const road = roadIn(n).filter((p) => far(p, n) < far(g, n) - 2).reverse(), line: Pt[] = [g, ...road, b], cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1]! + far(line[i - 1]!, line[i]!));
  const on = (m: number): At => { let i = 0; while (i < line.length - 2 && cum[i + 1]! < m) i++; const p = line[i]!, q = line[i + 1]!, t = (m - cum[i]!) / Math.max(0.1, cum[i + 1]! - cum[i]!); return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, yaw: atan2(p.x - q.x, p.z - q.z) }; };
  const L = cum.at(-1)!, first = 16, last = Math.min(40, L - 27), corners = [on(first), on((first + last) / 2), on(last)];
  { const o = on((first + last) / 2), p = apart(corners, about(o, o.yaw, [10, 12, 14, 16], Math.PI), on(Math.min(last + 11, L - 17))); corners.push({ ...p, yaw: atan2(on(first).x - p.x, on(first).z - p.z) }); }
  const high = new Map<number, At>();
  for (const [i, m] of [[0, first], [2, last]] as const) {
    const o = on(m), front = on(m - 5); for (const k of [-1, 1]) { set('field_barricade', by(front, k * 4.4, 0), front.yaw + k * 0.22, upTo(0, 'host_palisade_burnt')); set(k > 0 === (i === 0) ? 'cart' : 'shield_rail', by(front, k * 8.4, -1), front.yaw + k * 0.5, upTo(0)); set('field_stakes', by(front, k * 5, 3.4), front.yaw + k * 0.2, upTo(0, null, (v) => theirs(v) && v.ready >= 2)); }
    // A deck beside the road, on the side where there is room for one.
    const side = [i ? 1 : -1, i ? -1 : 1].flatMap((k) => [6.6, 7.6, 8.8].map((r) => by(o, k * r, -0.5))).find((p) => { const box: Box = { x: p.x, z: p.z, yaw: o.yaw, ...sizeOf('scaffold') }; return inside(ring.line, p.x, p.z) && open(box) && !solid.some((q) => touch(q, box, 0.3)) && depthAt(p.x, p.z) < 0.1 && unevenness(p.x, p.z, 2) < 1.1; });
    if (side) { set('scaffold', side, o.yaw, upTo(0, null, theirs)); high.set(i, { ...side, yaw: atan2(front.x - side.x, front.z - side.z) }); s.set('war_banner', by({ ...side, yaw: o.yaw }, i ? 2.8 : -2.8, 0.4), o.yaw, upTo(0, null, theirs)); }
  }
  // What they mean to pour over whoever comes: it hangs behind the first barricade, on the other side.
  const kettle = [1, -1].flatMap((k) => [4.6, 5.8, 7, 8.5, 10.5].flatMap((r) => [3.5, 6, 1, 9, 12, 15].map((m) => by(on(first + m), k * r, 0)))).find((p) => good(p, 1.3) && set('watch_kettle', p, on(first).yaw, doneOr('pitch', 'char_ring'))); if (kettle) thing('pitch', { ...kettle, yaw: on(first).yaw + Math.PI }, 1.2);
  // Tipped over it burns where they stand.
  for (const k of [-1, 1]) s.set('campfire', by(on(first - 1.5), k * 2.7, 0), k, (v) => theirs(v) && v.won === 0 && v.done.has('pitch'), 1.5);
  posts(0, corners, high);

  // ── The yard: round their banner, with a beacon one sees from everywhere ──
  s.part('yard'); const back = on(L - 6).yaw, light = must('host_beacon', [1.1, -1.1, 0.7, -0.7, 1.6, -1.6].map((a) => round(b, back + a, 11.5)).find((p) => good(p, 2.6)) ?? round(b, back + 1.1, 11.5), 2.6, (p) => atan2(b.x - p.x, b.z - p.z), doneOr('beacon', 'host_beacon_cold')); thing('beacon', light, 2.3);
  // One lot before the beacon; the others as far from each other, and from those in the street, as the yard allows.
  const lots: Pt[] = [near(round(light, atan2(b.x - light.x, b.z - light.z), 4.6), 1.6, 5)], ground = Array.from({ length: 48 }, (_, i) => round(b, back + (i % 16) * 0.3927, [11.5, 14, 16.5][Math.floor(i / 16)]!)).filter((p) => good(p, 1.6) && far(p, c) > 34);
  while (lots.length < CORNERS_OF) lots.push(ground.reduce((a, p) => (room(p) > room(a) ? p : a), ground[0] ?? round(b, back + lots.length * 1.6, 14))); function room(p: Pt): number { return Math.min(...[...lots, corners.at(-1)!].map((q) => far(p, q))); }
  const facing = (p: Pt): At => ({ ...p, yaw: atan2(on(L - 20).x - p.x, on(L - 20).z - p.z) }), [first_, ...rest] = lots as [Pt, ...Pt[]]; rest.sort((p, q) => far(p, on(L - 30)) - far(q, on(L - 30))); posts(1, [rest[0]!, first_, rest[1]!, rest[2]!].map(facing));

  // ── The last ring, before whoever sits there ──
  s.part('ring'); const to = c.yaw, arc = (a: number, d: number): At => ({ ...round(c, to + a, d), yaw: to + a });
  // Where he has a wall of his own round him (quarters.ts) that is the last ring.
  if (!QUARTERS[placeOf(n)].inner || !lobesOf(n).length) for (const a of [-0.95, -0.5, 0, 0.5, 0.95]) { const p = arc(a, a ? 25 : 27); if (contRoadDistance(p.x, p.z) > 2) set(a ? 'field_stakes' : 'field_barricade', p, p.yaw, upTo(2, 'host_palisade_burnt', theirs)); }
  const last_: Pt[] = [near(arc(0.1, 22), 1.6, 6)]; while (last_.length < CORNERS_OF) last_.push(apart(last_, about(c, to, [19, 22, 25], 1.45).filter((p) => far(p, b) > 27), arc(last_.length % 2 ? -0.8 : 0.9, 21)));
  posts(2, last_.map((p) => ({ ...p, yaw: to })));
  // A length of the wall has come down behind it. Nobody has got round to it: a side way for a few.
  let breach: number | null = null, best = Infinity;
  ring.pieces.forEach((q, i) => {
    const d = far(q, c), out = by(q, 0, 7), in_ = by(q, 0, -6); if (q.s < 0.9 || d < 20 || d > 58 || ring.gates.some((o) => far(o, q) < 30) || [out, in_, q].some((p) => depthAt(p.x, p.z) > 0.4 || unevenness(p.x, p.z, 2.5) > 2.2)) return;
    if (s.boxes.some((o) => beyondBox(o, in_.x, in_.z) < 1.5)) return; const w = Math.abs(d - 30); if (w < best) { best = w; breach = i; }
  });
  const gap = breach === null ? null : ring.pieces[breach]!, mended = (v: View): boolean => v.ours && v.growth >= 2;
  if (gap) { for (const k of [-1, 1]) s.set('rubble', by(gap, k * 2.1, k * 0.6), k, (v) => !mended(v), 0.9); s.set('old_wall', gap, gap.yaw, mended, gap.s); const in_ = by(gap, 0, -5); s.keep(in_.x, in_.z, 2.6); s.clears.push({ it: { x: gap.x, z: gap.z, r: 7 }, when: () => true }); }
  // What one gets to that way: what they mean to live on until spring, and the bell.
  const store = s.room(gap ? by(gap, 0, -12) : arc(1.4, 21), 4.6, { within: 22, in: ring.line, steep: 0.3 }) ?? s.room(arc(-1.4, 21), 4.6, { within: 26, steep: 0.4 });
  if (store) { const yaw = atan2(c.x - store.x, c.z - store.z); s.set('byre', store, yaw, doneOr('store', 'burnt_house')); s.set('campfire', by({ ...store, yaw }, 1.2, 0.6), 0, (v) => theirs(v) && v.done.has('store'), 1.7); for (const k of [-1, 1]) s.set(k > 0 ? 'haystack' : 'sack_heap', by({ ...store, yaw }, k * 3, 3.9), yaw, doneOr('store', null), 0.85); thing('store', { ...by({ ...store, yaw }, 0, 4.2), yaw }, 0); s.clears.push({ it: { ...store, r: 6 }, when: () => true }); }
  const side = store && sin(atan2(store.x - c.x, store.z - c.z) - to) > 0 ? -1 : 1, toHim = (p: Pt): number => atan2(c.x - p.x, c.z - p.z); thing('bell', must('great_bell', arc(side * 1.25, 17), 1.5, toHim, doneOr('bell', 'rubble'), 0.62), sizeOf('great_bell', 0.62).hx);
  s.stages.push({ ...near(on((first + last) / 2), 1.2, 5), yaw: on(first).yaw + Math.PI }, { ...near(by(b, 2.5, 3), 1.2, 6), yaw: atan2(c.x - b.x, c.z - b.z) }, { ...near(arc(0, 17), 1.2, 6), yaw: c.yaw + Math.PI });
  for (const { it } of s.things.filter((q) => q.it.kind === 'street')) s.clears.push({ it: { x: it.x, z: it.z, r: 4 }, when: () => true });
  return { breach };
}
