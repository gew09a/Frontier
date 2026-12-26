import { foundingSites, layoutOf } from '@frontier/shared/settlements';
import { placeAt, unreachable } from '../../packages/server/test/doors.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { surveyRealm } from '../../packages/server/src/world/realm/settle.ts';

/** Last look of scripts/settle.ts: in a town on a founding site, at every size it can have, one gets to every door. `npx tsx scripts/settle/towns.ts [country ...]` */
installRealLand(); surveyRealm();
const named = process.argv.slice(2);
for (const s of foundingSites()) {
  if (named.length && !named.includes(s.region)) continue;
  const bad: string[] = [];
  for (const stage of [3, 4, 5, 6, 7] as const) { const l = layoutOf(placeAt(s, stage)), lost = unreachable(l); if (lost.length) bad.push(`at size ${stage} ${lost.length} of ${l.doors.length} doors (${lost.slice(0, 3).join(', ')})`); }
  if (bad.length) console.log(`LEFT ${s.id} (${s.x}, ${s.z}): out of reach ${bad.join('; ')}`); else console.log(`${s.id}: every door can be reached`);
}
