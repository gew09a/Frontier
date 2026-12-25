import { atan2, cos, hypot } from '../../exact.ts';
import type { Pt } from './ground.ts';
import { within, type Square } from './square.ts';
import type { Net } from './streets.ts';

/** Where things stand on the green. Fixed for good, so that everybody finds the board and the stone where they were. */
export interface Spot extends Pt { yaw: number }
export interface Greens {
  /** The first fire; later whatever the place is proud of. */
  hearth: Spot;
  waystone: Spot; board: Spot; well: Spot; statue: Spot;
  /** Market stalls, and before that tents. */
  stalls: Spot[];
  /** Where people come back to life, and where the crier stands. */
  wake: Spot; crier: Spot; chest: Spot;
}

export function greensOf(net: Net, sq: Square): Greens {
  const taken: { x: number; z: number; r: number }[] = [], free: Pt[] = [];
  for (let dx = -21; dx <= 21; dx += 1.25) for (let dz = -21; dz <= 21; dz += 1.25) if (within(sq.rim, sq.x + dx, sq.z + dz)) free.push({ x: sq.x + dx, z: sq.z + dz });
  const rimAt = (p: Pt): number => { let d = Infinity; for (const q of sq.rim) d = Math.min(d, hypot(p.x - q.x, p.z - q.z)); return d; };
  const room = free.map((p) => Math.min(rimAt(p) - 0.6, net.edge(p.x, p.z)));
  /** The free spot of radius `r` that is closest to `far` metres from the middle, and to `a` as a direction where that matters. */
  const put = (r: number, far: number, a: number | null, gap = 1.1): Spot => {
    let best: Pt = sq, score = Infinity;
    for (const [i, p] of free.entries()) {
      if (room[i]! < r + 0.3 || taken.some((t) => hypot(t.x - p.x, t.z - p.z) < t.r + r + gap)) continue;
      const d = hypot(p.x - sq.x, p.z - sq.z), turn = a === null ? 0 : 1 - cos(atan2(p.x - sq.x, p.z - sq.z) - a), s = Math.abs(d - far) + turn * 3.2;
      if (s < score) { score = s; best = p; }
    }
    taken.push({ x: best.x, z: best.z, r });
    return { x: best.x, z: best.z, yaw: atan2(sq.x - best.x, sq.z - best.z) };
  };
  const hearth = put(2.6, 0, null), waystone = put(1.6, 7.5, 0.4), wake = put(1.1, 7, 1.1), board = put(1.2, 7.5, 2.6), crier = put(0.6, 6.5, 2.0), well = put(1.4, 8, 4.4), statue = put(1.5, 8, 5.6), chest = put(0.9, 9, 3.4);
  const stalls: Spot[] = [];
  for (let k = 0; k < 8; k++) { const before = taken.length, s = put(2.1, 9 + (k % 3) * 2, (k / 8) * Math.PI * 2 + 0.2, 0.7); if (hypot(s.x - sq.x, s.z - sq.z) > 0.1) stalls.push(s); else taken.length = before; }
  return { hearth, waystone, wake, board, crier, well, statue, chest, stalls };
}
