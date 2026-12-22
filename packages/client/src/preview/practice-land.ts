import { mulberry32, hashString, CELL_M, type BiomeId, type BiomeMix, type Land, type RegionId, type RoadLine, type ScatterKind, type ScatterProp, type Site, type WaterAt } from '@frontier/shared';

/**
 * A continent to practise drawing on: every biome, a spine of mountains, rivers with steps in them,
 * lakes, lava, cliffs, dunes and roads. Worked out from a few formulas, so it needs no download and
 * tests can use it. It has nothing to do with the real land except the rough lie of the countries.
 */
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number): number => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x: number, y: number, n = 4): number => { let s = 0, a = 0.5, k = 1; for (let i = 0; i < n; i++) { s += a * noise(x * k + i * 17.3, y * k - i * 9.1); a *= 0.5; k *= 2.03; } return s / (1 - 0.5 ** n); };
/** Sharp crests, valleys between them. */
const ridge = (x: number, y: number, n = 5): number => { let s = 0, a = 0.5, k = 1, w = 1; for (let i = 0; i < n; i++) { const r = (1 - Math.abs(noise(x * k + i * 31.7, y * k + i * 11.9) * 2 - 1)) ** 2 * w; s += a * r; w = Math.min(1, r * 2); a *= 0.5; k *= 2.1; } return s; };

interface River { line: readonly (readonly [x: number, z: number, level: number, half: number])[] }
const RIVERS: readonly River[] = [
  // From the snow through the middle and the downs to the marsh. Two steps: a fall in the hills, rapids before the lowland.
  { line: [[950, -1500, 210, 7], [620, -1350, 176, 9], [400, -1080, 150, 10], [390, -1060, 118, 12], [80, -760, 96, 13], [-300, -520, 70, 16], [-520, -330, 58, 17], [-760, -80, 36, 20], [-1150, 260, 31, 22], [-1500, 700, 27, 24], [-1560, 1250, 23, 26], [-2000, 1750, 18, 28], [-2250, 2300, 13, 30], [-2700, 2800, 7, 34], [-3100, 3300, 2.2, 42], [-3500, 3800, 0.4, 60]] },
  { line: [[-1700, -2300, 120, 6], [-1500, -1700, 88, 9], [-1700, -1150, 66, 12], [-1500, -600, 48, 14], [-1250, -100, 38, 16], [-1150, 260, 31, 18]] },
  { line: [[1900, 900, 170, 6], [1650, 1500, 120, 8], [1500, 2100, 74, 12], [1250, 2700, 36, 16], [1200, 3400, 12, 22], [1000, 4100, 1, 34]] },
];
const LAVA: readonly River[] = [{ line: [[2850, -3250, 250, 9], [2700, -2900, 170, 11], [2980, -2550, 120, 13], [3300, -2300, 88, 15], [3700, -2250, 66, 18], [4300, -2050, 20, 24]] }];
const LAKES = [{ x: -900, z: -2700, r: 330, y: 128, kind: 'lake' }, { x: -620, z: -250, r: 150, y: 58, kind: 'lake' }, { x: 3150, z: 2100, r: 70, y: 62, kind: 'lake' }, { x: 3300, z: -2300, r: 120, y: 88, kind: 'lava' }] as const;

interface Near { d: number; level: number; half: number; fx: number; fz: number; drop: number }
function nearRiver(list: readonly River[], x: number, z: number, out: Near): Near {
  out.d = 1e9;
  for (const r of list) for (let i = 0; i + 1 < r.line.length; i++) {
    const a = r.line[i]!, b = r.line[i + 1]!, dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d - (a[3] + (b[3] - a[3]) * t) < out.d - out.half) { const l = Math.sqrt(l2); out.d = d; out.level = a[2] + (b[2] - a[2]) * t; out.half = a[3] + (b[3] - a[3]) * t; out.fx = dx / l; out.fz = dz / l; out.drop = (a[2] - b[2]) / l; }
  }
  return out;
}
const near: Near = { d: 0, level: 0, half: 0, fx: 0, fz: 0, drop: 0 }, hot: Near = { ...near };
/** Rivers do not run along a ruler. */
const bendX = (x: number, z: number): number => x + (fbm(x * 0.0043, z * 0.0043, 2) - 0.5) * 130, bendZ = (x: number, z: number): number => z + (fbm(x * 0.0043 + 40, z * 0.0043 + 9, 2) - 0.5) * 130;
const lakeAt = (l: (typeof LAKES)[number], x: number, z: number): number => { const dx = x - l.x, dz = z - l.z, a = Math.atan2(dx, dz); return Math.hypot(dx, dz) / (l.r * (1 + 0.24 * Math.sin(a * 2 + l.x) + 0.13 * Math.sin(a * 5 + 1) + 0.12 * (noise(x * 0.02, z * 0.02) - 0.5))); };

const shoreAt = (x: number, z: number): number => { const a = Math.atan2(x, -z), e = Math.hypot(x / 4650, z / 4650) ** 4; return (1 - e ** 0.25) * 4650 + 260 * Math.sin(a * 3 + 0.7) + 170 * Math.sin(a * 7) + (fbm(x * 0.0016, z * 0.0016) - 0.5) * 900; };
const bump = (x: number, z: number, cx: number, cz: number, rx: number, rz: number): number => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
/** 0..1 for each of the forces that shape a place. */
function climate(x: number, z: number): { spine: number; north: number; east: number; dry: number; wet: number; fire: number; rift: number; dark: number; steppe: number; wyrm: number; cliff: number } {
  const w = (fbm(x * 0.0013 + 5, z * 0.0013) - 0.5) * 900, X = x + w, Z = z + w * 0.7;
  return {
    spine: Math.exp(-(((X - 1150 - 260 * Math.sin(Z * 0.0009)) / 620) ** 2)) * smooth(3300, 1900, Z), north: smooth(-2300, -3500, Z), east: smooth(1500, 2300, X), dry: smooth(1700, 2400, X) * smooth(500, 1500, Z), wet: smooth(-500, -1500, X),
    fire: bump(X, Z, 3300, -2700, 1300, 900), rift: bump(X, Z, 4050, -300, 620, 1100), dark: bump(X, Z, -2250, -2500, 720, 720), steppe: smooth(1500, 2100, X) * smooth(-900, -300, Z) * smooth(1700, 900, Z), wyrm: bump(X, Z, 1300, -3200, 700, 800), cliff: smooth(-2600, -3600, X) * smooth(-300, -1500, Z),
  };
}

function height(x: number, z: number): number {
  const s = shoreAt(x, z), c = climate(x, z), hills = fbm(x * 0.0032, z * 0.0032), mount = ridge(x * 0.0011 + 3, z * 0.0011);
  let h = 14 + 46 * smooth(100, 2600, s) * (0.4 + hills) + 26 * (fbm(x * 0.0075, z * 0.0075) - 0.45) * (1 - c.dry) + c.north * 70 + c.spine * (150 + 520 * mount) + c.wyrm * 230 * mount + c.cliff * 74;
  // Volcano.
  const v = Math.hypot(x - 2850, z + 3330) / 760; if (v < 1.6) { const cone = 330 * (1 - smooth(0, 1.6, v)) ** 1.6 * 2.1; h += Math.min(cone, 300 + 60 * v) - 170 * smooth(0.2, 0.06, v); }
  h += c.fire * 60 * ridge(x * 0.004, z * 0.004, 3);
  // Mesas: steps cut out of the plain.
  if (c.dry > 0.05) { const m = fbm(x * 0.0021 + 8, z * 0.0021 - 3), t = smooth(0.52, 0.56, m) * 34 + smooth(0.6, 0.63, m) * 40; h += t * c.dry * smooth(3800, 2900, z); const du = smooth(2300, 3000, z) * c.dry; h += du * (18 * (1 - Math.abs(Math.sin(x * 0.012 + z * 0.02 + 3 * fbm(x * 0.004, z * 0.004)))) ** 1.4 - 8); }
  if (c.rift > 0.05) { const cr = Math.abs(fbm(x * 0.0035, z * 0.0035) - 0.5); h += c.rift * (60 * ridge(x * 0.0045, z * 0.0045, 3) + 40 - 120 * smooth(0.035, 0.0, cr)); }
  h += (fbm(x * 0.028, z * 0.028, 3) - 0.5) * (3 + 9 * c.spine + 5 * c.fire);
  // Down to the sea; where the coast is high it breaks off.
  const steep = 1 - 0.86 * c.cliff; h = h * smooth(0, 340 * steep, s) - 34 * (1 - smooth(-420, 24, s)) + 1.2 * smooth(-20, 30, s) * (1 - smooth(30, 200, s));
  const bx = bendX(x, z), bz = bendZ(x, z), r = nearRiver(RIVERS, bx, bz, near);
  if (r.d < r.half * 9) { const wide = r.half * (1 + 0.3 * (noise(x * 0.02, z * 0.02) - 0.5)), bank = Math.max(0, r.d - wide), up = r.level + 1 + bank * 0.16 + bank * bank * 0.0035; h = r.d < wide ? r.level - 0.4 - 2.4 * (1 - (r.d / wide) ** 2) : Math.min(Math.max(h, r.level + 0.5 * smooth(0, 6, bank)), up); }
  const f = nearRiver(LAVA, bx, bz, hot);
  if (f.d < f.half * 7) h = f.d < f.half ? f.level - 0.3 - 1.4 * (1 - (f.d / f.half) ** 2) : Math.min(Math.max(h, f.level + 0.8), f.level + 1 + (f.d - f.half) * 0.3 + (f.d - f.half) ** 2 * 0.006);
  for (const l of LAKES) { const k = lakeAt(l, x, z); if (k < 1.9) { const dip = l.y - 11 * (1 - smooth(0.25, 1.02, k)) + 0.9 * smooth(1, 1.08, k); h = dip + (Math.max(h, l.y + 1.2) - dip) * smooth(0.98, 1.75, k); } }
  return h;
}

function water(x: number, z: number): WaterAt | null {
  const h = height(x, z);
  for (const l of LAKES) if (lakeAt(l, x, z) < 1.12 && h < l.y) return { kind: l.kind, level: l.y, depth: l.y - h, flowX: 0, flowZ: 0 };
  const bx = bendX(x, z), bz = bendZ(x, z), f = nearRiver(LAVA, bx, bz, hot);
  if (f.d < f.half * 1.25 && h < f.level) return { kind: 'lava', level: f.level, depth: f.level - h, flowX: f.fx * 0.7, flowZ: f.fz * 0.7 };
  const r = nearRiver(RIVERS, bx, bz, near);
  if (r.d < r.half * 1.35 && h < r.level) { const v = Math.min(7, 0.7 + r.drop * 40); return { kind: r.level < 3 && x < -2600 ? 'swamp' : 'river', level: r.level, depth: r.level - h, flowX: r.fx * v, flowZ: r.fz * v }; }
  return h < 0 ? { kind: 'sea', level: 0, depth: -h, flowX: 0, flowZ: 0 } : null;
}

const WEIGHTS = new Map<BiomeId, number>();
const put = (b: BiomeId, w: number): void => { if (w > 0.001) WEIGHTS.set(b, (WEIGHTS.get(b) ?? 0) + w); };
function biomes(x: number, z: number, out: BiomeMix): BiomeMix {
  WEIGHTS.clear();
  const h = height(x, z), c = climate(x, z), s = shoreAt(x, z), patch = fbm(x * 0.0024 + 60, z * 0.0024), low = 1 - smooth(120, 230, h), beach = smooth(9, 3, h) * smooth(400, 60, s) * (1 - c.cliff);
  put('beach', beach * 2.4);
  const land = 1 - beach, high = smooth(230, 330, h), top = smooth(340, 420, h), up = smooth(110, 200, h) * (1 - high);
  put('snowpeak', land * top * 3 * (1 - c.fire)); put('scree', land * high * (1 - top) * 1.6 * (1 - c.fire)); put('stormrock', land * c.spine * high * smooth(-600, 200, z) * 2);
  put('badlands', land * c.wyrm * 2.4 * (1 - top)); put('alpine', land * up * c.spine * 1.6 * (1 - c.dry)); put('conifer', land * smooth(70, 130, h) * (1 - high) * c.spine * (0.3 + 1.6 * smooth(0.46, 0.56, patch)) * (1 - c.dry));
  put('ashland', land * c.fire * 3.2 * smooth(0.1, 0.4, c.fire)); put('lavafield', land * smooth(0.5, 0.85, c.fire) * 4 * smooth(0.45, 0.6, patch)); put('rift', land * smooth(0.25, 0.6, c.rift) * 5);
  put('blight', land * smooth(0.12, 0.3, c.dark) * smooth(0.55, 0.3, c.dark) * 2.2); put('gloam', land * smooth(0.3, 0.55, c.dark) * 5);
  const cold = smooth(-2500, -3100, z) * (1 - c.fire) * (1 - c.dark); put('taiga', land * cold * smooth(-3700, -3000, z) * (0.5 + smooth(0.4, 0.55, patch)) * 1.6); put('tundra', land * cold * smooth(0.6, 0.42, patch) * 1.4); put('glacier', land * smooth(-3650, -3950, z) * 3.4 * (1 - c.fire));
  const mild = low * (1 - cold) * (1 - c.fire) * (1 - c.rift) * (1 - c.dark), west = 1 - c.east;
  put('seacliff', land * c.cliff * smooth(700, 200, s) * 1.8); put('heath', land * mild * west * c.cliff * 1.5);
  put('oldgrowth', land * mild * west * smooth(-1700, -2300, x) * smooth(900, 300, z) * smooth(-2300, -1900, z) * 2.4 * smooth(0.32, 0.45, patch));
  put('downs', land * mild * west * smooth(500, 1100, z) * 1.3 * smooth(3000, 2500, z)); put('broadleaf', land * mild * west * smooth(0.5, 0.58, patch) * 2.2 * smooth(3000, 2600, z)); put('meadow', land * mild * west * smooth(1200, 500, z) * 1);
  const south = smooth(2700, 3100, z); put('marsh', land * mild * south * smooth(-1100, -1700, x) * 2.4); put('mangrove', land * south * smooth(-1100, -1700, x) * smooth(1000, 300, s) * 3); put('jungle', land * low * smooth(2300, 2900, z) * smooth(-1200, -700, x) * smooth(2200, 1700, x) * 3.4);
  const east = c.east * (1 - c.fire) * (1 - c.rift); put('steppe', land * east * c.steppe * 2.2); put('savanna', land * east * c.steppe * smooth(0.5, 0.6, patch) * 2); put('scrub', land * east * smooth(500, 1000, z) * smooth(2100, 1500, z) * 1.4 + 0.02 * land * east);
  put('mesa', land * c.dry * smooth(1300, 1800, z) * smooth(3100, 2700, z) * 2); put('dunes', land * c.dry * smooth(2500, 2900, z) * 2.6); put('saltflat', land * c.dry * bump(x, z, 3900, 1900, 420, 330) * 5); put('oasis', land * bump(x, z, 3150, 2100, 190, 190) * 6);
  put('scrub', land * 0.01); put('steppe', land * east * smooth(-700, -1300, z) * 1.2);
  out.a = out.b = out.c = 'meadow'; out.wa = out.wb = out.wc = 0;
  for (const [b, w] of WEIGHTS) { if (w > out.wa) { out.c = out.b; out.wc = out.wb; out.b = out.a; out.wb = out.wa; out.a = b; out.wa = w; } else if (w > out.wb) { out.c = out.b; out.wc = out.wb; out.b = b; out.wb = w; } else if (w > out.wc) { out.c = b; out.wc = w; } }
  const sum = out.wa + out.wb + out.wc || 1; out.wa /= sum; out.wb /= sum; out.wc /= sum;
  return out;
}
const mix: BiomeMix = { a: 'meadow', b: 'meadow', c: 'meadow', wa: 1, wb: 0, wc: 0 };
const biome = (x: number, z: number): BiomeId => biomes(x, z, mix).a;

function region(x: number, z: number): RegionId | null {
  const s = shoreAt(x, z); if (s < -60) return null;
  const c = climate(x, z), h = height(x, z);
  if (c.fire > 0.3) return 'cinderlands'; if (c.rift > 0.35) return 'riven'; if (c.wyrm > 0.4) return 'wyrmspine'; if (c.dark > 0.3) return 'gloamwood';
  if (z < -3700) return 'palewaste'; if (z < -2500) return 'frostmere'; if (c.spine > 0.5) return h > 260 ? 'stormcrown' : 'highmarch'; if (c.cliff > 0.5 && z < -900) return 'skerrow';
  if (x > 1500) return z < 900 ? 'amberveldt' : 'sunscar'; if (z > 2700) return x < -1000 ? 'sallowfen' : 'jadewater'; if (z > 900) return 'hollowdown';
  return x < -1900 ? 'elderwood' : 'dawnreach';
}

const line = (half: number, paved: boolean, pts: readonly (readonly [number, number])[]): RoadLine => {
  const out: { x: number; z: number }[] = [];
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 24); for (let k = 0; k < n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; out.push({ x: x + (fbm(x * 0.006, z * 0.006, 2) - 0.5) * 70, z: z + (fbm(x * 0.006 + 30, z * 0.006, 2) - 0.5) * 70 }); } }
  const e = pts[pts.length - 1]!; out.push({ x: e[0], z: e[1] });
  return { half, paved, points: out };
};
const ROADS: readonly RoadLine[] = [
  line(3, true, [[-3300, 1500], [-2600, 1500], [-2200, 1300], [-1700, 900], [-1200, 480], [-900, -100], [-500, -620], [100, -1100], [700, -1900], [500, -2700]]),
  line(2.4, false, [[-2200, 1300], [-1900, 1900], [-1500, 2500], [-900, 3100], [300, 3300], [1100, 3000]]), line(2.4, false, [[-900, -100], [-200, 500], [900, 900], [1800, 700], [2700, 600], [3100, 1500], [3150, 2050], [3300, 3000]]),
  line(2, false, [[-900, -100], [-1700, -300], [-2500, -200], [-3300, -900], [-3800, -1900]]), line(2, false, [[2700, 600], [2900, -500], [3000, -1600], [2700, -2300]]),
];
/** Road segments by square of 128 m, so that asking costs next to nothing. */
const SQ = 128, segs = new Map<number, [number, number, number, number, number][]>(), sq = (x: number, z: number): number => Math.floor(x / SQ) * 4096 + Math.floor(z / SQ);
for (const r of ROADS) for (let i = 0; i + 1 < r.points.length; i++) { const a = r.points[i]!, b = r.points[i + 1]!, seen = new Set<number>(); for (const p of [a, b]) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) seen.add(sq(p.x + j * 44, p.z + k * 44)); for (const s of seen) { const l = segs.get(s) ?? []; l.push([a.x, a.z, b.x, b.z, r.half]); segs.set(s, l); } }
function road(x: number, z: number): number {
  let best = 40;
  for (const [ax, az, bx, bz, half] of segs.get(sq(x, z)) ?? []) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - half); }
  return best;
}

const GROWS: Readonly<Partial<Record<BiomeId, readonly [per: number, ...ScatterKind[]]>>> = {
  meadow: [5, 'oak', 'beech', 'birch', 'boulder'], downs: [3, 'oak', 'birch', 'boulder'], broadleaf: [46, 'beech', 'oak', 'beech', 'oak', 'birch', 'boulder'], oldgrowth: [44, 'fir', 'oak', 'fir', 'beech', 'boulder'], marsh: [14, 'willow', 'snag', 'willow'], mangrove: [30, 'willow'], heath: [4, 'boulder', 'birch', 'fir'], seacliff: [3, 'boulder', 'fir'],
  alpine: [6, 'fir', 'boulder', 'fir'], conifer: [50, 'fir', 'fir', 'fir', 'pine', 'boulder'], taiga: [34, 'fir', 'fir', 'snag', 'boulder'], tundra: [2, 'boulder'], scree: [9, 'boulder'], snowpeak: [2, 'boulder'], steppe: [1, 'boulder', 'oak'], scrub: [8, 'birch', 'boulder', 'pine'], savanna: [4, 'oak', 'boulder'], mesa: [5, 'boulder'], oasis: [26, 'willow', 'birch'], jungle: [56, 'beech', 'oak', 'willow', 'beech'],
  gloam: [40, 'snag', 'webtree', 'webtree'], blight: [16, 'snag', 'deadtree', 'boulder'], ashland: [12, 'snag', 'deadtree', 'obsidian'], lavafield: [10, 'obsidian', 'obsidian', 'boulder'], stormrock: [10, 'boulder', 'snag'], badlands: [6, 'boulder', 'deadtree'], rift: [10, 'obsidian', 'boulder', 'snag'],
};
const SIZE: Readonly<Partial<Record<ScatterKind, readonly [number, number]>>> = { oak: [1.3, 26], beech: [0.9, 29], fir: [0.8, 32], birch: [0.45, 19], willow: [1.1, 16], snag: [0.75, 18], webtree: [0.8, 28], boulder: [1.2, 2.2], obsidian: [0.9, 3] };
function scatter(cx: number, cz: number): readonly ScatterProp[] {
  const r = mulberry32(hashString(`practice ${cx} ${cz}`)), out: ScatterProp[] = [];
  for (let i = 0; i < 60; i++) {
    const x = (cx + r()) * CELL_M, z = (cz + r()) * CELL_M, dice = r(), pick = r(), size = r(), yaw = r() * 6.283, seed = Math.floor(r() * 1e9);
    biomes(x, z, mix);
    const g = GROWS[r() < mix.wa ? mix.a : mix.b];
    if (!g || dice > g[0] / 60 || road(x, z) < 2.5 || water(x, z)) continue;
    const kind = g[1 + Math.floor(pick * (g.length - 1))] as ScatterKind, s = 0.85 + size * 0.4, [rr, hh] = SIZE[kind] ?? [0.6, 6];
    if (out.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 36)) continue;
    out.push({ kind, x, z, r: rr * s, h: hh * s, s, yaw, seed });
  }
  return out;
}

const site = (id: string, kind: Site['kind'], x: number, z: number, r: number): Site => ({ id, kind, region: region(x, z) ?? 'hollowdown', x, z, yaw: 0, r });
export const PRACTICE_LAND: Land = {
  height, water, biome, biomes, region, road, roads: ROADS, scatter,
  sites: [site('briarvale_gate', 'gate', -3300, 1500, 20), site('hollowdown_town', 'town', -2200, 1300, 60), site('dawnhold', 'capital', -900, -100, 180), site('drowned_abbey', 'dungeon', -1750, 2100, 30)],
};
/** Good spots to look at each country from: x, z. */
export const PRACTICE_SPOTS: Readonly<Record<RegionId, readonly [number, number]>> = {
  hollowdown: [-2450, 1500], sallowfen: [-2900, 3350], elderwood: [-2700, -500], skerrow: [-4000, -1700], dawnreach: [-1000, 100], highmarch: [600, 300], amberveldt: [2600, 300], jadewater: [300, 3300], sunscar: [3000, 2900], frostmere: [-900, -3050], gloamwood: [-2250, -2500], palewaste: [-300, -4050], cinderlands: [3100, -2350], stormcrown: [1150, -200], wyrmspine: [1350, -3150], riven: [4000, -300],
};
