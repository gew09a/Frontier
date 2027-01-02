import { pathToFileURL } from 'node:url';
import { CONTINENT, type ClassId } from '@frontier/shared';
import { CRAFT_NODES, givesAt, nodesNear, type CraftNode } from '@frontier/shared/crafts';
import { levelOf, setDeep, whose } from '@frontier/shared/frontline';
import { requestState } from '../../packages/server/src/sim/ai/types.ts';
import { die } from '../../packages/server/src/sim/combat/death.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { removeEntity } from '../../packages/server/src/sim/zone.ts';
import { interact } from '../../packages/server/src/world/interact.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { atPlace, behind, beyond } from '../../packages/server/src/world/frontline/deep/front.ts';
import { deepIn } from '../../packages/server/src/world/frontline/deep/state.ts';
import { manOf } from '../../packages/server/src/world/frontline/line/traffic.ts';
import { selfOf, warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { createArena } from './arena.ts';
import { dress } from './frontPower.ts';

/**
 * Somebody goes behind their line with something in his bag already, gathers there with his own hands, and is killed by theirs: what he had, what he gathered, what is
 * gone, and where he wakes up.
 *   WORLD=frontline npx tsx tests/bots/frontTrip.ts [trips 6]
 */
export interface Trip { had: Record<string, number>; got: Record<string, number>; lost: Record<string, number>; told: string | null; began: number; wokeOurs: boolean; wokeBehind: boolean; gear: boolean; veins: number }
const sum = (l: Record<string, number>): number => Object.values(l).reduce((a, b) => a + b, 0);
export function tripOut(n: number, o: { c?: ClassId; veins?: number; home?: boolean; deep?: boolean } = {}): Trip {
  const a = createArena(CONTINENT, n, { start: 'continent' }), { zone } = a; setDeep(o.deep !== false); const f = warIn(zone)!, s = a.join(o.c ?? 'warrior'), { p } = s; dress(s, { power: 110, rank: 6 }, n);
  const far = (v: CraftNode): boolean => beyond(f, v.x, v.z) && behind(f, v.x, v.z) && !atPlace(f, v.x, v.z), all = [...CRAFT_NODES].filter((v) => v.zone === 'continent' && far(v)).sort((u, v) => ((u.x * 7 + u.z * 3 + n * 911) % 1000) - ((v.x * 7 + v.z * 3 + n * 911) % 1000)), first = all[0]!, near = [...all, ...nodesNear('continent', first.x, first.z, 260).filter((q) => q.tree && far(q))].sort((u, v) => Math.hypot(u.x - first.x, u.z - first.z) - Math.hypot(v.x - first.x, v.z - first.z));
  // Ten of each of these lay in his bag before he crossed over.
  const kinds = [...new Set(near.slice(0, 40).map((v) => v.material.id))]; p.inv = { ...p.inv, goods: { ...p.inv.goods, ...Object.fromEntries(kinds.map((k) => [k, 10])), game_meat: 5 } }; const had = { ...p.inv.goods }, gear = JSON.stringify([p.inv.gear, p.inv.bag.length]);
  const calm = (): void => { p.hp = p.stats.maxHp; for (const e of [...zone.enemies.values()]) if (Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 90) removeEntity(zone, e.id); }, out: Trip = { had, got: {}, lost: {}, told: null, began: 0, wokeOurs: false, wokeBehind: false, gear: false, veins: 0 };
  for (const v of near) {
    if (out.veins >= (o.veins ?? 7)) break; const before = { ...p.inv.goods }; teleportPlayer(zone, p, v.x + (v.tree ? v.tree.r + 0.8 : 1.2), v.z, -Math.PI / 2); s.halt(); a.run(2500, calm);
    const e = [...zone.npcs.values()].find((q) => q.craft?.node?.id === v.id); if (!e) continue; interact(zone, p, e.id, a.now); a.run(5000, calm); const more = (p.inv.goods[v.material.id] ?? 0) - (before[v.material.id] ?? 0); if (more <= 0) continue; if (more !== givesAt(v.material) * (v.tree?.gives ?? 1)) throw new Error('not what the vein gives'); out.veins++; out.got[v.material.id] = (out.got[v.material.id] ?? 0) + more;
  }
  out.began = s.messages.filter((m) => m.t === 'trip').length;
  if (o.home) { const h = f.plan.portal; teleportPlayer(zone, p, h.x + 6, h.z + 6, 0); a.run(3000); }
  const of = f.plan.nodes.find((q) => f.war.nodes[q.id].phase === 'enemy')!.id, at = { x: p.move.x, z: p.move.z }; for (let i = 0; i < 4; i++) { const e = manOf(f, of, 'front:axe', 1, at.x + 2 * Math.sin(i * 1.6), at.z + 2 * Math.cos(i * 1.6), 0, { party: 'test/hunters', camp: 99 }); e.level = levelOf(f.plan, of, 2, 'scout'); requestState(e, 'idle'); }
  p.hp = Math.min(p.hp, 60); const bag = { ...p.inv.goods }; /* In a camp of ours nobody gets at him. */ if (o.home) die(zone, p, null); a.run(60_000, () => p.state === 'dead'); if (p.state !== 'dead') throw new Error('nobody has killed him'); a.run(200);
  for (const [id, k] of Object.entries(bag)) if ((p.inv.goods[id] ?? 0) !== k) out.lost[id] = k - (p.inv.goods[id] ?? 0); const word = s.messages.find((m) => m.t === 'lost'); out.told = word?.t === 'lost' ? word.text : null; out.gear = JSON.stringify([p.inv.gear, p.inv.bag.length]) === gear;
  s.do({ t: 'respawn' }); a.run(1000); out.wokeOurs = whose(f.plan, f.war, p.move.x, p.move.z) === 'ours' || Math.hypot(p.move.x - f.plan.portal.x, p.move.z - f.plan.portal.z) < 200; out.wokeBehind = beyond(f, p.move.x, p.move.z); if (!o.home && o.deep !== false && deepIn(zone).trips.has(selfOf(p))) throw new Error('still on his trip'); return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  installRealLand(); const n = Number(process.argv[2] ?? 6);
  for (let i = 1; i <= n; i++) { const t = tripOut(i, { veins: 3 + i }); console.log(`trip ${i}: ${t.veins} veins, ${sum(t.got)} gathered ${JSON.stringify(t.got)}, lost ${sum(t.lost)} ${JSON.stringify(t.lost)}; gear as it was ${t.gear}; told when it began ${t.began}, at the end: ${t.told}; woke with ours ${t.wokeOurs}, behind the line ${t.wokeBehind}`); }
  const h = tripOut(1, { veins: 4, home: true }); console.log(`brought home first: ${sum(h.got)} gathered, lost ${sum(h.lost)}, told ${h.told}`); process.exit(0);
}
