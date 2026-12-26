// Where does a fight cost the server too much? A player beside every camp, all near him after him, ten seconds each; the dearest first.
import { performance } from 'node:perf_hooks';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { addThreatTo } from '../../packages/server/src/sim/combat/threat.ts';
import { TICK_MS, bookOf, censusOf, mulberry32, valeSpawns } from '@frontier/shared';
const ZONE = (process.env.ZONE ?? 'briarvale') as 'briarvale', N = Number(process.env.N ?? 150), rng = mulberry32(Number(process.env.SEED ?? 5));
installRealLand(); const { play } = await import('../../packages/server/test/realmPlay.ts');
const g = play(ZONE, 'warrior'); g.p.level = 12;
const { zone, p } = g, rows: { x: number; z: number; mean: number; p95: number; max: number; n: number }[] = [];
const homes = (ZONE === 'briarvale' ? valeSpawns() : censusOf(bookOf(ZONE as 'hollowdown')!)) as readonly { x: number; z: number }[];
console.log(ZONE, homes.length, 'enemies at the start');
const spots = process.env.SPOTS ? process.env.SPOTS.split(';').map((s) => s.split(',').map(Number)) : Array.from({ length: N }, () => { const h = homes[Math.floor(rng() * homes.length)]!, a = rng() * Math.PI * 2, r = 5 + rng() * 14; return [h.x + Math.sin(a) * r, h.z + Math.cos(a) * r]; });
for (const [x, z] of spots) {
  g.go(x!, z!); p.hp = p.stats.maxHp; g.run(400);
  const near = [...zone.enemies.values()].filter((e) => Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 26 && e.state !== 'dead'); for (const e of near) addThreatTo(zone, e, p, 100);
  const t: number[] = [];
  for (let i = 0; i < 200; i++) { p.hp = p.stats.maxHp; const a = performance.now(); g.run(TICK_MS); t.push(performance.now() - a); }
  t.sort((a, b) => a - b); rows.push({ x: Math.round(x!), z: Math.round(z!), mean: t.reduce((s, v) => s + v, 0) / t.length, p95: t[Math.floor(t.length * 0.95)]!, max: t.at(-1)!, n: near.length });
}
rows.sort((a, b) => b.mean - a.mean);
console.log('dearest of', rows.length); for (const r of rows.slice(0, 15)) console.log(`${r.x},${r.z}`.padEnd(14), `mean ${r.mean.toFixed(1)}  p95 ${r.p95.toFixed(1)}  max ${r.max.toFixed(1)} ms   ${r.n} after him`);
console.log('middle', rows[Math.floor(rows.length / 2)]!.mean.toFixed(2), 'ms');
process.exit(0);
