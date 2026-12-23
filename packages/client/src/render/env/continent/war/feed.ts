import { CELL_M, cellKey, cellOf, holdLayout, type HoldPlace, type Structure } from '@frontier/shared';
import { structureFeed } from '../feed.ts';
import type { Yard } from '../ways.ts';
import { skylineFeed } from './skyline.ts';

/**
 * The Host's holds, for the picture. Stream war knows who has which; this asks it, cell by cell, and lays out only
 * what somebody can see. When a hold changes hands, say so, and it burns down or goes up while one looks.
 */
export interface HoldView { owner: 'host' | 'free'; strength: number }
export interface WarFeed { /** This hold is different now. */ changed(id: string): void; dispose(): void }

export function showHolds(defs: readonly HoldPlace[], stateOf: (id: string) => HoldView | null): WarFeed {
  /** Which holds reach into a cell. A layout keeps within twice its radius, and twelve metres. */
  const near = new Map<number, HoldPlace[]>(), sorted = new Map<string, Map<number, Structure[]>>();
  const reach = (d: HoldPlace): number => d.r * 2.2 + 14;
  for (const d of defs) for (let j = cellOf(d.z - reach(d)); j <= cellOf(d.z + reach(d)); j++) for (let i = cellOf(d.x - reach(d)); i <= cellOf(d.x + reach(d)); i++) { const k = cellKey(i, j), l = near.get(k); if (l) l.push(d); else near.set(k, [d]); }
  const cellsOf = (d: HoldPlace): Map<number, Structure[]> => {
    const s = stateOf(d.id); if (!s) return new Map(); const key = `${d.id}|${s.owner}|${s.strength}`; let known = sorted.get(key);
    if (!known) { known = new Map(); for (const q of holdLayout(d, s.owner, s.strength).structures) { const k = cellKey(cellOf(q.x), cellOf(q.z)), l = known.get(k); if (l) l.push(q); else known.set(k, [q]); } if (sorted.size > 80) sorted.delete(sorted.keys().next().value!); sorted.set(key, known); }
    return known;
  };
  const none: readonly Structure[] = [], byId = new Map(defs.map((d) => [d.id, d]));
  structureFeed.add({
    id: 'war',
    structures: (cx, cz) => near.get(cellKey(cx, cz))?.flatMap((d) => cellsOf(d).get(cellKey(cx, cz)) ?? none) ?? none,
    clears: (cx, cz) => { const l = near.get(cellKey(cx, cz)); if (!l) return []; const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M; return l.flatMap((d) => { const s = stateOf(d.id); return !s ? [] : holdLayout(d, s.owner, s.strength).scatterCleared.filter((c) => Math.abs(c.x - x) < CELL_M / 2 + c.r && Math.abs(c.z - z) < CELL_M / 2 + c.r); }); },
    // Rough, because it is asked for the whole land at once: laying them all out would take seconds.
    yards: (): readonly Yard[] => defs.flatMap((d) => [{ x: d.x, z: d.z, r: Math.min(46, d.r * 0.64), grade: d.kind === 'stronghold' ? 0.5 : 0.42 }, ...(d.r > 36 ? [1, 1.25].map((k) => ({ x: d.x + Math.sin(d.yaw) * d.r * k, z: d.z + Math.cos(d.yaw) * d.r * k, r: 9, grade: 0.4 })) : [])]),
  });
  skylineFeed.set(defs.map((def) => ({ def, held: () => stateOf(def.id)?.owner === 'host' })));
  return {
    changed(id) { const d = byId.get(id); skylineFeed.changed(); if (d) structureFeed.invalidateAround(d.x, d.z, reach(d)); },
    dispose() { structureFeed.remove('war'); skylineFeed.clear(); },
  };
}
