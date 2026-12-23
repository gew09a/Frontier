import { contHeight, waterAt } from '../continent/index.ts';
import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import type { BuildingId } from './buildings.ts';
import type { Culture } from './cultures.ts';
import { deckOf, type Deck } from './decks.ts';
import { boundary } from './houses.ts';
import { inLot, type Layer } from './layer.ts';
import type { Pt } from './plan/ground.ts';
import type { Ring, Street, TownPlan } from './plan/plan.ts';
import { evenly, pointOn } from './plan/streets.ts';
import type { SettlementState } from './types.ts';

/** What is not a house: lamps, bridges, walls, the waterfront and the fields. */
export interface Post extends Pt { yaw: number }

export function lamps(t: Layer, plan: TownPlan, stage: number): void {
  for (const [i, st] of plan.streets.entries()) {
    if (st.kind === 'lane' || (stage < 6 && st.kind === 'street')) continue;
    const upTo = plan.shown.get(st)![stage]!;
    for (let at = 9, k = 0; at < upTo - 4; at += 21, k++) {
      const p = pointOn(st.points, at), side = k % 2 ? 1 : -1, off = st.half + 0.35, x = p.x - p.dz * off * side, z = p.z + p.dx * off * side;
      // Not at a door, and not in the middle of another street.
      if (t.doors.some((d) => Math.hypot(d.x - x, d.z - z) < 1.6) || plan.streets.some((o) => o !== st && o.points.some((q) => Math.hypot(q.x - x, q.z - z) < o.half + 0.6)) || !t.clear(x, z, 0.5)) continue;
      t.put('lamp_post', `lamp${i}:${k}`, x, z, Math.atan2(p.dx, p.dz) + (side > 0 ? 1.57 : -1.57));
    }
  }
}

const nearTo = (pts: readonly Pt[], p: Pt): number => { let best = Infinity; for (const q of pts) best = Math.min(best, Math.hypot(q.x - p.x, q.z - p.z)); return best; };

/** Logs or stones along a line of the plan. The old town keeps its wall when the city builds a bigger one. */
export function wall(t: Layer, ring: Ring, plan: TownPlan, s: Pick<SettlementState, 'stage' | 'built' | 'works'>, posts: Post[]): void {
  const { stage } = s, has = (k: BuildingId): boolean => s.built.some((b) => b.kind === k), outer = ring.from === 6, stone = has('bulwark'), going = s.works.find((w) => w.kind === 'palisade' || w.kind === 'bulwark');
  if (stage < ring.from) return;
  if (outer ? !stone : !has('palisade')) {
    // Under way: scaffolds stand where the towers will.
    if (going && (going.kind === 'bulwark') === outer) ring.towers.forEach((q, i) => t.put('scaffold', `w${ring.from}:${i}`, q.x, q.z, q.yaw + Math.PI / 2));
    return;
  }
  const piece: StructureKind = outer ? 'stone_wall' : 'palisade', gate: StructureKind = outer ? 'stone_gate' : 'palisade_gate', tower: StructureKind = outer ? 'round_tower' : 'watchtower', w = FOOTPRINTS[piece], gf = FOOTPRINTS[gate];
  if (w.k !== 'box' || gf.k !== 'gate') return;
  ring.gates.forEach((q, i) => {
    const c = Math.cos(q.yaw), sn = Math.sin(q.yaw), l = contHeight(q.x + c * gf.hx, q.z - sn * gf.hx), r = contHeight(q.x - c * gf.hx, q.z + sn * gf.hx);
    t.put(gate, `r${ring.from}:${i}`, q.x, q.z, q.yaw, 1, { y: Math.min(contHeight(q.x, q.z), l + 0.6, r + 0.6) });
    const used = plan.streets.some((st) => plan.shown.get(st)![stage]! > 0 && nearTo(st.points, q) < 3);
    if (used) for (const side of [-1, 1]) posts.push({ x: q.x + c * side * (gf.open - 0.6) - sn * 2.6, z: q.z - sn * side * (gf.open - 0.6) - c * 2.6, yaw: q.yaw });
  });
  ring.runs.forEach((run, i) => {
    const pts = [...run];
    // The last piece reaches the gate post.
    for (const end of [0, 1]) {
      const p = end ? pts[pts.length - 1]! : pts[0]!, q = ring.gates.find((o) => Math.hypot(o.x - p.x, o.z - p.z) < 9);
      if (!q) continue;
      const c = Math.cos(q.yaw), sn = Math.sin(q.yaw), side = (p.x - q.x) * c - (p.z - q.z) * sn > 0 ? 1 : -1, post = { x: q.x + c * side * (gf.hx - 0.25), z: q.z - sn * side * (gf.hx - 0.25) };
      if (end) pts.push(post); else pts.unshift(post);
    }
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1]!, b = pts[k]!, len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len > 0.5) t.lay(piece, `r${ring.from}:${i}:${k}`, (a.x + b.x) / 2, (a.z + b.z) / 2, Math.atan2(-(b.z - a.z), b.x - a.x), len / 2, 0, (len + 0.24) / (w.hx * 2));
    }
  });
  ring.towers.forEach((q, i) => t.put(tower, `r${ring.from}:${i}`, q.x, q.z, q.yaw, 1, { y: contHeight(q.x, q.z) - 0.25 }));
}

export function bridge(t: Layer, decks: Deck[], st: Street, a: number, b: number, n: number): void {
  const p = pointOn(st.points, a), q = pointOn(st.points, b), len = Math.hypot(q.x - p.x, q.z - p.z), yaw = Math.atan2(q.x - p.x, q.z - p.z), h0 = contHeight(p.x, p.z), h1 = contHeight(q.x, q.z), x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, w = waterAt(x, z), y = Math.max((h0 + h1) / 2, (w?.level ?? -99) + 0.55);
  t.put('bridge', `b${n}:${Math.round(a)}`, x, z, yaw, len / 10, { y, tilt: (h1 - h0) / len });
  decks.push(deckOf(x, z, st.half + 0.4, len / 2 + 0.4, yaw, y, (h1 - h0) / len));
}

/** Jetties and boats from the first village on; a harbour gives it a quay of stone. */
export function waterfront(t: Layer, plan: TownPlan, stage: number, harbour: boolean, decks: Deck[]): void {
  const shore = plan.shore!, { ox, oz } = shore, yaw = Math.atan2(ox, oz), top = shore.level + 0.55, big = harbour || stage >= 6;
  for (const [i, j] of shore.jetties.entries()) {
    if (stage < j.from) continue;
    const long = j.long + 3, n = Math.max(2, Math.round(long / 5)), step = long / n;
    for (let k = 0; k < n; k++) { const d = -3 + step * (k + 0.5); t.put('jetty', `j${i}:${k}`, j.x + ox * d, j.z + oz * d, yaw, 1, { y: top }); }
    decks.push(deckOf(j.x + ox * (j.long / 2 - 1.5), j.z + oz * (j.long / 2 - 1.5), 1.25, long / 2, yaw, top, 0));
    for (const [k, d, side] of [[0, 0.45, 1], [1, 0.85, -1]] as const) { const sail = k === 1 && big, off = side * (sail ? 3.3 : 2.5); t.put(sail ? 'boat' : 'rowboat', `j${i}:b${k}`, j.x + ox * j.long * d + oz * off, j.z + oz * j.long * d - ox * off, yaw + (k ? 0 : 0.2), 1, { y: shore.level - 0.05 }); }
  }
  if (!harbour) return;
  const line = evenly(shore.line, 4);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, len = Math.hypot(b.x - a.x, b.z - a.z), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    // Its front, +z, looks at the water.
    let turn = Math.atan2(-(b.z - a.z), b.x - a.x);
    if (Math.sin(turn) * ox + Math.cos(turn) * oz < 0) turn += Math.PI;
    t.put('quay', `q${i}`, x, z, turn, len / 4, { y: top });
    decks.push(deckOf(x - Math.sin(turn) * 1.6, z - Math.cos(turn) * 1.6, len / 2 + 0.3, 2.2, turn, top, 0));
  }
  const c = line[Math.max(1, Math.floor(line.length * 0.33))]!;
  t.put('crane', 'crane', c.x - ox * 1.4, c.z - oz * 1.4, yaw, 1, { y: top });
}

/** Fields and paddocks on what nobody builds on yet. */
export function farmland(t: Layer, plan: TownPlan, stage: number, culture: Culture): void {
  for (const [i, p] of plan.patches.entries()) {
    // Laid out in the stage in which the houses came near, and there until they come too near.
    let since = 3;
    while (since <= 7 && p.dist > plan.radius[since]! + 34) since++;
    if (since > stage || p.until <= stage || p.seed % 100 > 74 - stage * 5 || p.dist < plan.radius[Math.max(3, since)]! * 0.55) continue;
    if (culture.fields === 'crops' && p.seed % 5 !== 0) {
      const along = Math.max(1, Math.round((p.hz * 2) / 5.6));
      for (let u = 0; u < 2; u++) for (let v = 0; v < along; v++) { const q = inLot(p, (u - 0.5) * 5.7, (v - (along - 1) / 2) * 5.5); t.lay('field', `f${i}:${u}:${v}`, q.x, q.z, p.yaw, 2.6, 2.6, 1); }
      const h = inLot(p, p.hx - 1.2, -p.hz + 1.5);
      t.put(p.seed % 3 ? 'haystack' : 'scarecrow', `f${i}`, h.x, h.z, p.yaw, 0.9);
    } else {
      boundary(t, p, { fence: culture.fence === 'hedge' ? 'fence' : culture.fence }, `p${i}`, true);
      const h = inLot(p, p.hx * 0.4, 0);
      t.put('haystack', `p${i}`, h.x, h.z);
    }
  }
  // A mill where there are fields, on the highest of the patches that nobody will ever build on.
  if (culture.fields !== 'crops' || stage < 4) return;
  const spot = plan.patches.filter((p) => p.until > 7 && p.dist < plan.radius[5]! + 40).sort((a, b) => contHeight(b.x, b.z) - contHeight(a.x, a.z))[0];
  if (spot && t.clear(spot.x, spot.z, 5)) t.house('windmill', 'mill', spot.x, spot.z, Math.PI * 1.5, false);
}
