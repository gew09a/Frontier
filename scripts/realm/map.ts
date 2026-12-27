import { ENEMIES, FOOTPRINTS, HOLDS, REGIONS, SPOTS, onFoot, biomeAt, bookOf, censusOf, contHeight, contRoads, edgeAt, planOf, regionAt, sitesOf, surveyOf, waterAt, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';

import { createPicture, type Rgb } from './picture.ts';

/**
 * Draws a region from above: the land, and everything a book puts on it.
 * Run: npx tsx scripts/realm/map.ts <region> <file.png> [hub or area to look at closely] [metres across, 260]
 * `--feet`: what lies in shade there is no way to on foot from the town (scripts/settle/ground.ts); finds and holds are on it as well.
 * Red dots: enemies (darker is higher level). White: people. Yellow: things. Brown boxes: buildings. Rings: named.
 */
const [region, file, focus, across = '260'] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [RegionId, string, string?, string?];
if (!region || !file || !REGIONS[region]) { console.error('npx tsx scripts/realm/map.ts <region> <file.png> [place] [metres]'); process.exit(2); }
installRealLand();
const s = surveyOf(region)!, book = bookOf(region), plan = book ? planOf(region)! : null, near = focus ? plan?.places.get(`${region}:${focus}`) ?? null : null, site = focus && !near ? sitesOf(region).find((x) => x.id === focus) : null, middle = near?.outline ?? site ?? null;
if (focus && !middle) { console.error(`there is no "${focus}" in ${region}`); process.exit(2); }
const half = Number(across) / 2, x0 = middle ? middle.x - half : s.minX - 80, z0 = middle ? middle.z - half : s.minZ - 80, w = middle ? half * 2 : s.maxX - s.minX + 160, d = middle ? half * 2 : s.maxZ - s.minZ + 160, k = Math.min(1500 / Math.max(w, d), middle ? 6 : 0.6), pic = createPicture(Math.round(w * k), Math.round(d * k)), X = (x: number) => (x - x0) * k, Y = (z: number) => (z - z0) * k;
const GROUND: Readonly<Record<string, Rgb>> = {
  meadow: [122, 142, 82], downs: [140, 152, 92], broadleaf: [82, 112, 62], oldgrowth: [56, 88, 54], marsh: [98, 112, 82], mangrove: [70, 98, 76], beach: [204, 188, 142], seacliff: [140, 142, 128], heath: [138, 122, 98], alpine: [140, 158, 118], conifer: [66, 96, 74], taiga: [88, 112, 98], tundra: [158, 162, 142], glacier: [212, 226, 234], scree: [142, 138, 130], snowpeak: [232, 236, 240],
  steppe: [188, 168, 98], scrub: [158, 146, 92], savanna: [178, 162, 82], dunes: [218, 190, 126], mesa: [188, 128, 86], saltflat: [226, 222, 208], oasis: [96, 148, 82], jungle: [48, 104, 58], gloam: [62, 54, 78], blight: [96, 82, 92], ashland: [92, 84, 82], lavafield: [112, 58, 42], stormrock: [104, 108, 122], badlands: [158, 112, 84], rift: [122, 88, 112],
};
const foot = process.argv.includes('--feet') ? onFoot(region) : null;
for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) {
  const wx = x0 + x / k, wz = z0 + y / k, water = waterAt(wx, wz), own = regionAt(wx, wz) === region, e = Math.max(2, 1 / k), light = 1 + Math.max(-0.45, Math.min(0.45, ((contHeight(wx - e, wz - e) - contHeight(wx + e, wz + e)) / e) * 0.55)), c: Rgb = water && water.depth > 0.15 ? (water.kind === 'lava' ? [214, 96, 34] : water.depth > 1.2 ? [58, 92, 122] : [96, 132, 148]) : GROUND[biomeAt(wx, wz)]!, f = (water ? 1 : light) * (own ? 1 : 0.5);
  pic.dot(x, y, [c[0] * f, c[1] * f, c[2] * f]);
  if (foot && own && !(water && water.depth > 0.15) && !foot.reach(wx, wz, 2)) pic.dot(x, y, [40, 60, 150], 0.45);
}
for (const r of contRoads()) for (let i = 1; i < r.points.length; i++) { const a = r.points[i - 1]!, b = r.points[i]!; pic.line(X(a.x), Y(a.z), X(b.x), Y(b.z), r.paved ? [214, 202, 176] : [176, 152, 112], Math.max(0, Math.round(r.half * k * 0.8))); }
if (plan && book) {
  for (const p of plan.places.values()) for (const l of p.hub?.lanes ?? []) pic.disc(X(l.x), Y(l.z), Math.max(0, Math.round(l.r * k)), [198, 184, 150]);
  for (const b of plan.structures) { const f = FOOTPRINTS[b.kind], hx = (f.k === 'none' ? 1.5 : f.k === 'circle' ? f.r : f.hx) * b.s, hz = f.k === 'none' ? 1.5 : f.k === 'circle' ? f.r : f.hz, c = Math.cos(b.yaw), t = Math.sin(b.yaw), n = Math.max(1, Math.ceil(Math.max(hx, hz) * k)); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const lx = (i / n) * hx, lz = (j / n) * hz; pic.dot(X(b.x + lx * c + lz * t), Y(b.z - lx * t + lz * c), j > n * 0.6 && f.k === 'box' ? [226, 186, 120] : f.k === 'none' ? [120, 100, 60] : [92, 62, 40]); } }
  for (const p of plan.places.values()) { const c: Rgb = p.hub ? [255, 236, 170] : [28, 24, 22]; for (let i = 0; i < 180; i++) { const a = (i / 180) * Math.PI * 2, b = ((i + 1) / 180) * Math.PI * 2, u = edgeAt(p.outline, a), v = edgeAt(p.outline, b); if (i % 3 !== 2) pic.line(X(p.outline.x + Math.sin(a) * u), Y(p.outline.z + Math.cos(a) * u), X(p.outline.x + Math.sin(b) * v), Y(p.outline.z + Math.cos(b) * v), c); } }
  const [lo, hi] = REGIONS[region].levels, big = middle ? 3 : 1;
  for (const e of censusOf(book)) { const t = (e.level - lo) / Math.max(1, hi - lo); pic.disc(X(e.x), Y(e.z), ENEMIES[e.enemy].rank === 'normal' ? big : big + 1, [250 - 150 * t, 90 - 70 * t, 70 - 20 * t]); if (e.named) for (let i = 0; i < 40; i++) pic.dot(X(e.x) + Math.sin(i * 0.157) * (big + 5), Y(e.z) + Math.cos(i * 0.157) * (big + 5), [255, 60, 40]); if (e.route) e.route.forEach((q, i, l) => { const o = l[i - 1]; if (o) pic.line(X(o.x), Y(o.z), X(q.x), Y(q.z), [230, 60, 50]); }); }
  for (const t of plan.things) pic.disc(X(t.x), Y(t.z), big, [250, 214, 70]);
  for (const q of [...plan.guards, ...plan.villagers]) pic.disc(X(q.x), Y(q.z), big - 1, [180, 190, 210]);
  for (const q of plan.wakes) pic.disc(X(q.x), Y(q.z), big, [120, 220, 240]);
  for (const [id, q] of plan.people) { pic.disc(X(q.x), Y(q.z), big, [255, 255, 255]); if (middle) pic.words(id.slice(region.length + 1), X(q.x), Y(q.z) + 6, [255, 255, 255], 2); }
  for (const p of plan.places.values()) if (!middle || p === near) { pic.words(p.row.name, X(p.outline.x), Y(p.outline.z) - 8, p.hub ? [255, 240, 190] : [255, 255, 255], 2); if (p.row.levels) pic.words(p.row.levels.join('-'), X(p.outline.x), Y(p.outline.z) + 5, [240, 210, 190], 2); }
}
if (foot) { for (const r of SPOTS[region] ?? []) pic.disc(X(r[2]), Y(r[3]), 2, foot.reach(r[2], r[3], 4) ? [150, 230, 150] : [255, 0, 200]); for (const h of HOLDS) if (h.region === region) { for (let i = 0; i < 90; i++) pic.dot(X(h.x + Math.sin(i * 0.07) * h.r), Y(h.z + Math.cos(i * 0.07) * h.r), [255, 60, 30]); pic.words(h.name, X(h.x), Y(h.z) - 8, [255, 150, 120], 2); } }
if (!plan || process.argv.includes('--sites')) for (const q of sitesOf(region)) { pic.disc(X(q.x), Y(q.z), 3, [255, 120, 220]); pic.words(q.id.replace(`${region}_`, ''), X(q.x), Y(q.z) + 6, [255, 200, 240], 2); }
pic.save(file);
console.log(`${file}: ${pic.w} x ${pic.h}, ${(1 / k).toFixed(2)} m a dot, north is up`);
