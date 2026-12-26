import { FOOTPRINTS, hashString, type StructureKind } from '@frontier/shared';
import { beyond, far, Grid, Line, seenFrom, withinRim as within, type Pt, type Town } from '@frontier/shared/town';
import { inPack } from '../kit/structures.ts';
import type { Built } from './feed.ts';
import { shineOf } from './lamps.ts';

/**
 * Light where people walk, once it is dark. Most of it falls out of windows and hangs in gateways; where a street, a lane or the
 * market still lies in the dark, somebody has leant a lantern on a crook against a wall, a fence or a trunk beside it. It stands so
 * close to them that nobody could come between, so only the picture knows of it, and it goes where the houses go.
 */
export interface Way { line: Line; /** Half its width, and how many metres of it may lie in the dark before somebody minds. */ half: number; dark: number }
/** Against what it may lean: nothing with a low roof, nothing that is opened, nothing that flows or burns. */
const LEANS: ReadonlySet<StructureKind> = new Set<StructureKind>(['low_wall', 'wattle', 'hedge', 'fence', 'palisade', 'stone_wall', 'gable_house', 'high_house', 'townhouse', 'fine_house', 'store', 'storehouse', 'armory', 'warehouse', 'watch_house', 'guildhall', 'chapel', 'round_tower', 'watchtower', 'keep', 'market_cross', 'well', 'fountain', 'statue', 'hay_rack', 'log_pile', 'haystack', 'crates', 'barrels', 'cart', 'trough', 'pillory', 'street_sign', 'bread_oven', 'wash_house', 'pump'] as StructureKind[]);
/** Of a house only the sides and the back: before its front there is light already, and a door. */
const HOUSES: ReadonlySet<string> = new Set(['gable_house', 'high_house', 'townhouse', 'fine_house', 'store', 'storehouse', 'armory', 'warehouse', 'watch_house', 'guildhall', 'chapel', 'keep']);
/** Lies against a wall and is in nobody's way, but no crook fits before it. */
const LET_DOWN: ReadonlySet<string> = new Set(['corner_front', 'lane_arch', 'awning', 'produce']);
/** How far from the edge of the way it may stand. */
const BESIDE = 3.4, /** Share of its reach within which one still sees where one treads. */ SEES = 0.72, STEP = 2;
interface Solid { x: number; z: number; hx: number; hz: number; yaw: number; r: number; round: boolean; leans: boolean; house: boolean; /** People sit on its edge. */ rim: boolean }

export function lanternsBeside(ways: readonly Way[], squares: readonly (readonly Pt[])[], things: readonly { kind: string; x: number; z: number; yaw: number; s: number }[], trunks: readonly { x: number; z: number; r: number }[], /** Where somebody stands who wants something: before a door, at the well. */ doors: readonly Pt[] = [], /** Metres to the edge of the next road, for a land that asks for a verge. */ verge: (x: number, z: number) => number = () => Infinity): Built[] {
  const solids = new Grid<Solid>(8), lit = new Grid<{ x: number; z: number; r: number }>(8), out: Built[] = [], reach = shineOf('crook_light')!.r;
  const shine = (x: number, z: number, r: number): void => lit.round({ x, z, r: r * SEES }, { x, z }, r * SEES);
  for (const s of things) {
    const l = shineOf(s.kind); if (l) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); shine(s.x + l.x * c + l.z * n, s.z - l.x * n + l.z * c, l.r); }
    if (LET_DOWN.has(s.kind)) { solids.round({ x: s.x, z: s.z, hx: 1.7, hz: 1.7, yaw: s.yaw, r: 1.7, round: true, leans: false, house: false, rim: false }, s, 1.9); continue; }
    const f = FOOTPRINTS[s.kind as StructureKind]; if (!f || f.k === 'none') continue;
    const round = f.k === 'circle', hx = (round ? f.r : f.hx) * s.s, hz = (round ? f.r : f.hz) * s.s, r = round ? hx : Math.hypot(hx, hz); solids.round({ x: s.x, z: s.z, hx, hz, yaw: s.yaw, r, round, leans: LEANS.has(s.kind as StructureKind), house: HOUSES.has(s.kind), rim: s.kind === 'fountain' }, s, r + 0.2);
  }
  for (const t of trunks) solids.round({ ...t, hx: t.r, hz: t.r, yaw: 0, round: true, leans: true, house: false, rim: false }, t, t.r + 0.2);
  const seen = (p: Pt): boolean => lit.at(p.x, p.z).some((l) => far(l, p) < l.r), gap = (s: Solid, p: Pt): number => (s.round ? Math.max(0, far(s, p) - s.r) : beyond(s, p));
  /** The first thing somebody comes to who leaves the way in this direction, if a crook could lean there. */
  const lean = (p: Pt, ux: number, uz: number, from: number, to: number): { x: number; z: number; yaw: number } | null => {
    for (let d = from, go = 0; d <= to; d += go) {
      const q = { x: p.x + ux * d, z: p.z + uz * d }, hit: Solid[] = []; go = 0.5; for (const s of solids.at(q.x, q.z)) { const g = gap(s, q); if (g < 0.14) hit.push(s); else go = Math.min(go, g - 0.06); } if (hit.length === 0) continue;
      if (!hit.every((s) => s.leans) || d < from + 0.05 || doors.some((o) => far(o, q) < 1.2) || verge(q.x, q.z) < 0.9) return null;
      // Along a wall it looks away from the wall, whichever way the street runs; round a trunk to the street.
      const s = hit[0]!; let yaw = Math.atan2(-ux, -uz); if (!s.round) { const [u, v] = seenFrom(s, q), side = Math.abs(u) - s.hx > Math.abs(v) - s.hz; if (s.house && !side && v > 0) return null; yaw = s.yaw + (side ? (u > 0 ? 1 : -1) * Math.PI / 2 : v > 0 ? 0 : Math.PI); }
      const off = s.rim ? 0.36 : 0; return { x: q.x - ux * off, z: q.z - uz * off, yaw };
    }
    return null;
  };
  const hang = (at: { x: number; z: number; yaw: number }): void => { const x = at.x + Math.sin(at.yaw) * 0.36, z = at.z + Math.cos(at.yaw) * 0.36; shine(x, z, reach); out.push({ kind: 'crook_light' as StructureKind, look: 'home_trim', seed: inPack('home_trim', 'crook_light', hashString(`${Math.round(at.x * 4)} ${Math.round(at.z * 4)} light`)), x: at.x, z: at.z, yaw: at.yaw, s: 1 }); };
  // ── The square first: whoever crosses it crosses it at night too. Round its edge, and against what stands in the middle. ──
  for (const rim of squares) {
    const l = new Line([...rim, rim[0]!]), mid = rim.reduce((m, p) => ({ x: m.x + p.x / rim.length, z: m.z + p.z / rim.length }), { x: 0, z: 0 });
    for (let s = 0; s < l.length; s += 1.5) { const p = l.on(s), d = far(p, mid) || 1, inner = { x: p.x + ((mid.x - p.x) / d) * 2, z: p.z + ((mid.z - p.z) / d) * 2 }; if (seen(inner)) continue; const ux = -p.uz, uz = p.ux, way = within(rim, p.x + ux, p.z + uz) ? -1 : 1, at = lean(p, ux * way, uz * way, -1, BESIDE); if (at) hang(at); }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of rim) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    for (let x = x0; x <= x1; x += 3) for (let z = z0; z <= z1; z += 3) { const p = { x, z }; if (!within(rim, x, z) || seen(p)) continue; const near = solids.at(x, z).filter((s) => s.leans && gap(s, p) < 4).sort((a, b) => gap(a, p) - gap(b, p))[0]; if (!near) continue; const d = far(near, p) || 1, at = lean(p, (near.x - x) / d, (near.z - z) / d, 0.1, 5); if (at) hang(at); }
  }
  for (const w of ways) {
    // First left, then right: two on one side in a row look like a road of today.
    let since = 0, side = 1;
    for (let s = 1; s < w.line.length; s += STEP) {
      const p = w.line.on(s); if (seen(p)) { since = 0; continue; } since += STEP; if (since <= w.dark) continue;
      const { ux, uz } = w.line.dir(s, 2);
      // A little ahead of the first dark step, so that its light falls both ways.
      let at: ReturnType<typeof lean> = null; for (const on of [3, 1.5, 4.2, 0, -1.5]) { const q = w.line.on(Math.min(w.line.length, s + on)); for (const k of [side, -side]) if ((at = lean(q, -uz * k, ux * k, w.half * 0.8, w.half + BESIDE))) { side = -k; break; } if (at) break; }
      if (at) { hang(at); since = 0; }
    }
  }
  return out;
}
/** For a town out of the rules. A village is content with less, and in a lane one finds one's way by the light at its end. */
export function lanternsIn(t: Town): Built[] {
  const { stage } = t.input; if (stage < 3) return [];
  return lanternsBeside(t.streets.map((s) => ({ line: s.line, half: s.half + s.more, dark: (s.kind === 'main' ? (stage >= 5 ? 0 : 4) : stage >= 5 ? 8 : 14) })), t.market ? [t.market.rim] : [], [...t.structures, ...t.small], t.trees.map((p) => ({ x: p.x, z: p.z, r: p.r })), [...t.doors.values()]);
}
