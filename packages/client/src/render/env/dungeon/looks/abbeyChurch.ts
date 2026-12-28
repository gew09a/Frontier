import { mixLay, type Lay } from '../mesh.ts';
import { dice, rolls, swell } from '../world/dice.ts';
import type { Box3, V3 } from '../world/field.ts';
import { ashlar, course, dressed, PANES, pier, pierced, rose, rubble, STONES, trimmed, vault, window, type Opening } from '../world/gothic.ts';
import { flank, front, hall, steep, timber, tower, type FrontPlan, type HallPlan, type TowerWays } from '../world/hall.ts';
import type { Mason } from '../world/mason.ts';
import { frontSolid, hallSolid, placed } from '../world/solids.ts';
import type { Work } from './types.ts';

/**
 * Saint Orla's: a nave of high aisles, a crossing the river has come through, a choir, and a tower that goes up into the water. It lies from west to
 * east; whoever stands in its frame looks along it with the south at his right hand.
 */
const FLOOR = 9, S = STONES.sand, L: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };
export const NAVE: HallPlan = {
  bays: 6, bay: 7.3, half: 6.3, aisle: 5.4, aisles: [[5.4, 5.4], [5.4, 5.4], [5.4, 5.4], [8.7, 6.7], [8.7, 6.7], [8.7, 6.7]], arcade: 17, gallery: 18.2, spring: 19.6, top: 32, stone: S, glass: PANES.cold!, low: PANES.warm!, seed: 23,
  fallen: [{ x: 2.4, z: -41.5, r: 5.6, walls: 24 }], loft: { side: 1, sill: 9, top: 16.6 }, /** Down to the crypt. */ doors: [{ side: -1, bay: 1, x: -0.35, half: 2.35, spring: 3, rise: 2.6 }],
};
/** The same from outside in the south, where the gallery lies before it. */
const SOUTH: HallPlan = { ...NAVE, aisles: undefined as never, aisle: 11.7, arcade: 19.6 };
const WEST: FrontPlan = { wide: 28.6, tower: 5, up: [39, -33], body: 27.5, stone: S, seed: 31, broken: [0.62, 0.7] };
const AT = { x: -45.8, z: -87.5 } as const, nave = (m: Mason, job: () => void): void => m.at(AT.x, FLOOR, AT.z, -Math.PI / 2, job);

/** Orla's Light stands over a crossing of ways: three go through its foot, the bridge comes in from the library and the gallery goes on, and one board is missing. */
const LIGHT: TowerWays = { airy: 41.6, doors: [
  { side: 2, x: 3.1, half: 1.6, sill: 3, spring: 6.4, rise: 1.9 }, { side: 1, x: -2.3, half: 2.2, sill: 3, spring: 6.4, rise: 2.7 }, { side: 3, x: 0, half: 2.35, sill: 4.9, spring: 7.4, rise: 2.7 },
  { side: 3, x: 0, half: 2.1, sill: 15, spring: 18.2, rise: 2 }, { side: 1, x: 3.2, half: 1.45, sill: 15, spring: 17.8, rise: 1.7 }, { side: 0, x: 1.8, half: 0.85, sill: 15, spring: 17, rise: 0.9 },
] };
/** How high a wall still stands along itself: courses that have come loose, one by one. */
const ragged = (from: number, to: number, x0: number, x1: number, seed: number) => (x: number): number => { const t = Math.max(0, Math.min(1, (x - x0) / (x1 - x0))), y = from + (to - from) * t * t * (3 - 2 * t); return Math.max(0.3, y + 2.6 * (swell(x / 2.3, 1, 3, seed) - 0.5) - 0.7 * Math.floor(3 * dice(Math.round(x * 0.9), 2, seed))); };

/** A rib that reaches out over nothing. */
function stump(m: Mason, a: V3, b: V3, rise: number, share: number, seed: number): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), side: V3 = [-(b[2] - a[2]) / long, 0, (b[0] - a[0]) / long], n = Math.max(4, Math.round(16 * share)), line: V3[] = [];
  for (let i = 0; i <= n; i++) { const t = i / 16, s = 1 - t; line.push([a[0] + (b[0] - a[0]) * t, a[1] + rise * Math.sqrt(Math.max(0, 1 - s * s * 0.98)), a[2] + (b[2] - a[2]) * t]); }
  m.draw(line, side, [[0.34, -0.3], [0.34, 0.3], [0.16, 0.62], [-0.16, 0.62], [-0.34, 0.3], [-0.34, -0.3], [0.34, -0.3]], trimmed(S, dice(seed, 1, 1)));
  const e = line[n]!; m.fallen(e[0], e[1] - 0.2, e[2], 0.5, 0.4, 0.42, 0.3 * dice(seed, 2, 1), Math.atan2(side[0], side[2]), 0.4 * dice(seed, 3, 1), trimmed(S, 0.6));
}
function crossing(m: Mason): void {
  const s = S;
  // Where the nave ends: a great arch with its two small ones, and over it nothing any more.
  m.at(1.4, 0, -87.5, Math.PI / 2, () => {
    const mid: Opening = { x: 0, half: 6, sill: 0, spring: 17, rise: 11 }, open = [mid, { x: 10.8, half: 3.2, sill: 0, spring: 9, rise: 4.6 }, { x: -9.4, half: 2.4, sill: 0, spring: 9, rise: 3.6 }];
    pierced(m, -13.2, 15.4, 0, ragged(39, 27, 2, -13, 3), open, 2.3, s, { torn: () => true, back: true, n: 12 }); for (const o of open) dressed(m, o, s, { rolls: o === mid ? 4 : 2, hood: true, r: o === mid ? 0.2 : 0.14, n: 12 });
    m.at(0, 0, -2.3, Math.PI, () => { for (const o of open) dressed(m, { ...o, x: -o.x }, s, { rolls: 2, hood: true, r: 0.16, n: 12 }); }); course(m, -13, 15.2, 16.6, s, 0.5, 0.4);
  });
  for (const [x, z, h] of [[2.6, -94.4, 17], [2.6, -80.6, 17], [42, -94.6, 13], [42.4, -80, 9]] as const) pier(m, x, z, 0, h, 1.9, s, { shafts: 12 });
  // The wall to the choir, higher in the north than in the south.
  m.at(43.6, 0.9, -92.4, -Math.PI / 2, () => { const o: Opening = { x: 0.2, half: 7.6, sill: 0, spring: 11, rise: 10 }; pierced(m, -18.6, 20, -1, ragged(30, 6.5, -8, 19, 8), [o], 1.8, s, { torn: () => true, back: true, n: 12 }); dressed(m, o, s, { rolls: 3, hood: true, r: 0.18, n: 12 }); });
  // The north arm still has its windows, and half its vault.
  for (const [ax, az, bx, bz, k] of [[1.2, -110, 22, -113, 0], [22, -113, 41, -110.6, 1]] as const) {
    const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
    for (const out of [false, true]) m.at(out ? bx - nx * 1.1 : ax, 0, out ? bz - nz * 1.1 : az, Math.atan2(nx, nz) + (out ? Math.PI : 0), () => {
      const list = [0.18, 0.5, 0.82].map((t): Opening => ({ x: l * t, half: 1.7, sill: 4.4, spring: 17, rise: 3.6 })); pierced(m, 0, l, out ? -13 : 0, out ? ragged(31, 25, l, 0, 5 + k) : ragged(31, 25, 0, l, 5 + k), list, out ? 0.4 : 1.1, s, { torn: () => true, n: 8 });
      for (const o of list) { dressed(m, o, s, { rolls: 2, hood: true, r: 0.16, n: 8, foot: true }); if (!out) window(m, o, -0.7, s, { ...PANES.cold!, left: 0.45 }, 60 + k * 7 + Math.round(o.x), { lights: 2 }); }
      course(m, 0, l, 3.4, s, 0.45, 0.35); course(m, 0, l, 21.6, s, 0.5, 0.4); if (out) for (const t of [0, 0.34, 0.66, 1]) { m.box(l * t - 0.7, -13, 0, l * t + 0.7, 19, 1.9, ashlar(s, t, k), 'bk'); m.quad([l * t - 0.8, 19, 2], [l * t + 0.8, 19, 2], [l * t + 0.8, 21.5, 0], [l * t - 0.8, 21.5, 0], trimmed(s, 0.4)); }
    });
  }
  const gone = (x: number, z: number): boolean => (x - 24) * 0.05 + (z + 100.5) * 0.9 + 5 * (swell(x / 3, 1, z / 3, 9) - 0.5) > 0;
  for (const [x0, x1] of [[2.4, 22], [22, 42]] as const) vault(m, { x0, x1, z0: -111, z1: -94.5, spring: 17, rise: 12, gone, ribs: 0.42 }, s);
  // What still holds on to its pier.
  const c: V3 = [22, 17, -87.6]; stump(m, [2.6, 17, -94.4], c, 13, 0.62, 1); stump(m, [2.6, 17, -80.6], c, 13, 0.44, 2); stump(m, [42, 13, -94.6], c, 13, 0.36, 3); stump(m, [2.6, 17, -94.4], [2.6, 17, -80.6], 9, 0.3, 4); stump(m, [2.6, 17, -80.6], [22, 17, -70], 11, 0.3, 5);
  // The south arm is what the river took: a stub with half its rose, and then a wall one looks over.
  m.at(1.2, 0, -67.9, 0, () => {
    const R = 6.2, cx = 9.4, cy = 16.5, W = 26, back = (v: V3): V3 => [v[0], v[1], -1.4];
    const ray = (a: number, i: number, far: boolean): V3 => { const co = Math.cos(a), si = Math.sin(a), q = far ? Math.min(cx / Math.max(1e-6, -co), si > 0 ? (27.5 - 4 * dice(i, 1, 4) - cy) / Math.max(1e-6, si) : cy / Math.max(1e-6, -si)) : R * 1.07; return [cx + co * q, cy + si * q, 0]; };
    for (let i = 0; i < W; i++) { const a0 = Math.PI * (0.5 + i / W), a1 = Math.PI * (0.5 + (i + 1) / W), n0 = ray(a0, i, false), n1 = ray(a1, i, false), f0 = ray(a0, i, true), f1 = ray(a1, i, true); m.quad(n0, f0, f1, n1, ashlar(s, i, 3), { plain: true }); m.quad(back(n1), back(f1), back(f0), back(n0), ashlar(s, i, 5), { plain: true }); m.quad(n1, back(n1), back(n0), n0, trimmed(s, 0.6)); }
    rose(m, cx, cy, -0.6, R, s, { ...PANES.warm!, left: 0.8 }, 77, [0.76, 1.24]);
  });
  for (let x = 10.4; x < 41; x += 1.1) { const h = 0.3 + 1.6 * swell(x / 3, 2, 2, 12) + (x > 37 ? (x - 37) * 1.8 : 0), z = x < 30 ? -69.3 : -69.3 - (x - 30) * 0.17; for (let y = -4; y < h; y += 0.62) m.box(x + 0.25 * dice(Math.round(x), Math.round(y * 2), 5), y, z - 0.5, x + 1.15, Math.min(h, y + 0.6), z + 0.55 + 0.1 * dice(Math.round(x), Math.round(y * 2), 6), ashlar(s, x, y), 'b'); }
  rubble(m, 6, -107, () => 0, 3.2, 1.2, s, 71); rubble(m, 39.6, -106.6, () => 0, 2.8, 1.1, s, 72);
  // Somebody has begun to prop it up, and gone away again.
  const r = rolls(5), post = [[4.8, -100.6], [4.8, -104.8], [8.6, -105], [8.6, -100.8]] as const; for (const [x, z] of post) m.beam([x, 0, z], [x + 0.1, 15.5 + r(), z], 0.3, 0.3, timber(r()));
  for (const y of [4.6, 9.4, 14.2]) { post.forEach(([a, b], i) => { const [d, e] = post[(i + 1) % 4]!; m.beam([a, y, b], [d, y + 0.15, e], 0.18, 0.22, timber(r())); }); for (let i = 0; i < 9; i++) if (r() > 0.18) m.fallen(6.7, y + 0.2, -101 - i * 0.46, 2.2 + 0.3 * r(), 0.03, 0.2, 0, 0, 0.03 * (r() - 0.5), timber(r())); }
}
/** The choir: six sides, a window in each, and its ribs all come to one stone. */
function choir(m: Mason): void {
  const P: readonly (readonly [number, number])[] = [[46.4, -83], [46.4, -103], [58, -106], [67, -103], [69, -93], [62, -87]], c = [55.5, -94.5] as const, s = S, spring = 13.5, top = 23, H = 20;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i]!, [bx, bz] = P[(i + 1) % P.length]!, l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, door = i === 3;
    for (const out of [false, true]) m.at(out ? bx - nx * 1.1 : ax, 0, out ? bz - nz * 1.1 : az, Math.atan2(nx, nz) + (out ? Math.PI : 0), () => {
      const n = Math.max(1, Math.round(l / 5.2)), pass: Opening = { x: out ? l - 4.4 : 4.4, half: 1.4, sill: 0, spring: 2.3, rise: 1.7 }, tall: Opening[] = Array.from({ length: n }, (_, k) => ({ x: ((k + 0.5) * l) / n, half: 1.25, sill: 4, spring: 13, rise: 2.7 })).filter((o) => !door || Math.abs(o.x - pass.x) > 3), all = door ? [...tall, pass] : tall;
      pierced(m, out ? -0.8 : 0, out ? l + 0.8 : l, out ? -14 : 0, H, all, out ? 0.4 : 1.1, s, { n: 7 });
      for (const o of all) { dressed(m, o, s, { rolls: 2, hood: true, r: 0.14, n: 7, foot: o !== pass }); if (!out && o !== pass) window(m, o, -0.7, s, PANES.cold!, 80 + i * 5 + Math.round(o.x), { lights: 2 }); }
      course(m, 0, l, 3, s, 0.4, 0.3); course(m, 0, l, out ? H - 0.6 : spring - 0.2, s, 0.5, 0.4); if (out) { m.box(-1, -14, 0, 0.5, H - 3, 1.8, ashlar(s, i, 3), 'bk'); m.quad([-1.1, H - 3, 1.9], [0.6, H - 3, 1.9], [0.6, H - 0.6, 0], [-1.1, H - 0.6, 0], trimmed(s, 0.4)); }
    });
  }
  const N = 7, M = 5, wide = (v: V3): V3 => [c[0] + (v[0] - c[0]) * 1.08, v[1], c[1] + (v[2] - c[1]) * 1.08];
  for (let i = 0; i < P.length; i++) {
    const a = P[i]!, b = P[(i + 1) % P.length]!, on = (t: number, u: number): [number, number, number] => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x + (c[0] - x) * u, Math.abs(t * 2 - 1), z + (c[1] - z) * u]; };
    // Between two ribs the shell swells up towards its window.
    const in0 = (t: number, u: number): V3 => { const [x, side, z] = on(t, u); return [x, spring + (top - spring) * Math.min(1, Math.sqrt(1 - (1 - u) ** 2) + (1 - side ** 2) * (1 - u) * 0.62), z]; }, over = (t: number, u: number): V3 => { const [x, , z] = on(t, u); return wide([x, H - 0.3 + 10 * u, z]); };
    for (let u = 0; u < N; u++) for (let t = 0; t < M; t++) { const t0 = t / M, t1 = (t + 1) / M, u0 = u / N, u1 = (u + 1) / N; m.quad(in0(t0, u0), in0(t1, u0), in0(t1, u1), in0(t0, u1), ashlar(s, t + i * 7, u, 0.9), { plain: true, pane: 9 }); if (dice(i * 9 + t, u, 8) < 0.94) m.quad(over(t1, u0), over(t1, u1), over(t0, u1), over(t0, u0), mixLay('#4c5458', '#343b40', dice(i * 5 + t, u, 3), 0.9, 'slate', L), { pane: 9 }); }
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]); m.draw(Array.from({ length: 11 }, (_, k) => in0(0, k / 10)), [-(c[1] - a[1]) / l, 0, (c[0] - a[0]) / l], [[0.26, -0.1], [0.26, 0.24], [0.1, 0.5], [-0.1, 0.5], [-0.26, 0.24], [-0.26, -0.1]], trimmed(s, 0.2)); pier(m, a[0] + (c[0] - a[0]) * 0.03, a[1] + (c[1] - a[1]) * 0.03, 0, spring, 0.6, s, { shafts: 6 });
  }
  m.round(c[0], c[1], [[0.05, top - 1.1], [0.7, top - 0.9], [1, top - 0.3], [1, top + 0.1]], 8, trimmed(s, 0.05), { flat: true });
}
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box3 => ({ x0, y0, z0, x1, y1, z1 });
export const CHURCH: readonly Work[] = [
  { name: 'nave', paint: 'dry', hide: 150, make: (m) => nave(m, () => hall(m, NAVE)), solids: [{ solid: placed(hallSolid(NAVE), AT.x, FLOOR, AT.z, -Math.PI / 2), box: box(-48, 8, -105, 0, 42, -72) }] },
  { name: 'nave outside', paint: 'wet', make: (m) => nave(m, () => { flank(m, SOUTH, 1, 0, 6); flank(m, NAVE, -1, 0, 6); steep(m, NAVE, 0, 6, 11); }) },
  // What the front stands before: without it one sees the yard between the shafts beside the door.
  { name: 'behind the front', paint: 'dry', make: (m) => { for (const [z, long] of [[-78.4, 6.5], [-91.1, 7.1]] as const) m.at(-47.9, 0, z, Math.PI / 2, () => pierced(m, 0, long, FLOOR - 0.5, FLOOR + 15, [], 0.4, STONES.sand, { n: 3 })); } },
  { name: 'west front', paint: 'wet', make: (m) => m.at(-48.7, FLOOR, AT.z - 0.4, -Math.PI / 2, () => front(m, WEST)), solids: [{ solid: placed(frontSolid(WEST), -48.7, FLOOR, AT.z - 0.4, -Math.PI / 2), box: box(-54, 6, -104, -42, 49, -71) }] },
  { name: 'crossing', paint: 'wet', make: (m) => m.at(0, FLOOR, 0, 0, () => crossing(m)) },
  { name: 'choir', paint: 'dry', make: (m) => m.at(0, FLOOR + 0.9, 0, 0, () => choir(m)) },
  { name: 'Orla\'s Light', paint: 'wet', make: (m) => m.at(-55, 3, -67, -0.158, () => tower(m, 0, 6.35, 12.7, 12.7, 62, S, 19, [0, 11, 21, 32, 41.6], LIGHT)), solids: [{ solid: placed((x, y, z) => Math.max(Math.abs(x) - 6.35, Math.abs(z) - 6.35, y - 40), -55, 3, -67, -0.158), box: box(-63, 0, -75, -47, 60, -59) }] },
];
