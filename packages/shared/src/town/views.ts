import { atan2 } from '../exact.ts';
import { far, seenFrom, type Line, type Pt } from './shape.ts';
import { halfAt } from './streets.ts';
import type { Street } from './types.ts';

/**
 * What one sees from the street. A city shows itself from afar: whoever comes in by the high street sees something tall at the end of
 * it long before he is there, and whoever goes sees the gate.
 */
/**
 * Metres of the main streets on which somebody walking along has this spot straight before him; of all streets and both ways the longest.
 * `open` says where nothing stands in between (and how much of the way to it that is): then only those metres count from which he also sees it.
 */
export function straightAhead(streets: readonly Street[], p: Pt, most = 110, open?: (p: Pt, share: number) => boolean): number {
  let best = 0;
  for (const s of streets) if (s.kind === 'main') for (const way of [1, -1] as const) {
    let run = 0;
    for (let at = 3; at < s.line.length - 3; at += 3) {
      const q = s.line.on(at), l = far(p, q); if (l < 14 || l > most) continue; const d = s.line.dir(at, 6);
      // Seven degrees to either side: as far as nobody turns his head.
      if (((p.x - q.x) * d.ux + (p.z - q.z) * d.uz) * way <= l * (open ? 0.95 : 0.9925)) continue;
      let free = true; if (open) for (let k = 4; k < l - 7 && free; k += 3) free = open({ x: q.x + ((p.x - q.x) * k) / l, z: q.z + ((p.z - q.z) * k) / l }, k / l);
      if (free) run += 3;
    }
    best = Math.max(best, run);
  }
  return best;
}
/** Metres of straight street before a gate: so far off one still sees through it from the middle of the way. */
export function runTo(streets: readonly Street[], gate: Pt, mid: Pt): number {
  let best = 0;
  for (const s of streets) if (s.kind === 'main') {
    const { s: at, d } = s.line.near(gate); if (d > 3) continue; const way = far(s.line.on(Math.min(s.line.length, at + 12)), mid) < far(s.line.on(Math.max(0, at - 12)), mid) ? 1 : -1;
    for (let l = 8; l <= 90; l += 2) { const to = at + l * way; if (to < 0 || to > s.line.length || !clearRun(s, s.line, at, to)) break; best = Math.max(best, l); }
  }
  return best;
}
/** The straight way from one spot of a street to another stays on the street. */
function clearRun(s: Street, line: Line, a: number, b: number): boolean {
  const p = line.on(a), q = line.on(b), l = far(p, q) || 1, base = { x: p.x, z: p.z, yaw: atan2(q.x - p.x, q.z - p.z) }, n = Math.ceil(Math.abs(b - a) / 2);
  for (let i = 1; i < n; i++) { const at = a + ((b - a) * i) / n, [u, v] = seenFrom(base, line.on(at)); if (Math.abs(u) > halfAt(s, at) - 0.35 || v < -1 || v > l + 1) return false; }
  return true;
}
