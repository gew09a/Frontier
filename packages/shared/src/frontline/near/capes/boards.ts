import { contHeight } from '../../../continent/index.ts';
import { atan2, cos, hypot, sin } from '../../../exact.ts';
import { createDecks, deckOf, type Deck } from '../../../settlements/decks.ts';
import type { Collider } from '../../../world.ts';
import { neighborHere, onNear } from '../here.ts';
import { HEADS, ROCKS, SOUTH_AT, SPANS } from './south.ts';

/**
 * The rope bridges of the Southwest Cape: from rim to rim, as long as the land leaves between them. Worked out from the land itself while it is here, the same on both sides, so nothing of it has to be sent. They are floors for feet like the
 * ground (`setFloors`), and the ropes on both sides let nobody fall.
 */
export interface Bridge { readonly id: string; readonly a: readonly [x: number, y: number, z: number]; readonly b: readonly [x: number, y: number, z: number]; readonly length: number; readonly yaw: number; readonly sag: number }
/** Half of what one walks on, and how far a landing reaches back over the ground. */
export const BOARD_HALF = 1.7, LANDING_M = 5, RAMP_M = 4;
const STEP = 3, RAIL = 5;

/** Where the ground ends on the way from a middle to somewhere else: three metres before its rim, and how high. */
function rim(x: number, z: number, ux: number, uz: number, most: number): readonly [number, number, number] {
  const top = contHeight(x, z); let d = 0; while (d < most && contHeight(x + ux * (d + 1), z + uz * (d + 1)) > top - 13) d++;
  // Back again to where somebody stands well: the last metres before the edge lean.
  let back = Math.max(0, d - 2); while (back > 2 && contHeight(x + ux * (back - 2.5), z + uz * (back - 2.5)) - contHeight(x + ux * (back + 0.5), z + uz * (back + 0.5)) > 1.3) back--;
  return [x + ux * back, contHeight(x + ux * back, z + uz * back), z + uz * back];
}
const placeOf = (id: string): readonly [number, number] => { const h = HEADS[id]; if (h) return [h[0] + SOUTH_AT[0], h[1] + SOUTH_AT[1]]; const r = ROCKS.find((q) => q.id === id)!; return [r.x + SOUTH_AT[0], r.z + SOUTH_AT[1]]; };
/** How high a bridge hangs `t` of the way along. */
export const hangs = (b: Bridge, t: number): number => b.a[1] + (b.b[1] - b.a[1]) * t - b.sag * 4 * t * (1 - t);

interface Laid { readonly bridges: readonly Bridge[]; readonly at: (x: number, z: number) => number; readonly rails: readonly Collider[] }
let laid: Laid | null = null, listens = false;
function lay(): Laid {
  if (laid) return laid; if (!listens) { listens = true; onNear((_t, n) => { if (n.id === 'southcape') laid = null; }); }
  const bridges = SPANS.map(([from, to]): Bridge => {
    const [ax, az] = placeOf(from), [bx, bz] = placeOf(to), l = hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, a = rim(ax, az, ux, uz, l / 2), b = rim(bx, bz, -ux, -uz, l / 2), long = hypot(b[0] - a[0], b[2] - a[2]);
    return { id: `${from}-${to}`, a: [a[0], a[1] + 0.3, a[2]], b: [b[0], b[1] + 0.3, b[2]], length: long, yaw: atan2(ux, uz), sag: 0.042 * long };
  });
  const decks: Deck[] = [], rails: Collider[] = [];
  for (const b of bridges) {
    const ux = (b.b[0] - b.a[0]) / b.length, uz = (b.b[2] - b.a[2]) / b.length, n = Math.ceil(b.length / STEP), at = (d: number): readonly [number, number] => [b.a[0] + ux * d, b.a[2] + uz * d];
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y0 = hangs(b, t0), y1 = hangs(b, t1), [x, z] = at(b.length * (t0 + t1) / 2); decks.push(deckOf(x, z, BOARD_HALF, b.length / n / 2 + 0.02, b.yaw, (y0 + y1) / 2, (y1 - y0) / (b.length / n))); }
    // A landing at both ends, and boards from it down to the ground.
    for (const [end, s] of [[0, -1], [b.length, 1]] as const) {
      const y = s < 0 ? b.a[1] : b.b[1], [x, z] = at(end + s * LANDING_M / 2), [rx, rz] = at(end + s * (LANDING_M + RAMP_M / 2)), [gx, gz] = at(end + s * (LANDING_M + RAMP_M)), g = contHeight(gx, gz) - 0.05;
      decks.push(deckOf(x, z, BOARD_HALF + 0.9, LANDING_M / 2 + 0.02, b.yaw, y, 0), deckOf(rx, rz, BOARD_HALF + 0.9, RAMP_M / 2 + 0.02, b.yaw, (y + g) / 2, (s * (g - y)) / RAMP_M));
    }
    const m = Math.round(b.length / RAIL), cx = cos(b.yaw), sx = sin(b.yaw);
    for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const [x, z] = at((b.length * (i + 0.5)) / m); rails.push({ k: 'box', x: x + cx * s * (BOARD_HALF + 0.12), z: z - sx * s * (BOARD_HALF + 0.12), hx: 0.12, hz: b.length / m / 2 + 0.05, yaw: b.yaw, h: 1.1, tag: 'rope_rail' }); }
  }
  const all = createDecks(); all.set('bridges', decks); return laid = { bridges, at: (x, z) => all.at(x, z), rails };
}
/** None while the cape's ground is not here. */
export const capeBridges = (): readonly Bridge[] => (neighborHere('southcape') ? lay().bridges : []);
export const capeRails = (): readonly Collider[] => (neighborHere('southcape') ? lay().rails : []);
const LOW_X = SOUTH_AT[0] - 1400, HIGH_X = SOUTH_AT[0] + 3100, LOW_Z = SOUTH_AT[1] + 1300, HIGH_Z = SOUTH_AT[1] + 2200;
/** What one walks on over the ground, for both sides: minus infinity where there is none. Asked for every step of everybody, so first of all whether he is there. */
export const capeFloor = (x: number, z: number): number => (x < LOW_X || x > HIGH_X || z < LOW_Z || z > HIGH_Z || !neighborHere('southcape') ? -Infinity : lay().at(x, z));
