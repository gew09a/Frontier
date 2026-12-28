/**
 * npx tsx scripts/dungeon-cutout.ts <outline.json> [picture.png]
 * A piece of the country that is to become a dungeon (docs/dungeon-ground.md, "A piece of the country"), looked at before anybody builds: how large it is, how high
 * and low, how much of it one can walk on, what grows there, and, side by side, what keeps people out. The file: [[x, z], ...] or { "outline": [[x, z], ...] }, in the country's numbers.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { contHeight, contRoadDistance, contSites, waterAt } from '../packages/shared/src/index.ts';
import { cellGround } from '../packages/shared/src/continent/ground.ts';
import { areaOf, within } from '../packages/shared/src/dungeons/land.ts';
import type { Pt } from '../packages/shared/src/dungeons/types.ts';
import { installRealLand } from '../packages/server/src/world/land.ts';

const [file, picture] = process.argv.slice(2); if (!file) { console.error('npx tsx scripts/dungeon-cutout.ts <outline.json> [picture.png]'); process.exit(2); }
const read = JSON.parse(readFileSync(file, 'utf8')) as readonly Pt[] | { outline: readonly Pt[] }, outline = 'outline' in read ? read.outline : read; installRealLand();
/** Steeper than this nobody gets up (world.ts: WALL). */
const WALL = 0.84, CELL_M = 64;
const slope = (x: number, z: number): number => Math.hypot(contHeight(x + 1, z) - contHeight(x - 1, z), contHeight(x, z + 1) - contHeight(x, z - 1)) / 2, wet = (x: number, z: number): number => waterAt(x, z)?.depth ?? 0;
const xs = outline.map((p) => p[0]), zs = outline.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);

let all = 0, firm = 0, water = 0, steep = 0, low = Infinity, high = -Infinity;
for (let x = x0 + 1; x < x1; x += 2) for (let z = z0 + 1; z < z1; z += 2) { if (!within(outline, x, z)) continue; all++; const y = contHeight(x, z); low = Math.min(low, y); high = Math.max(high, y); if (wet(x, z) > 1.1) water++; else if (slope(x, z) > WALL) steep++; else firm++; }
const share = (n: number): string => `${Math.round((n / all) * 100)} %`;
console.log(`${Math.abs(areaOf(outline)).toFixed(0)} m2, ${(x1 - x0).toFixed(0)} x ${(z1 - z0).toFixed(0)} m; ${low.toFixed(1)} to ${high.toFixed(1)} m high`);
console.log(`one can walk on ${share(firm)} (${firm * 4} m2), ${share(steep)} is too steep, ${share(water)} deep water`);
let trees = 0; for (let cz = Math.floor(z0 / CELL_M); cz <= Math.floor(z1 / CELL_M); cz++) for (let cx = Math.floor(x0 / CELL_M); cx <= Math.floor(x1 / CELL_M); cx++) for (const p of cellGround(cx, cz).scatter) if (within(outline, p.x, p.z)) trees++;
console.log(`${trees} trees and rocks; in it or beside it: ${contSites().filter((s) => within(outline, s.x, s.z) || outline.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < 60)).map((s) => s.id).join(', ') || 'nothing'}`);

/** Whoever comes from outside, straight at the side: does the land stop him? From sixteen metres before it to four behind it. */
function closedBy(x: number, z: number, nx: number, nz: number): 'rock' | 'drop' | 'water' | 'road' | 'open' {
  if (contRoadDistance(x, z) < 1) return 'road';
  let up = 0, down = 0, deep = 0, was = contHeight(x + nx * 16, z + nz * 16);
  for (let d = 15; d >= -4; d--) { const px = x + nx * d, pz = z + nz * d, y = contHeight(px, pz), rise = y - was; if (rise > WALL) up += rise; if (-rise > WALL) down -= rise; if (wet(px, pz) > 1.1) deep++; was = y; }
  return up > 2.2 ? 'rock' : deep >= 6 ? 'water' : down > 9 ? 'drop' : 'open';
}
const inside = areaOf(outline) > 0 ? 1 : -1, stretches: { by: string; from: Pt; to: Pt; m: number }[] = [], marks: { x: number; z: number; by: string }[] = [];
outline.forEach(([ax, az], i) => {
  const [bx, bz] = outline[(i + 1) % outline.length]!, l = Math.hypot(bx - ax, bz - az), nx = ((bz - az) / l) * inside, nz = (-(bx - ax) / l) * inside;
  for (let s = 0; s < l; s += 2) { const x = ax + ((bx - ax) * s) / l, z = az + ((bz - az) * s) / l, by = closedBy(x, z, nx, nz), last = stretches.at(-1); marks.push({ x, z, by }); if (last && last.by === by) { last.to = [x, z]; last.m += Math.min(2, l - s); } else stretches.push({ by, from: [x, z], to: [x, z], m: Math.min(2, l - s) }); }
});
const sum = (by: string): number => stretches.filter((s) => s.by === by).reduce((t, s) => t + s.m, 0), round = stretches.reduce((t, s) => t + s.m, 0);
console.log(`\nround it ${round.toFixed(0)} m: rock ${sum('rock').toFixed(0)}, deep water ${sum('water').toFixed(0)}, a drop from outside ${sum('drop').toFixed(0)}, road ${sum('road').toFixed(0)}, OPEN ${sum('open').toFixed(0)}`);
for (const s of stretches.filter((q) => (q.by === 'open' && q.m >= 4) || q.by === 'road')) console.log(`  ${s.by === 'road' ? 'a road goes in' : 'one walks in   '} for ${s.m.toFixed(0)} m from ${s.from.map((v) => v.toFixed(0)).join(', ')} to ${s.to.map((v) => v.toFixed(0)).join(', ')}`);
if (sum('open') < 4) console.log('  the country closes it by itself');

if (picture) {
  const pad = 40, k = 2, w = Math.ceil((x1 - x0 + pad * 2) * k), h = Math.ceil((z1 - z0 + pad * 2) * k), raw = Buffer.alloc((w * 3 + 1) * h), span = Math.max(1, high - low);
  const dot = (px: number, py: number, c: readonly number[]): void => { if (px < 0 || py < 0 || px >= w || py >= h) return; const o = py * (w * 3 + 1) + 1 + px * 3; raw[o] = c[0]!; raw[o + 1] = c[1]!; raw[o + 2] = c[2]!; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 - pad + i / k, z = z0 - pad + j / k, y = contHeight(x, z), dx = contHeight(x + 1, z) - y, dz = contHeight(x, z + 1) - y, t = Math.max(0, Math.min(1, (y - low) / span)), light = 1 + Math.max(-0.4, Math.min(0.25, (dx + dz) * 0.35)), dark = Math.hypot(dx, dz) > WALL ? 0.6 : 1, out = within(outline, x, z) ? 1 : 0.62;
    const c = wet(x, z) > 1.1 ? [46, 92, 106] : wet(x, z) > 0.05 ? [92, 134, 138] : contRoadDistance(x, z) < 0.5 ? [150, 116, 78] : [112 + 118 * t, 122 + 96 * t, 108 + 66 * t]; dot(i, j, c.map((v) => Math.max(0, Math.min(255, v * light * dark * out))));
  }
  const ink = { rock: [40, 30, 24], water: [120, 200, 220], drop: [230, 190, 90], road: [250, 250, 250], open: [230, 40, 40] } as const;
  for (const m of marks) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) dot(Math.round((m.x - x0 + pad) * k) + a, Math.round((m.z - z0 + pad) * k) + b, ink[m.by as keyof typeof ink]);
  const crc = (b: Buffer): number => { let c = ~0; for (const v of b) { c ^= v; for (let n = 0; n < 8; n++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; }, part = (type: string, data: Buffer): Buffer => { const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), 4 + b.length); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  writeFileSync(picture, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))])); console.log(`\n${picture}: rock dark, water light blue, a drop yellow, road white, and red where one simply walks in`);
}
