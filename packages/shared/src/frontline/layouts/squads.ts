import { atan2, cos, sin } from '../../exact.ts';
import { beyondBox, type Box } from '../../realm/boxes.ts';
import type { Doing } from '../../data/pastimes.ts';
import type { SquadMan } from '../places/grounds.ts';
import { by } from './desk.ts';
import type { Ground } from './quarters.ts';

/** So many can find room on the ground of a squad, if ever that many have to. */
const MOST = 26, FEET = 0.55;
type Slot = readonly [right: number, ahead: number, toRight: number, toAhead: number, doing?: Doing];
const ringed = (r: number, n: number, from: number, what: readonly (Doing | undefined)[]): Slot[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * 6.2832; return [sin(a) * r, cos(a) * r, 0, 0, what[i % what.length]]; });
/** Half a ring on the side of the lane. */
const half = (r: number, n: number, wide: number, what: readonly (Doing | undefined)[]): Slot[] => Array.from({ length: n }, (_, i) => { const a = (i % 2 ? 1 : -1) * (Math.ceil(i / 2) / (n / 2)) * wide; return [sin(a) * r, cos(a) * r, 0, 0, what[i % what.length]]; });
/** What they are about, as places on their ground: metres right of its middle and toward the lane, and where each of them looks. */
function plan(g: Ground): readonly Slot[] {
  const R = g.r;
  // In the lane itself: a column on its round, or pairs one behind the other, of which the first looks where one comes from.
  if (g.lane) { const cols = g.lane > 2.5 ? [-1.55, 1.55, 0] : [-0.85, 0.85], many = Math.ceil(MOST / cols.length); return Array.from({ length: many }, (_, i) => i).flatMap((i) => cols.map((x, k): Slot => { const z = 5 - i * (g.kind === 'patrol' ? 1.35 : 1.5), talk = g.kind === 'guard' && i % 3 === 1; return [x + (i % 2 ? 0.12 : -0.12), z - (k === 2 ? 0.6 : 0), talk ? -x : x, talk ? z : 60, talk ? 'talk' : g.kind === 'guard' && i % 3 === 2 && k === 0 ? 'watch' : undefined]; })); }
  switch (g.kind) {
    case 'fire': return [...ringed(1.95, 6, 0.4, ['sit', 'warm', 'sit', 'talk']), ...ringed(R * 0.68, 9, 0.2, ['talk', 'sit', undefined])];
    // One of them shouts, the others do what he says, in rows.
    case 'drill': return [[0, R * 0.72, 0, -R], ...[-0.1, -1.9, 1.6, -3.6].flatMap((z): Slot[] => [-0.85, 0.85, -2.5, 2.5].map((x): Slot => [x, z, x, z + 4, 'drill']))];
    case 'sleep': return [...half(R * 0.42, 5, 2, ['sit', 'sleep', 'warm']), ...half(R * 0.8, 8, 1.5, [undefined, 'talk', 'sit'])];
    case 'work': return half(R * 0.84, 11, 2, [undefined, 'talk', 'watch']);
    // In twos: the first ones in the way of whoever comes.
    case 'guard': return [[-1.2, R * 0.6, -1.2, 40], [1.2, R * 0.62, 1.2, 40], [-R * 0.55, R * 0.2, -40, 20], [R * 0.6, R * 0.25, 40, 20], [-0.9, -0.4, 0.9, -0.4, 'talk'], [0.9, -0.4, -0.9, -0.4, 'talk'], ...half(R * 0.7, 9, 2.8, [undefined, 'watch'])];
    case 'patrol': return Array.from({ length: 14 }, (_, i): Slot => [i % 2 ? 0.8 : -0.8, R * 0.7 - (i >> 1) * 1.45, i % 2 ? 0.8 : -0.8, 40]);
    case 'hard': return [[0, R * 0.3, 0, 40], ...half(R * 0.74, 11, 2.9, [undefined, 'watch']).map(([x, z]): Slot => [x, z, x * 3, 40])];
  }
}
/** Everybody's place on a ground, the most important first. Nobody stands in what stands there, and nobody on somebody else. */
export function slotsOn(g: Ground, own: readonly Box[]): SquadMan[] {
  const out: SquadMan[] = [], more: Slot[] = g.lane ? [] : Array.from({ length: 90 }, (_, i): Slot => { const a = i * 2.399963, r = (g.r - 0.5) * Math.sqrt((i + 1) / 90); return [sin(a) * r, cos(a) * r, 0, 60]; });
  for (const [r, a, tr, ta, doing] of [...plan(g), ...more]) {
    if (out.length >= MOST) break; const p = by(g, r, a), to = by(g, tr, ta); if (own.some((b) => beyondBox(b, p.x, p.z) < FEET) || out.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 1.1)) continue;
    out.push({ x: p.x, z: p.z, yaw: atan2(to.x - p.x, to.z - p.z), ...(doing ? { habit: { doing, x: to.x, z: to.z } } : {}) });
  }
  return out;
}
