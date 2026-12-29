import type { ClassId } from '@frontier/shared';
import { FRONT_PLAN } from '@frontier/shared/frontline';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { NEWCOMER, line, nodeNamed, takeNode } from './front.ts';
import { CARELESS } from './rotations.ts';

/**
 * One careful player, or a party, takes a node on the real Far Shore, from the enemy to the first tents (front.ts). From the second ring on
 * everything nearer to the portal is ours already, and they wear what people have by then.
 *   WORLD=frontline npx tsx tests/bots/frontSolo.ts [node 1] [who warrior,mage,ranger: one after the other; warrior+mage+ranger: together; three; six] [seeds 1]
 *   TRACE=1 tells it step by step (EVERY=5000 ms), STRENGTH=16 RANK=10 dresses them, UNTIL=staging stops there, HORNS=0 without the war horn, QUIET=1 with the halls seen to beforehand, PARTS=4 ALERT=60 with that much of a war camp before a main place, CLEVER=1 by the side ways, NEW=1 as somebody plays on his first evening, NEW=2 without ever stepping aside
 */
const [node = '1', who = 'warrior', seeds = '1'] = process.argv.slice(2), num = (v: string | undefined): number | undefined => (v ? Number(v) : undefined);
/** So many of the three kinds, one after the other. */
function party(n: number): string { return Array.from({ length: n }, (_, i) => ['warrior', 'mage', 'ranger'][i % 3]!).join('+'); }
const PARTIES: Readonly<Record<string, string>> = { three: 'warrior+mage+ranger', six: 'warrior+mage+ranger+warrior+mage+ranger', five: 'warrior+mage+ranger+mage+warrior', eight: party(8), ten: party(10), twelve: party(12), fifteen: party(15), twenty: party(20) };
installRealLand();
for (const crew of who.split(',')) for (let seed = Number(process.env.SEED0 ?? 1), last = seed + Number(seeds); seed < last; seed++) {
  const c = { classes: (PARTIES[crew] ?? crew).split('+') as ClassId[], strength: num(process.env.STRENGTH), rank: num(process.env.RANK), horns: num(process.env.HORNS), near: !!process.env.NEAR, tries: num(process.env.TRIES), quiet: !!process.env.QUIET, parts: num(process.env.PARTS), alert: num(process.env.ALERT), clever: !!process.env.CLEVER, ...(process.env.NEW ? { skill: process.env.NEW === '2' ? CARELESS : NEWCOMER } : {}) };
  const t = takeNode(node, c, seed, { trace: !!process.env.TRACE, every: num(process.env.EVERY), longestMin: num(process.env.LONGEST), until: process.env.UNTIL });
  console.log(`${line(nodeNamed(FRONT_PLAN.nodes, node).name, c, seed, t)}\n   ${t.marks.join(' | ')}`);
}
