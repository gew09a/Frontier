import { CELL_M, type EnemyId } from '@frontier/shared';
import { foeOf, FOREST_ELF, held, nearAt, strengthFor } from '@frontier/shared/frontline';
import type { Doing } from '@frontier/shared';
import type { CellSpawn, LifeSource } from '../../../sim/regions.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';

/**
 * Who lives in the Giant Forest besides its beasts (shared/frontline/near/sights/forestPlaces.ts): the Vhar at their work and in their camps, patrols on the roads, elves and dwarves they have taken among them; and in two villages elves who live there
 * somewhat freely. Those start nothing with anybody, and whoever stops beside one of them hears a plain word.
 */
const BACK_MS = 6 * 60_000, EAR_M = 10, POWER = 178, OFFICERS: ReadonlySet<string> = new Set(['caller', 'breaker', 'shield']);
/** So near to a camp or a house no beast stands. */
const QUIET_M = 24;
const cellOf = (v: number): number => Math.floor(v / CELL_M), keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096;
let cells: Map<number, CellSpawn[]> | null = null;
function laid(): Map<number, CellSpawn[]> {
  if (cells) return cells; cells = new Map(); const put = (s: CellSpawn): void => { const k = keyOf(cellOf(s.x), cellOf(s.z)), l = cells!.get(k); if (l) l.push(s); else cells!.set(k, [s]); };
  held.FOES.forEach(([e, x, z, roam, camp, doing, tx, tz], i) => put({ key: `forest.${i}`, enemy: foeOf(e) as EnemyId, x, z, roam: doing ? 1 : roam, level: strengthFor(POWER + (OFFICERS.has(e) ? 4 : 0)), respawnMs: BACK_MS, ear: EAR_M, ...(doing ? { habit: { doing: doing as Doing, x: tx, z: tz } } : {}), ...({ camp: 840_000 + camp }) }));
  held.PATROLS.forEach((p, i) => { const way = p.route.map(([x, z]) => ({ x, z })); p.foes.forEach((e, k) => put({ key: `forest.way.${i}.${k}`, enemy: foeOf(e) as EnemyId, x: way[0]!.x + 1.6 * k, z: way[0]!.z + 1.2 * (k % 2), roam: 2, level: strengthFor(POWER + 2), respawnMs: BACK_MS, route: way.map((q, n) => ({ x: q.x + 1.5 * (k - 1), z: q.z + 1.5 * ((k + n) % 2) })), ...({ camp: 845_000 + i }) })); });
  held.ELVES.forEach(([x, z, doing, tx, tz], i) => put({ key: `forest.elf.${i}`, enemy: FOREST_ELF as EnemyId, x, z, roam: 1, level: strengthFor(POWER - 8), respawnMs: BACK_MS, mild: true, habit: { doing: doing as Doing, x: tx, z: tz } }));
  return cells;
}
const near = (list: readonly (readonly [number, number, ...unknown[]])[], x: number, z: number, more: number): boolean => list.some(([a, b, r]) => Math.abs(a - x) < 90 && Math.hypot(a - x, b - z) < (r as number) + more);
export const forestFolk: LifeSource = {
  id: 'forest folk', cell: (cx, cz) => { const spawns = laid().get(keyOf(cx, cz)); return spawns ? { spawns } : null; },
  owns: (x, z) => nearAt(x, z)?.id === 'forest' && (near(held.CLEARS, x, z, QUIET_M) || held.HOUSES.some((h) => Math.hypot(h[0] - x, h[2] - z) < QUIET_M)),
};

// ── A plain word ──
const SAY = ['They count us every evening.', 'These trees were old when our people came here.', 'Keep off the road when a patrol goes by.', 'The wood goes down to the bay, and from there to their ships.', 'We may stay as long as the carts are full.', 'She stood for three thousand years. They needed eleven days.'] as const;
const HEARS_M = 5.5, AGAIN_MS = 45_000, EVERY_TICKS = 20, told = new WeakMap<Zone, Map<number, number>>();
export function forestTalk(zone: Zone): void {
  if (zone.tick % EVERY_TICKS !== 0) return; let t = told.get(zone); if (!t) told.set(zone, t = new Map());
  for (const p of zone.players.values()) {
    if (nearAt(p.move.x, p.move.z)?.id !== 'forest' || !held.ELVES.some(([x, z]) => Math.hypot(x - p.move.x, z - p.move.z) < HEARS_M + 4)) continue;
    for (const e of zone.enemies.values()) { if (e.def.id !== (FOREST_ELF as string) || e.state === 'dead' || e.threat.entries.size > 0 || Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) > HEARS_M || zone.now < (t.get(e.id) ?? 0)) continue; t.set(e.id, zone.now + AGAIN_MS); emitAt(zone, { e: 'say', id: e.id, text: SAY[(e.id + Math.floor(zone.now / AGAIN_MS)) % SAY.length]!, aside: true }, e.move.x, e.move.z); break; }
  }
}
