import { cos, hypot, sin } from '../exact.ts';
import { CONTINENT_BOUNDS, CONTINENT_CLIMB, type BiomeId, type RegionId, type Site } from '../continent/api.ts';
import { biomeAt, contHeight, contRoadDistance, contSites, contSlope, landInstalled, regionAt, waterAt } from '../continent/index.ts';
import { hashString } from '../rng.ts';
import type { Want } from './draft.ts';
import { PINS } from './pins.ts';

/** Questions about the land that everybody who puts something on it has to ask. */
export interface Spot { x: number; z: number }

/** Deeper than this nobody walks. */
export const WADE = 1.1;
export const depthAt = (x: number, z: number): number => waterAt(x, z)?.depth ?? 0;
export const dry = (x: number, z: number): boolean => depthAt(x, z) < 0.15;
const inside = (x: number, z: number, edge = 60): boolean => x > CONTINENT_BOUNDS.minX + edge && x < CONTINENT_BOUNDS.maxX - edge && z > CONTINENT_BOUNDS.minZ + edge && z < CONTINENT_BOUNDS.maxZ - edge;
/** Can somebody on foot be here? Roads cross water on something. */
export const walkable = (x: number, z: number): boolean => inside(x, z, 4) && (contRoadDistance(x, z) < 0.5 || (depthAt(x, z) < WADE && contSlope(x, z) < CONTINENT_CLIMB * 0.95));
/** Highest minus lowest within `r` metres. What is built there has to swallow it. */
export function unevenness(x: number, z: number, r: number): number {
  let lo = contHeight(x, z), hi = lo;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, h = contHeight(x + sin(a) * r, z + cos(a) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  return hi - lo;
}

const WOODS: ReadonlySet<BiomeId> = new Set(['broadleaf', 'oldgrowth', 'mangrove', 'conifer', 'taiga', 'jungle', 'gloam']);
/** Metres to water, looked for in eight directions; 60 when there is none. */
export function shoreDistance(x: number, z: number): number {
  for (const d of [4, 8, 14, 22, 34, 48]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + d; if (depthAt(x + sin(a) * d, z + cos(a) * d) > 0.3) return d; }
  return 60;
}
/** How much a spot is as somebody wants it, 0 to 1. */
export function fits(want: Want, x: number, z: number): number {
  switch (want) {
    case 'shore': { const d = shoreDistance(x, z); return !dry(x, z) || d > 40 ? 0 : d <= 14 ? 1 : 0.4; }
    case 'shallows': { const d = depthAt(x, z); return d > 0.1 && d < WADE - 0.05 ? 1 : 0; }
    case 'road': { const d = contRoadDistance(x, z); return d < 1 ? 0 : d < 7 ? 1 : Math.max(0, 1 - (d - 7) / 25); }
    case 'offroad': return contRoadDistance(x, z) > 25 ? 1 : 0;
    case 'wood': return WOODS.has(biomeAt(x, z)) ? 1 : 0;
    case 'open': return WOODS.has(biomeAt(x, z)) ? 0 : 1;
    case 'flat': return Math.max(0, 1 - unevenness(x, z, 12) / 4);
    case 'high': case 'low': {
      let sum = 0;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sum += contHeight(x + sin(a) * 70, z + cos(a) * 70); }
      const over = contHeight(x, z) - sum / 8;
      return Math.max(0, Math.min(1, (want === 'high' ? over : -over) / 6));
    }
    default: return biomeAt(x, z) === want ? 1 : 0;
  }
}
export const wants = (w: Want | readonly Want[] | undefined): readonly Want[] => (w === undefined ? [] : typeof w === 'string' ? [w] : w);

const GOLDEN = 2.399963;
/** The best spot within so many metres. `ok` must hold; the wishes are weighed, the first one most, and near is better than far. */
export function seek(at: Spot, within: number, wish: readonly Want[], ok: (x: number, z: number) => boolean, tries = 260): Spot | null {
  let best: Spot | null = null, score = -Infinity;
  for (let i = 0; i < tries; i++) {
    const d = within * Math.sqrt(i / tries), a = i * GOLDEN, x = at.x + sin(a) * d, z = at.z + cos(a) * d;
    const near = -0.35 * (d / Math.max(1, within));
    // What is already worse than the best cannot win any more. Without wishes the first that will do is the nearest.
    if (near + wish.reduce((s, _, k) => s + 1 / (k + 1), 0) <= score || !ok(x, z)) continue;
    const s = near + wish.reduce((sum, w, k) => sum + fits(w, x, z) / (k + 1), 0);
    if (s > score) { score = s; best = { x, z }; }
  }
  return best;
}

// ── The shape of a region, roughly ──────────────────────────────────────────────

const STEP = 128;
export interface Survey { minX: number; maxX: number; minZ: number; maxZ: number; middle: Spot; /** A point every 128 m. */ points: readonly Spot[] }
let surveys: Map<RegionId, Survey> | null = null, surveyedFor: readonly Site[] | null = null;
/** The land can be put in place once (installLand). Whatever was worked out before that is worth nothing after it. */
export const landKey = (): readonly Site[] => contSites();
/** All regions at once, on a coarse grid. Only asks whose land it is: a question about the ground itself would lay down the ground of the whole continent. */
export function surveyOf(region: RegionId): Survey | undefined {
  if (!surveys || surveyedFor !== landKey()) {
    surveyedFor = landKey();
    const found = new Map<RegionId, Spot[]>(), b = CONTINENT_BOUNDS;
    for (let x = b.minX + STEP; x < b.maxX; x += STEP) for (let z = b.minZ + STEP; z < b.maxZ; z += STEP) { const r = regionAt(x, z), l = r && found.get(r); if (l) l.push({ x, z }); else if (r) found.set(r, [{ x, z }]); }
    surveys = new Map([...found].map(([id, points]) => {
      const xs = points.map((p) => p.x), zs = points.map((p) => p.z), mean = (v: readonly number[]): number => v.reduce((n, o) => n + o, 0) / v.length;
      return [id, { points, minX: Math.min(...xs) - STEP, maxX: Math.max(...xs) + STEP, minZ: Math.min(...zs) - STEP, maxZ: Math.max(...zs) + STEP, middle: { x: mean(xs), z: mean(zs) } }];
    }));
  }
  return surveys.get(region);
}
/** Dry and fairly level, and not at the border: what is put there should lie in the country it belongs to. */
const goodGround = (region: RegionId, s: Survey): Spot[] => s.points.filter(({ x, z }) => dry(x, z) && contSlope(x, z, 6) < 0.3 && [[90, 0], [-90, 0], [0, 90], [0, -90]].every(([dx, dz]) => regionAt(x + dx!, z + dz!) === region));

// ── Sites, by name or by kind ───────────────────────────────────────────────────

/** What every region can count on. Where the land offers fewer, a stand-in is found on level ground, far from all the others. */
const PROMISED: readonly (readonly [Site['kind'], number, number])[] = [['town', 1, 60], ['village', 2, 40], ['dungeon', 1, 26], ['camp', 4, 18], ['ruin', 4, 18], ['landmark', 4, 16], ['waystone', 2, 10], ['founding', 1, 60], ['bridge', 1, 12], ['harbour', 1, 20], ['gate', 1, 16]];
let books: Map<RegionId, readonly Site[]> | null = null, bookedFor: readonly Site[] | null = null;
export function sitesOf(region: RegionId): readonly Site[] {
  if (!books || bookedFor !== landKey()) { books = new Map(); bookedFor = landKey(); }
  const known = books.get(region);
  if (known) return known;
  const list = contSites().filter((s) => s.region === region), survey = surveyOf(region);
  let good: Spot[] | null = null;
  if (survey) for (const [kind, n, r] of PROMISED) for (let i = list.filter((s) => sameKind(s, kind)).length; i < n; i++) {
    const name = `${region}_${kind}_${i + 1}`, pin = landInstalled() ? PINS[region]?.sites?.[name] : undefined;
    if (pin) { list.push({ id: name, kind, region, x: pin[0], z: pin[1], yaw: (hashString(name) % 628) / 100, r }); continue; }
    const wish: readonly Want[] = kind === 'bridge' || kind === 'harbour' ? ['shore'] : kind === 'landmark' ? ['high'] : kind === 'town' || kind === 'village' ? ['road', 'flat'] : ['flat'];
    let best: Spot | null = null, far = -Infinity;
    for (const g of good ??= goodGround(region, survey)) {
      // The town in the middle, everything else where nobody is yet.
      const d = list.length === 0 ? -hypot(g.x - survey.middle.x, g.z - survey.middle.z) : Math.min(520, ...list.map((s) => hypot(s.x - g.x, s.z - g.z))) - hypot(g.x - survey.middle.x, g.z - survey.middle.z) * 0.12 + (kind === 'harbour' || kind === 'bridge' ? 700 * fits('shore', g.x, g.z) : 0);
      if (d > far) { far = d; best = g; }
    }
    if (!best) break;
    const at = seek(best, 70, wish, (x, z) => dry(x, z) && regionAt(x, z) === region && contSlope(x, z, 4) < 0.3, 80) ?? best;
    list.push({ id: name, kind, region, x: Math.round(at.x), z: Math.round(at.z), yaw: (hashString(name) % 628) / 100, r });
  }
  // The land has got a bridge of its own since: the stand-in stays all the same, because places lie by it and are called after nothing else.
  if (landInstalled()) for (const [id, [x, z]] of Object.entries(PINS[region]?.sites ?? {})) if (!list.some((s) => s.id === id)) { const kind = id.slice(region.length + 1).replace(/_\d+$/, '') as Site['kind']; list.push({ id, kind, region, x, z, yaw: (hashString(id) % 628) / 100, r: PROMISED.find((p) => p[0] === kind)?.[2] ?? 16 }); }
  books.set(region, list);
  return list;
}
const sameKind = (s: Site, kind: string): boolean => s.kind === kind || (kind === 'town' && s.kind === 'capital');
/** 'drowned_abbey', or 'village#2': the second village of this region. */
export function siteNamed(region: RegionId, name: string): Site | undefined {
  const list = sitesOf(region), exact = list.find((s) => s.id === name) ?? contSites().find((s) => s.id === name);
  if (exact) return exact;
  const [kind, n = '1'] = name.split('#');
  return list.filter((s) => sameKind(s, kind!))[Number(n) - 1];
}
