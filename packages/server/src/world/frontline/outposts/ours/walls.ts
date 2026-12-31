import { builtOf, outpostNet, planOfWall, siteNo, tellWorks, wallStands, wallWorks, wireOurs, type OutpostId, type OutpostServerMsg, type WallId, type WallLevel, type WallWorks } from '@frontier/shared/frontline';
import { buildOn } from '../../../../sim/building.ts';
import type { Zone } from '../../../../sim/zone.ts';
import { nearestTo, type FrontWar } from '../../war/state.ts';
import { warOf } from '../state.ts';

/** Our own line where somebody is near enough to see it (shared outposts/ours): laid out stretch by stretch, one in a look at most, and told to everybody whenever something of it is another. */
const BUILD_M = 230, GONE_M = 420, LOOK_MS = 200;
export interface Held { readonly id: WallId; readonly w: WallWorks; /** As it stands there. */ level: WallLevel }
export interface OursNow { /** As the rules have it, and as it was last told. */ level: ReadonlyMap<WallId, WallLevel>; text: string; readonly laid: Map<WallId, Held>; /** Another number whenever other stretches are laid out, or one has other works. */ version: number; at: number }
const nows = new WeakMap<Zone, OursNow>();
export function oursIn(zone: Zone): OursNow { let n = nows.get(zone); if (!n) nows.set(zone, n = { level: new Map(), text: '', laid: new Map(), version: 1, at: 0 }); return n; }

/** Once a second, after the rules. */
export function tellLine(f: FrontWar): void { const n = oursIn(f.zone), line = wireOurs(warOf(f)), text = JSON.stringify(line); if (text === n.text) return; n.text = text; n.level = new Map(line); tellWorks(line); f.tell({ t: 'outposts', full: false, list: [], line } satisfies OutpostServerMsg); }
export function buildWalls(f: FrontWar): void {
  const { zone } = f, n = oursIn(zone); if (!zone.land || zone.now < n.at) return; n.at = zone.now + LOOK_MS; const net = outpostNet(f.plan), up = (h: Held): void => { buildOn(zone, `wall:${h.id}`, builtOf(wallStands(h.w, h.level), h.w.clears)); n.version++; }; let laid = false;
  for (const [id, h] of n.laid) { const level = n.level.get(id); if (level === undefined || nearestTo(zone, h.w.mid.x, h.w.mid.z) - h.w.mid.r > GONE_M) { n.laid.delete(id); n.version++; buildOn(zone, `wall:${id}`, null); } else if (level !== h.level) { h.level = level; up(h); } }
  for (const [id, level] of n.level) {
    if (laid || n.laid.has(id)) continue; const p = planOfWall(net, id); if (!p || nearestTo(zone, (p.from.x + p.to.x) / 2, (p.from.z + p.to.z) / 2) - Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z) / 2 > BUILD_M) continue;
    const w = wallWorks(net, (s) => siteNo(net, s), id); if (!w) continue; laid = true; const h: Held = { id, w, level }; n.laid.set(id, h); up(h);
  }
}
/** The stretches that hang on an outpost and stand, or are being put up. */
export const wallsAt = (f: FrontWar, id: OutpostId): Held[] => [...oursIn(f.zone).laid.values()].filter((h) => h.level >= 0 && h.w.plan.on.some((q) => q.id === id));
/** Where somebody comes up against it who runs at an outpost of ours from there: right before the works. */
export function cameAt(f: FrontWar, id: OutpostId, from: { x: number; z: number }): { x: number; z: number; yaw: number } | null {
  let best: { x: number; z: number; yaw: number } | null = null, m = Infinity;
  for (const h of wallsAt(f, id)) for (let i = 4; i < h.w.paces.length - 4; i += 4) { const p = h.w.paces[i]!, d = Math.hypot(p.x - from.x, p.z - from.z) + (p.road < 3 ? -14 : 0); if (p.shut || d >= m || (p.x - from.x) * p.nx + (p.z - from.z) * p.nz > 0) continue; m = d; best = { x: p.x + p.nx * 2.7, z: p.z + p.nz * 2.7, yaw: Math.atan2(p.nx, p.nz) }; }
  return best;
}
