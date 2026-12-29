import { bakeCave, caveFloor, caveRoof, contHeight, contSlope, regionAt, trueX } from '@frontier/shared';
import { FOR_SO_MANY, delveLong, theDelves } from '@frontier/shared/frontline';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/** How the caves lie in the land as it is: the bank over each mouth, the rock over its thinnest place, how long it is. WORLD=frontline npx tsx scripts/frontline/cave-check.ts */
installRealLand();
const t0 = performance.now(), all = theDelves(), t1 = performance.now(); let bad = 0;
for (const d of all) {
  const { plan: p, def } = d, m = p.mouths[0]!, s = bakeCave(p.shape), high = Math.min(...Object.values(p.rooms).flat().map((r) => caveRoof(s, r.x, r.z) - caveFloor(s, r.x, r.z))), off = Math.hypot(m.x - def.wild.x, m.z - def.wild.z);
  const ok = p.bank >= 2.6 && p.cover >= 0.4 && high > 2; if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'BAD'} ${def.id.padEnd(14)} ${d.kind.name.padEnd(20)} ${FOR_SO_MANY[d.people].padEnd(9)} power ${d.power} ${String(regionAt(def.wild.x, def.wild.z)).padEnd(12)} mouth ${m.x},${m.z} (${off.toFixed(0)} m from its spot) bank ${p.bank.toFixed(1)} m, rock over it ${p.cover.toFixed(1)} m, ${Math.round(delveLong(p))} m long, slope before it ${contSlope(m.x - Math.sin(m.yaw) * 4, m.z - Math.cos(m.yaw) * 4, 2).toFixed(2)}, lowest room ${high.toFixed(1)} m${p.pool ? ', water' : ''}`);
}
console.log(`${all.length} caves, ${bad} bad, ${(t1 - t0).toFixed(0)} ms`); void trueX; void contHeight;
process.exit(0);
