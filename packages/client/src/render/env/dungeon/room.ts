import { groundOf, type DungeonDef, type DungeonId } from '@frontier/shared';
import type { Closed } from '../../../contracts.ts';
import { closedHall } from '../closed.ts';
import { roofOver, roomUnder, type Roof } from './roofs.ts';
import { bandsOf } from './walls.ts';

/** Of an arch over a doorway: so much of it stands out before its wall, and so much of it is drawn behind. */
const SKY_M = 12, BEFORE = 0.12, BEHIND = 0.32, CELL = 4;

/** What the camera has to know about a dungeon: its floors, its vaults with their ribs, its walls with their half pillars, the arches over its doorways. */
export function hallRoom(def: DungeonDef, id: DungeonId, roofs: readonly Roof[]): Closed {
  const g = groundOf(id), near = new Map<number, ((x: number, z: number, high: number) => number)[]>();
  for (const l of g.lintels) {
    const long = Math.hypot(l.bx - l.ax, l.bz - l.az), ux = (l.bx - l.ax) / long, uz = (l.bz - l.az) / long, roof = roofOver(roofs, (l.ax + l.bx) / 2 - l.nx * 0.1, (l.az + l.bz) / 2 - l.nz * 0.1, l.to);
    const under = (x: number, z: number, high: number): number => {
      const out = (x - l.ax) * l.nx + (z - l.az) * l.nz, t = (x - l.ax) * ux + (z - l.az) * uz;
      if (out > BEFORE || out < -BEHIND || t < 0 || t > long) return high;
      return Math.min(high, l.from, roof ? roof.height(l.ax + ux * t - l.nx * 0.03, l.az + uz * t - l.nz * 0.03) : l.from);
    };
    for (let i = Math.floor((Math.min(l.ax, l.bx) - 1) / CELL); i <= Math.floor((Math.max(l.ax, l.bx) + 1) / CELL); i++) for (let j = Math.floor((Math.min(l.az, l.bz) - 1) / CELL); j <= Math.floor((Math.max(l.az, l.bz) + 1) / CELL); j++) { const k = i * 4096 + j, list = near.get(k); if (list) list.push(under); else near.set(k, [under]); }
  }
  return closedHall(g.inside, (x, z) => {
    const r = roofOver(roofs, x, z), arches = near.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL));
    // Where there is no roof the walls say nothing about how high one may look down from.
    const open = r ? null : g.roomAt(x, z);
    let high = r ? roomUnder(r, x, z) : open?.roof === 'open' ? Math.max(open.top, g.height(x, z) + SKY_M) : open?.top ?? 30;
    if (arches) for (const under of arches) high = under(x, z, high);
    return high;
  }, bandsOf(def, id, roofs));
}
