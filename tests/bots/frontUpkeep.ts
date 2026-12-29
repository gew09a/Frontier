import { TICK_MS, type ClassId, type ItemInstance } from '@frontier/shared';
import { materialOf, scrapsOf } from '@frontier/shared/crafts';
import { LASTS_MS } from '@frontier/shared/frontline';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { takeNode } from './front.ts';
import { suitCost } from './suits.ts';

/**
 * What a war costs in gear, and what it brings in: people take a place on the real land (front.ts), and everything the dead have on them for each of them is
 * counted, and how long each of them has fought. The one against the other says who can feed himself, and with how many places behind him.
 *   WORLD=frontline npx tsx tests/bots/frontUpkeep.ts [node 3] [six | three | warrior ...] [seeds 2]
 */
const [node = '3', who = 'six', seeds = '2'] = process.argv.slice(2), PARTIES: Readonly<Record<string, string>> = { three: 'warrior+mage+ranger', six: 'warrior+mage+ranger+warrior+mage+ranger' };
installRealLand();
const classes = (PARTIES[who] ?? who).split('+') as ClassId[];
let hours = 0, fought = 0, chased = 0, pieces = 0, finds = 0, scrap = 0, best = 0, kills = 0;
for (let seed = 1; seed <= Number(seeds); seed++) {
  const seen = new Set<number>();
  const t = takeNode(node, { classes }, seed, { onTick: (a) => {
    for (const p of a.zone.players.values()) if (p.state !== 'dead') { if (p.engaged) chased += TICK_MS / 3_600_000; if (p.self.combat) fought += TICK_MS / 3_600_000; }
    for (const e of a.zone.enemies.values()) if (e.state === 'dead' && !seen.has(e.id)) {
      seen.add(e.id); kills++;
      for (const l of e.loot?.values() ?? []) {
        for (const [id, n] of Object.entries(l.goods)) { const m = materialOf(id); if (!m) continue; if (m.needs >= 13) best += n; else pieces += n; }
        for (const i of l.items as ItemInstance[]) { finds++; scrap += Object.entries(scrapsOf(i)).reduce((n, [, k]) => n + k, 0); }
      }
    } else if (e.state !== 'dead') seen.delete(e.id);
  } });
  hours += (t.minutes / 60) * classes.length;
  console.log(`${node} seed ${seed}: ${t.ours ? 'ours' : 'NOT ours'} after ${t.minutes.toFixed(0)} min, ${t.kills} kills`);
}
const need = classes.reduce((n, c) => n + suitCost(c), 0) / classes.length / (LASTS_MS / 3_600_000), share = fought / hours;
console.log(`\nIn an hour, for each of ${classes.length}: ${(share * 60).toFixed(0)} minutes of it in a fight, ${((chased / hours) * 60).toFixed(0)} with somebody after him; ${(kills / hours).toFixed(0)} dead (each once)`);
console.log(`needs ${(need * share).toFixed(1)} pieces of stuff an hour (${need.toFixed(1)} an hour of fighting)`);
console.log(`the dead have on them ${(pieces / hours).toFixed(1)}, and ${(finds / hours).toFixed(2)} finished things (as scrap ${(scrap / hours).toFixed(1)}); of the best ${(best / hours).toFixed(2)}`);
