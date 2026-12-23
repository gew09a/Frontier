import { BOOKS, FOOTPRINTS, contHeight, contRoads, freshPlan, waterAt } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createPicture } from './picture.ts';

/**
 * All towns, villages and camps side by side from above, each as big as its square allows: the quickest way to see whether a place looks grown or drawn.
 * Run: npx tsx scripts/realm/hubs.ts <file.png> [region,region]. Yellow: gates. Dark: walls and towers.
 */
const [file, regions] = process.argv.slice(2), only = regions?.split(',');
if (!file) { console.error('npx tsx scripts/realm/hubs.ts <file.png> [region,region]'); process.exit(2); }
installRealLand();
const hubs = BOOKS.filter((b) => !only || only.includes(b.id)).flatMap((b) => { const p = freshPlan(b); return [...p.places.values()].filter((x) => x.hub).map((x) => ({ id: x.row.id, hub: x.hub!})); });
const list = hubs, C = 340, cols = 5, rows = Math.ceil(list.length / cols), pic = createPicture(C * cols, C * rows);
list.forEach(({ id, hub }, n) => {
  const m = hub.square, half = Math.max(32, hub.r + 12), k = C / 2 / half, ox = (n % cols) * C, oy = Math.floor(n / cols) * C, X = (x: number) => ox + (x - m.x + half) * k, Y = (z: number) => oy + (z - m.z + half) * k;
  const inside = (x: number, y: number) => x >= ox && x < ox + C - 3 && y >= oy && y < oy + C - 3, dot = (x: number, y: number, c: never) => { if (inside(x, y)) pic.dot(Math.round(x), Math.round(y), c); };
  for (let y = 0; y < C - 3; y++) for (let x = 0; x < C - 3; x++) { const wx = m.x - half + x / k, wz = m.z - half + y / k, w = waterAt(wx, wz), l = 1 + Math.max(-.4, Math.min(.4, (contHeight(wx - 1.5, wz - 1.5) - contHeight(wx + 1.5, wz + 1.5)) / 3)); pic.dot(ox + x, oy + y, w && w.depth > 0.15 ? [70, 110, 140] : [122 * l, 142 * l, 82 * l]); }
  const disc = (x: number, z: number, r: number, c: number[]) => { const R = Math.max(1, r * k); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i * i + j * j <= R * R) dot(X(x) + i, Y(z) + j, c as never); };
  for (const r of contRoads()) for (let i = 1; i < r.points.length; i++) { const a = r.points[i - 1]!, b = r.points[i]!; if (Math.hypot(a.x - m.x, a.z - m.z) > half * 1.7) continue; const s = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)); for (let t = 0; t < s; t++) disc(a.x + (b.x - a.x) * t / s, a.z + (b.z - a.z) * t / s, r.half, [204, 192, 160]); }
  for (const l of hub.lanes) disc(l.x, l.z, l.r, [198, 184, 150]);
  for (const b of hub.structures) { const f = FOOTPRINTS[b.kind], hx = (f.k === 'none' ? 1 : f.k === 'circle' ? f.r : f.hx) * b.s, hz = f.k === 'none' ? 1 : f.k === 'circle' ? f.r : f.hz, c = Math.cos(b.yaw), t = Math.sin(b.yaw), q = Math.ceil(Math.max(hx, hz) * k * 1.3), col = /gate/.test(b.kind) ? [240, 210, 60] : /tower/.test(b.kind) ? [30, 30, 40] : /palisade|wall|fence|hedge/.test(b.kind) ? [60, 44, 34] : [176, 74, 50]; for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j++) { const u = (i / q) * hx, v = (j / q) * hz; dot(X(b.x + u * c + v * t), Y(b.z - u * t + v * c), col as never); } }
  pic.words(id.split(':')[1]!, ox + C / 2, oy + 8, [255, 255, 255], 2);
});
pic.save(file);
console.log(`${list.length} places`);
