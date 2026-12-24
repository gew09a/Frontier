import { CELL_M, cellOf, contHeight, contSlope, dry, edgeAt, lookouts, planOf, realmCell, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
/** Where a visitor would stand to judge a place: on the road it is seen from, where one comes in, and in the middle: `npx tsx scripts/realm/tour.ts <region> <place> ...`, one `see=` line each. */
installRealLand();
const [region, ...names] = process.argv.slice(2), p = planOf(region as RegionId)!, stops = lookouts(region as RegionId, 12);
type P = { x: number; z: number };
const blocked = (a: P, b: P): number => { let n = 0; const d = Math.hypot(b.x - a.x, b.z - a.z); for (let s = 3; s < Math.min(d * 0.85, 60); s += 4) { const x = a.x + ((b.x - a.x) * s) / d, z = a.z + ((b.z - a.z) * s) / d; for (const t of realmCell(cellOf(x), cellOf(z)).scatter) if (Math.hypot(t.x - x, t.z - z) < t.r + 1.6) n++; if (contHeight(x, z) > contHeight(a.x, a.z) + 2.2) n++; } return n; };
const good = (q: P): boolean => dry(q.x, q.z) && contSlope(q.x, q.z) < 0.45 && !p.structures.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < 3.6);
const mass = (c: P, r: number): number => p.structures.filter((s) => Math.hypot(s.x - c.x, s.z - c.z) < r).length;
const say = (n: string, a: P, b: P): void => console.log(`see=${n}:${a.x.toFixed(0)}/${a.z.toFixed(0)}>${b.x.toFixed(0)}/${b.z.toFixed(0)}`);
const steps = (from: P, to: P, tries: P[]): P | null => { const l = tries.filter(good).map((q) => ({ q, v: blocked(q, to) + Math.hypot(q.x - from.x, q.z - from.z) / 30 })).sort((a, b) => a.v - b.v); return l[0]?.q ?? null; };
for (const name of names) {
  const o = p.places.get(`${region}:${name}`)!.outline, near = p.structures.filter((s) => Math.hypot(s.x - o.x, s.z - o.z) < o.r * 1.1);
  // What there is most of, near the middle.
  const heart = near.map((s) => ({ s, v: mass(s, 24) - Math.hypot(s.x - o.x, s.z - o.z) / 9 })).sort((a, b) => b.v - a.v)[0]?.s ?? o, ring = (c: P, d: number): P[] => Array.from({ length: 24 }, (_, i) => ({ x: c.x + Math.sin(i * 0.2618) * d, z: c.z + Math.cos(i * 0.2618) * d }));
  const road = stops.map((q) => ({ q, d: Math.hypot(q.x - o.x, q.z - o.z) - edgeAt(o, Math.atan2(q.x - o.x, q.z - o.z)) })).filter((r) => r.d < 170).sort((a, b) => Math.abs(a.d + 10) + blocked(a.q, o) * 8 - Math.abs(b.d + 10) - blocked(b.q, o) * 8)[0]?.q;
  if (road) { const aim = near.filter((s) => Math.hypot(s.x - road.x, s.z - road.z) > 18 && Math.hypot(s.x - road.x, s.z - road.z) < 130).map((s) => ({ s, v: mass(s, 18) - blocked(road, s) * 6 })).sort((a, b) => b.v - a.v)[0]?.s ?? o; say(`${name}_road`, road, aim); }
  const track = p.worn.filter((w) => { const d = Math.hypot(w.x - o.x, w.z - o.z), e = edgeAt(o, Math.atan2(w.x - o.x, w.z - o.z)); return d < e && d > e * 0.72; }).sort((a, b) => (road ? Math.hypot(a.x - road.x, a.z - road.z) - Math.hypot(b.x - road.x, b.z - road.z) : 0))[0];
  const a = track ? Math.atan2(track.x - o.x, track.z - o.z) : 0, gate = track ?? { x: o.x + Math.sin(a) * edgeAt(o, a) * 0.85, z: o.z + Math.cos(a) * edgeAt(o, a) * 0.85 }, inward = near.filter((s) => { const d = Math.hypot(s.x - gate.x, s.z - gate.z); return d > 16 && d < 90; }).map((s) => ({ s, v: mass(s, 20) - blocked(gate, s) * 5 })).sort((x, y) => y.v - x.v)[0]?.s ?? o;
  say(`${name}_in`, steps(gate, inward, [gate, ...ring(gate, 4), ...ring(gate, 8)]) ?? gate, inward);
  say(`${name}_mid`, steps(heart, heart, [...ring(heart, 26), ...ring(heart, 32), ...ring(heart, 38)]) ?? { x: heart.x + 30, z: heart.z }, heart);
}
void CELL_M;
