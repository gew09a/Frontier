import { type ClassId } from '@frontier/shared';
import { WAR, nodeOf, type NodeId } from '@frontier/shared/frontline';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { act } from '../../packages/server/src/world/frontline/war/run.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { takeNode } from './front.ts';

/**
 * They want back what is ours: a party made for five or for ten marches up, in lots (WAR.press), and so many people stand at the banner.
 *   WORLD=frontline npx tsx tests/bots/frontHold.ts [node shore.1] [people 5] [strength 15] [men 10] [seeds 1]
 */
const [id = 'shore.1', people = '5', strength = '15', men = String(WAR.press.five), seeds = '1'] = process.argv.slice(2), KIND: readonly ClassId[] = ['warrior', 'mage', 'ranger'];
installRealLand();
for (let seed = 1; seed <= Number(seeds); seed++) {
  let begun = false, over = '';
  const classes = Array.from({ length: Number(people) }, (_, i) => KIND[i % 3]!), t = takeNode(id, { classes, strength: Number(strength), rank: Math.max(1, (Number(strength) - 12) * 3), horns: 0, near: true, tries: 9 }, seed, { trace: !!process.env.TRACE, every: 20_000, longestMin: 40, done: () => over !== '', onTick: (a, f) => {
    const n = f.war.nodes[id as NodeId]!, d = nodeOf(f.plan, id as NodeId);
    if (!begun) {
      begun = true; act(f, { t: 'phase', node: d.id, to: 'front' }); Object.assign(f.war.nodes[d.id]!, { garrison: 6, growth: 1 }); [...a.zone.players.values()].forEach((p, i) => { teleportPlayer(a.zone, p, d.banner.x + Math.sin(i * 1.3) * 3, d.banner.z + Math.cos(i * 1.3) * 3); });
      act(f, { t: 'attack', to: d.id, men: Number(men) }); const c = f.war.convoys.find((o) => o.hostile); if (c) c.at = c.length - 90; return;
    }
    if (n.phase === 'enemy') over = 'LOST'; else if (n.phase !== 'contested' && !f.war.convoys.some((c) => c.hostile && c.via.at(-1) === d.id)) over = 'HELD';
  } });
  console.log(`${id} against ${men} in lots, ${people} people, strength ${strength}, seed ${seed}: ${over || 'still going on'} after ${t.minutes.toFixed(1)} min, ${t.deaths} deaths, ${t.wipes} wipes, ${t.kills} fell`);
}
process.exit(0);
