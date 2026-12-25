import type { Bounds } from '../world.ts';

/**
 * Briarvale: where every character begins. 640 metres across, about a minute and a half at a run.
 * North is -z. The town lies south of the middle; the further from it, the harder the ground.
 */
export const VALE_BOUNDS: Bounds = { minX: -320, maxX: 320, minZ: -320, maxZ: 320 };
export const VALE_CELL = 2.5;

export type AreaId = 'larkwell' | 'goldmeadow' | 'southwood' | 'stillmere' | 'crossways' | 'candlepit' | 'webwood' | 'northwatch' | 'redsash' | 'barrowfield' | 'thornkeep' | 'dawnroad'
  // Between them: smaller, and further from any road.
  | 'sowhollow' | 'orchard' | 'hives' | 'smoulder' | 'farshore' | 'tithepost' | 'lookout' | 'highfold' | 'wagonroad';
export interface AreaDef {
  id: AreaId;
  name: string;
  x: number; z: number;
  /** How far it reaches, more or less: its real outline is `areaReach`. */
  r: number;
  /** Levels of what lives there. Null: nothing hostile. */
  levels: readonly [number, number] | null;
  /** One line for the map. */
  blurb: string;
}
const area = (id: AreaId, name: string, x: number, z: number, r: number, levels: AreaDef['levels'], blurb: string): AreaDef => ({ id, name, x, z, r, levels, blurb });

export const AREAS: Readonly<Record<AreaId, AreaDef>> = {
  larkwell: area('larkwell', 'Larkwell', 0, 120, 58, null, 'A walled town holding out. Trainers, merchants, an inn, and fresh graves by the gate.'),
  goldmeadow: area('goldmeadow', 'Goldmeadow Farms', -152, 186, 92, [1, 2], 'The last wheat in the vale, a mill, and a lane of cottages. Boars have been at the graves behind the barn.'),
  southwood: area('southwood', 'The Southwood', 148, 232, 94, [4, 5], 'Old oaks and no birdsong, and one tree older than the vale. Wolves hunt under them, bears further in.'),
  stillmere: area('stillmere', 'Stillmere', 204, 54, 72, [5, 6], 'A fishing village with its feet in a cold lake, and an empty dock. Boglings sit along the shore at dusk.'),
  crossways: area('crossways', 'The Old North Road', 2, -4, 66, [6, 6], 'There was a village here until the spring. Burnt houses on both sides, and wolves that have learned to wait.'),
  candlepit: area('candlepit', 'Candlepit Quarry', -220, 42, 80, [6, 7], 'Forty men went down. There are lights in the tunnels, and they aren\'t miners.'),
  webwood: area('webwood', 'The Webwood', -184, -122, 96, [7, 8], 'Dark pines strung with silk, things hanging in it, and four houses that nobody lives in any more.'),
  northwatch: area('northwatch', 'Northwatch Camp', 14, -98, 40, null, 'What\'s left of the town watch holds the road here.'),
  redsash: area('redsash', 'Redsash Hold', 94, -174, 78, [8, 9], 'Deserters in an old border fort, wearing what they took from the dead.'),
  barrowfield: area('barrowfield', 'The Barrowfield', 234, -178, 88, [9, 10], 'The dead of three wars. Somebody is calling the roll.'),
  thornkeep: area('thornkeep', 'Thornkeep', -34, -246, 76, [9, 10], 'A ruined castle. Its last lord never left his chair.'),
  dawnroad: area('dawnroad', 'The Dawnhold Road', 282, 140, 38, null, 'The last inn, and east out of the vale, to Dawnhold and the burning frontier.'),

  sowhollow: area('sowhollow', 'Sowhollow', -238, 260, 58, [2, 3], 'A burnt farm in low ground, brambles, and a great deal of snoring. Something has been buried here, and it was not the sows.'),
  orchard: area('orchard', 'Cobb\'s Orchard', -12, 258, 64, [3, 3], 'Rows of apple trees, and five old ones, each with a name on it, and a widow who talks to them.'),
  hives: area('hives', 'Fell\'s Hives', -258, 146, 46, [3, 3], 'Straw hives on sunny terraces. Keep your voice down. They have had news.'),
  smoulder: area('smoulder', 'The Smoulder', 238, 196, 48, [4, 4], 'Smoke that keeps low, from a fire nobody will own to.'),
  farshore: area('farshore', 'The Far Shore', 276, 72, 34, [5, 5], 'A strip of shingle under the cliffs. The ferry stopped here, and so did the ferrywoman.'),
  tithepost: area('tithepost', 'The Tithe Post', -96, -52, 58, [6, 7], 'White handprints on grey cloth. They weigh what comes in, and write down who carried it.'),
  lookout: area('lookout', 'The Lookout', 196, -90, 54, [8, 8], 'From up here one sees both roads, the lake, and who is on them. Somebody is being paid to.'),
  highfold: area('highfold', 'Highfold', -212, -254, 58, [8, 8], 'A sheepfold with no sheep in it. Somebody has swept the hearth, and hung things in the walls.'),
  wagonroad: area('wagonroad', 'The Paymaster\'s Camp', 150, -258, 56, [9, 9], 'Where the wagons stop on their way over the rim. There are cages, and a man with a cash box.'),
};
export const AREA_IDS = Object.keys(AREAS) as AreaId[];

// ── Outlines ────────────────────────────────────────────────────────────────────

/** Corners of something laid out by hand, in metres from its middle, once around. */
export type Outline = readonly (readonly [dx: number, dz: number])[];
/** Metres to the edge of an outline around (cx, cz): negative inside. */
export function beyond(outline: Outline, x: number, z: number): number {
  let best = Infinity, inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[j]!, b = outline[i]!, ax = a[0], az = a[1], bx = b[0], bz = b[1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), ox = x - ax - dx * t, oz = z - az - dz * t;
    best = Math.min(best, ox * ox + oz * oz);
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return Math.sqrt(best) * (inside ? -1 : 1);
}

/** The palisade of Larkwell: nobody measured it, it went up along the backs of whatever houses stood there. */
const TOWN_WALL: Outline = [[-12, -48], [12, -48], [32, -43], [45, -28], [48, -11], [48, 12], [54, 29], [41, 46], [19, 57], [-3, 51], [-25, 58], [-45, 44], [-48, 12], [-48, -11], [-53, -29], [-35, -46]];
export const TOWN = { x: AREAS.larkwell.x, z: AREAS.larkwell.z, /** The palisade. */ outline: TOWN_WALL, /** About how far that is from the middle. */ wall: 48, /** Enemies never come this close. */ safe: 60 } as const;
/** Metres outside the town wall; negative within. */
export const townDistance = (x: number, z: number): number => beyond(TOWN_WALL, x - TOWN.x, z - TOWN.z);
/** It lies across the road like a bolt across a door: long from west to east, and nobody has bothered much about the side that looks home. */
export const NORTHWATCH_WALL: Outline = [[-42, 8], [-24, 19], [13, 21], [36, 13], [43, -1], [34, -10], [16, -26], [-24, -17], [-44, -7]];
export const NORTHWATCH_SAFE = 32;

/** How an area lies in the land: how much longer than wide it is, which way its long side points, and how ragged its edge. */
const LIE: Readonly<Record<AreaId, readonly [long: number, turn: number, ragged: number]>> = {
  larkwell: [1, 0, 0], goldmeadow: [1.42, 2.05, 0.16], southwood: [1.3, 1.25, 0.2], stillmere: [1.3, 0.2, 0.12], crossways: [1.6, 0.1, 0.16], candlepit: [1.12, 1.2, 0.14],
  webwood: [1.2, 0.75, 0.22], northwatch: [1.7, 1.57, 0.06], redsash: [1.3, 1.6, 0.18], barrowfield: [1.24, 0.9, 0.18], thornkeep: [1.35, 0.15, 0.18], dawnroad: [1.4, 1.5, 0.1],
  sowhollow: [1.3, 1.3, 0.22], orchard: [1.7, 1.62, 0.12], hives: [1.3, 0.2, 0.16], smoulder: [1.25, 1.2, 0.2], farshore: [2.3, 0.05, 0.1], tithepost: [1.3, 1.45, 0.2], lookout: [1.4, 1.35, 0.18], highfold: [1.25, 1.1, 0.2], wagonroad: [1.3, 0.2, 0.2],
};
const lobes = (a: number, seed: number): number => 0.42 * Math.sin(a * 2 + seed) + 0.34 * Math.sin(a * 3 + seed * 2.3) + 0.24 * Math.sin(a * 5 - seed * 1.7);
/** Metres from the middle of an area to its edge, in the direction `angle` (0 = south, a quarter turn = east). */
export function areaEdge(id: AreaId, angle: number): number {
  const a = AREAS[id], [long, turn, ragged] = LIE[id], c = Math.cos(angle - turn), s = Math.sin(angle - turn), k = Math.sqrt(long);
  return (a.r / Math.hypot(c / k, s * k)) * (1 + ragged * lobes(angle, a.x * 0.13 + a.z * 0.07));
}
/** 0 in the middle of an area, 1 at its edge. */
export function areaReach(id: AreaId, x: number, z: number): number {
  if (id === 'larkwell') return Math.max(0, 1 + (townDistance(x, z) - 10) / 58);
  const dx = x - AREAS[id].x, dz = z - AREAS[id].z;
  return Math.hypot(dx, dz) / areaEdge(id, Math.atan2(dx, dz));
}

/** The area somebody is in, the closest first. Null: open country. */
/** Everybody who lives here is two levels above him, or more. */
export const isOverHead = (x: number, z: number, level: number): boolean => { const a = areaAt(x, z), l = a && AREAS[a].levels; return !!l && l[0] >= level + 2; };
export function areaAt(x: number, z: number): AreaId | null {
  let best: AreaId | null = null, bestD = Infinity;
  for (const id of AREA_IDS) {
    const a = AREAS[id];
    if (Math.abs(x - a.x) > a.r * 1.7 || Math.abs(z - a.z) > a.r * 1.7) continue;
    const d = areaReach(id, x, z);
    if (d <= 1 && d < bestD) { best = id; bestD = d; }
  }
  return best;
}

// ── Roads ───────────────────────────────────────────────────────────────────────

/** `y`: how high the road runs there. The land is cut and banked to meet it, not the other way round. */
type P = { x: number; z: number; y: number };
/** Bends rounded off, uphill and downhill as well, with a point about every six metres. */
function curve(pts: readonly P[]): P[] {
  const out: P[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(pts.length - 1, i + 2)]!;
    const n = Math.max(2, Math.round(Math.hypot(c.x - b.x, c.z - b.z) / 6));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (p: keyof P) => 0.5 * (2 * b[p] + (c[p] - a[p]) * t + (2 * a[p] - 5 * b[p] + 4 * c[p] - d[p]) * t2 + (3 * b[p] - a[p] - 3 * c[p] + d[p]) * t3);
      out.push({ x: f('x'), z: f('z'), y: f('y') });
    }
  }
  out.push(pts.at(-1)!);
  return out;
}
export interface ValeRoad { /** Half the width of the trodden ground. */ half: number; points: readonly P[] }
const road = (half: number, ...p: [x: number, z: number, y: number][]): ValeRoad => ({ half, points: curve(p.map(([x, z, y]) => ({ x, z, y }))) });

/** Where one of them goes over the Lark (BRIDGES) it runs straight for as long as the bridge is. */
export const VALE_ROADS: readonly ValeRoad[] = [
  // North: out of the gate, through the cut between the ridges, and up the scarp to Northwatch.
  road(2.6, [0, 108, 8], [0, 72, 8], [-4.7, 58, 7.2], [-5.5, 50.4, 6.6], [-5.9, 41.6, 6.5], [-6.3, 32.8, 6.5], [-5.8, 26, 6.8], [4, 5, 8], [-2, -35, 12], [10, -72, 20], [14, -98, 24]),
  road(2.2, [14, -98, 24], [44, -122, 26.5], [70, -138, 28.8], [92, -137, 30], [99, -146, 31.4], [98, -160, 32]),
  // The castle road goes up in one long climb along the shoulder of the crag.
  road(2.0, [14, -98, 24], [-6, -138, 27], [-24, -172, 33], [-5, -192, 40], [-17, -206, 45.5], [-32, -216, 51], [-35.4, -228, 54], [-36, -243, 54]),
  road(2.0, [92, -137, 30], [116, -128, 29], [162, -142, 33], [196, -164, 36], [216, -172, 37]),
  // West: past the farms, and up to the quarry on its shelf.
  road(2.6, [-12, 120, 8], [-48, 120, 8], [-86, 106, 7], [-130, 80, 11], [-168, 58, 17], [-198, 46, 14.5]),
  road(2.2, [-86, 106, 7], [-112, 146, 5.5], [-140, 170, 5], [-150, 192, 5]),
  road(1.8, [-168, 58, 17], [-190, 0, 21], [-192, -48, 19], [-184, -84, 12], [-166, -106, 10], [-150, -114, 10.5]),
  // East: down to the lake and out through the hills.
  road(2.6, [12, 120, 8], [48, 120, 8], [92, 112, 9], [150, 102, 6], [208, 126, 8], [262, 138, 14], [318, 140, 17]),
  road(1.7, [150, 102, 6], [154.2, 96.9, 4.8], [158.6, 91.2, 3.95], [163, 85.5, 3.1], [172, 68, 1.8]),
  // The village street, along the water, both ways.
  road(1.6, [172, 68, 1.8], [171, 50, 1.9], [173, 34, 2.1], [175, 18, 2.6]),
  road(1.5, [172, 68, 1.8], [179, 85.6, 1.95], [181.7, 92.8, 2.0], [184.4, 100, 2.15], [187.4, 105.4, 2.7], [200, 119, 6], [208, 126, 8]),
  road(2.0, [92, 112, 9], [104, 152, 11], [114, 184, 13]),
  // Tracks: made by feet and by whatever people had to push. To the orchard, into Sowhollow, up to the hives, through the wood to the charcoal burners.
  road(1.2, [-112, 146, 5.5], [-90, 172, 6.2], [-76, 198, 7], [-52, 224, 8.5], [-22, 247, 11.5]),
  road(1.2, [-128, 158, 5.2], [-122, 168, 8], [-114, 171, 11.4]),
  // From tree to tree: through the orchard, over to the Old Oak, and back out where the trapper lives.
  road(1.1, [-22, 247, 11.5], [2, 251, 12.4], [22, 258, 12.6], [54, 254, 13], [92, 244, 14], [124, 240, 16], [143, 237, 17]),
  road(1.2, [114, 184, 13], [128, 204, 14.6], [136, 222, 16.2], [143, 237, 17]),
  road(1.0, [143, 237, 17], [148.4, 249.4, 18], [160, 255.4, 18.6], [176, 254, 20], [194, 244, 20.6], [204, 226, 20.4], [203, 206, 20], [192, 194, 20]),
  // Into the wood, as far as the hollow lets one.
  road(1.1, [-184, -84, 12], [-190, -110, 9.4], [-204, -136, 9.4], [-214, -152, 9.8]),
  road(1.1, [-150, 192, 5], [-149, 208, 5.4], [-174, 224, 6], [-204, 240, 6.6], [-215, 246, 4.8], [-226, 253, 3.4]),
  road(1.1, [-168, 58, 17], [-196, 92, 16.5], [-226, 118, 15], [-247, 138, 14]),
  road(1.1, [114, 184, 13], [150, 196, 15], [192, 194, 20], [230, 197, 22]),
  // Up through the scarp to the Tithe Post; along the hill to the Lookout; over the bare upland to Highfold.
  road(1.4, [-2, -35, 12], [-34, -47, 18], [-62, -51, 22], [-88, -51, 23]),
  road(1.1, [116, -128, 29], [150, -108, 30.5], [186, -91, 32]),
  road(1.0, [42, -124, 26.4], [42, -148, 29], [46, -170, 31.5], [44, -181, 32]),
  road(1.1, [-24, -172, 33], [-72, -192, 30], [-118, -212, 28.5], [-158, -229, 27], [-186, -238, 25], [-198, -235, 25.2], [-211, -241, 25.4]),
  // The wagon road: from the Redsash north, and through a cut in the rim to wherever they are paid from.
  road(1.9, [116, -128, 29], [137, -152, 31.5], [142, -180, 33.5], [145, -205, 38], [150, -232, 43], [153, -262, 45.5], [160, -290, 48], [164, -311, 52]),
];
const segments = VALE_ROADS.flatMap((r) => r.points.slice(1).map((p, i) => ({ ax: r.points[i]!.x, az: r.points[i]!.z, ay: r.points[i]!.y, bx: p.x, bz: p.z, by: p.y, half: r.half })));

/** Farther from any road than this and the answer is this: nobody asks beyond. */
export const ROAD_FAR = 32;
const BUCKET = 16;
type Segment = (typeof segments)[number];
const bucketKey = (x: number, z: number): number => Math.floor(x / BUCKET) * 4096 + Math.floor(z / BUCKET);
let buckets: Map<number, Segment[]> | null = null;
/** Every segment under each square of the map it could matter to. */
function sortedByPlace(): Map<number, Segment[]> {
  const out = new Map<number, Segment[]>();
  for (const s of segments) {
    const reach = ROAD_FAR + s.half;
    for (let x = Math.min(s.ax, s.bx) - reach; x < Math.max(s.ax, s.bx) + reach + BUCKET; x += BUCKET) for (let z = Math.min(s.az, s.bz) - reach; z < Math.max(s.az, s.bz) + reach + BUCKET; z += BUCKET) {
      const k = bucketKey(x, z), list = out.get(k);
      if (list) list.push(s); else out.set(k, [s]);
    }
  }
  return out;
}

/** Metres to the edge of the nearest road, at most ROAD_FAR; negative on it. */
export function valeRoadDistance(x: number, z: number): number {
  let best = ROAD_FAR;
  const near = (buckets ??= sortedByPlace()).get(bucketKey(x, z));
  if (!near) return best;
  for (let i = 0; i < near.length; i++) {
    const s = near[i]!, dx = s.bx - s.ax, dz = s.bz - s.az;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz))), ox = x - s.ax - dx * t, oz = z - s.az - dz * t;
    best = Math.min(best, Math.sqrt(ox * ox + oz * oz) - s.half);
  }
  return best;
}

/** The nearest point of a road's middle, which way the road runs there, and half its width. Null: none within `reach` metres. */
export function valeRoadLine(x: number, z: number, reach = 6): { x: number; z: number; yaw: number; half: number; d: number } | null {
  let best: { x: number; z: number; yaw: number; half: number; d: number } | null = null;
  for (const s of (buckets ??= sortedByPlace()).get(bucketKey(x, z)) ?? []) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz))), px = s.ax + dx * t, pz = s.az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d <= reach && (best === null || d < best.d)) best = { x: px, z: pz, yaw: Math.atan2(dx, dz), half: s.half, d };
  }
  return best;
}

/** How high the roads run around a point: the nearest counts most, and where two meet they agree. Null: none near. */
export function valeRoadLevel(x: number, z: number): number | null {
  let sum = 0, weight = 0;
  for (const s of (buckets ??= sortedByPlace()).get(bucketKey(x, z)) ?? []) {
    const dx = s.bx - s.ax, dz = s.bz - s.az;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz))), ox = x - s.ax - dx * t, oz = z - s.az - dz * t, d2 = ox * ox + oz * oz;
    const w = 1 / ((d2 + 1) * (d2 + 1));
    sum += (s.ay + (s.by - s.ay) * t) * w; weight += w;
  }
  return weight > 0 ? sum / weight : null;
}

export const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ── Water ───────────────────────────────────────────────────────────────────────

/** Height of the lake's surface. */
export const WATER_Y = 0;
export const LAKE = { x: 232, z: 48, rx: 46, rz: 56 } as const;
/** Where the water ends before Stillmere, from the north round to the south: the bay the hamlet was built on, with its docks in it and the Lark running into it. */
const BAY: readonly (readonly [x: number, z: number])[] = [[188.4, 24], [187.4, 31], [185.4, 41], [184, 51], [183.6, 60], [184, 70], [183.8, 80], [186.4, 88], [190.6, 97], [196.4, 104], [206, 108.4], [218, 110.4]];
/** The water's edge lies where lakeAt() says this. */
const EDGE = 0.907;
const bay = BAY.map(([x, z]) => ({ a: Math.atan2(x - LAKE.x, z - LAKE.z), w: Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) / EDGE }));
/** How far the shore is pushed out in this direction before the hamlet, and how much that counts there: all of it in the bay, nothing a little beside it. */
function inBay(a: number, wobble: number): number {
  const first = bay[0]!, last = bay[bay.length - 1]!; if (a < first.a - 0.24 || a > last.a + 0.24) return wobble;
  if (a <= first.a) return wobble + (first.w - wobble) * smooth(first.a - 0.24, first.a, a); if (a >= last.a) return wobble + (last.w - wobble) * (1 - smooth(last.a, last.a + 0.24, a));
  let i = 1; while (bay[i]!.a < a) i++; const p = bay[i - 1]!, q = bay[i]!; return p.w + (q.w - p.w) * smooth(p.a, q.a, a);
}
/** 0 in the middle of the lake, 1 at its shore. The shore wobbles, so it reads as one. */
export function lakeAt(x: number, z: number): number {
  const a = Math.atan2(x - LAKE.x, z - LAKE.z);
  // Coves and headlands everywhere but at the hamlet, where the docks have to reach the water.
  const wild = 1 - Math.exp(-(((a + 1.5) / 0.62) ** 2));
  const wobble = 1 + 0.07 * Math.sin(a * 3 + 1.1) + 0.05 * Math.sin(a * 5 - 0.6) + 0.03 * Math.sin(a * 9 + 2) + wild * (0.17 * Math.sin(a * 2 + 0.5) + 0.1 * Math.sin(a * 4 + 2.4));
  return Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) / inBay(a, wobble);
}
/** Beyond this it is too deep to wade. Closed off by colliders tagged 'deepwater', which show as nothing but water. */
export const DEEP = 0.76;

// ── Shapes other parts of the vale are cut to ───────────────────────────────────


/** The floor of the quarry: they followed the good stone wherever it went. The road comes down from the east. */
const QUARRY_FLOOR: Outline = [[27, 3], [29, 22], [21, 33], [18, 49], [3, 56], [-14, 47], [-18, 31], [-31, 17], [-34, -6], [-24, -23], [-28, -38], [-13, -51], [4, -47], [10, -32], [24, -21], [31, -9]];
export const QUARRY = { x: -230, z: 34, floor: QUARRY_FLOOR, /** Metres from the edge of the floor to the top of the rim. */ rim: 10, /** Where the ramp comes in, and which way it goes up. */ mouth: [28, 12.5], up: [0.936, 0.351] } as const;
/** Metres outside the quarry's floor; negative on it. */
export const quarryDistance = (x: number, z: number): number => beyond(QUARRY_FLOOR, x - QUARRY.x, z - QUARRY.z);
/** The first gallery: in through the west side of the pit, one bend, a chamber, and a drift that ends where the roof came down. */
export const GALLERY = { way: [[-255.5, 21.6], [-270.4, 12.8], [-283, 13.4]] as const, chamber: { x: -285, z: 13.4, r: 7.4 }, drift: [[-285, 13.4], [-287.6, -1.5]] as const } as const;
const besideLine = (a: readonly [number, number], b: readonly [number, number], x: number, z: number): number => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
/** Metres outside its floor; negative on it. Far off it only says that it is far. */
export function galleryDistance(x: number, z: number): number {
  const { way, chamber: c, drift } = GALLERY;
  if (x < -300 || x > -245 || z < -14 || z > 32) return 20;
  const a = Math.atan2(x - c.x, z - c.z);
  return Math.min(besideLine(way[0], way[1], x, z) - 2.9, besideLine(way[1], way[2], x, z) - 2.9, Math.hypot(x - c.x, z - c.z) - c.r * (1 + 0.1 * Math.sin(a * 3 + 1)), besideLine(drift[0], drift[1], x, z) - 2.3);
}
/** The walls of Thornkeep, which took the shape of the rock they stand on. */
const KEEP_WALL: Outline = [[-15, 34.3], [16.3, 34.9], [32.4, 22.8], [38.4, 1.2], [30, -22.8], [12, -37.2], [-13.2, -33.6], [-33.6, -25.2], [-36, 1.2], [-30, 21.6]];
export const KEEP = { x: -36, z: -260, outline: KEEP_WALL, /** Where the gate is, from the middle. */ gate: [0.6, 34.62] } as const;
/** Metres outside the castle walls; negative within. */
export const keepDistance = (x: number, z: number): number => beyond(KEEP_WALL, x - KEEP.x, z - KEEP.z);
/** Long barrows: middle, half their length and half their width, and which way they lie. The door is at the end that looks at the middle of the field. */
export interface Barrow { x: number; z: number; long: number; wide: number; turn: number }
export const BARROWS: readonly Barrow[] = [{ x: 236, z: -212, long: 13, wide: 7, turn: -0.2 }, { x: 266, z: -184, long: 11, wide: 6.5, turn: 1.25 }, { x: 256, z: -146, long: 10, wide: 6, turn: 2.35 }, { x: 203, z: -208, long: 10, wide: 5.5, turn: 0.62 }, { x: 286, z: -158, long: 10, wide: 6, turn: 1.9 }, { x: 238, z: -246, long: 12, wide: 6.5, turn: 0.35 }];
/** 0 on the crown of a barrow, 1 at its foot. */
export function barrowReach(b: Barrow, x: number, z: number): number {
  const dx = x - b.x, dz = z - b.z, s = Math.sin(b.turn), c = Math.cos(b.turn);
  return Math.hypot((dx * s + dz * c) / b.long, (dx * c - dz * s) / b.wide);
}

/** Is this on the ramp into the quarry: 1 in its middle, 0 beside it. */
export function onRamp(x: number, z: number): number {
  const dx = x - QUARRY.x - QUARRY.mouth[0], dz = z - QUARRY.z - QUARRY.mouth[1], along = dx * QUARRY.up[0] + dz * QUARRY.up[1], across = Math.abs(dx * QUARRY.up[1] - dz * QUARRY.up[0]);
  return (1 - smooth(3.6, 8.5, across)) * smooth(-22, -12, along);
}
