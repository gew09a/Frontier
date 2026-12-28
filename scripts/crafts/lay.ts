/**
 * Lays out where materials are taken and writes the table: `npx tsx scripts/crafts/lay.ts [country ...]`. What was laid before stays
 * where it is, with its number, as long as one can still get to it: numbers are in people's saved games. Only gaps are filled. A second
 * run must change nothing. `--fresh` begins from nothing: never after a release.
 */
import { writeFileSync } from 'node:fs';
import { AREAS, BRIARVALE, TOWN, VALE_BOUNDS, VALE_CLIMB, VALE_PEOPLE, VALE_SPAWN, VALE_STRUCTURES, areaAt, brookAt, collisionForZone, contHeight, contRoadDistance, contSlope, biomeAt, hashString, HOLDS, lakeAt, planOf, regionAt, rimAt, townDistance, valeGround, valeHeight, valeRoadDistance, valeSlope, valeSpawns, valeThings, waterAt, wildLevelAt, findsNear, type RegionId } from '../../packages/shared/src/index.ts';
import { FAR_MATERIALS } from '../../packages/shared/src/crafts/materialsFar.ts';
import { NODE_SPOTS } from '../../packages/shared/src/crafts/spots.ts';
import type { NodeRow } from '../../packages/shared/src/crafts/nodes.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { reachOf } from '../finds/ground.ts';

const args = process.argv.slice(2), fresh = args.includes('--fresh'), asked = args.filter((a) => !a.startsWith('-')), todo = asked.length ? asked : ['briarvale', 'hollowdown'];
const tenth = (n: number): number => Math.round(n * 10) / 10, luck = (...k: (string | number)[]): number => (hashString(k.join(' ')) % 100_003) / 100_003;
interface Spot { x: number; z: number }
/** `likes`: how well this ground suits the material, from 0 (never) up. `apart`: from the next of its kind. */
interface Wish { id: string; most: number; apart: number; /** So far around it there is nothing: a trunk is long, and whoever works has to be seen working. */ room?: number; likes(x: number, z: number): number }
interface Country { bounds: { minX: number; maxX: number; minZ: number; maxZ: number }; step: number; /** Can one stand there, and does nobody need the ground? */ free(x: number, z: number, room?: number): boolean; wishes: readonly Wish[]; yawAt(x: number, z: number): number }
/** Between any two, whatever they are. */
const ANY_APART = 15;

function vale(): Country {
  const w = collisionForZone(BRIARVALE), b = VALE_BOUNDS, G = 1.25, n = Math.round((b.maxX - b.minX) / G), clear = (x: number, z: number, r: number): boolean => w.query(x, z, r).every((c) => (c.k === 'circle' ? Math.hypot(c.x - x, c.z - z) >= c.r + r : Math.abs((x - c.x) * Math.cos(c.yaw) - (z - c.z) * Math.sin(c.yaw)) >= c.hx + r || Math.abs((x - c.x) * Math.sin(c.yaw) + (z - c.z) * Math.cos(c.yaw)) >= c.hz + r));
  // Where one gets to on foot from the fountain.
  const been = new Uint8Array(n * n), at = (i: number, k: number): Spot => ({ x: b.minX + (i + 0.5) * G, z: b.minZ + (k + 0.5) * G }), cell = (v: number): number => Math.floor((v - b.minX) / G), stack = [cell(VALE_SPAWN.x) + n * cell(VALE_SPAWN.z)];
  been[stack[0]!] = 1;
  while (stack.length) { const c = stack.pop()!, i = c % n, k = Math.floor(c / n), p = at(i, k), h = valeHeight(p.x, p.z); for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const a = i + di, d = k + dk; if (a < 0 || d < 0 || a >= n || d >= n || been[a + n * d]) continue; const q = at(a, d); if (Math.abs(valeHeight(q.x, q.z) - h) > VALE_CLIMB * G * 0.8 || !clear(q.x, q.z, 0.42)) continue; been[a + n * d] = 1; stack.push(a + n * d); } }
  const reach = (x: number, z: number): boolean => { let near = 0; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (been[cell(x + i * G) + n * cell(z + k * G)]) near++; return near >= 6; };
  const busy: { x: number; z: number; r: number }[] = [...valeThings().map((t) => ({ x: t.x, z: t.z, r: 5 })), ...Object.values(VALE_PEOPLE).map((p) => ({ x: p.x, z: p.z, r: 6 })), ...valeSpawns().map((s) => ({ x: s.x, z: s.z, r: 6 }))];
  const lived = VALE_STRUCTURES.filter((s) => /cottage|barn|burnt|longhouse|gravestone|mill|chapel|lodge|stables|shed/.test(s.kind)), homely = (x: number, z: number): number => { let d = 99; for (const s of lived) d = Math.min(d, Math.hypot(s.x - x, s.z - z)); return d; };
  const steepNear = (x: number, z: number): number => { let m = 0; for (let a = 0; a < 8; a++) m = Math.max(m, valeSlope(x + Math.sin(a * 0.785) * 6, z + Math.cos(a * 0.785) * 6)); return m; };
  const seen = (x: number, z: number): number => { const d = valeRoadDistance(x, z); return d < 28 ? 1.5 : 1; }, levels = (x: number, z: number): readonly [number, number] => { const a = areaAt(x, z); return (a && AREAS[a].levels) || [z < -10 || x < -170 && z < 90 ? 6 : 3, z < -10 ? 8 : 5]; };
  const low = (x: number, z: number): boolean => levels(x, z)[1] <= 6, up = (x: number, z: number): boolean => levels(x, z)[0] >= 6;
  return {
    bounds: b, step: 5, yawAt: (x, z) => Math.atan2(valeHeight(x - 1.5, z) - valeHeight(x + 1.5, z), valeHeight(x, z - 1.5) - valeHeight(x, z + 1.5)),
    free: (x, z, room = 1.25) => Math.min(x - b.minX, b.maxX - x, z - b.minZ, b.maxZ - z) > 24 && townDistance(x, z) > 3 && Math.hypot(x - TOWN.x, z - TOWN.z) > 30 && valeRoadDistance(x, z) > 3.4 && lakeAt(x, z) > 1.05 && brookAt(x, z).d > 3.7 && valeSlope(x, z) < 0.55 && clear(x, z, room) && (room === 1.25 || VALE_STRUCTURES.every((s) => Math.hypot(s.x - x, s.z - z) > room)) && reach(x, z) && busy.every((o) => Math.hypot(o.x - x, o.z - z) > o.r),
    wishes: [
      { id: 'bloom', most: 17, apart: 34, room: 2, likes: (x, z) => { const d = brookAt(x, z).d, l = lakeAt(x, z); return !low(x, z) ? 0 : (d < 9 ? 3 : l < 1.3 ? 2 : steepNear(x, z) > 0.75 ? 1 : 0) * seen(x, z); } },
      { id: 'lark_ash', most: 17, apart: 40, room: 2.5, likes: (x, z) => (low(x, z) && valeSlope(x, z) < 0.32 ? Math.max(0, valeGround(x, z).forest - 0.3) * seen(x, z) : 0) },
      { id: 'nettle', most: 22, apart: 32, room: 2, likes: (x, z) => { const d = homely(x, z), t = townDistance(x, z); return low(x, z) ? (d > 4 && d < 11 ? 2 : t < 14 ? 2.4 : brookAt(x, z).d < 9 ? 1 : 0) * seen(x, z) : 0; } },
      { id: 'candle_iron', most: 18, apart: 36, room: 2, likes: (x, z) => (up(x, z) ? (valeGround(x, z).stone > 0.25 ? 3 : steepNear(x, z) > 0.8 ? 2 : 0) * seen(x, z) : 0) },
      { id: 'ridge_fir', most: 15, apart: 42, room: 2.5, likes: (x, z) => (up(x, z) && valeSlope(x, z) < 0.34 ? Math.max(0, valeGround(x, z).pine + valeGround(x, z).web * 0.5 - 0.3) * seen(x, z) : 0) },
      { id: 'heath_flax', most: 16, apart: 38, room: 2, likes: (x, z) => (up(x, z) ? Math.max(0, valeGround(x, z).heath - 0.25) * seen(x, z) + (homely(x, z) < 11 && homely(x, z) > 4 ? 0.6 : 0) : 0) },
    ],
  };
}

function region(id: RegionId): Country {
  const plan = planOf(id)!, afoot = reachOf(id, []).any, reach = (x: number, z: number, within: number): boolean => !rimAt(x, z) && afoot(x, z, within), hold = HOLDS.filter((h) => h.region === id), G = 24, near = new Map<string, { x: number; z: number; r: number; hedge: boolean }[]>();
  let minX = 5120, maxX = -5120, minZ = 5120, maxZ = -5120;
  for (let x = -5080; x < 5080; x += 40) for (let z = -5080; z < 5080; z += 40) if (regionAt(x, z) === id) { minX = Math.min(minX, x - 40); maxX = Math.max(maxX, x + 40); minZ = Math.min(minZ, z - 40); maxZ = Math.max(maxZ, z + 40); }
  const put = (x: number, z: number, r: number, hedge: boolean): void => { const k = `${Math.floor(x / G)},${Math.floor(z / G)}`, l = near.get(k); if (l) l.push({ x, z, r, hedge }); else near.set(k, [{ x, z, r, hedge }]); };
  for (const s of plan.structures) put(s.x, s.z, 3.2 * (s.s ?? 1), /hedge|fence|sheep|withies|hurdle/.test(s.kind));
  for (const s of plan.planted) put(s.x, s.z, 1.8, /hawthorn/.test(s.kind));
  for (const t of plan.things) put(t.x, t.z, 5, false); for (const s of plan.spawns) put(s.x, s.z, 6, false);
  const about = (x: number, z: number): { x: number; z: number; r: number; hedge: boolean }[] => { const out = [], i = Math.floor(x / G), k = Math.floor(z / G); for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) out.push(...near.get(`${i + a},${k + d}`) ?? []); return out; };
  const steepNear = (x: number, z: number): number => { let m = 0; for (let a = 0; a < 8; a++) m = Math.max(m, contSlope(x + Math.sin(a * 0.785) * 8, z + Math.cos(a * 0.785) * 8, 3)); return m; };
  const level = (x: number, z: number): number => wildLevelAt(id, x, z), young = (x: number, z: number): boolean => level(x, z) <= 10, seen = (x: number, z: number): number => (contRoadDistance(x, z) < 34 ? 1.5 : 1), hedge = (x: number, z: number): boolean => about(x, z).some((s) => s.hedge && Math.hypot(s.x - x, s.z - z) < 8);
  const rock = (x: number, z: number): number => { const s = steepNear(x, z); return s > 0.7 ? 2.5 : s > 0.45 ? 1 : /scree|rock|alpine/.test(biomeAt(x, z)) ? 1.5 : 0; }, tree = (x: number, z: number): number => (/broadleaf|oldgrowth|conifer/.test(biomeAt(x, z)) ? 2 : hedge(x, z) ? 1.6 : /meadow|downs|heath/.test(biomeAt(x, z)) ? 0.5 : 0) * (contSlope(x, z, 3) < 0.3 ? 1 : 0);
  // Beyond Hollowdown every country has a metal, a timber and a fibre of its own, and they lie on the same kinds of ground everywhere (docs/CRAFTS.md).
  const on = (x: number, z: number, one: RegExp, other: RegExp, [a, b, rest]: readonly [number, number, number]): number => { const k = biomeAt(x, z); return one.test(k) ? a : other.test(k) ? b : rest; };
  const GROUND: Readonly<Record<'metal' | 'timber' | 'fibre', Omit<Wish, 'id'>>> = {
    // In a bank or under a cliff, by far; else where there is stone at least.
    metal: { most: 44, apart: 100, likes: (x, z) => { const s = steepNear(x, z); return Math.max(s > 0.7 ? 2.5 : s > 0.45 ? 1 : 0, on(x, z, /scree|alpine|snowpeak|seacliff/, /badlands|mesa|ashland|glacier|rift|stormrock/, [1.5, 0.5, 0])) * seen(x, z); } },
    // A trunk lies where trees stand, and level.
    timber: { most: 38, apart: 110, likes: (x, z) => (contSlope(x, z, 3) < 0.3 ? on(x, z, /broadleaf|oldgrowth|conifer|taiga|gloam|jungle|mangrove|oasis/, /beach|dunes|saltflat|lavafield|snowpeak/, [2, 0.1, 0.7]) * seen(x, z) : 0) },
    fibre: { most: 44, apart: 95, likes: (x, z) => on(x, z, /broadleaf|oldgrowth|conifer|taiga|gloam|jungle|mangrove/, /beach|lavafield|snowpeak/, [0.6, 0.05, 1]) * seen(x, z) },
  };
  const far = FAR_MATERIALS.filter((m) => m.region === id).map((m): Wish => ({ id: m.id, ...GROUND[m.family as keyof typeof GROUND] }));
  return {
    bounds: { minX, maxX, minZ, maxZ }, step: 19, yawAt: (x, z) => Math.atan2(contHeight(x - 2, z) - contHeight(x + 2, z), contHeight(x, z - 2) - contHeight(x, z + 2)),
    free: (x, z) => regionAt(x, z) === id && regionAt(x + 20, z) === id && regionAt(x - 20, z) === id && regionAt(x, z + 20) === id && regionAt(x, z - 20) === id && !waterAt(x, z) && contSlope(x, z, 2) < 0.5 && contRoadDistance(x, z) > 3.4 && reach(x, z, 2) && about(x, z).every((s) => Math.hypot(s.x - x, s.z - z) > s.r) && plan.safe.every((s) => Math.hypot(s.x - x, s.z - z) > s.r + 6) && hold.every((h) => Math.hypot(h.x - x, h.z - z) > h.r + 12) && plan.worn.every((c) => Math.hypot(c.x - x, c.z - z) > c.r) && findsNear(x, z, 16).length === 0,
    wishes: id !== 'hollowdown' ? far : [
      { id: 'candle_iron', most: 22, apart: 110, likes: (x, z) => (young(x, z) ? rock(x, z) * seen(x, z) : 0) },
      { id: 'ridge_fir', most: 16, apart: 130, likes: (x, z) => (young(x, z) && /conifer|heath|downs|broadleaf/.test(biomeAt(x, z)) ? tree(x, z) * seen(x, z) : 0) },
      { id: 'heath_flax', most: 20, apart: 120, likes: (x, z) => (young(x, z) && !/marsh|conifer/.test(biomeAt(x, z)) ? seen(x, z) : 0) },
      { id: 'ewe_iron', most: 44, apart: 100, likes: (x, z) => (level(x, z) >= 10 ? rock(x, z) * seen(x, z) : 0) },
      { id: 'hedge_elm', most: 38, apart: 110, likes: (x, z) => (level(x, z) >= 10 ? tree(x, z) * seen(x, z) : 0) },
      { id: 'down_wool', most: 44, apart: 95, likes: (x, z) => (level(x, z) >= 10 ? (hedge(x, z) ? 3 : /downs|meadow|heath/.test(biomeAt(x, z)) ? 0.7 : 0) * seen(x, z) : 0) },
    ],
  };
}

const out: Record<string, Record<string, NodeRow[]>> = Object.fromEntries(Object.entries(NODE_SPOTS).map(([c, by]) => [c, Object.fromEntries(Object.entries(by).map(([m, rows]) => [m, [...rows]]))]));
installRealLand();
for (const name of todo) {
  const c = name === 'briarvale' ? vale() : region(name as RegionId), before = fresh ? {} : out[name] ?? {}, all: Spot[] = [], next: Record<string, NodeRow[]> = {};
  for (const w of c.wishes) { const kept = (before[w.id] ?? []).filter((r) => c.free(r[1], r[2], w.room)); next[w.id] = kept; for (const r of kept) all.push({ x: r[1], z: r[2] }); if (kept.length < (before[w.id]?.length ?? 0)) console.log(`${name}: ${before[w.id]!.length - kept.length} of ${w.id} had to go`); }
  const spots: Spot[] = [];
  for (let x = c.bounds.minX; x < c.bounds.maxX; x += c.step) for (let z = c.bounds.minZ; z < c.bounds.maxZ; z += c.step) { const px = tenth(x + luck(name, x, z) * c.step), pz = tenth(z + luck(name, z, x, 1) * c.step); if (c.wishes.some((w) => w.likes(px, pz) > 0) && c.free(px, pz)) spots.push({ x: px, z: pz }); }
  // In turns, one of each at a time: whoever comes first would take the best ground from all others.
  const want = c.wishes.map((w) => ({ w, spots: spots.map((s) => ({ ...s, v: w.likes(s.x, s.z) * (0.55 + 0.45 * luck(w.id, s.x, s.z)) })).filter((s) => s.v > 0 && (w.room === undefined || c.free(s.x, s.z, w.room))).sort((a, b) => b.v - a.v), used: Math.max(0, ...(before[w.id] ?? []).map((r) => r[0])) }));
  for (let more = true; more;) { more = false; for (const o of want) { const mine = next[o.w.id]!; if (mine.length >= o.w.most) continue; const i = o.spots.findIndex((s) => mine.every((r) => Math.hypot(r[1] - s.x, r[2] - s.z) > o.w.apart) && all.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > ANY_APART)); if (i < 0) { o.spots.length = 0; continue; } const s = o.spots.splice(i, 1)[0]!; mine.push([++o.used, s.x, s.z, Math.round(c.yawAt(s.x, s.z) * 100) / 100]); all.push(s); more = true; } }
  out[name] = next;
  console.log(name, c.wishes.map((w) => { const n = next[w.id]!.length; return `${w.id} ${n}${n < w.most ? ` (${w.most - n} missing)` : ''}`; }).join(', '), `from ${spots.length} spots`);
}
const text = Object.entries(out).map(([c, by]) => `  ${c}: {\n${Object.entries(by).map(([m, rows]) => { const cells = rows.map((r) => `[${r.join(',')}]`), lines: string[] = []; for (let i = 0; i < cells.length; i += 9) lines.push(`      ${cells.slice(i, i + 9).join(', ')},`); return `    ${m}: [\n${lines.join('\n')}\n    ],`; }).join('\n')}\n  },`).join('\n');
writeFileSync(new URL('../../packages/shared/src/crafts/spots.ts', import.meta.url), `import type { NodeRow } from './nodes.ts';\n\n/** Written by scripts/crafts/lay.ts. Country, material, then number, x, z and which way it looks. A number that has gone is never given again. */\nexport const NODE_SPOTS: Readonly<Record<string, Readonly<Record<string, readonly NodeRow[]>>>> = {\n${text}\n};\n`);
