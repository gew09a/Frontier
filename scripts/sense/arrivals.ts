import { BOOKS, CELL_M, FIND_LIST, HOLDS, contRoads, holdLayout, planOf, realmCell, regionAt, settleRealm, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * What somebody meets on foot in the first two hundred metres of a country, and before the gates of its towns: along every road that
 * crosses a border, inwards, and along every road out of a hub. `npx tsx scripts/sense/arrivals.ts [--list] [country …]`
 *   bare: the longest stretch of road with nothing beside it (nothing that stands, nobody who lives there) within 22 m.
 */
installRealLand(); settleRealm();
const args = process.argv.slice(2), list = args.includes('--list'), only = args.filter((a) => !a.startsWith('--')), LONG = 200, NEAR = 22, G = 32;
type P = { x: number; z: number };
const at = new Map<string, { x: number; z: number; what: string }[]>(), put = (x: number, z: number, what: string): void => { const k = `${Math.floor(x / G)},${Math.floor(z / G)}`, l = at.get(k); if (l) l.push({ x, z, what }); else at.set(k, [{ x, z, what }]); };
for (const b of BOOKS) { const p = planOf(b.id)!; for (const s of p.structures) put(s.x, s.z, s.kind); for (const [id, q] of p.people) put(q.x, q.z, `person ${id.split(':')[1]}`); }
for (const h of HOLDS) for (const s of holdLayout(h, 'host', 3).structures) put(s.x, s.z, 'hold');
for (const f of FIND_LIST) put(f.x, f.z, `find ${f.kind}`);
const near = (q: P, r: number): { what: string; d: number }[] => { const out: { what: string; d: number }[] = []; for (let i = Math.floor((q.x - r) / G); i <= Math.floor((q.x + r) / G); i++) for (let k = Math.floor((q.z - r) / G); k <= Math.floor((q.z + r) / G); k++) for (const t of at.get(`${i},${k}`) ?? []) { const d = Math.hypot(t.x - q.x, t.z - q.z); if (d < r) out.push({ what: t.what, d }); } return out; };
const alive = (q: P, r: number): number => { let n = 0; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const s of realmCell(Math.floor(q.x / CELL_M) + i, Math.floor(q.z / CELL_M) + k).spawns) if (Math.hypot(s.x - q.x, s.z - q.z) < r) n++; return n; };
interface Way { what: string; into: RegionId; pts: P[] }
const ways: Way[] = [], hubs = BOOKS.flatMap((b) => [...planOf(b.id)!.places].flatMap(([id, p]) => (p.hub ? [{ id, region: b.id, ...p.hub.square, r: p.hub.r }] : [])));
/** So many metres from here on along the road, one point every four. */
const run = (pts: readonly P[], from: number, dir: 1 | -1): P[] => { const out: P[] = [pts[from]!]; let left = 0, i = from; while (pts[i + dir] && out.length < LONG / 4) { const a = pts[i]!, b = pts[i + dir]!, l = Math.hypot(b.x - a.x, b.z - a.z); for (let s = 4 - left; s <= l; s += 4) out.push({ x: a.x + ((b.x - a.x) * s) / l, z: a.z + ((b.z - a.z) * s) / l }); left = (left + l) % 4; i += dir; } return out; };
for (const r of contRoads()) for (let i = 1; i < r.points.length; i++) {
  const a = r.points[i - 1]!, b = r.points[i]!, p = regionAt(a.x, a.z), q = regionAt(b.x, b.z);
  if (p && q && p !== q) { ways.push({ what: `${p} > ${q}`, into: q, pts: run(r.points, i, 1) }, { what: `${q} > ${p}`, into: p, pts: run(r.points, i - 1, -1) }); }
  for (const h of hubs) { const da = Math.hypot(a.x - h.x, a.z - h.z) < h.r + 4, db = Math.hypot(b.x - h.x, b.z - h.z) < h.r + 4; if (da !== db) ways.push({ what: `out of ${h.id}`, into: h.region, pts: run(r.points, da ? i : i - 1, da ? 1 : -1) }); }
}
let sum = 0, n = 0, unsigned = 0, borders = 0;
for (const w of ways) {
  if (only.length && !only.includes(w.into)) continue;
  let bare = 0, worst = 0, from = 0, start = 0; const kinds = new Map<string, number>(); let live = 0;
  w.pts.forEach((q, i) => { const l = near(q, NEAR); if (l.length === 0) { if (!bare) from = i * 4; bare += 4; if (bare > worst) { worst = bare; start = from; } } else bare = 0; if (i % 5 === 0) { live += alive(q, 60); for (const k of new Set(l.map((t) => t.what))) kinds.set(k, (kinds.get(k) ?? 0) + 1); } });
  const border = w.what.includes('>'), sign = near(w.pts[0]!, 40).some((t) => /signpost|rune_stone|old_stone|carved_post|milestone|gate|arch|spirit_poles|bone_totem/.test(t.what)); if (border) { borders++; if (!sign) unsigned++; } sum += worst; n++;
  console.log(`${w.what.padEnd(34)} ${w.pts[0]!.x.toFixed(0).padStart(6)} ${w.pts[0]!.z.toFixed(0).padStart(6)}  bare ${String(worst).padStart(3)} m from ${String(start).padStart(3)}  ${border ? (sign ? 'marked  ' : 'UNMARKED') : '        '} alive ${(live / Math.max(1, w.pts.length / 5)).toFixed(0).padStart(3)}  ${list ? [...kinds].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k]) => k).join(', ') : ''}`);
}
console.log(`${n} ways, ${(sum / n).toFixed(0)} m bare on average; ${unsigned} of ${borders} borders without a mark`); process.exit(0);
