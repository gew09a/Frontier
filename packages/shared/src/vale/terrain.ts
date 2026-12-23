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
  goldmeadow: area('goldmeadow', 'Goldmeadow Farms', -152, 186, 68, [1, 2], 'The last wheat in the vale. Boars have been at the graves behind the barn.'),
  southwood: area('southwood', 'The Southwood', 138, 226, 70, [1, 3], 'Old oaks and no birdsong. Wolves hunt under them, bears further in.'),
  stillmere: area('stillmere', 'Stillmere', 212, 52, 68, [3, 4], 'A cold lake with an empty dock. Boglings sit along the shore at dusk.'),
  crossways: area('crossways', 'The Old North Road', 2, -12, 58, [2, 3], 'Burnt carts on both sides. Wolves have learned to wait here.'),
  candlepit: area('candlepit', 'Candlepit Quarry', -226, 38, 64, [3, 5], 'Forty men went down. There are lights in the tunnels, and they aren\'t miners.'),
  webwood: area('webwood', 'The Webwood', -186, -126, 82, [4, 6], 'Dark pines strung with silk, and things hanging in it.'),
  northwatch: area('northwatch', 'Northwatch Camp', 14, -98, 24, null, 'What\'s left of the town watch holds the road here.'),
  redsash: area('redsash', 'Redsash Hold', 98, -172, 64, [5, 7], 'Deserters in a broken tower, wearing what they took from the dead.'),
  barrowfield: area('barrowfield', 'The Barrowfield', 228, -176, 74, [6, 7], 'The dead of three wars. Somebody is calling the roll.'),
  thornkeep: area('thornkeep', 'Thornkeep', -36, -256, 58, [7, 8], 'A ruined castle. Its last lord never left his chair.'),
  dawnroad: area('dawnroad', 'The Dawnhold Road', 296, 140, 26, null, 'East, out of the vale, to Dawnhold and the burning frontier.'),

  sowhollow: area('sowhollow', 'Sowhollow', -238, 260, 44, [1, 2], 'Low ground, brambles, and a great deal of snoring. Something has been buried here, and it was not the sows.'),
  orchard: area('orchard', 'Cobb\'s Orchard', -12, 258, 40, [1, 2], 'Five old trees, each with a name on it, and a widow who talks to them.'),
  hives: area('hives', 'Fell\'s Hives', -258, 146, 30, [2, 3], 'Straw hives on a sunny shelf. Keep your voice down. They have had news.'),
  smoulder: area('smoulder', 'The Smoulder', 238, 196, 34, [2, 3], 'Smoke that keeps low, from a fire nobody will own to.'),
  farshore: area('farshore', 'The Far Shore', 278, 72, 28, [3, 4], 'A strip of shingle under the cliffs. The ferry stopped here, and so did the ferrywoman.'),
  tithepost: area('tithepost', 'The Tithe Post', -96, -52, 44, [4, 5], 'White handprints on grey cloth. They weigh what comes in, and write down who carried it.'),
  lookout: area('lookout', 'The Lookout', 196, -90, 42, [4, 5], 'From up here one sees both roads, the lake, and who is on them. Somebody is being paid to.'),
  highfold: area('highfold', 'Highfold', -212, -254, 42, [5, 6], 'A sheepfold with no sheep in it. Somebody has swept the hearth, and hung things in the walls.'),
  wagonroad: area('wagonroad', 'The Paymaster\'s Camp', 150, -258, 42, [6, 7], 'Where the wagons stop on their way over the rim. There are cages, and a man with a cash box.'),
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
export const NORTHWATCH_WALL: Outline = [[-7, 17.2], [7.6, 16.8], [19.5, 7], [16.6, -6.5], [10.2, -14.3], [-4.2, -17.2], [-12.8, -12.2], [-21, -1], [-16.5, 11.5]];
export const NORTHWATCH_SAFE = 19;

/** How an area lies in the land: how much longer than wide it is, which way its long side points, and how ragged its edge. */
const LIE: Readonly<Record<AreaId, readonly [long: number, turn: number, ragged: number]>> = {
  larkwell: [1, 0, 0], goldmeadow: [1.34, 2.05, 0.2], southwood: [1.3, 1.25, 0.24], stillmere: [1.16, 0.3, 0.16], crossways: [1.5, 0.12, 0.2], candlepit: [1.3, -0.1, 0.2],
  webwood: [1.22, 0.75, 0.26], northwatch: [1.1, 1.2, 0.08], redsash: [1.3, 1.95, 0.22], barrowfield: [1.24, 0.7, 0.24], thornkeep: [1.2, 0.35, 0.24], dawnroad: [1.35, 1.5, 0.1],
  sowhollow: [1.3, 1.3, 0.24], orchard: [1.25, 1.7, 0.18], hives: [1.3, 0.4, 0.18], smoulder: [1.25, 0.2, 0.22], farshore: [2.1, 0.08, 0.12], tithepost: [1.3, 1.45, 0.22], lookout: [1.4, 1.35, 0.2], highfold: [1.25, 1.1, 0.24], wagonroad: [1.3, 0.3, 0.22],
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

export const VALE_ROADS: readonly ValeRoad[] = [
  // North: out of the gate, through the cut between the ridges, and up the scarp to Northwatch.
  road(2.6, [0, 108, 8], [0, 72, 8], [-6, 40, 6.5], [4, 5, 8], [-2, -35, 12], [10, -72, 20], [14, -98, 24]),
  road(2.2, [14, -98, 24], [44, -122, 26.5], [72, -140, 29], [98, -150, 31]),
  // The castle road goes up in one long climb along the shoulder of the crag.
  road(2.0, [14, -98, 24], [-6, -138, 27], [-24, -172, 33], [-7, -200, 38.5], [-24, -214, 43.5], [-35, -231, 48], [-36, -243, 48]),
  road(2.0, [72, -140, 29], [116, -128, 29], [162, -142, 33], [196, -164, 36], [216, -172, 37]),
  // West: past the farms, and up to the quarry on its shelf.
  road(2.6, [-12, 120, 8], [-48, 120, 8], [-86, 106, 7], [-130, 80, 11], [-168, 58, 17], [-198, 46, 14.5]),
  road(2.2, [-86, 106, 7], [-112, 146, 5.5], [-140, 170, 5], [-150, 192, 5]),
  road(1.8, [-168, 58, 17], [-190, 0, 21], [-192, -48, 19], [-184, -84, 12]),
  // East: down to the lake and out through the hills.
  road(2.6, [12, 120, 8], [48, 120, 8], [92, 112, 9], [150, 102, 6], [208, 126, 8], [262, 138, 14], [318, 140, 17]),
  road(2.0, [150, 102, 6], [164, 84, 3], [172, 68, 1.8]),
  road(2.0, [92, 112, 9], [104, 152, 11], [114, 184, 13]),
  // Tracks: made by feet and by whatever people had to push. To the orchard, into Sowhollow, up to the hives, through the wood to the charcoal burners.
  road(1.2, [-112, 146, 5.5], [-84, 188, 6.5], [-52, 224, 8.5], [-22, 247, 11.5]),
  road(1.1, [-150, 192, 5], [-149, 208, 5.4], [-174, 224, 6], [-204, 240, 6.8], [-224, 251, 7.5]),
  road(1.1, [-168, 58, 17], [-196, 92, 16.5], [-226, 118, 15], [-247, 138, 14]),
  road(1.1, [114, 184, 13], [150, 196, 15], [192, 194, 20], [230, 197, 22]),
  // Up through the scarp to the Tithe Post; along the hill to the Lookout; over the bare upland to Highfold.
  road(1.4, [-2, -35, 12], [-34, -47, 18], [-62, -51, 22], [-88, -51, 23]),
  road(1.1, [116, -128, 29], [150, -108, 30.5], [186, -91, 32]),
  road(1.1, [-24, -172, 33], [-72, -192, 30], [-118, -212, 28.5], [-158, -229, 27], [-186, -238, 25]),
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

// ── Water ───────────────────────────────────────────────────────────────────────

/** Height of the lake's surface. */
export const WATER_Y = 0;
export const LAKE = { x: 232, z: 48, rx: 46, rz: 56 } as const;
/** 0 in the middle of the lake, 1 at its shore. The shore wobbles, so it reads as one. */
export function lakeAt(x: number, z: number): number {
  const a = Math.atan2(x - LAKE.x, z - LAKE.z);
  // Coves and headlands everywhere but at the hamlet, where the docks have to reach the water.
  const wild = 1 - Math.exp(-(((a + 1.5) / 0.62) ** 2));
  const wobble = 1 + 0.07 * Math.sin(a * 3 + 1.1) + 0.05 * Math.sin(a * 5 - 0.6) + 0.03 * Math.sin(a * 9 + 2) + wild * (0.17 * Math.sin(a * 2 + 0.5) + 0.1 * Math.sin(a * 4 + 2.4));
  return Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) / wobble;
}
/** Beyond this it is too deep to wade. Closed off by colliders tagged 'deepwater', which show as nothing but water. */
export const DEEP = 0.8;

// ── Shapes other parts of the vale are cut to ───────────────────────────────────

export const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The floor of the quarry: they followed the good stone wherever it went. The road comes down from the east. */
const QUARRY_FLOOR: Outline = [[27, 3], [29, 22], [21, 33], [18, 49], [3, 56], [-14, 47], [-18, 31], [-31, 17], [-34, -6], [-24, -23], [-28, -38], [-13, -51], [4, -47], [10, -32], [24, -21], [31, -9]];
export const QUARRY = { x: -230, z: 34, floor: QUARRY_FLOOR, /** Metres from the edge of the floor to the top of the rim. */ rim: 10, /** Where the ramp comes in, and which way it goes up. */ mouth: [28, 12.5], up: [0.936, 0.351] } as const;
/** Metres outside the quarry's floor; negative on it. */
export const quarryDistance = (x: number, z: number): number => beyond(QUARRY_FLOOR, x - QUARRY.x, z - QUARRY.z);
/** The walls of Thornkeep, which took the shape of the rock they stand on. */
const KEEP_WALL: Outline = [[-12.5, 28.6], [13.6, 29.1], [27, 19], [32, 1], [25, -19], [10, -31], [-11, -28], [-28, -21], [-30, 1], [-25, 18]];
export const KEEP = { x: -36, z: -260, outline: KEEP_WALL } as const;
/** Metres outside the castle walls; negative within. */
export const keepDistance = (x: number, z: number): number => beyond(KEEP_WALL, x - KEEP.x, z - KEEP.z);
/** Long barrows: middle, half their length and half their width, and which way they lie. The door is at the end that looks at the middle of the field. */
export interface Barrow { x: number; z: number; long: number; wide: number; turn: number }
export const BARROWS: readonly Barrow[] = [{ x: 236, z: -212, long: 13, wide: 7, turn: -0.2 }, { x: 266, z: -184, long: 11, wide: 6.5, turn: 1.25 }, { x: 256, z: -146, long: 10, wide: 6, turn: 2.35 }, { x: 203, z: -208, long: 10, wide: 5.5, turn: 0.62 }];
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
