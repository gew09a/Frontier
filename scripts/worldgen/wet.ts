// npx tsx scripts/worldgen/wet.ts [least]: stretches of road under water, metre by metre, where there is no bridge
import { readLand } from '../../packages/server/src/world/land.ts';
const land = readLand(), least = Number(process.argv[2] ?? 0.35), bridges = land.sites.filter((s) => s.kind === 'bridge'), out: { r: string; x: number; z: number; d: number; n: number; k: number }[] = [];
for (const [k, r] of land.roads.entries()) for (let i = 0; i + 1 < r.points.length; i++) {
  const a = r.points[i]!, b = r.points[i + 1]!, m = Math.hypot(b.x - a.x, b.z - a.z);
  for (let t = 0; t < m; t += 2) { const x = a.x + (b.x - a.x) * t / (m || 1), z = a.z + (b.z - a.z) * t / (m || 1), w = land.water(x, z); if (!w || w.depth <= least) continue; if (bridges.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 4)) continue;
    const o = out.find((q) => q.k === k && Math.hypot(q.x - x, q.z - z) < 60); if (o) { o.n++; if (w.depth > o.d) Object.assign(o, { d: w.depth, x, z }); } else out.push({ r: land.region(x, z) ?? '-', x, z, d: w.depth, n: 1, k }); }
}
for (const o of out.sort((p, q) => q.d - p.d)) console.log(`${o.r} road ${o.k}: ${o.d.toFixed(2)} m deep at ${o.x.toFixed(0)}, ${o.z.toFixed(0)}, ${o.n * 2} m of it`);
console.log(out.length, 'places');
