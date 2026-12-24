import { settleRealm } from '@frontier/shared';
import { stretches, travel } from '../../packages/server/test/roadWalk.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/** Travellers on every road of the continent, and whoever goes for them. `npx tsx scripts/sense/walk.ts [one stretch in so many: 1] [beginning with: 0]` */
installRealLand(); settleRealm();
const every = Number(process.argv[2] ?? 1), from = Number(process.argv[3] ?? 0), t0 = Date.now(), t = travel(stretches(700).filter((_, i) => i % every === from));
for (const a of t.assaults) console.log(`${a.what} ${a.who} at ${a.x} ${a.z}, the traveller level ${a.level} at ${a.px} ${a.pz}`);
console.log(`${(t.metres / 1000).toFixed(1)} km: ${t.assaults.length} went for the traveller, ${(t.assaults.length / (t.metres / 1000)).toFixed(2)} a kilometre; ${(t.seen / Math.max(1, t.looks)).toFixed(1)} of them in sight within 60 m; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(0);
