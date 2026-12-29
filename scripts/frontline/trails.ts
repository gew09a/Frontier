import { installRealLand } from '../../packages/server/src/world/land.ts';
import { regionAt } from '@frontier/shared';
import { GREAT_ONES } from '@frontier/shared/frontline';
import { layTrail } from '../../packages/shared/src/frontline/wild/trails.ts';

/** Whether every great one has a way round through its countries, how long, and what it cost to find. Six have to have one.
 *   WORLD=frontline npx tsx scripts/frontline/trails.ts */
installRealLand();
for (const g of GREAT_ONES) { const t = performance.now(); let n = 0, worst = 0; const it = layTrail(g); for (;;) { const a = performance.now(), r = it.next(); worst = Math.max(worst, performance.now() - a); n++; if (r.done) { const w = r.value; let len = 0; if (w) for (let i = 0; i < w.length; i++) { const q = w[(i + 1) % w.length]!; len += Math.hypot(q.x - w[i]!.x, q.z - w[i]!.z); } console.log(g.id, w ? `${w.length} points ${len.toFixed(0)} m through ${[...new Set(w.map((p) => regionAt(p.x, p.z)))].join(' ')}` : 'NO WAY', `${(performance.now() - t).toFixed(0)} ms, ${n} bites, worst ${worst.toFixed(1)} ms`); break; } } }
process.exit(0);
