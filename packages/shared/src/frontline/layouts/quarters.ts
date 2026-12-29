import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import { beyondBox } from '../../realm/boxes.ts';
import { depthAt, unevenness } from '../../realm/ground.ts';
import { inside } from '../../war/layoutGround.ts';
import { QUARTERS, THEMES, groundR, lobesOf, type GroundKind, type Lobe, type Theme } from '../places/grounds.ts';
import { PLACE_SIZE } from '../size.ts';
import { placeOf, type Home } from '../places/types.ts';
import { by, far, round, type Desk, type Pt, type Ring } from './desk.ts';

/**
 * A place of theirs as large as it is: which lanes lead through its quarters, where its squads stand beside them, and where the houses go that so many
 * live in. No circle and no grid: people have walked from the gate to the well and from the well to the beasts, and whoever came later built beside that.
 * Lanes come first, then the grounds of the squads, then houses along the lanes, close together where a kin lives. Nothing here is a structure
 * yet, only where; layouts/natives.ts puts it up, and burns some of it.
 */
export interface Ground extends Pt { readonly yaw: number; readonly r: number; readonly kind: GroundKind; /** Which quarter, and the how manieth in it: whoever comes in at the edge meets the first one first. */ readonly quarter: number; readonly n: number }
export interface Lot { readonly h: Home; readonly at: Pt; readonly near: Pt; readonly quarter: number }
export interface Quarters {
  readonly lobes: readonly Lobe[]; readonly lanes: readonly (readonly Pt[])[]; readonly grounds: readonly Ground[]; readonly lots: readonly Lot[];
  /** What stands between two quarters, with a way through wherever a lane or a road goes: `inner` round the middle, else from there out to the wall. */ readonly borders: readonly (Pt & { yaw: number; inner: boolean; kind: StructureKind; s: number })[]; /** Beside the ways through the inner one. */ readonly towers: readonly (Pt & { yaw: number })[];
  readonly pens: readonly (Pt & { yaw: number })[]; readonly odds: readonly (Pt & { yaw: number; kind: StructureKind })[]; readonly fields: readonly (Pt & { yaw: number })[];
  /** Metres to the nearest lane or road. */ off(x: number, z: number): number;
}
const STEP = 3, GOLDEN = 2.399963;
/** From here to there as people walk: never quite straight. */
function bend(a: Pt, b: Pt, k: number): Pt[] {
  const L = far(a, b), n = Math.max(2, Math.round(L / STEP)), nx = (b.z - a.z) / (L || 1), nz = -(b.x - a.x) / (L || 1);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = (4 * t * (1 - t) * k + 0.18 * k * sin(t * 9.4)) * L; return { x: a.x + (b.x - a.x) * t + nx * q, z: a.z + (b.z - a.z) * t + nz * q }; });
}
/** Whose ground a spot is: that of the lobe it lies deepest in. */
const lobeAt = (l: readonly Lobe[], x: number, z: number): number => { let best = -1, least = 1; l.forEach((o, i) => { const d = hypot(o.x - x, o.z - z) / o.r; if (d < least) { least = d; best = i; } }); return best; };

export function quarters(s: Desk, ring: Ring): Quarters | null {
  const n = s.node, kind = placeOf(n), lobes = lobesOf(n), want = QUARTERS[kind], size = PLACE_SIZE[kind]; if (!lobes.length) return null;
  const mid = lobes.at(-1)!, sides = lobes.slice(0, -1), G = groundR(kind), lanes: Pt[][] = [];
  // ── Lanes: from the middle through every quarter to its far edge, and from each quarter to the next: whoever looks for a side way finds one. ──
  s.part('lanes'); const edge = sides.map((o) => { const a = atan2(o.x - mid.x, o.z - mid.z) + s.dice(-0.45, 0.45); return round(o, a, o.r * 0.95); });
  sides.forEach((o, i) => { lanes.push(bend(n.banner, o, s.dice(-0.12, 0.12)), bend(o, edge[i]!, s.dice(-0.14, 0.14))); });
  const turn = sides.map((o, i) => ({ o, i, a: atan2(o.x - mid.x, o.z - mid.z) })).sort((p, q) => p.a - q.a);
  turn.forEach((p, k) => { const q = turn[(k + 1) % turn.length]!; let gap = q.a - p.a; if (gap <= 0) gap += 6.2832; if (turn.length > 1 && gap < 2.3 && far(p.o, q.o) < (p.o.r + q.o.r) * 1.25) lanes.push(bend(p.o, q.o, -0.1 * s.dice(0.6, 1.5))); });
  const walked = lanes.flat(), laneAt = (x: number, z: number): { d: number; p: Pt } => { let d = Infinity, p: Pt = mid; for (const q of walked) { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; p = q; } } return { d: Math.sqrt(d), p }; }, off = (x: number, z: number): number => Math.min(laneAt(x, z).d, Math.max(0, contRoadDistance(x, z)));
  const free = (x: number, z: number, r: number): boolean => { for (const b of s.boxes) { if (Math.abs(b.x - x) > 24 + r || Math.abs(b.z - z) > 24 + r) continue; if (beyondBox(b, x, z) < r) return false; } return true; }, dry = (x: number, z: number, r: number): boolean => depthAt(x, z) < 0.1 && unevenness(x, z, r) < r * 0.62;

  // ── Borders: whoever goes from one quarter to the next goes by a way, and somebody stands in it. ──
  s.part('borders'); const borders: (Pt & { yaw: number; inner: boolean; kind: StructureKind; s: number })[] = [], towers: (Pt & { yaw: number })[] = [], deep = (o: Lobe, p: Pt): number => far(o, p) / o.r;
  const along = (line: readonly Pt[], what: StructureKind, inner: boolean, share: number): void => {
    const half = 2.5, step = 4.85; let open = true;
    for (let i = 0, from = line[0]!; i < line.length; i++) {
      const to = line[i]!, L = far(from, to); if (L < step * 0.8) continue; const m = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 }, yaw = atan2(to.z - from.z, -(to.x - from.x)), size = Math.min(1.15, (L * 1.03) / (half * 2)); from = to;
      const clear = [m, by({ ...m, yaw }, -half, 0), by({ ...m, yaw }, half, 0)].every((p) => laneAt(p.x, p.z).d > 2.7 && contRoadDistance(p.x, p.z) > 2 && inside(ring.line, p.x, p.z) && depthAt(p.x, p.z) < 0.3) && free(m.x, m.z, 3);
      if (!clear || s.rng() > share) { open = true; continue; }
      borders.push({ ...m, yaw, inner, kind: what, s: size }); s.boxes.push({ x: m.x, z: m.z, yaw, hx: half * size + 0.2, hz: 1 });
      // Where it begins again beside a way through there is a tower behind it.
      if (inner && open && towers.length < 7 && towers.every((t) => far(t, m) > 26)) { const a = atan2(mid.x - m.x, mid.z - m.z), t = round(m, a, 4.4); if (free(t.x, t.z, 2.6) && laneAt(t.x, t.z).d > 4 && contRoadDistance(t.x, t.z) > 3.6) { towers.push({ ...t, yaw: a + Math.PI }); s.keep(t.x, t.z, 2.7); } }
      open = false;
    }
  };
  if (want.inner) {
    const line: Pt[] = []; for (let k = 0, last: Pt | null = null; k <= 400; k++) { const a = (k / 400) * 6.283185; let lo = 0, hi = mid.r; for (let j = 0; j < 12; j++) { const d = (lo + hi) / 2, p = round(mid, a, d); if (deep(mid, p) < Math.min(1, ...sides.map((o) => deep(o, p)))) lo = d; else hi = d; } const p = round(mid, a, Math.max(want.inner.least, lo * 0.96)); if (!last || far(last, p) >= 4.85) { line.push(p); last = p; } }
    along(line, want.inner.kind, true, 1);
  }
  if (want.between) turn.forEach((p, k) => {
    const q = turn[(k + 1) % turn.length]!; let gap = q.a - p.a; if (gap <= 0) gap += 6.2832; if (turn.length < 2 || gap > 2.6) return; const line: Pt[] = [];
    for (let d = 0; d < 400; d += 4.85) { let lo = p.a, hi = p.a + gap; for (let j = 0; j < 12; j++) { const a = (lo + hi) / 2, o = round(mid, a, d); if (deep(p.o, o) < deep(q.o, o)) lo = a; else hi = a; } const o = round(mid, lo, d); if (deep(mid, o) < deep(p.o, o) * 1.04) continue; if (!inside(ring.line, o.x, o.z)) break; line.push(o); }
    if (line.length > 2) along(line, want.between!, false, 0.93);
  });

  // ── Grounds: a squad beside the way, far enough from the next one that a group can take it by itself. ──
  s.part('grounds'); const grounds: Ground[] = [], men = size.stands / lobes.reduce((m, o) => m + (o.last ? 1.35 : 1), 0), each = (size.squad[0] + size.squad[1]) / 2;
  lobes.forEach((o, quarter) => {
    const theme: Theme = THEMES[o.theme], count = Math.ceil((men * (o.last ? 1.35 : 1)) / each) + 1, from = o.last ? n.banner : edge[quarter]!, spots: Pt[] = [];
    // In a small middle they make do with less room, and with a corner of the next quarter.
    for (const [apart, R, own, wide] of [[16, G, true, 0.9], [13.5, G, true, 0.9], [11.5, G * 0.86, false, 1], [10, G * 0.74, false, 1.25]] as const) for (let i = 1; i < 190 && spots.length < count - (own ? 0 : 1); i++) {
      const d = Math.sqrt(i / 190) * o.r * wide, a = i * GOLDEN + quarter, x = o.x + sin(a) * d, z = o.z + cos(a) * d, l = off(x, z);
      if (l < (own ? R * 0.72 : 0.6) || l > R + 11 || (own && lobeAt(lobes, x, z) !== quarter) || !inside(ring.line, x, z) || spots.some((q) => far(q, { x, z }) < apart) || grounds.some((q) => far(q, { x, z }) < apart) || !free(x, z, R + 0.3) || !dry(x, z, R)) continue;
      spots.push({ x, z }); s.keep(x, z, R);
    }
    // Whoever comes in over the edge meets the first one first; the one with the officer lies deepest.
    spots.sort((p, q) => far(p, from) - far(q, from)); if (o.last) spots.reverse();
    spots.forEach((p, k) => { const { p: l } = laneAt(p.x, p.z), hard = k === spots.length - 1; grounds.push({ ...p, yaw: atan2(l.x - p.x, l.z - p.z), r: G, kind: hard ? 'hard' : theme.squads[k % theme.squads.length]!, quarter, n: k }); });
  });

  // ── Houses, along the lanes, and close to one another where there is a neighbour. ──
  const lots: Lot[] = [], pens: (Pt & { yaw: number })[] = [], odds: (Pt & { yaw: number; kind: StructureKind })[] = [], reach = PLACE_SIZE[kind].room;
  lobes.forEach((o, quarter) => {
    s.part(`houses:${quarter}`); const theme: Theme = THEMES[o.theme], count = o.last ? want.middle : want.homes, mine: Pt[] = [];
    // Pens want the most room.
    for (let i = 0; i < theme.pens; i++) for (let t = 0; t < 40; t++) { const p = round(o, s.rng() * 6.2832, Math.sqrt(s.rng()) * o.r * 0.9), l = laneAt(p.x, p.z); if (l.d < 8 || l.d > 26 || lobeAt(lobes, p.x, p.z) !== quarter || !inside(ring.line, p.x, p.z) || contRoadDistance(p.x, p.z) < 8 || !free(p.x, p.z, 6.6) || !dry(p.x, p.z, 6)) continue; pens.push({ ...p, yaw: atan2(l.p.x - p.x, l.p.z - p.z) }); s.keep(p.x, p.z, 6.4); break; }
    for (let i = 0; i < count; i++) {
      const h = theme.homes[i % theme.homes.length]!, r = h.r; let best: Pt | null = null, least = Infinity, door: Pt = o;
      for (let t = 0; t < 60; t++) {
        const p = round(o, s.rng() * 6.2832, Math.sqrt(s.rng()) * o.r * (o.last ? 0.94 : 0.8)), luck = s.rng(), l = laneAt(p.x, p.z), road = contRoadDistance(p.x, p.z), d = Math.min(l.d, road);
        if (d < r + 1.2 || lobeAt(lobes, p.x, p.z) !== quarter || !inside(ring.line, p.x, p.z)) continue;
        const kin = mine.length ? Math.min(...mine.map((q) => far(q, p))) : 20, cost = Math.max(0, d - r - 2.4) * 1.1 + Math.max(0, kin - 10.5) * 0.7 + luck * 4; if (cost >= least || !free(p.x, p.z, r + 0.7) || !dry(p.x, p.z, r)) continue;
        least = cost; best = p; door = l.p;
      }
      if (!best) continue; lots.push({ h, at: best, near: door, quarter }); mine.push(best); s.keep(best.x, best.z, r);
    }
  });
  lobes.forEach((o, quarter) => {
    s.part(`odds:${quarter}`); const theme: Theme = THEMES[o.theme]; for (let i = 0, k = 0; i < 70 && k < Math.round(o.r / 5); i++) { const p = round(o, s.rng() * 6.2832, Math.sqrt(s.rng()) * o.r * 0.92), yaw = s.rng() * 6.2832, d = off(p.x, p.z); if (d < 2.6 || contRoadDistance(p.x, p.z) < 3.4 || lobeAt(lobes, p.x, p.z) !== quarter || !free(p.x, p.z, 1.7) || depthAt(p.x, p.z) > 0.05) continue; odds.push({ ...p, yaw, kind: theme.odds[k % theme.odds.length]! as StructureKind }); s.keep(p.x, p.z, 1.3); k++; }
  });
  // ── Fields, outside, where the ground is still theirs. ──
  s.part('fields'); const fields: (Pt & { yaw: number })[] = []; for (let i = 0; i < 160 && fields.length < want.fields; i++) { const p = round(mid, s.rng() * 6.2832, reach * s.dice(0.8, 1.35)), yaw = s.rng() * 6.2832; if (inside(ring.line, p.x, p.z) || contRoadDistance(p.x, p.z) < 9 || !free(p.x, p.z, 7) || !dry(p.x, p.z, 6)) continue; fields.push({ ...p, yaw }); s.keep(p.x, p.z, 6.6); }
  return { lobes, lanes, grounds, lots, borders, towers, pens, odds, fields, off };
}
