import { atan2, cos, hypot, sin } from '../exact.ts';
import type { Pt } from './before/ground.ts';
import type { Shore } from './before/shore.ts';
import { evenly } from './before/streets.ts';
import { deckOf, type Deck } from './decks.ts';
import type { Layer } from './layer.ts';

/** Where somebody stands, and which way they look. */
export interface Post extends Pt { yaw: number }

/** Jetties and boats from the first village on; a harbour gives it a quay of stone. */
export function waterfront(t: Layer, shore: Shore, stage: number, harbour: boolean, decks: Deck[]): void {
  const { ox, oz } = shore, yaw = atan2(ox, oz), top = shore.level + 0.55, big = harbour || stage >= 6;
  for (const [i, j] of shore.jetties.entries()) {
    if (stage < j.from) continue;
    const long = j.long + 3, n = Math.max(2, Math.round(long / 5)), step = long / n;
    for (let k = 0; k < n; k++) { const d = -3 + step * (k + 0.5); t.put('jetty', `j${i}:${k}`, j.x + ox * d, j.z + oz * d, yaw, 1, { y: top }); }
    decks.push(deckOf(j.x + ox * (j.long / 2 - 1.5), j.z + oz * (j.long / 2 - 1.5), 1.25, long / 2, yaw, top, 0));
    for (const [k, d, side] of [[0, 0.45, 1], [1, 0.85, -1]] as const) { const sail = k === 1 && big, off = side * (sail ? 3.3 : 2.5); t.put(sail ? 'boat' : 'rowboat', `j${i}:b${k}`, j.x + ox * j.long * d + oz * off, j.z + oz * j.long * d - ox * off, yaw + (k ? 0 : 0.2), 1, { y: shore.level - 0.05 }); }
  }
  if (!harbour) return;
  const line = evenly(shore.line, 4);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, len = hypot(b.x - a.x, b.z - a.z), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    // Its front, +z, looks at the water.
    let turn = atan2(-(b.z - a.z), b.x - a.x);
    if (sin(turn) * ox + cos(turn) * oz < 0) turn += Math.PI;
    t.put('quay', `q${i}`, x, z, turn, len / 4, { y: top });
    decks.push(deckOf(x - sin(turn) * 1.6, z - cos(turn) * 1.6, len / 2 + 0.3, 2.2, turn, top, 0));
  }
  const c = line[Math.max(1, Math.floor(line.length * 0.33))]!;
  t.put('crane', 'crane', c.x - ox * 1.4, c.z - oz * 1.4, yaw, 1, { y: top });
}

