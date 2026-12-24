import { LANDMARKS, hides, overLand, roadStops, valeScatter } from '../../packages/shared/src/index.ts';

/** From how much of the roads is something in sight that is worth walking towards: npx tsx scripts/vale/views.ts [step] */
const step = Number(process.argv[2] ?? 40), trees = valeScatter(), stops = roadStops(step), count: Record<string, number> = {}; let seen = 0, both = 0; const blind: string[] = [];
for (const s of stops) {
  let any = false, ways = 0;
  for (const way of [1, -1]) { const m = LANDMARKS.filter((q) => { const v = overLand(s.x, s.z, q); return v && (((q.x - s.x) * s.ux + (q.z - s.z) * s.uz) * way) / v.far > 0.3 && !trees.some((t) => hides(v, t, 0)); }); if (m.length) { any = true; ways++; for (const q of m) count[q.id] = (count[q.id] ?? 0) + 1; } }
  if (any) seen++; else blind.push(`${s.x.toFixed(0)},${s.z.toFixed(0)}`); if (ways === 2) both++;
}
console.log(`${trees.length} trees and rocks; ${stops.length} stops: a landmark in sight from ${Math.round((seen / stops.length) * 100)}%, in both directions ${Math.round((both / stops.length) * 100)}%`);
console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')); console.log('nothing from', blind.join(' '));
