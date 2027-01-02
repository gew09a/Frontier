import { atOurLine } from '../outposts/ours/men.ts';
import { CELL_M, ENEMIES, hashString, kindOfBody, mulberry32, regionAt, wildGround, type Doing, type EnemyId } from '@frontier/shared';
import { hideOf } from '@frontier/shared/crafts';
import { onNear, FRONT_PLAN, THE_GROUND, TILE_M, WILD_KINDS, whose, wildTile, type WildGroup, type WildKind } from '@frontier/shared/frontline';
import { addCellHook, addLife, stir, type CellSpawn } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { isDark } from '../../vale/night.ts';
import { warIn } from '../war/state.ts';

/**
 * The country's own people (shared/src/frontline/wild), brought into the cells like everybody else who lives there. After dark others are about
 * than by day; nobody is seen to come or go for it, because a cell changes over only when there is nobody close enough to see.
 */
/** A little longer than a walk to the next herd, so that a hunted country is empty for a while. The great lumps take their time. */
const BACK_MS = 7 * 60_000, GIANT_BACK_MS = 25 * 60_000;
/** Whoever is this near a cell sees the herd in it, also at night. */
const SEES_M = 78, LOOK_MS = 4000;
/** In the open nobody of them notices one further off than this, however strong he is: with thirteen metres and more the next one's ground began where the last one's ended, and there was no way between them (the owner, 2 January). */
const OPEN_EAR_M = 11;
/** Who lies in wait hears nothing before one is nearly on it. */
const EAR_M = 7;
/** Groups may lie so far outside their own tile. */
const OVER_M = 34;

/** What a tile is like: by day or by night, on ground that is ours or not. Each is worked out once; the last few thousand are remembered. */
interface Look { readonly dark: boolean; readonly ours: boolean }
const tiles = new Map<string, readonly WildGroup[]>(), MOST_TILES = 8000;
function tile(i: number, j: number, l: Look): readonly WildGroup[] {
  const key = `${i},${j},${l.dark ? 1 : 0}${l.ours ? 1 : 0}`; let had = tiles.get(key);
  if (!had) { if (tiles.size >= MOST_TILES) tiles.clear(); tiles.set(key, had = wildTile(i, j, l.dark, THE_GROUND, l.ours)); }
  return had;
}
/** Those whose middle lies in this cell: a group is one cell's, or half a herd would be put away. */
export function groupsIn(cx: number, cz: number, l: Look): WildGroup[] {
  const x = cx * CELL_M, z = cz * CELL_M, out: WildGroup[] = [];
  for (let i = Math.floor((x - OVER_M) / TILE_M); i <= Math.floor((x + CELL_M + OVER_M) / TILE_M); i++) for (let j = Math.floor((z - OVER_M) / TILE_M); j <= Math.floor((z + CELL_M + OVER_M) / TILE_M); j++) for (const g of tile(i, j, l)) if (Math.floor(g.x / CELL_M) === cx && Math.floor(g.z / CELL_M) === cz) out.push(g);
  return out;
}
const lies = (k: WildKind): Doing => (k.buried ? 'buried' : kindOfBody(ENEMIES[k.enemy as EnemyId]) === 'coils' ? 'bask' : 'sleep');
function spawnsOf(g: WildGroup): CellSpawn[] {
  const k = g.kind, camp = 1_000_000 + (hashString(g.id) % 1_000_000);
  return g.ones.map((o) => ({
    key: o.key, enemy: k.enemy as EnemyId, x: o.x, z: o.z, roam: o.roam, level: o.level, respawnMs: k.way === 'giant' ? GIANT_BACK_MS : BACK_MS, ...(k.mild ? { mild: true } : {}),
    ...(k.way === 'ambush' ? { ear: EAR_M, habit: { doing: lies(k), x: o.x + 1, z: o.z } } : k.mild || k.way === 'giant' ? {} : { ear: OPEN_EAR_M }), ...({ camp }),
  }));
}

/**
 * At the edge of the firelight: after dark some of what hunts by the portal sits just outside the first camp and looks in. They wait, and go for
 * nobody who does not come out to them.
 */
const EDGE = { from: 16, to: 30, n: 7, ear: 9 } as const;
let edge: { of: unknown; spawns: CellSpawn[] } | null = null;
function atTheEdge(): readonly CellSpawn[] {
  if (edge?.of !== FRONT_PLAN) {
    const h = FRONT_PLAN.nodes.find((n) => n.ring === 0)!, nature = THE_GROUND.nature(h.x, h.z), who = WILD_KINDS.filter((k) => k.way === 'pack' && k.when !== 'night' && nature !== null && k.in.includes(nature) && kindOfBody(ENEMIES[k.enemy as EnemyId]) === 'pack'), spawns: CellSpawn[] = [], dice = mulberry32(hashString(`edge ${h.id}`));
    for (let i = 0; i < EDGE.n && who.length > 0; i++) for (let k = 0; k < 24; k++) {
      // Where its own piece of the ring is sea or wall, anywhere else on it.
      const a = ((k < 8 ? i + dice() * 0.8 : dice() * EDGE.n) / EDGE.n) * Math.PI * 2, d = h.r + EDGE.from + dice() * (EDGE.to - EDGE.from), x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; if (!wildGround(x, z) || Math.hypot(x - FRONT_PLAN.portal.x, z - FRONT_PLAN.portal.z) < 45 || spawns.some((o) => Math.hypot(o.x - x, o.z - z) < 14)) continue;
      spawns.push({ key: `edge.${i}`, enemy: who[i % who.length]!.enemy as EnemyId, x, z, roam: 1, level: 11, respawnMs: BACK_MS, ear: EDGE.ear, habit: { doing: 'watch', x: h.banner.x, z: h.banner.z }, ...({ camp: 900_000 + i }) }); break;
    }
    edge = { of: FRONT_PLAN, spawns };
  }
  return edge.spawns;
}

// ── Day and night, theirs and ours ──────────────────────────────────────────────

/** Ours and behind our line (line/whose.ts): it belongs to beasts and monsters again, and there are more of them. */
export function securedAt(zone: Zone, x: number, z: number): boolean { const f = warIn(zone); return f !== undefined && whose(f.plan, f.war, x, z) === 'ours'; }
/** What each cell that is alive looks like. It keeps that look until there is nobody close enough to see it change. */
const shown = new WeakMap<Zone, { lookAt: number; cells: Map<string, Look>; due: string[] }>();
/** At nightfall hundreds of cells change over at once where many people are about. So many in one step and no more, or everybody feels the sun go down. */
export const TURN_PER_TICK = 2;
const lookOf = (zone: Zone, cx: number, cz: number): Look => ({ dark: isDark(), ours: securedAt(zone, (cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M) });
const watchedCell = (zone: Zone, cx: number, cz: number): boolean => {
  for (const p of zone.players.values()) { const dx = Math.max(cx * CELL_M - p.move.x, 0, p.move.x - (cx + 1) * CELL_M), dz = Math.max(cz * CELL_M - p.move.z, 0, p.move.z - (cz + 1) * CELL_M); if (Math.hypot(dx, dz) < SEES_M) return true; }
  return false;
};
/** No herd grazes, and nothing hunts, so near to the barricade of an army. */
const HERDS_OFF_M = 85;
export function settleLife(zone: Zone): void {
  if (!zone.life) return;
  const cells = new Map<string, Look>();
  shown.set(zone, { lookAt: 0, cells, due: [] });
  addLife(zone, { id: 'front-wild', cell(cx, cz) {
    const key = `${cx},${cz}`, look = cells.get(key) ?? lookOf(zone, cx, cz), f = warIn(zone), all = groupsIn(cx, cz, look).filter((g) => !f || !atOurLine(f, g.x, g.z, HERDS_OFF_M));
    if (zone.players.size > 0) cells.set(key, look);
    const sitting = look.dark ? atTheEdge().filter((s) => Math.floor(s.x / CELL_M) === cx && Math.floor(s.z / CELL_M) === cz) : [];
    return all.length + sitting.length > 0 ? { spawns: [...all.flatMap(spawnsOf), ...sitting] } : null;
  } });
  addCellHook(zone, { id: 'front-wild', settle() { /* it has been asked already */ }, leave(_zone, cx, cz) { cells.delete(`${cx},${cz}`); } });
}
export function runLife(zone: Zone): void {
  const h = shown.get(zone);
  if (!h) return;
  /** What it should look like now, if that is something else than it does and nobody is close enough to see it change. */
  const turned = (key: string): Look | null => {
    const was = h.cells.get(key); if (!was) return null;
    const [cx, cz] = key.split(',').map(Number) as [number, number], now = lookOf(zone, cx, cz);
    return (was.dark === now.dark && was.ours === now.ours) || watchedCell(zone, cx, cz) ? null : now;
  };
  if (h.due.length === 0) {
    if (zone.now < h.lookAt) return;
    h.lookAt = zone.now + LOOK_MS;
    for (const key of h.cells.keys()) if (turned(key)) h.due.push(key);
  }
  for (let n = 0; n < TURN_PER_TICK && h.due.length > 0;) {
    // Asked again: somebody may have come near meanwhile, or the cell may be gone.
    const key = h.due.pop()!, now = turned(key); if (!now) continue;
    const [cx, cz] = key.split(',').map(Number) as [number, number];
    h.cells.set(key, now); stir(zone, (cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M, 0); n++;
  }
}

// ── What others ask ─────────────────────────────────────────────────────────────

/** Herds stay where they are for good, by day and by night, so each cell is asked once. Only what is worth the way: whoever wants hides wants a flock. */
interface HerdSpot { x: number; z: number; n: number; hide: string }
const spots = new Map<string, HerdSpot[]>();
onNear(() => { spots.clear(); });
function spotsIn(cx: number, cz: number): readonly HerdSpot[] {
  const key = `${cx},${cz}`; let had = spots.get(key);
  if (!had) spots.set(key, had = groupsIn(cx, cz, { dark: false, ours: false }).flatMap((g) => { const { level } = g.ones[0]!, hide = g.kind.way === 'herd' ? hideOf(ENEMIES[g.kind.enemy as EnemyId], level, regionAt(g.x, g.z))?.id : undefined; return hide ? [{ x: Math.round(g.x), z: Math.round(g.z), n: g.ones.length, hide }] : []; }));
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
