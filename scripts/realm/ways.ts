import { BOOKS, CONTINENT, PEOPLE, PLACES, planOf, regionOf } from '@frontier/shared';
import { createWorld } from '../../packages/server/src/sim/world.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { searchWay } from '../../packages/server/src/world/realm/path.ts';

/**
 * Every way that somebody is walked in a quest, looked for just as the server does it, on the ground as it is now with
 * its houses, holds and fences. When there is none, whoever is walked goes straight ahead and stays in front of a wall.
 *   npx tsx scripts/realm/ways.ts [region ...]
 */
installRealLand();
const only = process.argv.slice(2), world = createWorld([CONTINENT], 11, 0, { start: 'continent' }).zones.get('continent')!.collision;
let bad = 0;
for (const b of BOOKS) {
  if (only.length > 0 && !only.includes(b.id)) continue;
  for (const t of b.tales) for (const g of t.goals) {
    if (g.t !== 'escort') continue;
    const a = PEOPLE[g.who], to = PLACES[g.to], region = regionOf(g.to), hub = region ? planOf(region)?.places.get(g.to)?.hub : null, end = hub ? hub.square : to, line = Math.hypot(a.x - end.x, a.z - end.z);
    const path = searchWay(world, { x: a.x, z: a.z }, { x: end.x, z: end.z }).advance(60_000)!, none = path.length === 2 && line > 12;
    if (none) bad++;
    console.log(`${none ? 'NO WAY' : 'ok    '} ${t.id}: ${g.who} (${a.x.toFixed(0)}, ${a.z.toFixed(0)}) to ${g.to} (${end.x.toFixed(0)}, ${end.z.toFixed(0)}), ${line.toFixed(0)} m, ${path.length} corners`);
  }
}
console.log(bad === 0 ? 'Every way can be walked.' : `${bad} without a way.`);
