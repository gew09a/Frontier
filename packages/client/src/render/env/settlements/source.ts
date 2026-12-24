import { CELL_M, FOOTPRINTS } from '@frontier/shared';
import { styledId, footingOf } from '../kit/city/index.ts';
import { KIT, OPENED, type KitId, type OpenKitId } from '../kit/structures.ts';
import { BOARDS, roomBehind, townBuilt, type TownLayout } from '@frontier/shared/settlements';
import { structureFeed, type Built, type StructureSource } from '../continent/feed.ts';
import { underRoof } from '../continent/realm.ts';
import type { Yard } from '../continent/ways.ts';

interface Shown { cells: Map<string, Built[]>; clears: Map<string, { x: number; z: number; r: number }[]>; yards: Yard[] }
/** A metropolis builds in white and gold what a city builds in grey. Same footprints. */
const GILDED: Readonly<Record<string, KitId>> = { stone_wall: 'metro_wall', stone_gate: 'metro_gate', round_tower: 'metro_tower', keep: 'metro_keep', guildhall: 'metro_guildhall', chapel: 'metro_chapel' };
const at = (x: number, z: number): string => `${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`;
const push = <T>(m: Map<string, T[]>, k: string, v: T): void => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };

/** What the drawing side needs of one place, sorted by cells. */
export function scenery(l: TownLayout): Shown {
  const cells = new Map<string, Built[]>(), clears = new Map<string, { x: number; z: number; r: number }[]>(), yards: Yard[] = [];
  for (const s of l.structures) {
    const room = roomBehind(s), shell = room ? OPENED[s.kind]?.[0] : undefined;
    if (room && shell) { const f = FOOTPRINTS[s.kind]; push(cells, at(s.x, s.z), { kind: s.kind, look: styledId(shell as OpenKitId, l.culture.id) as KitId, x: s.x, z: s.z, yaw: s.yaw, s: s.s, seed: s.seed, home: { s, room, front: f.k === 'box' ? f.hz : 3, y: s.y + BOARDS, low: s.y, drop: 0 } }); }
    const look = (l.stage >= 7 && l.culture.id === 'vale' ? GILDED[s.kind] : undefined) ?? (styledId(s.kind, l.culture.id) as KitId), k = at(s.x, s.z);
    if (!(room && shell)) push(cells, k, { kind: s.kind, x: s.x, z: s.z, yaw: s.yaw, s: s.s, seed: s.seed, y: s.y, ...(look !== s.kind && look in KIT ? { look } : {}), ...(s.lean || s.tilt ? { lean: s.lean, tilt: s.tilt } : {}) });
    const v = s.foot > 0.35 && s.kind !== 'steps' ? footingOf(s.kind) : -1;
    if (v >= 0) push(cells, k, { kind: s.kind, look: styledId('footing', l.culture.id) as KitId, x: s.x, z: s.z, yaw: s.yaw, s: 1, seed: v, y: s.y - 0.02 });
  }
  for (const c of townBuilt(l).clears) push(clears, at(c.x, c.z), c);
  const grade = [0.34, 0.5, 0.72, 1] as const;
  for (const s of l.streets) for (const p of s.points) yards.push({ x: p.x, z: p.z, r: s.half + 0.4, grade: grade[s.paved]! });
  if (l.stage > 0) {
    // The green: trodden round the edge at first, paved all over in a town.
    const { rim, x, z } = l.plan.square, g = l.stage >= 5 ? grade[2] : grade[0];
    for (const p of rim) for (const t of l.stage >= 5 ? [0.85, 0.5, 0.15] : l.stage >= 3 ? [0.92] : []) yards.push({ x: x + (p.x - x) * t, z: z + (p.z - z) * t, r: l.stage >= 5 ? 3.4 : 1.8, grade: g });
    yards.push({ x: l.plan.greens.hearth.x, z: l.plan.greens.hearth.z, r: l.stage <= 1 ? 2.2 : 3.6, grade: g });
  }
  for (const s of l.structures) { const room = roomBehind(s); if (room) yards.push(...underRoof(s, room)); }
  // Before a door the ground is always bare.
  for (const d of l.doors) yards.push({ x: d.x, z: d.z, r: 1.3, grade: l.stage >= 6 ? grade[2] : grade[0] });
  return { cells, clears, yards };
}

/** The drawing side of settlements: whoever lays them out hands the layouts over, and the land is told cell by cell. */
export interface SettlementScenery { readonly source: StructureSource; show(id: string, layout: TownLayout | null): void }
export function createSettlementScenery(): SettlementScenery {
  const all = new Map<string, Shown>();
  return {
    source: {
      id: 'settlements',
      structures(cx, cz) { const k = `${cx},${cz}`, out: Built[] = []; for (const s of all.values()) { const l = s.cells.get(k); if (l) out.push(...l); } return out; },
      clears(cx, cz) { const k = `${cx},${cz}`, out: { x: number; z: number; r: number }[] = []; for (const s of all.values()) { const l = s.clears.get(k); if (l) out.push(...l); } return out; },
      yards: () => [...all.values()].flatMap((s) => s.yards),
    },
    show(id, layout) {
      const cells = new Set(all.get(id)?.cells.keys());
      if (layout?.structures.length) all.set(id, scenery(layout)); else all.delete(id);
      for (const k of all.get(id)?.cells.keys() ?? []) cells.add(k);
      for (const k of cells) { const [cx, cz] = k.split(',').map(Number) as [number, number]; structureFeed.invalidate(cx, cz); }
    },
  };
}
