import { AREA_IDS, areaAt, AREAS, areaEdge, areaReach, BROOK, keepDistance, lakeAt, PEOPLE, PERSON_IDS, quarryDistance, TOWN, townDistance, VALE_BOUNDS as B, VALE_ROADS, valeGround, valeRoadDistance, type AreaId, type PersonId, type ValeGround } from '@frontier/shared';
import { areaOf, contours } from './contour.ts';
import { shaky, type P } from './geometry.ts';

/** Drawn at one unit per metre, like the map of the frontier: x to the right, north up. */
export const VALE_W = B.maxX - B.minX, VALE_H = B.maxZ - B.minZ;
export const toVale = (x: number, z: number): P => ({ x: x - B.minX, y: z - B.minZ });
export const areaPoint = (id: AreaId): P => toVale(AREAS[id].x, AREAS[id].z);

/** The name stands here, in metres from the middle of its area: off the buildings, the lake and the road. */
const NAME_AT: Readonly<Record<AreaId, readonly [number, number]>> = {
  larkwell: [0, 60], goldmeadow: [-6, 44], southwood: [6, -8], stillmere: [-42, 58], crossways: [0, 6], candlepit: [2, 54], webwood: [-6, 8], northwatch: [0, 27], redsash: [6, 34], barrowfield: [0, 36], thornkeep: [0, 38], dawnroad: [-38, 24],
  sowhollow: [0, 22], orchard: [0, 20], hives: [6, 16], smoulder: [0, 18], farshore: [0, 30], tithepost: [0, 20], lookout: [0, 18], highfold: [2, 20], wagonroad: [0, 22],
};
export const namePoint = (id: AreaId): P => { const p = areaPoint(id), [dx, dz] = NAME_AT[id]; return { x: p.x + dx, y: p.y + dz }; };

/** The area a goal belongs to: the one it lies in, or else the nearest. */
export const areaAtGoal = (x: number, z: number): AreaId => areaAt(x, z) ?? AREA_IDS.reduce((a, b) => (areaReach(a, x, z) <= areaReach(b, x, z) ? a : b));

// ── What the ground looks like from above ───────────────────────────────────────

const STEP = 8, COLS = VALE_W / STEP + 1, ROWS = VALE_H / STEP + 1;
export type Wash = 'forest' | 'pine' | 'heath' | 'web' | 'farm' | 'grave' | 'blight' | 'lake';
let grid: { g: ValeGround; lake: number }[] | null = null;
const samples = () => (grid ??= Array.from({ length: COLS * ROWS }, (_, k) => { const x = B.minX + (k % COLS) * STEP, z = B.minZ + Math.floor(k / COLS) * STEP; return { g: valeGround(x, z), lake: 1 - lakeAt(x, z) }; }));

/** Outlines of one kind of ground, with an unsteady hand. Specks are left out. The lake: 0 at its shore, 1 in its middle. */
export function washOf(kind: Wash, level = kind === 'lake' ? 0 : 0.5): P[][] {
  const s = samples();
  return contours(COLS, ROWS, (i, j) => { const c = s[j * COLS + i]!; return kind === 'lake' ? c.lake : c.g[kind]; }, level)
    .filter((l) => areaOf(l) > 12).map((l) => l.map((p) => { const q = { x: p.x * STEP, y: p.y * STEP }; return kind === 'lake' ? q : shaky(q); }));
}

/** The Lark, from its spring to the lake. */
export const valeBrook: readonly P[] = BROOK.map((p) => toVale(p.x, p.z));
export const valeRoads: readonly { half: number; points: P[] }[] = VALE_ROADS.map((r) => ({ half: r.half, points: r.points.map((p) => toVale(p.x, p.z)) }));

/** The rose and the scale lie on land without a mark. */
export const PLATES = [{ x: 590, y: 574, w: 34, h: 46 }, { x: 192, y: 616, w: 64, h: 18 }] as const;

/** The rim of the vale: where a cartographer puts mountains. Back to front. */
export function peaks(): (P & { s: number })[] {
  const out: (P & { s: number })[] = [], put = (x: number, z: number, i: number) => { if (valeRoadDistance(x, z) > 20 && keepDistance(x, z) > 14) out.push({ ...toVale(x, z), s: 0.95 + 0.6 * Math.abs(Math.sin(i * 12.9898)) }); };
  const n = 21;
  for (let i = 0; i < n; i++) {
    const off = 20 + 9 * Math.sin(i * 7.7), along = ((i / (n - 1)) * 2 - 1 + 0.02 * Math.sin(i * 3.1)) * 300;
    put(along, B.minZ + off + 6, i); put(along, B.maxZ - off + 4, i + 60);
    put(B.minX + off, along, i + 120); put(B.maxX - off, along, i + 180);
  }
  return out.filter((p, i) => out.findIndex((o) => Math.hypot(o.x - p.x, o.y - p.y) < 20) === i && !PLATES.some((c) => Math.abs(p.x - c.x) < c.w + 12 && Math.abs(p.y - c.y) < c.h + 14)).sort((a, b) => a.y - b.y);
}

/** Where a name or a landmark needs the paper: nothing is dotted in there. */
export function isKeptFree(p: P): boolean {
  const wx = p.x + B.minX, wz = p.y + B.minZ;
  if (townDistance(wx, wz) < 8 || quarryDistance(wx, wz) < 16) return true;
  if (PLATES.some((c) => Math.abs(p.x - c.x) < c.w && Math.abs(p.y - c.y) < c.h)) return true;
  return AREA_IDS.some((id) => { const n = namePoint(id); return Math.abs(n.x - p.x) < 50 && p.y > n.y - 9 && p.y < n.y + 26; });
}

// ── People ──────────────────────────────────────────────────────────────────────

export const personPoint = (id: PersonId): P => toVale(PEOPLE[id].x, PEOPLE[id].z);
export const townsfolk: readonly PersonId[] = PERSON_IDS.filter((id) => PEOPLE[id].area === 'larkwell');

/** Moves marks apart that would cover each other, as little as possible. The first in the list gives way least. */
export function spread<T extends P>(marks: readonly T[], gap: number): T[] {
  const out = marks.map((m) => ({ ...m }));
  for (let round = 0; round < 24; round++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) for (let k = i + 1; k < out.length; k++) {
      const a = out[i]!, b = out[k]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= gap - 0.01) continue;
      const push = gap - d, ux = d > 0.01 ? dx / d : Math.cos(k), uy = d > 0.01 ? dy / d : Math.sin(k), mine = i === 0 ? 0.25 : 0.5;
      a.x -= ux * push * mine; a.y -= uy * push * mine; b.x += ux * push * (1 - mine); b.y += uy * push * (1 - mine);
      moved = true;
    }
    if (!moved) break;
  }
  return out;
}

/** The outline of an area on the map, `k` times as wide. The town's is its wall. */
export function areaLoop(id: AreaId, k: number): P[] {
  const c = areaPoint(id);
  if (id === 'larkwell') return TOWN.outline.map(([dx, dz]) => ({ x: c.x + dx * k * 1.08, y: c.y + dz * k * 1.08 }));
  return Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, d = areaEdge(id, a) * k; return { x: c.x + Math.sin(a) * d, y: c.y + Math.cos(a) * d }; });
}
/** Edge of the unknown: the area's own outline, drawn by somebody who has never been there. */
export function fogRing(id: AreaId): P[] {
  const seed = AREAS[id].x * 0.1;
  return areaLoop(id, 1.05).map((p, i) => { const w = 2.5 * Math.sin(i * 1.7 + seed); return { x: Math.max(12, Math.min(VALE_W - 12, p.x + w)), y: Math.max(12, Math.min(VALE_H - 12, p.y - w)) }; });
}
