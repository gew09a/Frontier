import { CELL_M } from '@frontier/shared';
import { styledId, footingOf } from '../kit/city/index.ts';
import { KIT, type KitId } from '../kit/structures.ts';
import { STAGE_DEFS, layoutKey, layoutWithin, townBuilt, type LayoutState, type TownBuilt, type TownLayout } from '@frontier/shared/settlements';
import { structureFeed, type Built, type StructureSource } from '../continent/feed.ts';
import type { Yard } from '../continent/ways.ts';

/**
 * Settlements for the picture. Laying out a city takes a while, so it is done in slices, nearest place first,
 * and whoever draws is told cell by cell when it is there. Until then the old one stands, or nothing.
 */
interface Shown { state: LayoutState; /** What is standing, and what it was made from. */ layout: TownLayout | null; key: string; cells: Map<string, Built[]>; clears: Map<string, { x: number; z: number; r: number }[]>; yards: Yard[] }
export interface SettlementScenery {
  readonly source: StructureSource;
  /** All settlements there are, as they are now. */
  set(all: readonly LayoutState[]): void;
  /** Work on what is not there yet, nearest to (x, z) first. True while there is more to do. */
  work(x: number, z: number, more: () => boolean): boolean;
  layoutOf(id: string): TownLayout | null;
}
/** Nothing is laid out that nobody could see. */
const SIGHT_M = 2000;
/** A metropolis builds in white and gold what a city builds in grey. Same footprints. */
const GILDED: Readonly<Record<string, KitId>> = { stone_wall: 'metro_wall', stone_gate: 'metro_gate', round_tower: 'metro_tower', keep: 'metro_keep', guildhall: 'metro_guildhall', chapel: 'metro_chapel' };
const at = (x: number, z: number): string => `${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`;
const push = <T>(m: Map<string, T[]>, k: string, v: T): void => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };

/** What the drawing side needs of one place, sorted by cells. */
export function scenery(l: TownLayout): Pick<Shown, 'cells' | 'clears' | 'yards'> {
  const cells = new Map<string, Built[]>(), clears = new Map<string, { x: number; z: number; r: number }[]>(), yards: Yard[] = [];
  for (const s of l.structures) {
    const look = (l.stage >= 7 && l.culture.id === 'vale' ? GILDED[s.kind] : undefined) ?? (styledId(s.kind, l.culture.id) as KitId), k = at(s.x, s.z);
    push(cells, k, { kind: s.kind, x: s.x, z: s.z, yaw: s.yaw, s: s.s, seed: s.seed, y: s.y, ...(look !== s.kind && look in KIT ? { look } : {}), ...(s.lean || s.tilt ? { lean: s.lean, tilt: s.tilt } : {}) });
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
  // Before a door the ground is always bare.
  for (const d of l.doors) yards.push({ x: d.x, z: d.z, r: 1.3, grade: l.stage >= 6 ? grade[2] : grade[0] });
  return { cells, clears, yards };
}

export function createSettlementScenery(hooks: { /** The same place for feet: walls, decks, and trees that made way. Null: it is gone. */ built?(id: string, b: TownBuilt | null): void } = {}): SettlementScenery {
  const all = new Map<string, Shown>();
  const reach = (s: LayoutState): number => 60 + STAGE_DEFS[s.stage]!.houses;
  const tell = (s: Shown, also: Iterable<string> = []): void => { for (const k of new Set([...s.cells.keys(), ...also])) { const [cx, cz] = k.split(',').map(Number) as [number, number]; structureFeed.invalidate(cx, cz); } };
  const drop = (id: string): void => { const s = all.get(id); all.delete(id); if (s?.layout) { const old = s.cells; s.cells = new Map(); tell(s, old.keys()); hooks.built?.(id, null); } };
  return {
    source: {
      id: 'settlements',
      structures(cx, cz) { const k = `${cx},${cz}`, out: Built[] = []; for (const s of all.values()) { const l = s.cells.get(k); if (l) out.push(...l); } return out; },
      clears(cx, cz) { const k = `${cx},${cz}`, out: { x: number; z: number; r: number }[] = []; for (const s of all.values()) { const l = s.clears.get(k); if (l) out.push(...l); } return out; },
      yards: () => [...all.values()].flatMap((s) => s.yards),
    },
    set(list) {
      const names = new Set(list.map((s) => s.id));
      for (const id of [...all.keys()]) if (!names.has(id)) drop(id);
      for (const state of list) { const s = all.get(state.id); if (s) s.state = state; else all.set(state.id, { state, layout: null, key: '', cells: new Map(), clears: new Map(), yards: [] }); }
    },
    work(x, z, more) {
      for (;;) {
        let next: Shown | null = null, best = SIGHT_M;
        for (const s of all.values()) { const d = Math.hypot(s.state.x - x, s.state.z - z) - reach(s.state); if (d < best && s.key !== layoutKey(s.state)) { best = d; next = s; } }
        if (!next) return false;
        const layout = layoutWithin(next.state, more);
        if (!layout) return true;
        const old = next.cells;
        Object.assign(next, scenery(layout), { layout, key: layoutKey(next.state) });
        hooks.built?.(next.state.id, layout.stage > 0 ? townBuilt(layout) : null);
        tell(next, old.keys());
        if (!more()) return true;
      }
    },
    layoutOf: (id) => all.get(id)?.layout ?? null,
  };
}
