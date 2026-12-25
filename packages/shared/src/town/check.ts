import { cos as exactCos, sin as exactSin } from '../exact.ts';
import { FOOTPRINTS, structureColliders, type StructureKind } from '../frontier/layout.ts';
import { halvesOf } from './furnish.ts';
import { hypot, areaOf, clash, cornersOf, far, from, mix, offPiece, toRim, within, type Pt } from './shape.ts';
import { widthAt } from './surface.ts';
import { CORNERED, LANDMARKS } from './plots.ts';
import { runTo, straightAhead } from './views.ts';
import type { Placed, Town, TownLand } from './types.ts';

/**
 * What has to be true of every town, whoever asked for it and wherever it lies: the street belongs to the feet, every door can
 * be reached, nothing stands in anything else, and no piece of ground has been forgotten. Used by the tests over a hundred
 * towns nobody has ever seen, and over all that are in the game.
 */
const MAY_STAND_IN_THE_WAY: ReadonlySet<StructureKind> = new Set<StructureKind>(['lamp_post', 'bollard', 'street_sign', 'signpost', 'palisade_gate', 'stone_gate', 'great_gate', 'rain_barrel', 'sack_heap', 'ale_pole', 'outer_stair']);
const WALL: ReadonlySet<StructureKind> = new Set<StructureKind>(['palisade', 'stone_wall', 'palisade_gate', 'stone_gate', 'great_gate', 'watchtower', 'round_tower', 'fence', 'hedge', 'low_wall', 'wattle', 'lane_arch', 'garden_gate', 'yard_gate', 'rose_arch', 'alley_arch', 'gate_post', 'outer_stair']);
const HOUSE: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'townhouse', 'fine_house', 'longhouse', 'inn', 'store', 'smithy', 'armory', 'chapel', 'guildhall', 'storehouse', 'warehouse', 'stables', 'watch_house', 'harbour_house', 'mage_tower', 'lodge', 'barn', 'keep', 'grand_spire', 'gable_house', 'high_house', 'merchant_house', 'minster', 'great_tower', 'byre', 'tithe_barn']);

export function faultsOf(t: Town, land: TownLand): string[] {
  const out: string[] = [], solid = [...t.structures, ...t.small].filter((s) => FOOTPRINTS[s.kind].k !== 'none'), at = (p: Pt): string => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;
  const box = (s: Placed, more = 0): readonly Pt[] => cornersOf({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) }, more);
  const edge = (p: Pt): number => { let d = 9; for (const s of t.streets) { const l = s.line.points; if (Math.abs(l[0]!.x - p.x) > 400) continue; for (let i = 1; i < l.length; i++) { if (Math.abs(l[i]!.x - p.x) > 14 || Math.abs(l[i]!.z - p.z) > 14) continue; d = Math.min(d, offPiece(p.x, p.z, l[i - 1]!, l[i]!) - widthAt(s, (s.line.at[i - 1]! + s.line.at[i]!) / 2, t.input.wall !== null)); } } return d; };
  // ── The street is for walking and driving ──
  for (const s of solid) { const f = FOOTPRINTS[s.kind], free = MAY_STAND_IN_THE_WAY.has(s.kind); if (f.k === 'gate' && s.kind !== 'yard_gate') continue; for (const p of f.k === 'circle' ? [s] : [s, ...box(s, -0.05)]) { const d = edge(p) - (f.k === 'circle' ? f.r * s.s : 0); if (d < (free ? -1.1 : -0.3)) { out.push(`${s.kind} at ${at(s)} stands ${free ? 'in the middle of the street' : 'in the street'} (${d.toFixed(2)})`); break; } } }
  for (const q of t.trees) if (edge(q) < 0.1) out.push(`a ${q.kind} grows in the street at ${at(q)}`);
  // ── Nothing in anything else ──
  const large = t.structures.filter((s) => HOUSE.has(s.kind));
  for (const [i, a] of large.entries()) for (const b of large.slice(i + 1)) if (far(a, b) < 24 && clash(box(a), box(b), -0.35)) out.push(`${a.kind} and ${b.kind} stand in one another at ${at(a)}`);
  for (const s of solid) if (!HOUSE.has(s.kind) && !WALL.has(s.kind)) for (const h of large) if (far(s, h) < 16 && clash(box(s), box(h), -0.12)) out.push(`${s.kind} stands in the ${h.kind} at ${at(s)}`);
  for (const q of t.trees) for (const h of large) if (far(q, h) < 14 && clash([q], box(h, 0.2), 0)) out.push(`a ${q.kind} grows through the ${h.kind} at ${at(q)}`);
  // ── No forgotten ground ──
  for (const p of t.plots) { const c = [...t.structures, ...t.small].filter((s) => far(s, p) < 45 && within(p.quad, s.x, s.z)).length + t.trees.filter((q) => within(p.quad, q.x, q.z)).length, a = areaOf(p.quad); if (c < Math.max(1, a / 90)) out.push(`plot ${p.id} at ${at(p)}: ${c} things on ${a.toFixed(0)} square metres`); }
  // ── A house stands on all of its foundation ──
  for (const h of large) { const hs = box(h).map((p) => land.height(p.x, p.z)); if (Math.max(...hs) - Math.min(...hs) > 5.5) out.push(`${h.kind} at ${at(h)} stands on a cliff`); if (box(h).some((p) => land.wet(p.x, p.z))) out.push(`${h.kind} at ${at(h)} stands in the water`); }
  // ── From the market to every door ──
  const mid: Pt = t.wake, G = 0.4, R = Math.ceil((Math.max(t.r, ...[...t.doors.values()].map((d) => far(d, t))) + 8) / G), W = 2 * R + 1, shut = new Uint8Array(W * W), body = 0.36, cx = t.x, cz = t.z;
  for (const c of structureColliders(solid)) {
    const r = c.k === 'circle' ? c.r + body : hypot(c.hx, c.hz) + body, i0 = Math.max(0, Math.floor((c.x - r - cx) / G) + R), i1 = Math.min(W - 1, Math.ceil((c.x + r - cx) / G) + R), k0 = Math.max(0, Math.floor((c.z - r - cz) / G) + R), k1 = Math.min(W - 1, Math.ceil((c.z + r - cz) / G) + R), cos = c.k === 'box' ? exactCos(c.yaw) : 1, sin = c.k === 'box' ? exactSin(c.yaw) : 0;
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const x = cx + (i - R) * G - c.x, z = cz + (k - R) * G - c.z; if (c.k === 'circle' ? x * x + z * z < r * r : hypot(Math.max(0, Math.abs(x * cos - z * sin) - c.hx), Math.max(0, Math.abs(x * sin + z * cos) - c.hz)) < body) shut[k * W + i] = 1; }
  }
  const cell = (p: Pt): number => (Math.round((p.z - cz) / G) + R) * W + Math.round((p.x - cx) / G) + R, open = (p: Pt): number => { const c = cell(p); for (let r = 0; r < 5; r++) for (let k = -r; k <= r; k++) for (let i = -r; i <= r; i++) if (!shut[c + k * W + i]) return c + k * W + i; return -1; };
  const seen = new Uint8Array(W * W), queue = new Int32Array(W * W); let head = 0, tail = 0; const from0 = open(mid); if (from0 >= 0) { queue[tail++] = from0; seen[from0] = 1; }
  while (head < tail) { const c = queue[head++]!, i = c % W; if (i < 1 || i >= W - 1 || c < W || c >= W * (W - 1)) continue; for (const n of [c - 1, c + 1, c - W, c + W]) if (!seen[n] && !shut[n]) { seen[n] = 1; queue[tail++] = n; } }
  for (const [name, d] of t.doors) { const c = open(d); if (c < 0 || !seen[c]) out.push(`no way from the market to "${name}" at ${at(d)}`); }
  for (const g of t.gates) { const c = open(from(g, 0, -2)); if (c < 0 || !seen[c]) out.push(`no way from the market to the gate at ${at(g)}`); }
  // ── A city shows itself from afar, and has no blind corner ──
  if (t.input.stage >= 6 && t.market) {
    const high = LANDMARKS.map((k) => t.structures.find((q) => q.kind === k)).find((q) => q), water = t.structures.find((q) => q.kind === 'fountain'), tall = (s: Placed): number => { const f = FOOTPRINTS[s.kind]; return f.k === 'none' ? 0 : f.h * s.s; }, /* Straight before one, and no roof in between that hides all of it. */ past = (s: Placed) => (p: Pt, share: number): boolean => !large.some((h) => h !== s && Math.abs(h.x - p.x) < 12 && Math.abs(h.z - p.z) < 12 && tall(h) > 1.7 + (tall(s) * 0.85 - 1.7) * share && within(box(h), p.x, p.z));
    if (high && straightAhead(t.streets, high, 110, past(high)) < 15) out.push(`nobody sees the ${high.kind} from the high street`);
    if (water && straightAhead(t.streets, water, 110, past(water)) < 30) out.push('nobody sees the fountain from the high street');
    if (t.input.wall && t.gates.length > 0 && Math.max(...t.gates.map((q) => runTo(t.streets, q, t.market!))) < 40) out.push('no street leads straight to a gate');
    const fronts = [...t.small, ...t.structures].filter((q) => q.kind === 'corner_front' || q.kind === 'outer_stair' || q.kind === 'lane_arch');
    for (const h of t.structures) if (h.plot !== undefined && CORNERED.has(h.kind)) for (const k of [1, -1]) {
      const { hx, hz } = halvesOf(h.kind, h.s), wall = from(h, k * hx, hz - 2.5); if ([-1.4, 0, 1.4].filter((v) => edge(from(h, k * (hx + 1.2), hz - 2.5 + v)) < 0.6).length < 2) continue;
      if (!fronts.some((q) => far(q, wall) < (q.kind === 'lane_arch' ? 5.6 : 1.7))) out.push(`${h.kind} at ${at(h)} turns a bare wall to a street`);
    }
  }
  // ── Every street comes out somewhere ──
  for (const s of t.streets) { const tips = [s.line.on(0), s.line.on(s.line.length)], loose = tips.filter((p, i) => !s.out[i as 0 | 1] && !t.streets.some((o) => o !== s && o.line.near(p).d < o.half + 0.5) && !(t.market && toRim(t.market.rim, p) < 2)).length; if (loose > 1 || (loose && s.kind === 'main')) out.push(`${s.kind} street ${s.id} at ${at(mix(tips[0]!, tips[1]!, 0.5))} leads nowhere`); }
  if (t.market && edge(t.market) < 0) out.push('the middle of the market place lies in the road');
  return out;
}
