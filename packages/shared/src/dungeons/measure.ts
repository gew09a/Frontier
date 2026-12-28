import { mulberry32 } from '../rng.ts';
import { onSheet, sheetOf, trueX } from '../caves/under.ts';
import { ENEMIES } from '../data/enemies.ts';
import { lineOfSightBlocked, type CollisionWorld } from '../world.ts';
import { dungeonWorld } from './check.ts';
import { groundFor, playedOf } from './index.ts';
import { liftMiddle } from './lifts.ts';
import { NOWHERE, buildNav, cellAt, growField, navField, placeOf, startField, wayLength, wayPoint, type NavField, type NavGrid } from './nav.ts';
import { membersFor } from './packs.ts';
import type { DungeonDef } from './types.ts';

/** What a machine can say about docs/DUNGEON_WORLDS.md. It counts metres: whether one wants to know what is behind the next corner it cannot say. */
export interface Measure {
  /** Ground one can walk on, m². */
  ground: number;
  /** From the door to the last boss, past every other one who cannot be left out, with every door open: metres on foot (rides and ropes count as the metres between their ends), how straight that is (1: as the crow flies), and in how many pieces. */
  way: { metres: number; straight: number; legs: number; /** The same for whoever jumps down nowhere; null: he does not get there. */ noJumps: number | null } | null;
  heights: { low: number; high: number };
  /** Across the way, metres: the narrowest place and the mean. */
  wide: { least: number; mean: number };
  /** The longest looks along the way, each from somewhere else. */
  views: { metres: number; from: string; to: string; at: readonly [number, number] }[];
  /** Metres of the way through each. */
  districts: { id: string; metres: number }[];
  packs: { all: number; heads: readonly [one: number, five: number]; /** Whose sight the way crosses. */ onWay: number; /** Of those: how many one can go round, on a way no more than half as long again. */ round: number; /** On rounds of their own. */ walking: number; perMinute: number };
  /** Stretches of the way of thirty metres and more on which nothing comes near that was not there before. */
  empty: { from: number; metres: number; room: string }[];
}
interface Spot { x: number; z: number; /** Metres from the door. */ s: number; room: string; district: string }

/** So near one sees that something is there. */
const NEW_M = 26, EMPTY_M = 30, STEP_M = 3, REACH = 3000;

/** Every place one is carried from, and where to. */
function leaps(def: DungeonDef): { from: { x: number; z: number }; to: { x: number; z: number } }[] {
  const out = def.fixtures.flatMap((f) => (f.leads && def.marks[f.leads] ? [{ from: { x: f.x, z: f.z }, to: def.marks[f.leads]! }] : [])), g = groundFor(def);
  // A lift: from any floor it stops at to any other.
  for (const l of def.lifts ?? []) { const m = liftMiddle(l), beside = l.shape.map(([x, z]) => ({ x: m.x + (x - m.x) * 1.35, z: m.z + (z - m.z) * 1.35 })), stops = Object.values(l.levels).flatMap((y) => beside.flatMap((p) => g.tiers.flatMap((t) => (Math.abs(t.height(p.x, p.z) - y) < 0.7 ? [{ x: onSheet(p.x, t.sheet), z: p.z, y }] : []))).slice(0, 1)); for (const a of stops) for (const b of stops) if (a.y !== b.y) out.push({ from: a, to: b }); }
  return out;
}
/** On foot from a to b along a field that ends in b. */
function walk(f: NavField, a: { x: number; z: number }, out: { x: number; z: number }[]): void { let { x, z } = a; out.push({ x, z }); for (let n = 0; n < 4000; n++) { const w = wayPoint(f, x, z, STEP_M, true); if (!w) break; ({ x, z } = w); out.push({ x, z }); } }

/** The way to a place as somebody would take it who is stopped by no door, ropes and lifts included. */
function wayTo(def: DungeonDef, nav: NavGrid, a: { x: number; z: number }, b: { x: number; z: number }): { pts: { x: number; z: number }[]; metres: number; legs: number } | null {
  const over = leaps(def), end = navField(nav, b.x, b.z, REACH), to = over.map((l) => navField(nav, l.from.x, l.from.z, REACH)), best = over.map(() => Infinity), from = over.map(() => -1), done = new Set<number>();
  over.forEach((_, i) => { best[i] = wayLength(to[i]!, a.x, a.z); });
  for (;;) { let k = -1; best.forEach((d, i) => { if (!done.has(i) && d < Infinity && (k < 0 || d < best[k]!)) k = i; }); if (k < 0) break; done.add(k); const at = over[k]!.to, gone = best[k]! + Math.hypot(trueX(at.x) - trueX(over[k]!.from.x), at.z - over[k]!.from.z); over.forEach((_, i) => { const d = gone + wayLength(to[i]!, at.x, at.z); if (d < best[i]!) { best[i] = d; from[i] = k; } }); }
  const straight = wayLength(end, a.x, a.z); let last = -1, metres = straight;
  over.forEach((l, i) => { const d = best[i]! + Math.hypot(trueX(l.to.x) - trueX(l.from.x), l.to.z - l.from.z) + wayLength(end, l.to.x, l.to.z); if (d < metres) { metres = d; last = i; } });
  if (metres === Infinity) return null;
  const legs: number[] = []; for (let k = last; k >= 0; k = from[k]!) legs.unshift(k);
  const pts: { x: number; z: number }[] = []; let at = a; for (const k of legs) { walk(to[k]!, at, pts); at = over[k]!.to; } walk(end, at, pts);
  return { pts, metres, legs: legs.length + 1 };
}

/** From one to the next, in the order in which they are written. */
function wayPast(def: DungeonDef, nav: NavGrid, a: { x: number; z: number }, through: readonly { x: number; z: number }[]): ReturnType<typeof wayTo> {
  const out = { pts: [] as { x: number; z: number }[], metres: 0, legs: 1 }; let at = a;
  for (const b of through) { const w = wayTo(def, nav, at, b); if (!w) return null; out.pts.push(...w.pts); out.metres += w.metres; out.legs += w.legs - 1; at = b; }
  return out;
}
export function measureDungeon(written: DungeonDef): Measure {
  const def = playedOf(written), g = groundFor(def), world: CollisionWorld = dungeonWorld(def, new Set(def.gates.map((d) => d.id))), nav = buildNav(world, g.inside, 0.55, true), rng = mulberry32(7);
  const rooms = new Map(def.rooms.map((r) => [r.id, r])), start = def.checkpoints[0]!, last = def.bosses.find((b) => b.last) ?? def.bosses.at(-1), all = last ? wayPast(def, nav, start, [...def.bosses.filter((b) => !b.optional && b !== last), last]) : null;
  const through = last ? [...def.bosses.filter((b) => !b.optional && b !== last), last] : [], calm = last ? wayPast(def, buildNav(world, g.inside), start, through) : null;
  let ground = 0, low = Infinity, high = -Infinity; const free: number[] = []; nav.free.forEach((f, k) => { if (!f) return; ground++; free.push(k); low = Math.min(low, nav.y[k]!); high = Math.max(high, nav.y[k]!); });
  // Along the way, a place every few metres.
  const way: Spot[] = []; let s = 0; (all?.pts ?? []).forEach((p, i, l) => { const q = l[i - 1], d = q ? Math.hypot(trueX(p.x) - trueX(q.x), p.z - q.z) : 0; s += d; if (way.length > 0 && s - way.at(-1)!.s < STEP_M) return; const r = g.roomAt(p.x, p.z); way.push({ ...p, s, room: r?.id ?? '', district: r?.district ?? r?.id ?? '' }); });
  // How wide it is there: to the nearest place where nobody can stand, on both sides.
  const isFree = (x: number, z: number): boolean => { const k = cellAt(nav, x, z), p = k < 0 ? null : placeOf(nav, k); return p !== null && Math.abs(p.x - x) < 0.6 && Math.abs(p.z - z) < 0.6; };
  const across = way.map((p, i) => { const q = way[Math.min(way.length - 1, i + 1)]!, o = way[Math.max(0, i - 1)]!, dx = trueX(q.x) - trueX(o.x), dz = q.z - o.z, l = Math.hypot(dx, dz) || 1; let w = 1; for (const k of [1, -1]) for (let m = 0.5; m < 40; m += 0.5) { if (!isFree(p.x - (dz / l) * m * k, p.z + (dx / l) * m * k)) break; w += 0.5; } return w; });
  // Looks: from every tenth metre to four hundred places anywhere.
  const looks = way.filter((_, i) => i % 4 === 0).flatMap((p) => { let best = 0, to = ''; for (let n = 0; n < 400 && free.length > 0; n++) { const q = placeOf(nav, free[Math.floor(rng() * free.length)]!), d = Math.hypot(trueX(q.x) - trueX(p.x), q.z - p.z); if (d > best && !lineOfSightBlocked(world, p.x, p.z, q.x, q.z)) { best = d; to = g.roomAt(q.x, q.z)?.id ?? ''; } } return [{ metres: best, from: p.room, to, at: [Math.round(trueX(p.x)), Math.round(p.z)] as const, s: p.s }]; }).sort((a, b) => b.metres - a.metres);
  const views: (typeof looks)[number][] = []; for (const v of looks) if (views.length < 4 && views.every((q) => Math.abs(q.s - v.s) > 60)) views.push(v);
  const crossed = new Map<string, number>(); way.forEach((p, i) => { const q = way[i + 1]; if (q) crossed.set(p.district, (crossed.get(p.district) ?? 0) + q.s - p.s); });
  // Whom the way passes, and who can be gone round.
  const sight = (id: string): number => { const p = def.packs.find((q) => q.id === id)!; return p.sight ?? Math.max(...p.members.map((m) => ENEMIES[m.enemy].aggroRadius)); }, near = (x: number, z: number, p: { x: number; z: number }, m: number): boolean => sheetOf(x) === sheetOf(p.x) && Math.hypot(x - p.x, z - p.z) < m;
  const met = def.packs.filter((p) => !p.round && !p.path && way.some((w) => near(w.x, w.z, p, sight(p.id)))); let round = 0;
  for (const p of met) {
    const i = way.findIndex((w) => near(w.x, w.z, p, sight(p.id) + 6)), j = way.findLastIndex((w) => near(w.x, w.z, p, sight(p.id) + 6)), a = way[Math.max(0, i - 1)]!, b = way[Math.min(way.length - 1, j + 1)]!; if (near(a.x, a.z, p, sight(p.id)) || near(b.x, b.z, p, sight(p.id))) continue;
    const shut = { ...nav, free: nav.free.slice(), links: nav.links.slice() }; for (const k of free) { const q = placeOf(nav, k); if (near(q.x, q.z, p, sight(p.id))) { shut.free[k] = 0; shut.links[k] = 0; } }
    const f = startField(shut, b.x, b.z, REACH), k = cellAt(shut, a.x, a.z); growField(f, k); const d = k < 0 || f.dist[k] === NOWHERE ? Infinity : f.dist[k]! / 10; if (d < (b.s - a.s) * 1.5 + 12) round++;
  }
  // Whatever comes near for the first time: a pack, something to use, a boss, a room, a kind of furniture.
  const things = [...def.packs.map((p) => ({ id: `pack ${p.id}`, x: trueX(p.x), z: p.z })), ...def.fixtures.map((f) => ({ id: f.id, x: trueX(f.x), z: f.z })), ...def.bosses.map((b) => ({ id: b.id, x: trueX(b.x), z: b.z })), ...def.props.map((p) => ({ id: `kind ${p.kind}`, x: p.x, z: p.z }))], known = new Set<string>(), empty: Measure['empty'] = []; let since = 0, where = way[0]?.room ?? '';
  for (const p of way) { let news = false; if (!known.has(p.room)) { known.add(p.room); news = true; } for (const t of things) if (!known.has(t.id) && Math.hypot(t.x - trueX(p.x), t.z - p.z) < NEW_M) { known.add(t.id); news = true; } if (!news) continue; if (p.s - since >= EMPTY_M) empty.push({ from: Math.round(since), metres: Math.round(p.s - since), room: where }); since = p.s; where = p.room; }
  const heads = (n: number): number => def.packs.reduce((t, p) => t + membersFor(p, n).length, 0), line = all && last ? Math.hypot(trueX(last.x) - trueX(start.x), last.z - start.z) : 0;
  return {
    ground, way: all && { metres: Math.round(all.metres), straight: all.metres > 0 ? line / all.metres : 1, legs: all.legs, noJumps: calm && Math.round(calm.metres) }, heights: { low, high }, wide: { least: across.length ? Math.min(...across) : 0, mean: across.length ? across.reduce((a, b) => a + b, 0) / across.length : 0 },
    views: views.map(({ metres, from, to, at }) => ({ metres: Math.round(metres), from, to, at })), districts: [...crossed].map(([id, metres]) => ({ id, metres: Math.round(metres) })).filter((d) => rooms.size > 0 && d.metres > 0),
    packs: { all: def.packs.length, heads: [heads(1), heads(5)], onWay: met.length, round, walking: def.packs.filter((p) => p.round || p.path).length, perMinute: all ? Math.round((met.length / Math.max(1, all.metres)) * 1000) / 10 : 0 }, empty,
  };
}
