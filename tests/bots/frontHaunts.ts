import { CLASS_IDS, ENEMIES, type EnemyId } from '@frontier/shared';
import { HAUNTS, foeOf } from '@frontier/shared/frontline';
import { fight, type Foe } from './frontPower.ts';

/**
 * What it costs one person to meet those who are at work on the grounds nobody fights a war over (shared/src/frontline/haunts): each of them alone, and every pair.
 *   WORLD=frontline npx tsx tests/bots/frontHaunts.ts [power of the player=100] [runs=6]
 */
const mine = Number(process.argv[2] ?? 100), runs = Number(process.argv[3] ?? 6);
for (const h of HAUNTS) for (const f of h.foes) {
  const power = h.power + (f.more ?? 0), foes: Foe[] = Array.from({ length: f.pair ? f.at.length : 1 }, () => ({ id: foeOf(f.enemy) as EnemyId, power }));
  console.log(`${h.name.padEnd(16)} ${ENEMIES[foeOf(f.enemy) as EnemyId].name.padEnd(14)} ${f.pair ? 'pair ' : 'alone'} at ${power}: ${CLASS_IDS.map((c) => { const r = fight(c, { power: mine, rank: 1 }, () => foes, runs); return `${c.slice(0, 3)} ${Math.round(r.wins * 100)}% ${r.seconds.toFixed(0)} s ${Math.round(r.left * 100)}% left`; }).join(' | ')}`);
}
process.exit(0);
