import { BOOKS, CELL_M, MANNERS, arrivalsIn, bareAlong, planOf, realmCell, settleRealm, wondersOf, HOLDS, holdLayout, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/**
 * What somebody meets on foot in the first two hundred metres of a country, and of the open country before its towns.
 * `npx tsx scripts/sense/arrivals.ts [--list] [country …]`
 *   bare: the longest stretch of road with nothing beside it (nothing that stands, nobody who lives there) within 22 m.
 */
installRealLand();
const args = process.argv.slice(2), list = args.includes('--list'), only = args.filter((a) => !a.startsWith('--')) as RegionId[], NEAR = 22, G = 32; if (!only.length) settleRealm();
const holds = HOLDS.flatMap((h) => holdLayout(h, 'host', 3).structures), all: string[] = [];
for (const b of BOOKS) {
  if (only.length && !only.includes(b.id)) continue;
  const plan = planOf(b.id)!, things: { x: number; z: number }[] = [], cells = new Map<string, { x: number; z: number; what: string }[]>(), put = (x: number, z: number, what: string): void => { things.push({ x, z }); const k = `${Math.floor(x / G)},${Math.floor(z / G)}`, l = cells.get(k); if (l) l.push({ x, z, what }); else cells.set(k, [{ x, z, what }]); };
  for (const s of plan.structures) put(s.x, s.z, s.kind); for (const [id, q] of plan.people) put(q.x, q.z, `person ${id.split(':')[1]}`); for (const s of holds) put(s.x, s.z, 'hold'); for (const w of wondersOf(plan)) for (const s of w.pieces) put(s.x, s.z, s.kind); for (const t of plan.planted) put(t.x, t.z, t.kind);
  const near = (x: number, z: number, r: number): string[] => { const out: string[] = []; for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let k = Math.floor((z - r) / G); k <= Math.floor((z + r) / G); k++) for (const t of cells.get(`${i},${k}`) ?? []) if (Math.hypot(t.x - x, t.z - z) < r) out.push(t.what); return out; };
  const alive = (x: number, z: number, r: number): number => { let n = 0; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const s of realmCell(Math.floor(x / CELL_M) + i, Math.floor(z / CELL_M) + k).spawns) if (Math.hypot(s.x - x, s.z - z) < r) n++; return n; };
  const ways = arrivalsIn(b.id, [...plan.places.values()].flatMap((p) => (p.hub ? [{ x: p.hub.square.x, z: p.hub.square.z, r: p.hub.r }] : []))); let sum = 0, borders = 0, marked = 0, long = 0;
  for (const w of ways) {
    const { most: worst, from: start } = bareAlong(w, things, NEAR); let live = 0; const kinds = new Map<string, number>();
    w.pts.forEach((q, i) => { if (i % 5 === 0) { live += alive(q.x, q.z, 60); for (const k of new Set(near(q.x, q.z, NEAR))) kinds.set(k, (kinds.get(k) ?? 0) + 1); } });
    const p = w.pts[0]!, sign = w.from !== null && w.pts.slice(0, 11).some((q) => near(q.x, q.z, 12).includes(MANNERS[b.id].mark)); if (w.from) { borders++; if (sign) marked++; } sum += worst; if (worst > 60) long++;
    if (list) console.log(`${(w.from ? `${w.from} > ${b.id}` : `${b.id}: out of town`).padEnd(30)} ${p.x.toFixed(0).padStart(6)} ${p.z.toFixed(0).padStart(6)} ${String(w.pts.length * 4).padStart(4)} m  bare ${String(worst).padStart(3)} m from ${String(start).padStart(3)}  ${w.from ? (sign ? 'marked  ' : 'UNMARKED') : '        '} alive ${(live / Math.max(1, w.pts.length / 5)).toFixed(0).padStart(3)}  ${[...kinds].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k]) => k).join(', ')}`);
  }
  all.push(`${b.id.padEnd(12)} ${String(ways.length).padStart(3)} ways, ${(sum / Math.max(1, ways.length)).toFixed(0).padStart(3)} m bare on average, ${long} with more than 60 m; ${marked} of ${borders} borders marked`);
}
console.log(all.join('\n')); process.exit(0);
