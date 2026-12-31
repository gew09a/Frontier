import { atan2, cos, sin } from '../../exact.ts';
import { inside } from '../../war/layoutGround.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { hashString } from '../../rng.ts';
import { hasEngine } from '../places/answer.ts';
import { CORNERS, ODDS, PLACES } from '../places/kinds.ts';
import { placeOf, type Corner, type Home, type PlaceDef, type Ready } from '../places/types.ts';
import type { PlotKind } from '../types.ts';
import { by, far, isTown, keepAt, keepBoxes, round, spot, type Desk, type Pt, type Ring, type View, type When } from './desk.ts';
import { lived, type Lived } from './lived.ts';
import { hearts, reign } from './reign.ts';
import { QUARTERS, lobesOf } from '../places/grounds.ts';
import { quarters, type Ground } from './quarters.ts';
import { slotsOn } from './squads.ts';
import { streetsOf } from '../places/streets.ts';
import { CORNERS_OF, POSTS_AT, mainGate, streets } from './streets.ts';
import { depthAt } from '../../realm/ground.ts';
import type { FrontFoe } from './types.ts';

/**
 * A place of theirs as it stood before the war (places/kinds.ts says what belongs to it), awake or asleep, fought over, and with us in it.
 * Houses stay whoever wins: what burnt is mended by the pioneers and looks like us from then on, what did not burn looks like them for ever.
 */
export const enemys = (v: View): boolean => !v.ours && v.flag === 'them';
const swept = (v: View): boolean => v.ours && v.growth >= 1;
/** There from this step of alarm on: until our banner stands (then ours is put up in the same places), or until our wagons have come. */
const from = (r: Ready): When => (v) => !swept(v) && v.flag !== 'us' && v.ready >= r;
const till = (r: (v: View) => boolean, burnt: StructureKind | null = null): When => (v) => (swept(v) || !r(v) ? false : v.flag === 'us' ? burnt ?? true : true);
const calm: When = (v) => enemys(v) && v.ready === 0;
type Foe = Omit<FrontFoe, 'x' | 'z' | 'yaw' | 'camp' | 'from' | 'key' | 'role'>;
export interface Natives { /** Of what stays when we move in: ours keeps off it. */ readonly stands: readonly Box[] }

/** Where a road leaves the middle, near and further out: houses stand along it. */
function street(n: Desk['node']): Pt[] {
  const out: Pt[] = [];
  for (const d of [24, 36, 48, 60, 73, 87]) {
    let best: { a: number; r: number } | null = null; const N = 90, on = (i: number): number => contRoadDistance(n.x + sin((i / N) * 6.2832) * d, n.z + cos((i / N) * 6.2832) * d), start = Array.from({ length: N }, (_, i) => i).find((i) => on(i) > 1.2) ?? 0;
    for (let k = 0; k <= N; k++) { const i = (start + k) % N, r = on(i); if (r < 0.8) { if (!best || r < best.r) best = { a: (i / N) * 6.2832, r }; } else if (best) { out.push({ x: n.x + sin(best.a) * d, z: n.z + cos(best.a) * d }); best = null; } }
  }
  return out;
}

/** Parts a war camp can have. */
export const PARTS = 6;
/** One part, `k` of the outer camps and those after them: tents in a half ring, stakes and a tower towards us, something with a long arm. */
function part(s: Desk, k: number, i: number, ring: Ring): void {
  s.part(`part:${i}`); const g = ring.gates[i % Math.max(1, ring.gates.length)], a = (g?.yaw ?? s.node.yard.yaw) + [0.75, -0.75, 1.5, -1.5, 2.3, -2.3][i]!, /* From the wall on, wherever that is on this side. */ edge = (() => { let d = 40; while (d < 400 && inside(ring.line, ring.mid.x + sin(a) * d, ring.mid.z + cos(a) * d)) d += 4; return d; })(), o = s.room(round(ring.mid, a, edge + 20), 10, { within: 46, out: ring.line, steep: 0.26 }); if (!o) return;
  const yaw = atan2(o.x - ring.mid.x, o.z - ring.mid.z), at = { ...o, yaw }, here = (v: View): boolean => !swept(v) && v.parts > i && !v.fallen.has(k), was = (burnt: StructureKind | null): When => (v) => (swept(v) || v.parts <= i ? false : v.fallen.has(k) ? burnt ?? false : true);
  s.set('campfire', o, 0, was('char_ring'), 1.15); s.things.push({ it: { key: `camp.${k}`, kind: 'fire', of: 'them', ...at }, when: here });
  for (let t = 0; t < 4; t++) { const b = yaw + Math.PI + (t - 1.5) * 0.78, q = round(o, b, 6.6); s.set(t % 2 ? 'war_tent' : 'host_tent', q, b + Math.PI, was('host_tent_burnt'), t % 2 ? 1.05 : 0.92); }
  for (const e of [-1, 0, 1]) s.set(i % 2 ? 'field_half_palisade' : 'field_stakes', by(at, e * 5.6, 9.2 - Math.abs(e) * 1.4), yaw + e * 0.3, was(e ? null : 'host_palisade_burnt')); s.set(hasEngine(i) ? 'host_engine' : 'field_lookout', by(at, 6.6, 3), yaw, was(hasEngine(i) ? 'host_engine_burnt' : 'host_tower_burnt'), 0.95);
  s.set('vhar_banner', by(at, -3.6, 5.4), yaw, was(null), 1.1); s.set('vhar_cages', by(at, -8.6, -3.4), yaw + 1.3, was(null)); s.set(i % 3 ? 'host_rack' : 'host_dump', by(at, -7.2, 1.6), yaw + 1.3, was(null)); s.clears.push({ it: { ...o, r: 12 }, when: (v) => v.parts > i }); s.yards.push({ it: { ...o, r: 8.5, grade: 0.4 }, when: (v) => v.parts > i });
}

export function* natives(s: Desk, ring: Ring): Generator<void, Natives> {
  const n = s.node, def: PlaceDef = PLACES[placeOf(n)], b = n.banner, town = isTown(n), at = (o: Pt, r: number, a: number, yaw: number): Pt => by({ ...o, yaw }, r, a);
  // Beside a gate that looks down a slanting road there may be a length of wall: a step aside.
  const line = ring.pieces.map((q): Box => ({ x: q.x, z: q.z, hx: 2.6 * q.s, hz: 1, yaw: q.yaw }));
  const aside = (p: Pt): Pt => { for (let i = 0; i < 24; i++) { const q = i ? round(p, i * 2.4, 0.35 * Math.sqrt(i) * 1.6) : p; if (!line.some((w) => beyondBox(w, q.x, q.z) < 0.35)) return q; } return p; };
  const foe = (key: string, role: FrontFoe['role'], at_: Pt, yaw: number, o: Foe): void => { const p = aside(at_); s.foes.push({ it: { key, camp: 'captain', role, x: p.x, z: p.z, yaw, from: 0, ...o }, when: enemys }); };
  const ground = (o: Pt, r: number, grade: number, when: When = () => true): void => { s.clears.push({ it: { x: o.x, z: o.z, r: r + 1 }, when }); s.yards.push({ it: { x: o.x, z: o.z, r: r * 0.85, grade }, when }); };
  for (const p of n.plots) s.keep(p.x, p.z, Math.max(p.w / 2, 4), Math.max(p.d / 2, 4), p.yaw);
  // The way through a town comes first, and everything else makes room for it. Wagons and people stand in the yard as well.
  const { breach } = streets(s, ring), grand = hearts(s, ring); s.keep(n.yard.x, n.yard.z, 12, 8.5, n.yard.yaw); for (const g of ring.gates) s.keep(g.x, g.z, 5.4, 7, g.yaw); for (const c of n.camps) s.keep(c.x, c.z, c.r + 2);

  // On the ground of our plots. Burnt by the fight, gone as soon as somebody of ours begins to build; and what is left of ours when they are back.
  for (const p of n.plots) {
    s.part(`before:${p.kind}`); const { pieces, hurt } = def.plots[p.kind], big = p.kind === 'barracks' || p.kind === 'workshop', k: PlotKind = p.kind;
    pieces.forEach(([kind, r, a, y = 0, size = 1], i) => s.set(kind, at(p, r, a, p.yaw), p.yaw + y, (v) => (v.plots[k] > 0 ? false : v.ours ? (i === 0 && v.growth >= 1 && hurt !== null ? hurt : v.growth === 0 && i > 0 ? true : i === 0 ? hurt ?? v.growth === 0 : false) : v.dead && i === 0 && hurt ? hurt : true), size));
    s.set(big ? 'burnt_frame' : 'rubble', p, p.yaw, (v) => !v.ours && v.plots[k] > 0);
  }

  // Houses, along the roads where there is room, with whatever people leave lying beside them. Where the wall stands from the first day they stand behind it; nowhere in it.
  const behind = def.wall.share[0] >= 0.4; s.boxes.push(...line);
  const spots = street(n), stands: Box[] = [], walls: Box[] = []; let tents = 0, solid = 0;
  const home = (h: Home, i: number, put: Pt & { yaw?: number }, near: Pt, stay: boolean, lane = false): { o: Pt & { yaw: number }; h: Home; i: number } => {
    // The door to the road, more or less.
    let yaw = atan2(near.x - put.x, near.z - put.z), least = Infinity; for (let k = 0; k < (lane ? 0 : 16); k++) { const a = k * 0.3927, d = contRoadDistance(put.x + sin(a) * 7, put.z + cos(a) * 7); if (d < least - 0.05) { least = d; yaw = a; } } if (put.yaw !== undefined) yaw = put.yaw; else yaw += s.dice(-0.3, 0.3);
    const o = { ...put, yaw }, /* In a large place it is spread evenly over all of it, over houses and over tents. */ luck = lane ? ((h.kind === 'war_tent' ? tents++ : solid++) * 0.618034 + hashString(n.seed) * 1e-4) % 1 : s.rng(), /* What we keep of those in the middle was not worth a torch. */ burnt = luck < 0.42 && !(stay && i >= 100), by_ = luck < 0.14 ? 1 : luck < 0.28 ? 2 : 3, f = sizeOf(h.kind, h.s ?? 1); const box = { x: o.x, z: o.z, yaw, hx: f.hx + 0.8, hz: f.hz + 0.8 }; walls.push(box); if (stay) stands.push(box); const there: When = (v) => stay || !swept(v);
    const it = s.set(h.kind, h.flush || lane ? o : at(o, 0, -h.r * 0.22, yaw), yaw, (v) => (there(v) === false ? false : !burnt || v.fire < by_ ? true : v.ours && v.growth >= 2 ? h.mended : h.hurt), h.s ?? 1); /* The third look of a hide hut has the north's snow on it. */ if (h.kind === 'hide_hut') it.seed -= it.seed % 3 === 2 ? 1 : 0;
    if (burnt && stay && !(lane && Q_?.core)) s.set('log_pile', at(o, h.r * 0.75, -h.r * 0.75, yaw), yaw + 0.4, (v) => v.ours && v.growth === 1);
    const side = s.rng() < 0.5 ? 1 : -1, odd = ODDS[Math.floor(s.rng() * ODDS.length)]!, by_side = at(o, side * h.r * 0.8, h.r * 0.2, yaw); if (contRoadDistance(by_side.x, by_side.z) > 3 && !(lane && Q_?.core)) s.set(odd, by_side, yaw + side * 1.3, (v) => there(v) !== false && (!v.dead || v.ours), 0.9);
    s.clears.push({ it: { x: o.x, z: o.z, r: h.r + 1 }, when: () => true }); s.yards.push({ it: { x: put.x + s.dice(-0.8, 0.8), z: put.z + s.dice(-0.8, 0.8), r: h.r * 0.72, grade: 0.35 }, when: () => true }); return { o, h, i };
  };
  const Q_ = lobesOf(n).length ? QUARTERS[placeOf(n)] : null;
  // Where the map has drawn ground for it, a place is as large as it is: quarters, lanes, grounds for the squads and houses along the lanes.
  const Q = yield* quarters(s, ring); yield; const homes = Q ? Q.lots.map((l, i) => { s.part(`home:${i}`); return home(l.h, i, l.at, l.near, true, true); }) : def.homes.flatMap((h, i) => {
    s.part(`home:${i}`); const near = spots.length ? spots[(i * 3) % Math.max(1, Math.min(spots.length, Math.ceil(def.homes.length * 0.7)))]! : ring.mid, put = (behind ? s.room(near, h.r, { within: 30, from: h.r, steep: 0.24, in: ring.line }) ?? s.room(ring.mid, h.r, { steep: 0.3, in: ring.line }) : null) ?? s.room(near, h.r, { within: 19, from: h.r, steep: 0.24 }) ?? s.room(ring.mid, h.r, { within: n.r * 0.55, from: 12, steep: 0.3 }); return put ? [home(h, i, put, near, true)] : [];
  });
  // And close about the middle, where one hears what is said at the fire. Whoever comes after them pulls down every other one.
  const huts = Q ? [] : def.close.flatMap((h, i) => { s.part(`close:${i}`); const put = s.room(b, h.r, { within: 36, from: 15, steep: 0.24 }); return put ? [home(h, 100 + i, put, b, i % 2 === 0)] : []; });
  // People at work, and those who come back to the same doors when it is ours.
  // One looks for doors with room before them: no squad, and no other house, whatever becomes of that.
  const doors = Q ? homes.filter(({ o, h }) => [-1.5, 1.5].every((r) => { const p = at(o, r, h.door + 0.9 - h.r * 0.22, o.yaw); return !Q.grounds.some((g) => !g.lane && far(g, p) < g.r + 1.6) && !walls.some((b) => Math.abs(b.x - p.x) < 16 && Math.abs(b.z - p.z) < 16 && (b.x !== o.x || b.z !== o.z) && beyondBox(b, p.x, p.z) < 0.7); })) : homes;
  doors.slice(0, def.folk).forEach(({ o, h, i }) => { const p = at(o, i % 2 ? 1.5 : -1.5, h.door + 0.9 - h.r * 0.22, o.yaw), doing = (['sit', 'sweep', 'chop', 'talk', 'dig', 'hammer'] as const)[i % 6]!, to = at(p, doing === 'sit' || doing === 'talk' ? 0.4 : 1.2, doing === 'sit' || doing === 'talk' ? 3 : -0.6, o.yaw); foe(`folk.${i}`, 'folk', p, atan2(to.x - p.x, to.z - p.z), { roam: i % 3 ? 0 : 3.5, steps: [0, 0], mild: true, habit: { doing, x: to.x, z: to.z } }); });
  doors.slice(0, 4).forEach(({ o, h, i }) => s.people.push({ it: { key: `moved.${i}`, look: (['folk_farmwife', 'folk_farmer', 'folk_child', 'folk_carter'] as const)[i % 4]!, ...spot(at(o, 1.4, h.door + 0.9 - h.r * 0.22, o.yaw), o.yaw), doing: i % 4 === 2 ? 'play' : i % 2 ? 'hammer' : 'talk' }, when: (v) => v.ours && v.growth >= (i % 2 ? 1 : 2) }));
  for (let i = 0; i < def.children && doors.length; i++) { const { o, h } = doors[(i >> 1) % doors.length]!, p = at(o, (i % 2 ? 1 : -1) * 1.1, h.door + 2.4, o.yaw); s.people.push({ it: { key: `child.${i}`, look: 'folk_child', ...spot(p, o.yaw + (i % 2 ? -1.5 : 1.5)), doing: 'play' }, when: calm }); }
  for (let i = 0; i < def.dogs && doors.length; i++) { const { o, h } = doors[(i * 3 + 1) % doors.length]!; foe(`dog.${i}`, 'dog', at(o, -1.8, h.door + 1.8, o.yaw), o.yaw, { roam: 6, steps: [0, 0], mild: true }); foe(`hound.${i}`, 'beast', at(o, -1.8, h.door + 1.8, o.yaw), o.yaw, { roam: 5, steps: [2, 3], pair: 90 + i }); }

  // Where the good of the place is made.
  const corner = (c: Corner, i: number): void => {
    s.part(`corner:${i}`); const near = spots.length ? spots[(i * 7 + 3) % spots.length]! : ring.mid, put = s.room(near, c.r, { within: 30, from: c.r }) ?? s.room(ring.mid, c.r, { within: n.r * 0.6, from: 20, steep: 0.3 }); if (!put) return;
    const o = { ...put, yaw: atan2(near.x - put.x, near.z - put.z) }, there: When = (v) => (v.ours ? v.growth >= 1 || i % 2 === 0 : true); stands.push({ x: o.x, z: o.z, hx: c.r * 0.8, hz: c.r * 0.8, yaw: o.yaw });
    for (const [kind, r, a, y = 0, size = 1] of c.pieces) s.set(kind, at(o, r, a, o.yaw), o.yaw + y, there, size);
    c.hands.forEach(([doing, r, a, tr, ta], k) => { const p = at(o, r, a, o.yaw), to = at(o, tr, ta, o.yaw); foe(`hand.${i}.${k}`, 'folk', p, atan2(to.x - p.x, to.z - p.z), { roam: 0, steps: [0, 0], mild: true, habit: { doing, x: to.x, z: to.z } }); });
    c.beasts?.forEach((look, k) => s.people.push({ it: { key: `beast.${i}.${k}`, look, ...spot(at(o, -2.4 + k * 2.2, -1.6 + (k % 2) * 1.8, o.yaw), o.yaw + k * 1.9), doing: k === 1 ? 'stand' : 'graze' }, when: (v) => v.ours ? v.growth >= 1 : !v.dead && v.ready < 3 }));
    walls.push({ x: o.x, z: o.z, hx: c.r * 0.7, hz: c.r * 0.7, yaw: o.yaw }); ground(o, c.r, 0.37);
  };
  const list = CORNERS[n.good]; for (let i = 0; i < (Q_?.core ? 0 : def.corners); i++) corner(list[i % list.length]!, i);
  for (let i = 0; i < (Q ? 0 : def.fields); i++) { s.part(`field:${i}`); const put = s.room(ring.mid, 6, { within: n.r * 0.62, from: 26, out: ring.line, steep: 0.16 }); if (!put) continue; const yaw = s.dice(0, 6.2); s.set('field', put, yaw, () => true); s.set('wattle', at(put, 0, 5.2, yaw), yaw, (v) => !v.dead || v.ours); s.set('wattle', at(put, 3.2, 5.2, yaw), yaw, (v) => !v.dead); stands.push({ x: put.x, z: put.z, hx: 5.4, hz: 5.4, yaw }); foe(`field.${i}`, 'folk', at(put, 1, 1, yaw), yaw, { roam: 0, steps: [0, 0], mild: true, habit: { doing: 'dig', ...at(put, 1, 3, yaw) } }); s.clears.push({ it: { ...put, r: 6.4 }, when: () => true }); }
  yield; if (Q) settle(Q.grounds); yield;
  // One fire in the middle of it, where they sit in the evening.
  s.part('fire'); const hearth = s.room(b, 3.2, { within: 26, from: 9 }); if (hearth) { s.set('campfire', hearth, 0, enemys); s.things.push({ it: { key: 'their-fire', kind: 'fire', of: 'them', ...spot(hearth) }, when: enemys }); [0.4, 2.5, 4.4].forEach((a, k) => { const p = round(hearth, a, 1.9); foe(`fire.${k}`, 'folk', p, a + Math.PI, { roam: 0, steps: [0, 0], mild: true, habit: { doing: k ? 'sit' : 'warm', x: hearth.x, z: hearth.z } }); }); ground(hearth, 3.4, 0.38, enemys); }

  for (const q of line) s.boxes.splice(s.boxes.indexOf(q), 1);

  // ── What war makes of it ──────────────────────────────────────────────────────
  // Warned: whatever has wheels or legs is dragged beside the road, never onto it: somebody has to get home.
  s.part('barricades'); ring.gates.forEach((g, i) => {
    for (const k of [-1, 1]) { s.put('field_barricade', by(g, k * 5.6, 5.5), g.yaw + k * 0.3, from(1)); s.put(k > 0 ? 'cart' : 'shield_rail', by(g, k * 8.2, 2.6), g.yaw + k * 0.5, from(1)); s.put('field_stakes', by(g, k * 6, 10), g.yaw + k * 0.25, from(2)); s.put('field_stakes', by(g, k * 10.4, 8), g.yaw + k * 0.5, from(3)); s.put('vhar_post', by(g, k * 5.8, -2.4), g.yaw, (v) => enemys(v) && v.ready < def.wall.gates, 1.1); s.put('ember_brazier', by(g, k * 5, -5.4), 0, from(1)); }
    foe(`watch.${i}`, 'foot', by(g, 2.4, 2.5), g.yaw, { roam: 1.2, steps: [0, 3], pair: 10 + i }); if (i === 0) foe('watch.also', 'shot', by(g, -2.4, 2), g.yaw, { roam: 1.2, steps: [0, 3], pair: 10 });
    if (i > 0) foe(`militia.${i}.0`, 'levy', by(g, -2.4, 2.4), g.yaw, { roam: 1.5, steps: [1, 1], pair: 10 + i }); foe(`gate.${i}`, 'shot', by(g, i ? -2.4 : 0.4, 0.6), g.yaw, { roam: 1.2, steps: [2, 3], pair: 10 + i }); foe(`gate.${i}.heavy`, 'heavy', by(g, 0, 7), g.yaw, { roam: 1, steps: [3, 3], pair: 10 + i });
    // The only way in is held by two of them.
    if (ring.gates.length === 1) foe(`gate.${i}.heavy.1`, 'heavy', by(g, 2.2, 8.2), g.yaw, { roam: 1, steps: [3, 3], pair: 10 + i });
  });
  const bell = n.plots.find((p) => p.kind === 'board'); if (bell) { foe('bell', 'levy', by(bell, 0, 2.6), bell.yaw + Math.PI, { roam: 0, steps: [1, 2], pair: 30, habit: { doing: 'hammer', x: bell.x, z: bell.z } }); foe('bell.also', 'levy', by(bell, 1.8, 3.2), bell.yaw, { roam: 2, steps: [1, 1], pair: 30 }); }
  // Held: those who have marched in walk the roads outside, two by two.
  s.part('rounds'); ring.gates.slice(0, 3).forEach((g, i) => { const out = spots.filter((p) => far(p, g) > 8 && far(p, g) < 46 && far(p, ring.mid) > far(g, ring.mid)).sort((p, q) => far(p, g) - far(q, g)); if (!out.length) return; const route = [by(g, 0, -7), by(g, 0, 4), ...out.slice(0, 3)].map((p) => ({ x: p.x, z: p.z })); for (const k of [0, 1]) foe(`round.${i}.${k}`, k ? 'shot' : 'foot', by(g, k * 1.4, -7), g.yaw, { roam: 0, steps: [i ? 3 : 2, 3], pair: 40 + i, route: route.map((p) => ({ x: p.x + k * 1.3, z: p.z + k * 0.4 })) }); });

  // The answer: parts of a war camp before the walls, on the side from which we come and then all the way round (places/answer.ts).
  if (town) for (let i = 0; i < PARTS; i++) part(s, n.camps.length + i, i, ring);

  yield; s.part('wall'); const { wall } = def, share = (v: View): number => wall.share[v.ready], put = town || wall.share[0] >= 0.4 ? 'set' : 'put';
  for (const [i, q] of ring.pieces.entries()) if (i !== breach) s[put](wall.kind, q, q.yaw, wall.stays ? (v) => !v.ours || v.wall === 0 || q.rank >= v.wall / 8 : (v) => !swept(v) && q.rank < share(v) && (!v.dead || (q.rank * 7) % 1 < 0.6), q.s);
  ring.gates.forEach((g, i) => { const on: When = wall.stays ? (v) => !v.ours || v.wall === 0 : till((v) => v.ready >= wall.gates); s.set(wall.gate, g, g.yaw, on); s.things.push({ it: { key: `foe-gate.${i}`, kind: 'gate', of: 'them', ...spot(g, g.yaw) }, when: (v) => !v.ours && on(v) !== false }); });
  // Towers behind the corners, a step inside, those next to a gate first.
  const corners = ring.line.map((q) => ({ q, d: Math.min(99, ...ring.gates.map((g) => far(g, q))) })).filter((q) => q.d >= 9).sort((p, q) => p.d - q.d), stood: Pt[] = [];
  for (const { q } of corners) { if (stood.length >= wall.towers[3] || stood.some((p) => far(p, q) < 24)) continue; const d = far(ring.mid, q), t = { x: q.x + ((ring.mid.x - q.x) / d) * 2.7, z: q.z + ((ring.mid.z - q.z) / d) * 2.7 }, k = stood.length; if (s.put(wall.tower, t, atan2(q.x - ring.mid.x, q.z - ring.mid.z), wall.stays ? () => true : till((v) => k < wall.towers[v.ready], k % 2 ? 'host_tower_burnt' : null))) { stood.push(q); /* At its foot, where nothing else is. */ const foot = [0, 0.7, -0.7, 1.3, -1.3].map((a) => round(t, atan2(ring.mid.x - q.x, ring.mid.z - q.z) + a, 2.8)); foe(`tower.${k}`, 'shot', foot.find((p) => !s.boxes.some((b) => (b.x !== t.x || b.z !== t.z) && Math.abs(b.x - p.x) < 16 && Math.abs(b.z - p.z) < 16 && beyondBox(b, p.x, p.z) < 0.9)) ?? foot[0]!, atan2(q.x - ring.mid.x, q.z - ring.mid.z), { roam: 1.5, steps: [2, 3], pair: 50 + k }); } }
  if (Q_?.core && wall.share[0] >= 0.7) outworks();
  if (town) { s.part('keep'); const k = keepAt(n), all = keepBoxes(n); s.set('vhar_temple', k, k.yaw, (v) => (v.ours || v.flag === 'us' ? 'vhar_temple_cold' : true), 1); stands.push(...all); for (const q of all) s.clears.push({ it: { x: q.x, z: q.z, r: Math.max(q.hx, q.hz) + 4 }, when: () => true }); }
  if (grand.heart?.kind === 'vhar_pyre') stands.push({ ...grand.heart.at, hx: 8, hz: 11.4 });

  // Tents of those who have marched in, each lot round its own fire.
  for (let i = 0; i < (Q_?.core ? 0 : def.lots[3]); i++) {
    s.part(`lot:${i}`); const lit: When = (v) => enemys(v) && i < def.lots[v.ready], on = till((v) => i < def.lots[v.ready], i % 2 ? null : 'host_tent_burnt'), o = s.room(ring.mid, 6.4, { in: ring.line, within: n.r }) ?? s.room(ring.mid, 6.4, { from: 10, within: n.r + 14 }); if (!o) continue; const open = atan2(b.x - o.x, b.z - o.z), first = def.lots.findIndex((k) => k > i) as Ready;
    s.set(i % 2 ? 'campfire' : 'ember_brazier', o, open, lit); for (const k of [-1, 0, 1]) s.set('war_tent', round(o, open + Math.PI + k * 1.25, 4.3), open + k * 1.25, on, s.dice(0.9, 1.05)); s.set((['host_rack', 'sack_heap', 'loot_pile', 'host_dump', 'weapon_rack'] as const satisfies readonly StructureKind[])[i % 5]!, by({ ...o, yaw: open }, 4.4, 2.6), open + 0.4, lit);
    foe(`lot${i}.0`, 'foot', round(o, open, 2.6), open, { roam: 2.5, steps: [first, 3], pair: 60 + i }); foe(`lot${i}.1`, i % 3 === 2 ? 'caster' : 'shot', round(o, open - 1, 3), open, { roam: 3, steps: [first, 3], pair: 60 + i }); ground(o, 6.4, 0.36, (v) => on(v) !== false);
  }
  yield; s.boxes.push(...line); const lanes_ = Q ? Q.lanes.flatMap((l) => l.points) : [];
  yield; yield* reign(s, ring, grand, { breach, inner: Q ? Q.borders.filter((q) => q.kind === 'old_wall') : [], lanes: lanes_, homes: [...homes, ...huts].map(({ o, h }) => ({ x: o.x, z: o.z, r: h.r })), doors: [...homes, ...huts].flatMap(({ o, h }) => [1.1, 2.7].map((d) => at(o, 0, h.door + d - h.r * 0.22, o.yaw))) }); yield; lived(s, ring, [...homes, ...huts].map(({ o, h }): Lived => ({ o, r: h.r, door: at(o, 0, h.door + 1.1 - h.r * 0.22, o.yaw) })), { spots, hearth, lanes: lanes_, tight: Q_?.core !== undefined, solid: [...walls, ...n.plots.filter((p) => p.kind === 'barracks' || p.kind === 'workshop').map((p): Box => ({ x: p.x, z: p.z, hx: 3.8, hz: 4, yaw: p.yaw }))], there: (v) => !swept(v), racks: Q ? def.racks * 2 : def.racks, mast: Q ? Q.lobes.length : def.masts, pens: Q ? 0 : def.pens }); for (const q of line) s.boxes.splice(s.boxes.indexOf(q), 1);
  return { stands };

  /** Before the wall: a ditch full of stakes all the way round, and before the gate one comes to first a second one, with ground between the two that everybody on the wall can throw at. */
  function outworks(): void {
    s.part('outworks'); const on: When = wall.stays ? (v) => !v.ours || v.wall === 0 : (v) => !swept(v), g = ring.gates[mainGate(n, ring.gates)]; const dug: Box[] = [];
    // One length beside the other: only where something stands, a road comes through or water lies does the ditch end.
    for (const q of ring.pieces) { const p = by(q, 0, 6.4), f = sizeOf('field_stakes', q.s), b: Box = { x: p.x, z: p.z, yaw: q.yaw, ...f }; if (contRoadDistance(p.x, p.z) < 4 || [-1, 1].some((e) => { const o = by(b, e * f.hx * 1.06, 0); return contRoadDistance(o.x, o.z) < 1.2; }) || depthAt(p.x, p.z) > 0.25 || ring.gates.some((o) => far(o, p) < 10) || s.boxes.some((o) => Math.abs(o.x - b.x) < 16 && Math.abs(o.z - b.z) < 16 && touch(o, b, 0.2))) continue; s.set('field_stakes', p, q.yaw, on, q.s * 1.06); dug.push(b); } s.boxes.push(...dug); stands.push(...dug);
    if (!g || !town) return; let o: Pt & { yaw: number } = { ...by(g, 0, 19), yaw: g.yaw }, least = Infinity;
    // Where the road is by then, and square to it.
    for (let k = -14; k <= 14; k++) { const p = by(g, k * 0.7, 19 - Math.abs(k) * 0.1), d = contRoadDistance(p.x, p.z) + Math.abs(k) * 0.004; if (d < least) { least = d; o = { ...p, yaw: g.yaw }; } } { let best = Infinity, yaw = g.yaw; for (let k = -9; k <= 9; k++) { const a = g.yaw + k * 0.08, d = [-7, -4, 4, 7].reduce((m, r) => { const p = round(o, a, r); return m + contRoadDistance(p.x, p.z); }, 0) + Math.abs(k) * 0.02; if (d < best) { best = d; yaw = a; } } o = { ...o, yaw }; }
    const f = sizeOf(wall.gate); if ([-1, 1].some((e) => { const p = by(o, e * f.hx * 0.72, 0); return contRoadDistance(p.x, p.z) < 0.7 || depthAt(p.x, p.z) > 0.2; })) return; s.set(wall.gate, o, o.yaw, on); s.keep(o.x, o.z, 5.6, 2.4, o.yaw);
    for (const e of [-1, 1]) {
      const a = by(g, e * 8.5, 1.2), b = by(o, e * 7.6, -0.4), L = far(a, b), m = Math.max(2, Math.round(L / 4.85)); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, yaw = atan2(b.z - a.z, -(b.x - a.x)) + (e > 0 ? Math.PI : 0); if ([-2.4, 0, 2.4].every((r) => { const q = by({ ...p, yaw }, r, 0); return contRoadDistance(q.x, q.z) > 1.4; })) s.set(wall.kind, p, yaw, on, Math.min(1.15, (L / m) * 0.206)); }
      s.put(wall.tower, by(o, e * 9.4, -3), o.yaw, on); s.put('vhar_banner', by(o, e * 7.4, 3.4), o.yaw, (v) => on(v) !== false && v.flag !== 'us', 1.25); s.put('field_stakes', by(o, e * 10.5, 5.5), o.yaw, on); s.put('ember_brazier', by(o, e * 5.4, -9), 0, on);
    }
  }

  /** What is on the ground of each squad, its beasts' pens, fields, and the lanes between all that. */
  function settle(grounds: readonly Ground[]): void {
    /** The longest piece of a lane near by that he can walk without a stop, every nine metres a point of it. */
    const roundOf = (g: Ground): Pt[] => { let best: Pt[] = []; for (const l of Q!.lanes) { let run: Pt[] = []; for (const p of l.points) { if (far(p, g) < 42) { run.push(p); if (run.length > best.length) best = run; } else run = []; } } return best.filter((_, k) => k % 3 === 0); };
    const { lanes, pens, odds, fields, lots, lobes, borders, towers } = Q!, here = from(0), list = CORNERS[n.good];
    lanes.forEach((l, i) => { s.part(`lane:${i}`); if (!l.road) l.points.forEach((p, k) => { const wide = l.half * 1.15; if (contRoadDistance(p.x, p.z) > 0.4) s.yards.push({ it: { x: p.x + s.dice(-0.4, 0.4), z: p.z + s.dice(-0.4, 0.4), r: wide * s.dice(0.8, 1.2), grade: 0.36 }, when: () => true }); if (k % 2 === 0) s.clears.push({ it: { x: p.x, z: p.z, r: 3.4 }, when: () => true }); }); });
    // Where so many live nothing grows any more, but for a corner here and there.
    if (Q_!.core) { s.part('trampled'); const R = Q_!.core.R * Q_!.core.rows, seat = lobes.at(-1)!, W = Math.max(R, far(seat, n) + seat.r); for (let z = -W; z <= W; z += 6.6) for (let x = -W; x <= W; x += 7.4) { const p = { x: n.x + x + s.dice(-1.4, 1.4) + (Math.round(z / 6.6) % 2 ? 3.7 : 0), z: n.z + z + s.dice(-1.4, 1.4) }, r = s.dice(5, 6.6), grade = s.dice(0.32, 0.37); if ((far(p, n) < R || far(p, seat) < seat.r) && inside(ring.line, p.x, p.z) && s.rng() > 0.05) s.yards.push({ it: { ...p, r, grade }, when: () => true }); } }
    // Between the quarters. Our wagons take it along for firewood; until then it stands, but where it has burnt.
    s.part('borders'); borders.forEach((q, i) => s.set(q.kind === 'vhar_fence' && i % 7 === 3 ? 'vhar_hide' : q.kind, q, q.yaw, (v) => !swept(v) && (v.fire < 2 || i % 3 > 0 || /gate$/.test(q.kind)), q.s)); towers.forEach((q, i) => s.set(town ? 'old_tower' : 'field_lookout', q, q.yaw, till(() => true, i % 2 ? 'host_tower_burnt' : null)));
    grounds.forEach((g, i) => {
      s.part(`ground:${i}`); const own: Box[] = [], add = (kind: StructureKind, r: number, a: number, y = 0, size = 1, when: When = here): void => { const p = by(g, r, a), f = sizeOf(kind, size); if (contRoadDistance(p.x, p.z) < Math.max(f.hx, f.hz) + 1.7) return; s.set(kind, p, g.yaw + y, when, size); own.push({ x: p.x, z: p.z, yaw: g.yaw + y, ...f }); }, R = g.r;
      if (g.kind === 'fire') { add('campfire', 0, 0, 0, 1.1); add('log_pile', 0, -R * 0.86, 0.1); add(i % 2 ? 'vhar_hide' : 'loot_pile', R * 0.8, -R * 0.45, 0.9); }
      else if (g.kind === 'drill') { add('weapon_rack', -R * 0.82, -R * 0.4, 1.3); add('vhar_post', R * 0.86, R * 0.36); add('vhar_post', R * 0.86, -R * 0.4); }
      else if (g.kind === 'sleep') { for (const k of [-1, 0, 1]) add('war_tent', k * R * 0.72, -R * (k ? 0.5 : 0.8), k * -0.7, 0.92); add('campfire', 0, R * 0.2, 0, 0.9); }
      else if (g.kind === 'work') { stands.push({ x: g.x, z: g.z, hx: R, hz: R, yaw: g.yaw }); const c = list[i % list.length]!, k = Math.min(1, (R + 0.6) / c.r); for (const [kind, r, a, y = 0, size = 1] of c.pieces) add(kind, r * k, a * k - 0.9, y, size, (v) => (v.ours ? v.growth >= 1 || i % 2 === 0 : true)); c.hands.forEach(([doing, r, a, tr, ta], h) => { const p = by(g, r * k, a * k - 0.9), to = by(g, tr * k, ta * k - 0.9); foe(`toil.${i}.${h}`, 'folk', p, atan2(to.x - p.x, to.z - p.z), { roam: 0, steps: [0, 0], mild: true, habit: { doing, x: to.x, z: to.z } }); }); }
      else if (g.lane) { /* The lane is full of them already. */ }
      else if (g.kind === 'guard') { add('ember_brazier', R * 0.7, -R * 0.3); add('shield_rail', -R * 0.5, R * 0.86, 0.1); add('vhar_post', -R * 0.85, -R * 0.2); }
      else if (g.kind === 'hard') { add('vhar_mast', 0, -R * 0.9); for (const k of [-1, 1]) add('ember_brazier', k * R * 0.86, -R * 0.3); add('vhar_banner', R * 0.5, -R * 0.84, 0.2, 1.1); }
      else add('vhar_post', R * 0.8, -R * 0.5);
      const near = lots.filter((l) => l.quarter === g.quarter).sort((p, q) => far(p.at, g) - far(q.at, g))[0], door = near ? round(near.at, atan2(near.near.x - near.at.x, near.near.z - near.at.z), near.h.door + 1.4) : by(g, 0, R), way = g.kind === 'patrol' ? roundOf(g) : [];
      s.squads.push({ x: g.x, z: g.z, yaw: g.yaw, r: g.r, quarter: g.quarter, n: g.n, kind: g.kind, slots: slotsOn(g, own), door, ...(way.length > 2 ? { way } : {}) });
      if (g.lane) return; walls.push({ x: g.x, z: g.z, hx: R * 0.7, hz: R * 0.7, yaw: g.yaw }); ground(g, R * 1.05, 0.37);
    });
    // Posts by the names the way through a town has for them (streets.ts), for whoever counts by those: with the squads of that stage.
    if (streetsOf(n)) for (const k of [0, 1, 2] as const) { const all = s.squads.filter((g) => lobes[g.quarter]?.stage === k), had = new Set(s.foes.map(({ it }) => it.key)); if (all.length) for (let i = 0; i < CORNERS_OF; i++) for (let j = 0; j < POSTS_AT; j++) { const key = `st${k}.${i}.${j}`, g = all[i % all.length]!, p = g.slots[(j + POSTS_AT * Math.floor(i / all.length)) % g.slots.length]!; if (!had.has(key)) s.foes.push({ it: { key, camp: 'captain', role: 'foot', x: p.x, z: p.z, yaw: p.yaw, from: 0, roam: 1.2, stage: k }, when: enemys }); } }
    pens.forEach((p, i) => {
      s.part(`pen:${i}`); const beasts = ['front_ox', 'front_ox_dark'] as const, stood: When = (v) => (v.ours ? v.growth >= 1 : !v.dead || i % 2 === 0);
      // Eight lengths of fence, and the one by the lane left out: somebody has to get in.
      for (let k = 0; k < 9; k++) { if (k === 0) continue; const a = p.yaw + k * 0.6981, o = round(p, a, 5.5); s.set('vhar_fence', o, a, stood); } s.set(i % 2 ? 'trough' : 'haystack', round(p, p.yaw + 2.4, 3), p.yaw, stood); s.set('dung_heap', round(p, p.yaw - 2.2, 3.4), 0, stood, 0.8);
      for (let k = 0; k < 3; k++) s.people.push({ it: { key: `herd.${i}.${k}`, look: beasts[(i + k) % 2]!, ...spot(round(p, p.yaw + k * 2.1 + 1, 2.1), p.yaw + k * 2.3), doing: k === 1 ? 'stand' : 'graze' }, when: (v) => (v.ours ? v.growth >= 1 : !v.dead && v.ready < 3) }); stands.push({ x: p.x, z: p.z, hx: 6.2, hz: 6.2, yaw: 0 }); ground(p, 6, 0.33);
    });
    for (const o of odds) s.set(o.kind, o, o.yaw, (v) => !swept(v) && (!v.dead || v.ours), 0.95);
    fields.forEach((p, i) => { s.set('field', p, p.yaw, () => true); for (const k of [-1, 1]) s.set('wattle', at(p, k * 1.7, 5.2, p.yaw), p.yaw, (v) => !v.dead || v.ours); stands.push({ x: p.x, z: p.z, hx: 5.4, hz: 5.4, yaw: p.yaw }); foe(`field.${i}`, 'folk', at(p, 1, 1, p.yaw), p.yaw, { roam: 0, steps: [0, 0], mild: true, habit: { doing: 'dig', ...at(p, 1, 3, p.yaw) } }); s.clears.push({ it: { x: p.x, z: p.z, r: 6.4 }, when: () => true }); });
  }
}
