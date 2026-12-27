import { performance } from 'node:perf_hooks';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { addThreatTo } from '../../packages/server/src/sim/combat/threat.ts';
import { TICK_MS, bookOf, censusOf, mulberry32, isUnder } from '@frontier/shared';
installRealLand(); const { play } = await import('../../packages/server/test/realmPlay.ts');
const g = play('hollowdown', 'mage'); g.p.level = 14; const { zone, p } = g, rng = mulberry32(3);
const homes = censusOf(bookOf('hollowdown')!).filter((s) => isUnder(s.x)); console.log(homes.length, 'enemies live under the ground');
for (const h of [...homes].sort(() => rng() - 0.5).slice(0, 25)) {
  g.go(h.x + 1.5, h.z + 1); g.run(500); const t: number[] = [], near = [...zone.enemies.values()].filter((e) => isUnder(e.move.x) && e.state !== 'dead' && Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 40);
  for (const e of near) addThreatTo(zone, e, p, 50);
  for (let i = 0; i < 240; i++) { if (i === 120) g.go(h.x + (rng() - 0.5) * 60, h.z + (rng() - 0.5) * 60); p.hp = p.stats.maxHp; const a = performance.now(); g.run(TICK_MS); t.push(performance.now() - a); }
  t.sort((a, b) => a - b); console.log(`${h.x.toFixed(0)},${h.z.toFixed(0)}`.padEnd(14), `mean ${(t.reduce((s, v) => s + v, 0) / t.length).toFixed(1)}  p95 ${t[228]!.toFixed(1)}  max ${t.at(-1)!.toFixed(0)}  ${near.length} after him`);
}
process.exit(0);
