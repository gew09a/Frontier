import { addAll, CELL_M, FOOTPRINTS, contHeight, type StructureKind } from '@frontier/shared';
import { styledId, footingOf } from '../kit/city/index.ts';
import { KIT, OPENED, type KitId, type OpenKitId } from '../kit/structures.ts';
import { BOARDS, roomBehind, townBuilt, type TownLayout } from '@frontier/shared/settlements';
import { structureFeed, type Built, type StructureSource } from '../continent/feed.ts';
import { pondAt, townYards, underRoof } from '../continent/realm.ts';
import { growTown } from '../continent/streets.ts';
import { bitOf } from '../kit/town/bits.ts';
import { lanternsIn } from '../continent/lanterns.ts';
import { hungIn } from '../continent/flags.ts';
import type { Yard } from '../continent/ways.ts';

interface Shown { cells: Map<string, Built[]>; clears: Map<string, { x: number; z: number; r: number }[]>; yards: Yard[] }
/** A metropolis builds in white and gold what a city builds in grey. Same footprints. */
const GILDED: Readonly<Record<string, KitId>> = { stone_wall: 'metro_wall', stone_gate: 'metro_gate', round_tower: 'metro_tower', keep: 'metro_keep', guildhall: 'metro_guildhall', chapel: 'metro_chapel', town_hall: 'metro_town_hall', minster: 'metro_minster', great_tower: 'metro_great_tower', great_gate: 'metro_great_gate' };
const at = (x: number, z: number): string => `${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`;
const push = <T>(m: Map<string, T[]>, k: string, v: T): void => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };

/** What the drawing side needs of one place, sorted by cells. */
export function scenery(l: TownLayout): Shown {
  const cells = new Map<string, Built[]>(), clears = new Map<string, { x: number; z: number; r: number }[]>(), yards: Yard[] = [];
  for (const s of l.structures) {
    const room = roomBehind(s), shell = room ? OPENED[s.kind]?.[0] : undefined, bit = bitOf(s.kind, s.seed), k = at(s.x, s.z);
    // Everything small comes out of one box of models, as in every town; what stands on the stones stands as high as they are.
    if (bit >= 0) { push(cells, k, { kind: s.kind, look: 'town_bits', x: s.x, z: s.z, yaw: s.yaw, s: s.s, seed: bit, ...(s.kind === 'pond' ? { y: pondAt(s) } : s.lean || s.tilt ? { y: s.y, lean: s.lean, tilt: s.tilt } : s.up ? { lift: s.up } : {}) }); continue; }
    if (room && shell) { const f = FOOTPRINTS[s.kind]; push(cells, k, { kind: s.kind, look: styledId(shell as OpenKitId, l.culture.id) as KitId, x: s.x, z: s.z, yaw: s.yaw, s: s.s, seed: s.seed, home: { s, room, front: f.k === 'box' ? f.hz : 3, y: s.y + BOARDS, low: s.y, drop: 0 } }); }
    const look = (l.stage >= 7 && l.culture.id === 'vale' ? GILDED[s.kind] : undefined) ?? (styledId(s.kind, l.culture.id) as KitId);
    if (!(room && shell)) push(cells, k, { kind: s.kind, x: s.x, z: s.z, yaw: s.yaw, s: s.s, seed: s.seed, y: s.y, ...(look !== s.kind && look in KIT ? { look } : {}), ...(s.lean || s.tilt ? { lean: s.lean, tilt: s.tilt } : {}) });
    const v = s.foot > 0.35 && s.kind !== 'steps' ? footingOf(s.kind) : -1;
    if (v >= 0) push(cells, k, { kind: s.kind, look: styledId('footing', l.culture.id) as KitId, x: s.x, z: s.z, yaw: s.yaw, s: 1, seed: v, y: s.y - 0.02 });
  }
  for (const t of l.trees) push(cells, at(t.x, t.z), { kind: t.kind as unknown as StructureKind, x: t.x, z: t.z, yaw: t.yaw, s: t.s, seed: t.seed, y: Math.min(...[0, 1, 2, 3].map((i) => contHeight(t.x + Math.sin(i * 1.571) * 0.5, t.z + Math.cos(i * 1.571) * 0.5))) - 0.05 });
  // And light at the way, where no window throws any.
  if (l.town) for (const b of lanternsIn(l.town)) push(cells, at(b.x, b.z), b);
  // From house to house, over everybody's head: flags on the high street, washing over the lanes.
  if (l.town && l.stage >= 5) for (const b of hungIn(l.town, l.town.structures, l.culture.id)) push(cells, at(b.x, b.z), b);
  for (const c of townBuilt(l).clears) push(clears, at(c.x, c.z), c);
  // Under streets, yards and beds; and round the first fire, where people sit.
  if (l.town && l.stage > 0) { addAll(yards, townYards(l.town)); yards.push({ x: l.plan.greens.hearth.x, z: l.plan.greens.hearth.z, r: l.stage <= 1 ? 2.2 : 3.6, grade: l.stage >= 5 ? 0.72 : 0.34 }); }
  for (const s of l.structures) { const room = roomBehind(s); if (room) addAll(yards, underRoof(s, room)); }
  // Before a door the ground is always bare.
  for (const d of l.doors) yards.push({ x: d.x, z: d.z, r: 1.3, grade: l.stage >= 6 ? 0.72 : 0.34 });
  return { cells, clears, yards };
}

/** The drawing side of settlements: whoever lays them out hands the layouts over, and the land is told cell by cell. */
export interface SettlementScenery { readonly source: StructureSource; show(id: string, layout: TownLayout | null): void }
export function createSettlementScenery(): SettlementScenery {
  const all = new Map<string, Shown>();
  return {
    source: {
      id: 'settlements',
      structures(cx, cz) { const k = `${cx},${cz}`, out: Built[] = []; for (const s of all.values()) { const l = s.cells.get(k); if (l) addAll(out, l); } return out; },
      clears(cx, cz) { const k = `${cx},${cz}`, out: { x: number; z: number; r: number }[] = []; for (const s of all.values()) { const l = s.clears.get(k); if (l) addAll(out, l); } return out; },
      yards: () => [...all.values()].flatMap((s) => s.yards),
    },
    show(id, layout) {
      growTown(id, layout?.town ?? null, layout?.paving ?? null);
      const cells = new Set(all.get(id)?.cells.keys());
      if (layout?.structures.length) all.set(id, scenery(layout)); else all.delete(id);
      for (const k of all.get(id)?.cells.keys() ?? []) cells.add(k);
      for (const k of cells) { const [cx, cz] = k.split(',').map(Number) as [number, number]; structureFeed.invalidate(cx, cz); }
    },
  };
}
