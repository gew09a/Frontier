import { CONTINENT, FRONTIER, holdDef, holdsOf, planOf } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { gossip, letGo } from '../../packages/server/src/world/war/hands.ts';
import { freeHold } from '../../packages/server/src/world/war/war.ts';

/** What the first hours are like after a hold has been freed, minute by minute, for somebody who stays about: `npx tsx scripts/war/hour.ts [hold] [hours 2]` */
const [id = 'lambing_beacon', hours = '2'] = process.argv.slice(2);
installRealLand();
const world = createWorld([FRONTIER, CONTINENT], 9, 0, { start: 'continent' }), zone = world.zones.get('continent')!, w = zone.war!, d = holdDef(id)!, p = spawnPlayer(zone, 'Rowan', 'warrior'), t0 = 60_000; p.god = true; p.level = 9;
let now = 0, folk = -1, last = ''; const at = (): string => `${((now - t0) / 60_000).toFixed(1).padStart(6)} min`;
const step = (n: number): void => { for (let i = 0; i < n; i++) { tickWorld(world, now += 50); p.lastInputAt = now; for (const m of p.outbox.splice(0)) if (m.t === 'notice' || (m.t === 'chat' && m.ch === 'crier')) console.log(`${at()}  ${m.t === 'chat' ? 'crier: ' : ''}${m.text}`); for (const m of world.living?.announcements ?? []) if (m.t === 'chat') console.log(`${at()}  crier: ${m.text}`); for (const e of zone.events) if (e.ev.e === 'say') { const n = zone.npcs.get(e.ev.id); if (n?.hold?.hold === id) console.log(`${at()}  ${n.name}: ${e.ev.text}`); } zone.events.length = 0; } };
teleportPlayer(zone, p, d.x + 8, d.z + 8); step(1200);
letGo(w, id, p); freeHold(w, id, p);
const hub = [...planOf(d.region)!.places.values()].filter((q) => q.hub).sort((a, b) => Math.hypot(a.outline.x - d.x, a.outline.z - d.z) - Math.hypot(b.outline.x - d.x, b.outline.z - d.z))[0]!;
for (let m = 0; m < Number(hours) * 60; m++) {
  if (m === 2) { teleportPlayer(zone, p, d.x + 48, d.z + 40); }
  step(1200);
  const n = [...zone.npcs.values()].filter((e) => e.hold?.hold === id && e.hold.job !== 'prisoner').length, g = gossip(zone, hub.outline.x, hub.outline.z, 0) ?? '';
  if (n !== folk) { folk = n; console.log(`${at()}  ${n} people at ${d.name}`); }
  if (g !== last) { last = g; console.log(`${at()}  in ${hub.row.name}: ${g}`); }
  if (w.holds.get(id)!.s.owner === 'host') break;
}
console.log(`${at()}  ${d.name} is ${w.holds.get(id)!.s.owner === 'host' ? 'the Host\'s' : 'free'}; ${holdsOf(d.region).filter((h) => w.holds.get(h.id)!.s.owner === 'free').length} of ${holdsOf(d.region).length} holds are free`);
