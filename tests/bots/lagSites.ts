// Where on the continent does merely being there cost the server too much? Every site, thirty seconds each, in the simulation alone.
import { performance } from 'node:perf_hooks';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { TICK_MS, REGION_IDS, contSites, siteName } from '@frontier/shared';
const only = process.env.REGIONS?.split(','), rows: { what: string; mean: number; p95: number; max: number; n: number }[] = [];
installRealLand(); const { play } = await import('../../packages/server/test/realmPlay.ts');
const g = play('hollowdown', 'mage'); g.p.level = 20; const { zone, p } = g;
for (const s of contSites().filter((x) => !only || only.includes(x.region))) {
  for (const [dx, dz] of [[2, 3], [40, 10]] as const) {
    try { g.go(s.x + dx, s.z + dz); } catch (e) { console.log(s.id, String(e)); continue; }
    g.run(2000); const t: number[] = [];
    for (let i = 0; i < 600; i++) { p.hp = p.stats.maxHp; const a = performance.now(); g.run(TICK_MS); t.push(performance.now() - a); }
    t.sort((a, b) => a - b); rows.push({ what: `${s.region} ${s.kind} ${s.id} (${siteName(s)}) +${dx}`, mean: t.reduce((x, v) => x + v, 0) / t.length, p95: t[Math.floor(t.length * 0.95)]!, max: t.at(-1)!, n: [...zone.enemies.values()].filter((e) => Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 60).length });
  }
}
rows.sort((a, b) => b.mean - a.mean);
for (const r of rows.slice(0, 25)) console.log(`mean ${r.mean.toFixed(1).padStart(6)}  p95 ${r.p95.toFixed(1).padStart(6)}  max ${r.max.toFixed(0).padStart(5)} ms  ${String(r.n).padStart(3)} near   ${r.what}`);
console.log('of', rows.length, 'middle', rows[Math.floor(rows.length / 2)]!.mean.toFixed(2), 'ms'); void REGION_IDS;
process.exit(0);
