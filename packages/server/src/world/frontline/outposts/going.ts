import { chainOut, footway, linkNo, outpostNet, placeOnWay, type OutpostId, type SiteId } from '@frontier/shared/frontline';
import { createNpc } from '../../../sim/entities.ts';
import { stir } from '../../../sim/regions.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { ON_NEWS, nearestTo, type FrontWar } from '../war/state.ts';
import { frontIn, fights, isUp, outpostSpawn, warOf } from './state.ts';
import { leavesPlace } from './yards.ts';

/**
 * Those the Vhar have made to fight for them, when the camp they are held in is cut off and at its end: they let fall what they have in their hands and walk off towards our side, and once nobody
 * sees them any more they are gone. Nothing is counted and nobody joins anybody (the owner, 31 December). The Vhar themselves do not give up.
 */
interface Goer { readonly id: number; readonly way: readonly (readonly [number, number])[]; at: number; readonly long: number }
const MPS = 1.25, GONE_M = 75, /** Never seen for longer than this. */ LONG_M = 260, going = new WeakMap<Zone, Goer[]>(), spot = { x: 0, z: 0, yaw: 0 };
const isHeldSlave = (d: string): boolean => /^front:(elf|dwarf)_/.test(d);
ON_NEWS.push((f, news) => { for (const n of news) if (n.t === 'outpostGoes') goes(f, n.id); });
function goes(f: FrontWar, id: OutpostId): void {
  const { zone } = f, o = frontIn(zone), c = o?.camps.get(id); if (!o || !c || !c.men.some(Boolean)) return; const net = outpostNet(f.plan);
  for (const s of zone.slots) {
    const q = s.entityId === null ? null : outpostSpawn(s.spawn); if (q?.outpost !== id) continue; const e = zone.enemies.get(s.entityId!); if (!isUp(e) || !isHeldSlave(e.def.id) || fights(e)) continue;
    const chain = chainOut(f.plan, warOf(f), id), way: (readonly [number, number])[] = [[e.move.x, e.move.z]]; for (let k = 1; k < chain.length; k++) { const a = chain[k - 1]! as SiteId, b = chain[k]! as SiteId, l = Math.max(linkNo(net, `${a}|${b}`), linkNo(net, `${b}|${a}`)); if (l < 0) break; const p = footway(f.plan, l).points; way.push(...(net.sites[net.links[l]!.a]!.id === a ? p : [...p].reverse())); }
    if (way.length < 3) return; const elf = e.def.id.includes(':elf_'), n = createNpc(zone.nextId(), 'villager', elf ? 'Elf' : 'Dwarf', null, e.move.x, e.move.z, e.move.yaw, zone.collision, { body: elf ? 'front:elf_gleaner' : 'front:dwarf_hauler' }); n.awakeUntil = Infinity;
    leavesPlace(f, id, q.man); c.life = ''; stir(zone, c.d.x, c.d.z, 45); removeEntity(zone, e.id); addEntity(zone, n); let long = 0; way.forEach((p, i) => { if (i) long += Math.hypot(p[0] - way[i - 1]![0], p[1] - way[i - 1]![1]); });
    const list = going.get(zone) ?? []; list.push({ id: n.id, way, at: 0, long: Math.min(long, LONG_M) }); going.set(zone, list); return;
  }
}
/** Every tick. */
let last = 0;
export function rollGoing(f: FrontWar): void {
  const { zone } = f, list = going.get(zone); if (!list?.length) { last = zone.now; return; } const dt = Math.min(500, zone.now - last) / 1000; last = zone.now;
  going.set(zone, list.filter((g) => {
    const e = zone.npcs.get(g.id); if (!e) return false; g.at += MPS * dt; const p = placeOnWay(g.way, g.at, spot); e.move.x = p.x; e.move.z = p.z; e.move.y = zone.collision.height(p.x, p.z); e.move.yaw = p.yaw; e.spd = MPS; zone.grid.update(e);
    if (g.at < g.long && nearestTo(zone, p.x, p.z) < GONE_M) return true; if (g.at < g.long * 0.4 && nearestTo(zone, p.x, p.z) < 200) return true; removeEntity(zone, g.id); return false;
  }));
}
