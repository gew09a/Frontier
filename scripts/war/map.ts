import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { BOOKS, biomeAt, contHeight, contRoads, contSites, edgeAt, planOf, regionAt, waterAt } from '@frontier/shared';
import { HOLDS, fedBy, type HoldDef } from '../../packages/shared/src/war/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createPicture, type Rgb } from '../realm/picture.ts';

/**
 * All holds on the map of the Aldermark. `npx tsx scripts/war/map.ts <file.png> [region | hold | x,z] [metres across]`
 * Colours by kind; lines are the chain of supply; pale rings are what the regions' books have taken.
 */
const [file, focus, across = '700'] = process.argv.slice(2);
if (!file) { console.error('npx tsx scripts/war/map.ts <file.png> [region | hold | x,z] [metres across]'); process.exit(2); }
installRealLand();
const GROUND: Readonly<Record<string, Rgb>> = {
  meadow: [122, 142, 82], downs: [140, 152, 92], broadleaf: [82, 112, 62], oldgrowth: [56, 88, 54], marsh: [98, 112, 82], mangrove: [70, 98, 76], beach: [204, 188, 142], seacliff: [140, 142, 128], heath: [138, 122, 98], alpine: [140, 158, 118], conifer: [66, 96, 74], taiga: [88, 112, 98], tundra: [158, 162, 142], glacier: [212, 226, 234], scree: [142, 138, 130], snowpeak: [232, 236, 240],
  steppe: [188, 168, 98], scrub: [158, 146, 92], savanna: [178, 162, 82], dunes: [218, 190, 126], mesa: [188, 128, 86], saltflat: [226, 222, 208], oasis: [96, 148, 82], jungle: [48, 104, 58], gloam: [62, 54, 78], blight: [96, 82, 92], ashland: [92, 84, 82], lavafield: [112, 58, 42], stormrock: [104, 108, 122], badlands: [158, 112, 84], rift: [122, 88, 112],
};
export const KIND: Readonly<Record<HoldDef['kind'], Rgb>> = { watch: [255, 240, 120], camp: [255, 150, 60], works: [120, 220, 255], toll: [220, 120, 255], fort: [255, 60, 40], stronghold: [180, 0, 0], kiln: [0, 0, 0] };
const hold = HOLDS.find((h) => h.id === focus), point = focus?.includes(',') ? focus.split(',').map(Number) : null, own = HOLDS.filter((h) => h.region === focus);
let x0 = -5120, z0 = -5120, w = 10240, size = 2048;
if (hold || point) { w = Number(across); x0 = (hold?.x ?? point![0]!) - w / 2; z0 = (hold?.z ?? point![1]!) - w / 2; size = 1200; }
else if (own.length > 0) { const xs = own.map((h) => h.x), zs = own.map((h) => h.z), a = Math.min(...xs) - 300, b = Math.max(...xs) + 300, c = Math.min(...zs) - 300, d = Math.max(...zs) + 300; w = Math.max(b - a, d - c); x0 = (a + b - w) / 2; z0 = (c + d - w) / 2; size = 1500; }
const k = size / w, pic = createPicture(size, size), X = (x: number): number => (x - x0) * k, Y = (z: number): number => (z - z0) * k;
const cache = `/tmp/w-logs/war/base-${x0 | 0}-${z0 | 0}-${w | 0}-${size}.raw`, raw = existsSync(cache) ? readFileSync(cache) : Buffer.alloc(size * size * 3);
if (!existsSync(cache)) {
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const wx = x0 + x / k, wz = z0 + y / k, water = waterAt(wx, wz), e = Math.max(2, 1 / k), light = 1 + Math.max(-0.5, Math.min(0.5, ((contHeight(wx - e, wz - e) - contHeight(wx + e, wz + e)) / e) * 0.55)), c: Rgb = water && water.depth > 0.15 ? (water.kind === 'lava' ? [214, 96, 34] : [58, 92, 122]) : GROUND[biomeAt(wx, wz)]!, r = regionAt(wx, wz), edge = r !== regionAt(wx + 1.5 / k, wz) || r !== regionAt(wx, wz + 1.5 / k);
    for (let i = 0; i < 3; i++) raw[(y * size + x) * 3 + i] = Math.max(0, Math.min(255, edge ? 30 : c[i]! * (water ? 1 : light)));
  }
  try { writeFileSync(cache, raw); } catch { /* only a cache */ }
}
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 3; pic.dot(x, y, [raw[i]!, raw[i + 1]!, raw[i + 2]!]); }
for (const r of contRoads()) for (let i = 1; i < r.points.length; i++) { const a = r.points[i - 1]!, b = r.points[i]!; pic.line(X(a.x), Y(a.z), X(b.x), Y(b.z), r.paved ? [230, 218, 190] : [190, 168, 130], Math.max(0, Math.round(r.half * k * 0.8))); }
for (const b of BOOKS) for (const p of planOf(b.id)!.places.values()) for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2, u = edgeAt(p.outline, a); pic.dot(X(p.outline.x + Math.sin(a) * u), Y(p.outline.z + Math.cos(a) * u), p.hub ? [255, 255, 180] : [235, 235, 235]); }
for (const s of contSites()) if (s.kind !== 'waystone' && s.kind !== 'bridge') pic.disc(X(s.x), Y(s.z), size > 1300 && w > 5000 ? 1 : 2, s.kind === 'founding' ? [120, 255, 120] : [255, 180, 230]);
for (const h of HOLDS) { const up = fedBy(h.id); if (up) pic.line(X(h.x), Y(h.z), X(up.x), Y(up.z), [40, 10, 10]); }
for (const h of HOLDS) { const r = Math.max(h.kind === 'kiln' ? 9 : h.kind === 'stronghold' ? 7 : h.kind === 'fort' ? 5 : 4, w < 5000 ? h.r * k : 0); if (w >= 5000) { pic.disc(X(h.x), Y(h.z), r + 1, [0, 0, 0]); pic.disc(X(h.x), Y(h.z), r, KIND[h.kind]); } else { for (let i = 0; i < 90; i++) pic.disc(X(h.x) + Math.sin(i * 0.0698) * r, Y(h.z) + Math.cos(i * 0.0698) * r, 1, KIND[h.kind]); pic.line(X(h.x), Y(h.z), X(h.x + Math.sin(h.yaw) * h.r * 1.4), Y(h.z + Math.cos(h.yaw) * h.r * 1.4), KIND[h.kind], 1); pic.words(`${h.name} ${h.level}`, X(h.x), Y(h.z) - r - 12, KIND[h.kind], 2); } }
pic.save(file);
console.log(`${file}: ${size} px, ${(1 / k).toFixed(2)} m a dot, ${HOLDS.length} holds`);
