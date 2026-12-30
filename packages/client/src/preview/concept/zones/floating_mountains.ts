import type { Concept } from '../index.ts';
import { at, dice, island, limb, paint, placed, solid, type P3, type Put } from '../kit.ts';

/** Floating Mountains: islands in the air, tied together by living roots as wide as a road. What falls from them is the rain of the land below. */
const ISLES: readonly [x: number, y: number, z: number, r: number, peak: number][] = [[-60, 210, 420, 170, 150], [260, 300, 760, 210, 260], [-420, 330, 820, 190, 200], [-190, 420, 1350, 320, 480], [520, 200, 430, 90, 30], [760, 430, 1500, 260, 300], [-760, 240, 1300, 220, 160], [120, 150, 180, 46, 0]];
const concept: Concept = {
  land: { x: -420, z: 900, yaw: 160 }, sight: 9000,
  mood: { haze: '#c4d6df', mid: '#8fbad6', high: '#3f79b4', sun: '#ffe7b8', sight: 7000, mist: 0, cover: 0.4, motes: 0.2 },
  build: () => {
    const isles = ISLES.map(([x, y, z, r, peak], i) => at(island(r, i + 3, { peak, snow: 190 - y * 0.1, grass: '#7a9a48', rock: '#94867a', rock2: '#5e5358' }), x, y, z)), roots = [[7, 0], [0, 1], [0, 2], [1, 4], [2, 3], [1, 3], [1, 5], [2, 6], [3, 5]].map(([a, b], i) => {
      const [ax, ay, az, ar] = ISLES[a!]!, [bx, by, bz, br] = ISLES[b!]!, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, p: P3 = [ax + ux * ar * 0.7, ay - 3, az + uz * ar * 0.7], q: P3 = [bx - ux * br * 0.7, by - 3, bz - uz * br * 0.7], m = (t: number, sag: number): P3 => [p[0] + (q[0] - p[0]) * t + 14 * Math.sin(i * 3 + t * 5), p[1] + (q[1] - p[1]) * t - sag, p[2] + (q[2] - p[2]) * t];
      return solid(limb([p, m(0.25, 16), m(0.5, 24), m(0.75, 14), q], [15, 10, 9, 10, 15], 18, 14), paint('#7b6248', '#5a4636', { size: 7, up: '#7f9a4c', from: 0.62 }), { bump: [1.6, 9], crests: true, seed: i });
    });
    const r = dice(5), houses: Put[] = []; for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 60 + r() * 80; houses.push({ kind: 'pine', at: [-60 + Math.sin(a) * d, 213, 420 + Math.cos(a) * d], yaw: a, s: 1.2 + r(), look: i }); }
    return [...isles, ...roots, placed(houses)];
  },
  shots: { a: { x: 0, y: 200, z: -120, pitch: 6, fov: 58, t: 0.36 }, below: { x: 0, y: 3, z: 0, pitch: 24, fov: 66, t: 0.4 } },
};
export default concept;
