import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BOOKS, HOLDS, REGIONS, SHAPED, SPOTS, WALL, contHeight, contRoadDistance, contRoads, contSites, contSlope, edgeAt, forgetLayouts, holdLayout, onFoot, planOf, regionAt, ruled, standOff, toRoad as nearest, waterAt, type HoldDef } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { troubles } from '../host/troubles.ts';
import { layGrid, spread, type Field, type Grid } from '../war/grid.ts';
import { HIGHER, tooStrong } from './threads.ts';

/**
 * Second step of scripts/settle.ts: every hold of the Host that no longer stands well goes to the nearest spot that carries it, with its name,
 * its level and whoever feeds it. One on a founding site goes where the site is. Rewrites its line in packages/shared/src/war/defs.ts.
 * Asked is what packages/server/test/warDefs.test.ts asks, that no page of a thread leads past one that is much too strong for it (threads.ts), and in a
 * country with its new shape that one gets to the door and the captain on foot.
 */
installRealLand();
const FILE = fileURLToPath(new URL('../../packages/shared/src/war/defs.ts', import.meta.url)), named = process.argv.slice(2).filter((a) => !a.startsWith('-')), hyp = Math.hypot;
type At = { x: number; z: number; yaw: number };
const at = new Map<string, HoldDef>(HOLDS.map((h) => [h.id, h])), sites = contSites(), hubs = BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].filter((p) => p.hub).map((p) => ({ name: p.row.id, o: p.outline })));
/** How much the ground may rise within one: walls climb, tents do not (as scripts/war/place.ts has it). */
const RISE: Readonly<Record<HoldDef['kind'], number>> = { watch: 11, camp: 9, works: 15, toll: 8, fort: 13, stronghold: 24, kiln: 99 };
function ground(x: number, z: number, r: number): { good: number; rise: number } {
  let ok = 0, n = 0, lo = Infinity, hi = -Infinity;
  for (let k = 1; k <= 3; k++) for (let i = 0; i < 6 + k * 3; i++) { const a = (i / (6 + k * 3)) * Math.PI * 2 + k, px = x + Math.sin(a) * r * k / 3, pz = z + Math.cos(a) * r * k / 3, h = contHeight(px, pz); n++; if (!waterAt(px, pz) && contSlope(px, pz, 3) < 0.42) ok++; lo = Math.min(lo, h); hi = Math.max(hi, h); }
  return { good: ok / n, rise: hi - lo };
}
/** What the test asks of the spot itself. `room`: a hold that is new to a spot leaves a little more. */
function simple(h: HoldDef, p: At, room = 0): string | null {
  if (regionAt(p.x, p.z) !== h.region) return 'lies in another country';
  const wet = waterAt(p.x, p.z)?.depth ?? 0; if (wet >= 0.25) return `stands in ${wet.toFixed(1)} m of water or fire`;
  const s = contSlope(p.x, p.z, 3); if (s >= 0.75) return `stands on a slope of ${s.toFixed(2)}`;
  if (h.kind === 'toll' && contRoadDistance(p.x, p.z) >= 1) return `is ${contRoadDistance(p.x, p.z).toFixed(0)} m from the road it bars`;
  for (const o of at.values()) if (o.id !== h.id && hyp(o.x - p.x, o.z - p.z) <= h.r + o.r + 90 + room) return `stands too near to ${o.id}`;
  for (const q of sites) if ((q.kind === 'town' || q.kind === 'village' || q.kind === 'capital') && hyp(q.x - p.x, q.z - p.z) <= h.r + 130 + room) return `stands too near to ${q.id}`;
  for (const q of hubs) if (hyp(p.x - q.o.x, p.z - q.o.z) - edgeAt(q.o, Math.atan2(p.x - q.o.x, p.z - q.o.z)) - h.r <= (h.site ? 20 : 65) + room) return `stands too near to ${q.name}`;
  return null;
}
/** Four have always had a road going past their gate (packages/server/test/openRoads.test.ts); from any other its soldiers must not see whoever travels there. */
const BY_THE_ROAD = new Set(['cordage_fort', 'fort_inkwell', 'shifting_tents', 'taxmans_hill']), lanes = BOOKS.flatMap((b) => planOf(b.id)!.lanes);
function watches(h: HoldDef, p: At): string | null {
  if (h.kind === 'toll' || h.kind === 'kiln' || BY_THE_ROAD.has(h.id)) return null;
  forgetLayouts(); return holdLayout({ ...h, ...p }, 'host', 3).spawns.some((s) => nearest(lanes, s.x, s.z) < standOff([s.enemy], s.level, s.roam)) ? 'its soldiers see whoever is on the road' : null;
}
/** The arrow of a page leads past its soldiers, and they are far too strong for whoever is on it. */
function waylays(h: HoldDef, p: At): string | null { const l = tooStrong({ ...h, ...p }); return l && `is of level ${h.level}, and page ${l.page} of the ${l.region} (${l.level}) leads past it, more than ${HIGHER} below`; }
/** Nobody gets in on foot, or not to whoever commands it. */
function shut(h: HoldDef, p: At, old = false): string | null {
  // Where only feet are held to the rule, whoever stands there has been looked at by tests/integration/reach.test.ts.
  if (!ruled(h.region) || (old && !SHAPED.includes(h.region))) return null;
  forgetLayouts();
  const f = onFoot(h.region), def = { ...h, ...p }, l = holdLayout(def, 'host', 3), cap = l.spawns.find((s) => s.role === 'captain');
  if (!f.reach(l.door.x, l.door.z, 5)) return 'nobody gets to its door on foot';
  if (!cap || !f.reach(cap.x, cap.z, 3)) return 'nobody gets to its captain on foot';
  const t = troubles(def, l, 'host', WALL).say.filter((m) => /door|captain|deep water|no fire/.test(m));
  return t[0] ?? (h.kind !== 'kiln' && troubles(def, l, 'host', WALL).say.filter((m) => m.startsWith('cannot get to')).length > l.spawns.length * 0.2 ? 'too much of it is out of reach' : null);
}
/** Whatever else is there and is no hold's business. */
const others = (h: HoldDef, x: number, z: number): boolean => sites.some((s) => s.id !== h.site && s.kind !== 'bridge' && hyp(s.x - x, s.z - z) < h.r + ({ dungeon: 80, gate: 130, waystone: 44, founding: 150, camp: 26, ruin: 26, landmark: 24, harbour: 120 }[s.kind as 'gate'] ?? 0))
  || BOOKS.some((b) => planOf(b.id)!.people.size > 0 && [...planOf(b.id)!.people.values()].some((q) => hyp(q.x - x, q.z - z) < h.r + 40)) || planOf(h.region)!.things.some((q) => hyp(q.x - x, q.z - z) < h.r + 12) || planOf(h.region)!.spawns.some((q) => q.named && hyp(q.x - x, q.z - z) < h.r + 24);
const roads = contRoads().flatMap((r) => r.points.map((p, i) => { const a = r.points[Math.max(0, i - 2)]!, b = r.points[Math.min(r.points.length - 1, i + 2)]!; return { x: p.x, z: p.z, yaw: Math.atan2(b.x - a.x, b.z - a.z) }; }));
const toRoad = (x: number, z: number): number | null => { let d = 400, yaw: number | null = null; for (const p of roads) { const e = hyp(p.x - x, p.z - z); if (e < d) { d = e; yaw = Math.atan2(p.x - x, p.z - z); } } return yaw; };
const round = (y: number): number => Math.round(Math.atan2(Math.sin(y), Math.cos(y)) * 100) / 100, turns = (h: HoldDef, x: number, z: number): number[] => { const r = toRoad(x, z); return [h.yaw, ...(r === null ? [] : [round(r)]), ...[0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.14].map((d) => round(h.yaw + d))]; };
function find(h: HoldDef): At | null {
  const home = h.site ? sites.find((s) => s.id === h.site) ?? h : h;
  if (h.site) { for (const yaw of turns(h, home.x, home.z)) { const p = { x: home.x, z: home.z, yaw }; if (!simple(h, p) && !shut(h, p) && !watches(h, p) && !waylays(h, p)) return p; } return null; }
  if (h.kind === 'toll') {
    // Bars a road: along it, or along the next one.
    const near = roads.filter((p) => hyp(p.x - h.x, p.z - h.z) < 1200).sort((a, b) => hyp(a.x - h.x, a.z - h.z) - hyp(b.x - h.x, b.z - h.z));
    for (const less of [0, 0.15]) for (const p of near) { const yaw = round(Math.cos(p.yaw - h.yaw) >= 0 ? p.yaw : p.yaw + Math.PI), q = { x: Math.round(p.x), z: Math.round(p.z), yaw }, g = ground(q.x, q.z, h.r); if (g.good < 0.7 - less || g.rise > RISE.toll || simple(h, q, 8) || others(h, q.x, q.z) || shut(h, q) || waylays(h, q)) continue; return q; }
    return null;
  }
  // Near by, and where no find has to make room for it; then near by all the same, and then further off.
  for (const [less, most, alone] of [[0, 300, true], [0, 900, false], [0.1, 900, false], [0.2, 900, false]] as const) for (let d = 0; d <= most; d += 10) for (let i = 0, n = Math.max(1, Math.round((d * 6.283) / 14)); i < n; i++) {
    const a = (i / n) * 6.283, x = Math.round(h.x + Math.sin(a) * d), z = Math.round(h.z + Math.cos(a) * d), g = ground(x, z, h.r);
    if (g.good < (h.kind === 'stronghold' ? 0.74 : 0.86) - less || g.rise > RISE[h.kind] * (1 + less) || contRoadDistance(x, z) < Math.min(36, h.r + 3) || (h.r > 36 && roads.some((p) => hyp(p.x - x, p.z - z) < h.r + 6)) || simple(h, { x, z, yaw: h.yaw }, 8) || others(h, x, z) || (alone && (SPOTS[h.region] ?? []).some((f) => hyp(f[2] - x, f[3] - z) < h.r + 59))) continue;
    for (const yaw of turns(h, x, z).slice(0, 2)) if (!shut(h, { x, z, yaw }) && !watches(h, { x, z, yaw }) && !waylays(h, { x, z, yaw }) && marched(h, { x, z, yaw })) return { x, z, yaw };
  }
  return null;
}
/** Not only one man, a column with a wagon gets there from the capital: on the grid by which the ways of the Host are laid. */
let march: { grid: Grid; field: Field } | null = null;
function marched(h: HoldDef, p: At): boolean {
  if (!march) { const grid = layGrid(), from = sites.find((s) => s.kind === 'capital')!; march = { grid, field: spread(grid, from.x, from.z) }; }
  forgetLayouts(); const d = holdLayout({ ...h, ...p }, 'host', 3).door, { grid, field } = march;
  return [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]].some(([dx, dz]) => Number.isFinite(field.far[grid.at(d.x + dx!, d.z + dz!)]!));
}
let text = readFileSync(FILE, 'utf8'), moved = 0, left = 0;
for (const h of HOLDS) {
  if (named.length && !named.includes(h.region)) continue;
  const home = h.site ? sites.find((s) => s.id === h.site) : null, gone = home && hyp(home.x - h.x, home.z - h.z) > 1 ? 'its founding site has moved' : null, why = gone ?? simple(h, h) ?? shut(h, h, true) ?? watches(h, h) ?? waylays(h, h);
  if (!why) continue;
  const to = h.kind === 'kiln' ? null : find(h);
  if (!to) { left++; console.log(`LEFT ${h.region}: ${h.id} ${why}, and there is no place for it${h.kind === 'kiln' ? ' but its valley' : ''}`); continue; }
  const line = new RegExp(`(hold\\('${h.region}', '${h.kind}', '${h.id}', '(?:[^'\\\\]|\\\\.)*', )(-?[\\d.]+), (-?[\\d.]+), (-?[\\d.]+),`); if (!line.test(text)) throw new Error(`no line for ${h.id}`);
  text = text.replace(line, `$1${to.x}, ${to.z}, ${to.yaw},`); moved++; at.set(h.id, { ...h, ...to });
  console.log(`${h.region}: ${h.id} ${why}: ${Math.round(hyp(to.x - h.x, to.z - h.z))} m, ${h.x}, ${h.z} -> ${to.x}, ${to.z}${to.yaw === h.yaw ? '' : `, turned from ${h.yaw} to ${to.yaw}`}`);
}
void REGIONS;
if (moved) writeFileSync(FILE, text);
console.log(moved ? `${moved} holds moved.` : `Holds: nothing has moved${left ? `, ${left} have no place` : ''}.`);
