import { CONTINENT, FRONTIER, fedBy, holdDef, type HoldStrength } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { sendParty } from '../../packages/server/src/world/war/columns.ts';
import { freeHold } from '../../packages/server/src/world/war/war.ts';

/** Who wins at the gate when somebody only watches: every kind of hold, free at strength 1 to 3, against parties of 1 to 3. `npx tsx scripts/war/storm.ts [hold,...]` */
const holds = (process.argv[2] ?? 'widows_candle,wool_gate,sodden_row,stinking_vats,palisade_nine').split(',');
installRealLand();
for (const id of holds) {
  const d = holdDef(id)!, line: string[] = [];
  for (const free of [1, 2, 3] as const) for (const party of [1, 2, 3] as const) {
    const world = createWorld([FRONTIER, CONTINENT], free * 10 + party, 0, { start: 'continent' }), zone = world.zones.get('continent')!, w = zone.war!, p = spawnPlayer(zone, 'x', 'warrior'), h = w.holds.get(id)!;
    let now = 0; const step = (n: number): void => { for (let i = 0; i < n; i++) tickWorld(world, now += 50); };
    // Far enough away that nobody minds them, near enough that it is real.
    p.god = true; teleportPlayer(zone, p, d.x + (d.r + 50) * 0.75, d.z + (d.r + 50) * 0.66);
    freeHold(w, id, null); h.s = { ...h.s, strength: free as HoldStrength }; step(60);
    const c = sendParty(w, fedBy(id)!.id, id, party)!, n = c.men.length; c.s = Math.max(0, c.way.length - 90);
    let t = 0; for (; t < 300 && h.s.owner === 'free' && h.tries === 0; t += 5) { step(100); if (zone.players.get(p.id)!.self.combat) teleportPlayer(zone, p, p.move.x + 4, p.move.z + 4); }
    line.push(`${free}v${party}(${n}) ${h.s.owner === 'host' ? 'LOST' : h.tries ? 'held' : '?'} ${t}s`);
  }
  console.log(`${d.name} (${d.kind}): ${line.join('  ')}`);
}
