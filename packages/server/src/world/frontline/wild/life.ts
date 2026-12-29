import { CELL_M, ENEMIES, hashString, kindOfBody, regionAt, type Doing, type EnemyId } from '@frontier/shared';
import { hideOf } from '@frontier/shared/crafts';
import { THE_GROUND, TILE_M, wildTile, type WildGroup, type WildKind } from '@frontier/shared/frontline';
import { addLife, stir, type CellSpawn } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { isDark } from '../../vale/night.ts';

/**
 * The country's own people (shared/src/frontline/wild), brought into the cells like everybody else who lives there. After dark others are about
 * than by day; nobody is seen to come or go for it, because a cell changes over only when there is nobody close enough to see.
 */
/** A little longer than a walk to the next herd, so that a hunted country is empty for a while. The great lumps take their time. */
const BACK_MS = 7 * 60_000, GIANT_BACK_MS = 25 * 60_000;
/** Whoever is this near a cell sees the herd in it, also at night. */
const SEES_M = 78, LOOK_MS = 4000;
/** Who lies in wait hears nothing before one is nearly on it. */
const EAR_M = 7;
/** Groups may lie so far outside their own tile. */
const OVER_M = 34;

/** Every tile is asked once for the day and once for the night; the last few thousand are remembered. */
const tiles = new Map<string, readonly WildGroup[]>(), MOST_TILES = 6000;
function tile(i: number, j: number, dark: boolean): readonly WildGroup[] {
  const key = `${i},${j},${dark ? 1 : 0}`; let had = tiles.get(key);
  if (!had) { if (tiles.size >= MOST_TILES) tiles.clear(); tiles.set(key, had = wildTile(i, j, dark, THE_GROUND)); }
  return had;
}
/** Those whose middle lies in this cell: a group is one cell's, or half a herd would be put away. */
export function groupsIn(cx: number, cz: number, dark: boolean): WildGroup[] {
  const x = cx * CELL_M, z = cz * CELL_M, out: WildGroup[] = [];
  for (let i = Math.floor((x - OVER_M) / TILE_M); i <= Math.floor((x + CELL_M + OVER_M) / TILE_M); i++) for (let j = Math.floor((z - OVER_M) / TILE_M); j <= Math.floor((z + CELL_M + OVER_M) / TILE_M); j++) for (const g of tile(i, j, dark)) if (Math.floor(g.x / CELL_M) === cx && Math.floor(g.z / CELL_M) === cz) out.push(g);
  return out;
}
const lies = (k: WildKind): Doing => (k.buried ? 'buried' : kindOfBody(ENEMIES[k.enemy as EnemyId]) === 'coils' ? 'bask' : 'sleep');
function spawnsOf(g: WildGroup): CellSpawn[] {
  const k = g.kind, camp = 1_000_000 + (hashString(g.id) % 1_000_000);
  return g.ones.map((o) => ({
    key: o.key, enemy: k.enemy as EnemyId, x: o.x, z: o.z, roam: o.roam, level: o.level, respawnMs: k.way === 'giant' ? GIANT_BACK_MS : BACK_MS, ...(k.mild ? { mild: true } : {}),
    ...(k.way === 'ambush' ? { ear: EAR_M, habit: { doing: lies(k), x: o.x + 1, z: o.z } } : {}), ...({ camp }),
  }));
}

// ── Day and night ───────────────────────────────────────────────────────────────

interface Hours { dark: boolean; lookAt: number; /** Cells in which it is still the hour before, because somebody is looking. */ late: Set<string> }
const hours = new WeakMap<Zone, Hours>();
const watchedCell = (zone: Zone, cx: number, cz: number): boolean => {
  for (const p of zone.players.values()) { const dx = Math.max(cx * CELL_M - p.move.x, 0, p.move.x - (cx + 1) * CELL_M), dz = Math.max(cz * CELL_M - p.move.z, 0, p.move.z - (cz + 1) * CELL_M); if (Math.hypot(dx, dz) < SEES_M) return true; }
  return false;
};
export function settleLife(zone: Zone): void {
  if (!zone.life) return;
  const h: Hours = { dark: isDark(), lookAt: 0, late: new Set() };
  hours.set(zone, h);
  addLife(zone, { id: 'front-wild', cell(cx, cz) {
    const all = groupsIn(cx, cz, h.late.has(`${cx},${cz}`) ? !h.dark : isDark());
    return all.length > 0 ? { spawns: all.flatMap(spawnsOf) } : null;
  } });
}
export function runLife(zone: Zone): void {
  const h = hours.get(zone), life = zone.life;
  if (!h || !life || zone.now < h.lookAt) return;
  h.lookAt = zone.now + LOOK_MS;
  const dark = isDark(), middle = (c: { cx: number; cz: number }): [number, number] => [(c.cx + 0.5) * CELL_M, (c.cz + 0.5) * CELL_M];
  if (dark !== h.dark) {
    h.dark = dark; h.late.clear();
    for (const c of life.cells.values()) if (watchedCell(zone, c.cx, c.cz)) h.late.add(`${c.cx},${c.cz}`);
    for (const c of life.cells.values()) if (!h.late.has(`${c.cx},${c.cz}`)) stir(zone, ...middle(c), 0);
    return;
  }
  for (const key of h.late) {
    const [cx, cz] = key.split(',').map(Number) as [number, number];
    if (watchedCell(zone, cx, cz)) continue;
    h.late.delete(key); stir(zone, (cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M, 0);
  }
}

// ── What others ask ─────────────────────────────────────────────────────────────

/** Herds stay where they are for good, by day and by night, so each cell is asked once. Only what is worth the way: whoever wants hides wants a flock. */
interface HerdSpot { x: number; z: number; n: number; hide: string }
const spots = new Map<string, HerdSpot[]>();
function spotsIn(cx: number, cz: number): readonly HerdSpot[] {
  const key = `${cx},${cz}`; let had = spots.get(key);
  if (!had) spots.set(key, had = groupsIn(cx, cz, false).flatMap((g) => { const { level } = g.ones[0]!, hide = g.kind.way === 'herd' ? hideOf(ENEMIES[g.kind.enemy as EnemyId], level, regionAt(g.x, g.z))?.id : undefined; return hide ? [{ x: Math.round(g.x), z: Math.round(g.z), n: g.ones.length, hide }] : []; }));
  return had;
}
/** The nearest herd with one of these hides on, further away than one sees. A few beasts are worth a longer way less than a whole herd is. */
const HERD_CELLS = 14, FEW_M = 60;
export function herdFor(of: readonly string[], x: number, z: number, beyond: number): { x: number; z: number; r: number } | null {
  const cx = Math.floor(x / CELL_M), cz = Math.floor(z / CELL_M); let best: HerdSpot | null = null, least = Infinity;
  for (let ring = 0; ring <= HERD_CELLS && (ring - 1) * CELL_M < least; ring++) for (let i = -ring; i <= ring; i++) for (let k = -ring; k <= ring; k += Math.abs(i) === ring ? 1 : Math.max(1, 2 * ring)) for (const h of spotsIn(cx + i, cz + k)) {
    if (!of.includes(h.hide)) continue;
    const d = Math.hypot(h.x - x, h.z - z), dear = d + (h.n < 4 ? FEW_M : 0); if (d > beyond && dear < least) { least = dear; best = h; }
  }
  return best && { x: best.x, z: best.z, r: 18 };
}
