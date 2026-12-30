import { CLASS_IDS, type EnemyId } from '@frontier/shared';
import { JOBS, lotFor } from '@frontier/shared/frontline';
import { fight, type Foe } from './frontPower.ts';

/**
 * What it costs one person to stand by something, or to walk somebody home (shared/src/frontline/jobs): lot by lot, in gear of the power of the place. Whoever is walked home has one of them on his hands
 * himself, so there it is one fewer. Jobs for five are left out: `frontPicket.ts` says how a party fares against so many.
 *   WORLD=frontline npx tsx tests/bots/frontJobs.ts [so much more or less power than the place=0] [runs=8]
 */
const more = Number(process.argv[2] ?? 0), runs = Number(process.argv[3] ?? 8);
for (const j of JOBS) {
  if ((j.kind !== 'hold' && j.kind !== 'walk') || j.made > 2) continue;
  j.waves.forEach((lot, i) => {
    const all = lotFor(lot, j.made, 1), foes: Foe[] = all.slice(0, Math.max(1, all.length - (j.kind === 'walk' ? 1 : 0))).map((id) => ({ id: id as EnemyId, power: j.power }));
    console.log(`${j.id.padEnd(10)} ${j.kind} ${i + 1}/${j.waves.length} ${foes.length} of them at ${j.power}: ${CLASS_IDS.map((c) => { const r = fight(c, { power: j.power + more, rank: 1 }, () => foes, runs); return `${c.slice(0, 3)} ${Math.round(r.wins * 100)}% ${r.seconds.toFixed(0)} s, ${Math.round(r.left * 100)}% left`; }).join(' | ')}`);
  });
}
process.exit(0);
