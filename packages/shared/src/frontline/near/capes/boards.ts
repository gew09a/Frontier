import { contHeight } from '../../../continent/index.ts';
import { atan2, cos, hypot, sin } from '../../../exact.ts';
import { createDecks, deckOf, type Deck } from '../../../settlements/decks.ts';
import type { Collider } from '../../../world.ts';
import { neighborHere, onNear } from '../here.ts';
import { HEADS, ROCKS, SOUTH_AT, SPANS } from './south.ts';
import { PIER, WEST_AT } from './west.ts';

/**
 * The rope bridges of the Southwest Cape: from rim to rim, as long as the land leaves between them. Worked out from the land itself while it is here, the same on both sides, so nothing of it has to be sent. They are floors for feet like the
 * ground (`setFloors`), and the ropes on both sides let nobody fall.
 */
export interface Bridge { readonly id: string; readonly a: readonly [x: number, y: number, z: number]; readonly b: readonly [x: number, y: number, z: number]; readonly length: number; readonly yaw: number; readonly sag: number; /** From each landing boards go down to the ground: how long, and how far down. */ readonly down: readonly [readonly [long: number, drop: number], readonly [long: number, drop: number]] }
/** Half of what one walks on, and how far a landing reaches back over the ground. */
export const BOARD_HALF = 1.7, LANDING_M = 5, RAMP_M = 4;
const STEP = 3, RAIL = 5;

/** Where the ground ends on the way from a middle to somewhere else: three metres before its rim, and how high. */
function rim(x: number, z: number, ux: number, uz: number, most: number): readonly [number, number, number] {
  const top = contHeight(x, z); let d = 0; while (d < most && contHeight(x + ux * (d + 1), z + uz * (d + 1)) > top - 13) d++;
  // Back again to where there is level ground behind him for a landing: the last metres before the edge lean, and the middle of a rock is higher than its rim.
  const at = (q: number): number => contHeight(x + ux * q, z + uz * q), need = LANDING_M + RAMP_M; let back = d - 2, least = Infinity;
  for (let q = back; q >= d - 15; q--) { let low = Infinity, high = -Infinity; for (let k = 0; k <= need + 1; k += 1) { const y = at(q - k); low = Math.min(low, y); high = Math.max(high, y); } const cost = Math.max(0, high - low - 0.8) + (d - q) * 0.14; if (cost < least) { least = cost; back = q; } }
  return [x + ux * back, contHeight(x + ux * back, z + uz * back), z + uz * back];
}
/** So high that no ground looks through the landing. */
const over = (e: readonly [number, number, number], ux: number, uz: number): number => { let y = e[1]; for (let k = 0; k <= LANDING_M; k += 1) for (const s of [-2, 0, 2]) y = Math.max(y, contHeight(e[0] - ux * k + uz * s, e[2] - uz * k - ux * s)); return y + 0.15; };
const placeOf = (id: string): readonly [number, number] => { const h = HEADS[id]; if (h) return [h[0] + SOUTH_AT[0], h[1] + SOUTH_AT[1]]; const r = ROCKS.find((q) => q.id === id)!; return [r.x + SOUTH_AT[0], r.z + SOUTH_AT[1]]; };
/** How high a bridge hangs `t` of the way along. */
export const hangs = (b: Bridge, t: number): number => b.a[1] + (b.b[1] - b.a[1]) * t - b.sag * 4 * t * (1 - t);

/** Where the rim stands up before a landing, the bridge begins so much higher that no rock comes through its boards. */
function clearOfRock(b: Bridge): Bridge {
  const a = [...b.a] as [number, number, number], e = [...b.b] as [number, number, number], out: Bridge = { ...b, a, b: e }, n = Math.round(b.length);
  for (let round = 0; round < 4; round++) for (let k = 1; k < 26; k++) for (const [end, t] of [[a, k / n], [e, 1 - k / n]] as const) { let land = -Infinity; for (const s of [-1.6, 0, 1.6]) land = Math.max(land, contHeight(a[0] + (e[0] - a[0]) * t + cos(b.yaw) * s, a[2] + (e[2] - a[2]) * t - sin(b.yaw) * s)); const short = land + 0.12 - hangs(out, t); if (short > 0) end[1] += short * 1.08; }
  const ux = (e[0] - a[0]) / b.length, uz = (e[2] - a[2]) / b.length, down = ([[a, -1], [e, 1]] as const).map(([p, s]): readonly [number, number] => { for (let l = RAMP_M; ; l++) { const k = s * (LANDING_M + l), drop = p[1] + 0.05 - contHeight(p[0] + ux * k, p[2] + uz * k); if (Math.abs(drop) < 0.45 * l || l > 15) return [l, drop]; } });
  return { ...out, down: [down[0]!, down[1]!] };
}
interface Laid { readonly bridges: readonly Bridge[]; readonly at: (x: number, z: number) => number; readonly rails: readonly Collider[] }
let laid: Laid | null = null, listens = false;
function lay(): Laid {
  if (laid) return laid; if (!listens) { listens = true; onNear((_t, n) => { if (n.id === 'southcape') laid = null; }); }
  const bridges = SPANS.map(([from, to]) => clearOfRock(((): Bridge => {
    const [ax, az] = placeOf(from), [bx, bz] = placeOf(to), l = hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, a = rim(ax, az, ux, uz, l / 2), b = rim(bx, bz, -ux, -uz, l / 2), long = hypot(b[0] - a[0], b[2] - a[2]);
    return { id: `${from}-${to}`, a: [a[0], over(a, ux, uz), a[2]], b: [b[0], over(b, -ux, -uz), b[2]], length: long, yaw: atan2(ux, uz), sag: 0.042 * long, down: [[RAMP_M, 0], [RAMP_M, 0]] };
  })()));
  const decks: Deck[] = [], rails: Collider[] = [];
  for (const b of bridges) {
    const ux = (b.b[0] - b.a[0]) / b.length, uz = (b.b[2] - b.a[2]) / b.length, n = Math.ceil(b.length / STEP), at = (d: number): readonly [number, number] => [b.a[0] + ux * d, b.a[2] + uz * d];
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y0 = hangs(b, t0), y1 = hangs(b, t1), [x, z] = at(b.length * (t0 + t1) / 2); decks.push(deckOf(x, z, BOARD_HALF, b.length / n / 2 + 0.02, b.yaw, (y0 + y1) / 2, (y1 - y0) / (b.length / n))); }
    // A landing at both ends, and boards from it down to the ground.
    for (const [end, s, [ramp, drop]] of [[0, -1, b.down[0]], [b.length, 1, b.down[1]]] as const) {
      const y = s < 0 ? b.a[1] : b.b[1], [x, z] = at(end + s * LANDING_M / 2), [rx, rz] = at(end + s * (LANDING_M + ramp / 2));
      decks.push(deckOf(x, z, BOARD_HALF + 0.9, LANDING_M / 2 + 0.02, b.yaw, y, 0), deckOf(rx, rz, BOARD_HALF + 0.9, ramp / 2 + 0.02, b.yaw, y - drop / 2, (-s * drop) / ramp));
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
/** The pier of the port on the Western Cape: level over the sand, and boards from the shore up to it. */
const PX = PIER.x + WEST_AT[0], PZ = PIER.z + WEST_AT[1], PS = sin(PIER.yaw), PC = cos(PIER.yaw), RISE_M = 9;
function pierAt(x: number, z: number): number { const dx = x - PX, dz = z - PZ, v = dx * PS + dz * PC, u = dx * PC - dz * PS; if (v < -RISE_M || v > PIER.long || Math.abs(u) > PIER.half || !neighborHere('westcape')) return -Infinity; if (v >= 0) return PIER.up; const g = contHeight(PX - PS * RISE_M, PZ - PC * RISE_M) - 0.05; return g + (PIER.up - g) * (1 + v / RISE_M); }
/** What one walks on over the ground, for both sides: minus infinity where there is none. Asked for every step of everybody, so first of all whether he is there. */
export const capeFloor = (x: number, z: number): number => (Math.abs(x - PX) < 120 && Math.abs(z - PZ) < 120 ? pierAt(x, z) : x < LOW_X || x > HIGH_X || z < LOW_Z || z > HIGH_Z || !neighborHere('southcape') ? -Infinity : lay().at(x, z));
