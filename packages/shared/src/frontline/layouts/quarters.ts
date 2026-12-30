import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { inside } from '../../war/layoutGround.ts';
import { QUARTERS, THEMES, groundR, lobesOf, type GroundKind, type Lobe, type Theme } from '../places/grounds.ts';
import { streetsOf } from '../places/streets.ts';
import { PLACE_SIZE } from '../size.ts';
import { placeOf } from '../places/types.ts';
import { by, far, round, type Desk, type Pt, type Ring } from './desk.ts';
import { TAU, coreLanes, lobeAt, nearest, openLanes, toLine, type Lane } from './lanes.ts';
import { halls, rows, type Lot } from './rows.ts';
import { mainGate } from './streets.ts';

/**
 * A place of theirs as large as it is: which lanes lead through its quarters, where its squads stand in them and beside them, and where the houses go that so many
 * live in. No circle and no grid: people have walked from the gate to the well and from the well to the beasts, and whoever came later built beside that.
 * Lanes come first (lanes.ts), then what divides the quarters, then the grounds of the squads, then houses along the lanes: loosely in a watch, wall to wall
 * where a place has a core (rows.ts). Nothing here is a structure yet, only where; layouts/natives.ts puts it up, and burns some of it.
 */
export interface Ground extends Pt { readonly yaw: number; readonly r: number; readonly kind: GroundKind; /** Which quarter, and the how manieth in it: whoever comes in at the edge meets the first one first. */ readonly quarter: number; readonly n: number; /** They stand in the lane itself, from one row of houses to the other: half its width. */ readonly lane?: number }
export interface Border extends Pt { readonly yaw: number; readonly kind: StructureKind; readonly s: number }
export interface Quarters {
  readonly lobes: readonly Lobe[]; readonly lanes: readonly Lane[]; readonly grounds: readonly Ground[]; readonly lots: readonly Lot[];
  /** What stands between two quarters, with a way through wherever a lane or a road goes. */ readonly borders: readonly Border[]; /** Beside the ways through the wall round whoever commands. */ readonly towers: readonly (Pt & { yaw: number })[];
  readonly pens: readonly (Pt & { yaw: number })[]; readonly odds: readonly (Pt & { yaw: number; kind: StructureKind })[]; readonly fields: readonly (Pt & { yaw: number })[];
}
const GOLDEN = 2.399963, /** Metres behind the gate. */ KETTLE = 18;

/** Piece by piece: whoever has a picture to draw meanwhile takes the next step when there is time (layouts/index.ts). */
export function* quarters(s: Desk, ring: Ring): Generator<void, Quarters | null> {
  const n = s.node, kind = placeOf(n), lobes = lobesOf(n), want = QUARTERS[kind], { core } = want, size = PLACE_SIZE[kind]; if (!lobes.length) return null;
  const mid = lobes.at(-1)!, sides = lobes.slice(0, core ? -2 : -1), heart: Pt = core ? n : mid, G = groundR(kind);
  s.part('lanes'); const edge = sides.map((o) => { const a = atan2(o.x - heart.x, o.z - heart.z) + s.dice(-0.45, 0.45); return round(o, a, o.r * 0.95); }), turn = sides.map((o) => ({ o, a: atan2(o.x - heart.x, o.z - heart.z) })).sort((p, q) => p.a - q.a), lanes = core ? coreLanes(s, core, lobes, ring) : openLanes(s, lobes, edge, turn);
  const laneAt = nearest(lanes, n);
  const free = (x: number, z: number, r: number): boolean => { for (const b of s.boxes) { if (Math.abs(b.x - x) > 24 + r || Math.abs(b.z - z) > 24 + r) continue; if (beyondBox(b, x, z) < r) return false; } return true; }, dry = (x: number, z: number, r: number): boolean => depthAt(x, z) < 0.1 && unevenness(x, z, r) < r * 0.62;
  yield;

  const great: Lot[] = core && mid.theme === 'lords' ? halls(s, mid, ring.line).map((l) => ({ ...l, quarter: lobes.length - 1 })) : [], lots: Lot[] = [];

  // ── Borders: whoever goes from one quarter to the next goes by a way, and somebody stands in it. ──
  s.part('borders'); const borders: Border[] = [], towers: (Pt & { yaw: number })[] = [];
  const along = (line: readonly Pt[], what: StructureKind, share: number, gates: readonly Pt[] = []): void => {
    const half = 2.5, step = 4.85, laid: Desk['boxes'] = []; let open = true;
    for (let i = 1, from = line[0]!; i < line.length; i++) {
      const to = line[i]!, L = far(from, to); if (L < step * 0.8) continue; const m = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 }, yaw = atan2(to.z - from.z, -(to.x - from.x)), long = Math.min(1.15, (L * 1.03) / (half * 2)); from = to;
      const clear = [m, by({ ...m, yaw }, -half, 0), by({ ...m, yaw }, half, 0)].every((p) => laneAt(p.x, p.z).edge > 0.9 && contRoadDistance(p.x, p.z) > 2 && inside(ring.line, p.x, p.z) && depthAt(p.x, p.z) < 0.3) && toLine(ring.line, m.x, m.z) > 3.4 && free(m.x, m.z, 2.6);
      if (!clear || s.rng() > share) { open = true; continue; }
      borders.push({ ...m, yaw, kind: what, s: long }); laid.push({ x: m.x, z: m.z, yaw, hx: half * long + 0.2, hz: 1 });
      // Where it begins again beside a way through there is a tower behind it.
      if (gates.length && open && towers.length < 5 && towers.every((t) => far(t, m) > 13)) { const a = atan2(mid.x - m.x, mid.z - m.z), t = round(m, a, 4.4); if (free(t.x, t.z, 2.6) && laneAt(t.x, t.z).edge > 2.2 && contRoadDistance(t.x, t.z) > 3.6) { towers.push({ ...t, yaw: a + Math.PI }); s.keep(t.x, t.z, 2.7); } }
      open = false;
    }
    s.boxes.push(...laid);
  };
  if (core && want.inner) {
    // Its gate stands where the way from the market goes through; nobody comes to him otherwise.
    const way = lanes.find((l) => l.last)!.points, k = way.findIndex((p) => far(p, mid) < mid.r), g = way[Math.max(1, k)]!, h = way[Math.max(0, k - 1)]!, gate = { ...g, yaw: atan2(h.x - g.x, h.z - g.z) };
    borders.push({ ...gate, kind: want.inner === 'old_wall' ? 'old_gate' : 'field_gate', s: 1 });
    // From one post of it all the way round to the other.
    const a = atan2(g.x - mid.x, g.z - mid.z), d = (want.inner === 'old_wall' ? 6.3 : 4.1) / mid.r, pieces = Math.round(((TAU - d * 2) * mid.r) / 4.85), line = Array.from({ length: pieces + 1 }, (_, i) => round(mid, a + d + (i / pieces) * (TAU - d * 2), mid.r)); along(line, want.inner, 1, [gate]); for (const e of [-1, 1]) { const p = by(gate, e * 4.9, 0); s.boxes.push({ x: p.x, z: p.z, yaw: gate.yaw, hx: 1.3, hz: 1.8 }); }
  }
  // Between houses that stand wall to wall there is no line to draw: there every lane that leads on to the next stage has a gate in it.
  const gates: (Pt & { yaw: number; deep: number; half: number })[] = [];
  if (core && want.between) for (const l of lanes) { if (l.last || l.half < 1.7) continue; let was = -1; l.points.forEach((p, i) => {
    const q = lobeAt(lobes, p.x, p.z), stage = q < 0 || far(p, n) > core.R * core.rows ? -1 : lobes[q]!.stage; if (stage < 0 || stage > 1) return; const turn = was >= 0 && was !== stage; was = stage; if (!turn || i === 0) return;
    const o = l.points[i - 1]!, k = stage ? -1 : 1, yaw = atan2((p.x - o.x) * k, (p.z - o.z) * k), m = { x: (p.x + o.x) / 2, z: (p.z + o.z) / 2, yaw }; if (gates.some((g) => far(g, m) < 15) || !free(m.x, m.z, 2.2)) return;
    if (want.between === 'field_palisade') { if ([-1, 1].some((e) => { const c = by(m, e * 3.7, 0); return !free(c.x, c.z, 0.5); })) return; borders.push({ ...m, kind: 'field_gate', s: 1 }); for (const e of [-1, 1]) { const c = by(m, e * 3.75, 0); s.boxes.push({ x: c.x, z: c.z, yaw, hx: 0.6, hz: 0.7 }); } }
    // Whatever has wheels, dragged half across from either side: one goes through in a bend.
    else for (const e of [-1, 1]) { const c = by(m, e * (l.half + 0.9), e * 1.9); /* Never into a second road beside this one. */ if ([-2.2, -1, 0, 1, 2.2].some((r) => { const p = by({ ...c, yaw }, r, 0); return contRoadDistance(p.x, p.z) < -0.75; })) continue; borders.push({ ...c, yaw: yaw + e * 0.12, kind: want.between!, s: 1 }); s.boxes.push({ x: c.x, z: c.z, yaw, hx: 2.1, hz: 0.6 }); }
    gates.push({ ...m, deep: -1, half: l.half });
  }); }
  if (!core && want.between) turn.forEach((p, k) => {
    const q = turn[(k + 1) % turn.length]!; let gap = q.a - p.a; if (gap <= 0) gap += TAU; if (turn.length < 2 || gap > 2.6) return; const line: Pt[] = [], deep = (o: Lobe, r: Pt): number => far(o, r) / o.r;
    for (let d = 0; d < 400; d += 4.85) { let lo = p.a, hi = p.a + gap; for (let j = 0; j < 12; j++) { const a = (lo + hi) / 2, o = round(heart, a, d); if (deep(p.o, o) < deep(q.o, o)) lo = a; else hi = a; } const o = round(heart, lo, d); if (deep(mid, o) < deep(p.o, o) * 1.04) continue; if (!inside(ring.line, o.x, o.z)) break; line.push(o); }
    if (line.length > 2) along(line, want.between!, 0.93);
  });
  yield;

  // ── Grounds: a squad beside the way, far enough from the next one that a group can take it by itself. ──
  s.part('grounds'); const grounds: Ground[] = [], each = (size.squad[0] + size.squad[1]) / 2, shares = core ? 0 : lobes.reduce((m, o) => m + (o.last ? 1.35 : 1), 0);
  /** Squads that a quarter may have to take, and one more to choose from. */
  const need = (o: Lobe): number => { if (!core) return Math.ceil((size.stands * (o.last ? 1.35 : 1)) / shares / each) + 1; const alike = lobes.filter((q) => (want.inner ? q.stage === o.stage : true)).length, part = want.inner ? [0.21, 0.25, 0.3][o.stage]! : 0.72; return Math.ceil((size.stands * part) / alike / each); };
  // Those behind the barricade in the main gate's road stand where the kettle runs (streets.ts).
  const main = core && streetsOf(n) ? ring.gates[mainGate(n, ring.gates)] : undefined, street = main && lanes.filter((l) => l.road).flatMap((l) => l.points).filter((p) => inside(ring.line, p.x, p.z) && Math.abs(far(p, main) - KETTLE) < 2.5).map((p) => ({ ...p, yaw: atan2(main.x - p.x, main.z - p.z) }))[0];
  const LANES = 0.45, inLane = new Set<GroundKind>(['guard', 'patrol']);
  lobes.forEach((o, quarter) => {
    const theme: Theme = THEMES[o.theme], count = need(o), from = o.last ? n.banner : edge[quarter] ?? n.banner, spots: Pt[] = [], ways: (Pt & { yaw: number; lane: number })[] = [];
    // Where houses stand wall to wall the ways themselves are held: behind every gate, and then wherever a lane is far enough from the next squad.
    const hold = (most: number): void => {
      const put = (p: Pt, yaw: number, half: number): void => { if (ways.length >= most || lobeAt(lobes, p.x, p.z) !== quarter || !inside(ring.line, p.x, p.z) || toLine(ring.line, p.x, p.z) < 9 || [...spots, ...ways, ...grounds].some((q) => far(q, p) < 14) || ![-4, 0, 4].every((a) => { const q = by({ ...p, yaw }, 0, a); return free(q.x, q.z, half * 0.8); }) || !dry(p.x, p.z, 3)) return; ways.push({ ...p, yaw, lane: half }); s.keep(p.x, p.z, half - 0.1, 5.4, yaw); };
      if (street) put(street, street.yaw, 2.7); for (const g of gates) put(by(g, 0, -8), g.yaw, g.half); const all = lanes.filter((l) => l.half > 1.7).flatMap((l) => l.points.slice(2, -2).map((p, i) => ({ p, q: l.points[i + 3]!, half: l.half }))); if (!all.length) return;
      for (let i = 0, k = Math.floor(s.rng() * all.length); i < all.length && ways.length < most; i++, k = (k + 37) % all.length) { const { p, q, half } = all[k]!, a = atan2(q.x - p.x, q.z - p.z), out = atan2(from.x - p.x, from.z - p.z); put(p, cos(a - out) >= 0 === !o.last ? a : a + Math.PI, half); }
    };
    // In a small one they make do with less room, and with a corner of the next.
    const beside = (most: number): void => { for (const [apart, R, own, wide] of [[16, G, true, 0.9], [13.5, G, true, 0.95], [11.5, G * 0.86, false, 1], [10, G * 0.74, false, 1.25]] as const) for (let i = 1; i < 190 && spots.length + ways.length < most - (own || most === 1 ? 0 : 1); i++) {
      const d = Math.sqrt(i / 190) * o.r * wide, a = i * GOLDEN + quarter, x = o.x + sin(a) * d, z = o.z + cos(a) * d; if (own && lobeAt(lobes, x, z) !== quarter) continue; const l = Math.min(laneAt(x, z).edge, Math.max(0, contRoadDistance(x, z) - 1));
      if (l < R * (core ? 0.94 : 0.4) || l > R + (core && (!o.last || o.theme === 'lords') ? 2 : core ? 14 : 11) || !inside(ring.line, x, z) || (core && toLine(ring.line, x, z) < R + 6.4) || [...spots, ...ways, ...grounds].some((q) => far(q, { x, z }) < apart) || !free(x, z, R + 0.3) || !dry(x, z, R)) continue;
      spots.push({ x, z }); s.keep(x, z, R);
    } };
    // Room for the one with the officer comes before all others.
    if (core) { beside(1); hold(Math.round(count * LANES)); } beside(count);
    if (core && spots.length + ways.length < count) hold(count - spots.length);
    // Whoever comes in over the edge meets the first one first; the one with the officer lies deepest, on ground of its own.
    const deep = (p: Pt): number => (o.last && !core ? -1 : 1) * far(p, from), other = core ? theme.squads.filter((k) => !inLane.has(k)) : theme.squads; spots.sort((p, q) => deep(p) - deep(q)); const hard = spots.at(-1); let i = 0, k = 0;
    for (const p of [...spots.slice(0, -1), ...ways].sort((q, r) => deep(q) - deep(r))) { if ('lane' in p) { const w = p as (typeof ways)[number]; grounds.push({ ...w, r: G, kind: gates.some((g) => far(g, w) < 9) || i % 2 === 0 ? 'guard' : 'patrol', quarter, n: k++ }); i++; } else { const { p: l } = laneAt(p.x, p.z); grounds.push({ ...p, yaw: atan2(l.x - p.x, l.z - p.z), r: G, kind: other[(core ? k - i : k) % other.length]!, quarter, n: k++ }); } }
    if (hard) { const { p: l } = laneAt(hard.x, hard.z); grounds.push({ ...hard, yaw: atan2(l.x - hard.x, l.z - hard.z), r: G, kind: 'hard', quarter, n: k }); }
  });
  yield;

  const pens: (Pt & { yaw: number })[] = [], odds: (Pt & { yaw: number; kind: StructureKind })[] = [], reach = PLACE_SIZE[kind].room;
  if (core) lots.push(...yield* rows(s, core, lobes, lanes, ring, laneAt));
  // ── Houses along the lanes, close to one another where there is a neighbour; in a core only what stands in the yards behind the rows. ──
  for (const [quarter, o] of lobes.entries()) {
    s.part(`houses:${quarter}`); const theme: Theme = THEMES[o.theme], count = o.last ? want.middle : want.homes, mine: Pt[] = [];
    // Pens want the most room; round a core they lie outside of it.
    for (let i = 0; i < theme.pens; i++) for (let t = 0; t < 40; t++) { const p = round(o, s.rng() * TAU, Math.sqrt(s.rng()) * o.r * (core ? 1.15 : 0.9)), l = laneAt(p.x, p.z), R = core && core.rows > 0.8 ? 4.6 : 6.6; if (l.d < 8 || (!core && l.d > 26) || (core ? far(p, n) < core.R * core.rows : lobeAt(lobes, p.x, p.z) !== quarter) || !inside(ring.line, p.x, p.z) || contRoadDistance(p.x, p.z) < 8 || !free(p.x, p.z, R) || !dry(p.x, p.z, 6)) continue; pens.push({ ...p, yaw: atan2(l.p.x - p.x, l.p.z - p.z) }); s.keep(p.x, p.z, 6.4); break; }
    for (let i = 0; i < count; i++) {
      const h = theme.homes[i % theme.homes.length]!, r = h.r * (core ? 0.86 : 1); let best: Pt | null = null, least = Infinity, door: Pt = o;
      for (let t = 0; t < 60; t++) {
        const p = round(o, s.rng() * TAU, Math.sqrt(s.rng()) * o.r * (o.last || core ? 0.96 : 0.8)), luck = s.rng(), l = laneAt(p.x, p.z), road = contRoadDistance(p.x, p.z), d = Math.min(l.d, road);
        if ((core ? l.edge < r + 0.3 || road < r + 1.4 : d < r + 1.2) || lobeAt(lobes, p.x, p.z) !== quarter || !inside(ring.line, p.x, p.z) || (core && toLine(ring.line, p.x, p.z) < r + 5)) continue;
        const kin = mine.length ? Math.min(...mine.map((q) => far(q, p))) : 20, cost = Math.max(0, d - r - 2.4) * 1.1 + Math.max(0, kin - 10.5) * 0.7 + luck * 4; if (cost >= least || !free(p.x, p.z, r + (core ? 0.25 : 0.7)) || !dry(p.x, p.z, r)) continue;
        least = cost; best = p; door = l.p;
      }
      if (!best) continue; lots.push({ h, at: best, near: door, quarter }); mine.push(best); s.keep(best.x, best.z, r);
    }
    yield;
  }
  lobes.forEach((o, quarter) => {
    s.part(`odds:${quarter}`); const theme: Theme = THEMES[o.theme]; for (let i = 0, k = 0; i < 70 && k < Math.round(o.r / (core ? 4 : 5)); i++) { const p = round(o, s.rng() * TAU, Math.sqrt(s.rng()) * o.r * 0.92), yaw = s.rng() * TAU; if (laneAt(p.x, p.z).edge < 1.3 || contRoadDistance(p.x, p.z) < 3.4 || lobeAt(lobes, p.x, p.z) !== quarter || !inside(ring.line, p.x, p.z) || !free(p.x, p.z, 1.5) || depthAt(p.x, p.z) > 0.05) continue; odds.push({ ...p, yaw, kind: theme.odds[k % theme.odds.length]! as StructureKind }); s.keep(p.x, p.z, 1.3); k++; }
  });
  // ── Fields, round it and beyond the wall, where the ground is still theirs: strips side by side, as they were given out. ──
  s.part('fields'); const fields: (Pt & { yaw: number })[] = [], out = core ? core.R * core.rows + 9 : reach * 0.8, most = core ? core.R * 1.5 : reach * 1.16;
  for (let i = 0; i < 260 && fields.length < want.fields; i++) {
    const last = fields.at(-1), next = last && i % 4 ? { ...by(last, i % 2 ? 11.8 : -11.8, 0), yaw: last.yaw } : { ...round(heart, s.rng() * TAU, s.dice(out, most)), yaw: s.rng() * TAU }, d = far(next, heart);
    if (d < out || d > most + 12 || toLine(ring.line, next.x, next.z) < 10 || contRoadDistance(next.x, next.z) < 8 || laneAt(next.x, next.z).edge < 6.5 || !free(next.x, next.z, 5.6) || !dry(next.x, next.z, 5.5)) continue; fields.push(next); s.keep(next.x, next.z, 5.6, 5.2, next.yaw);
  }
  return { lobes, lanes, grounds, lots: [...lots, ...great], borders, towers, pens, odds, fields };
}
