import { CLASS_IDS, ENEMIES, type EnemyDef } from '@frontier/shared';
import { WILD_KINDS } from '@frontier/shared/frontline';
import { createArena, emptyField } from './arena.ts';
import { wear } from './frontGear.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';

/**
 * What it costs one person to meet a group of what lives in the country, everybody of it at once, in gear as strong as it is (and in crude gear beside
 * the portal). WORLD=frontline npx tsx tests/bots/frontWild.ts [strength=12,14,16] [ids or ways] [runs=6]
 */
const levels = (process.argv[2] ?? '12,15').split(',').map(Number), only = (process.argv[3] ?? '').split(',').filter(Boolean), runs = Number(process.argv[4] ?? 6);
const mean = (v: readonly number[]): number => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);
for (const k of WILD_KINDS) {
  if (only.length && !only.includes(k.id) && !only.includes(k.way)) continue;
  const def = ENEMIES[k.enemy as never] as EnemyDef, n = k.mild ? 1 : Math.round((k.n[0] + k.n[1]) / 2); let line = `${k.way.padEnd(7)}${def.name.padEnd(18)}x${n} `;
  for (const level of levels) for (const c of CLASS_IDS) {
    const secs: number[] = [], left: number[] = []; let won = 0;
    for (let seed = 1; seed <= runs; seed++) {
      const spawns = Array.from({ length: n }, (_, i) => ({ enemy: def.id, x: Math.sin(i * 2.4) * 2.4 * Math.sqrt(i), z: Math.cos(i * 2.4) * 2.4 * Math.sqrt(i), roam: 0, respawnMs: 1e9, level, camp: 1 }));
      const a = createArena(emptyField(spawns as never), seed), s = a.join(c, 0, c === 'warrior' ? 9 : 17); wear(s.p, { name: '', level, rank: Math.max(1, (level - 12) * 3) });
      const all = [...a.zone.enemies.values()]; let e = all[0]!; const from = a.now;
      a.run(150_000, () => { if (e.state === 'dead') e = all.filter((q) => q.state !== 'dead').sort((p, q) => Math.hypot(p.move.x - s.p.move.x, p.move.z - s.p.move.z) - Math.hypot(q.move.x - s.p.move.x, q.move.z - s.p.move.z))[0] ?? e; playGreedy(a, s, e, 1, EVERYDAY); return s.p.state === 'dead' || all.every((q) => q.state === 'dead'); });
      if (all.every((q) => q.state === 'dead')) { won++; left.push(s.p.hp / s.p.stats.maxHp); } secs.push((a.now - from) / 1000);
    }
    line += ` ${c.slice(0, 3)}${level}: ${won === runs ? 'wins ' : won === 0 ? 'DIES ' : `${won}/${runs}  `}${mean(secs).toFixed(0).padStart(3)}s ${won ? String(Math.round(mean(left) * 100)).padStart(3) : '  0'}%`;
  }
  console.log(line);
}
process.exit(0);
