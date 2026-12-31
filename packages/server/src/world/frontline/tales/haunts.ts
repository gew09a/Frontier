import { CELL_M, type EnemyId } from '@frontier/shared';
import { HAUNTS, foeOf, inHaunt, strengthFor } from '@frontier/shared/frontline';
import type { CellSpawn, LifeSource } from '../../../sim/regions.ts';

/** Whoever is at work on the grounds nobody fights a war over (shared/src/frontline/haunts). Whoever clears one of them has it for himself for a while: a big one takes longer than the two and a half minutes of Briarvale (the owner, 31 December). */
const BACK_MS = 8 * 60_000, EAR_M = 9;
const SPAWNS: readonly CellSpawn[] = HAUNTS.flatMap((h, i) => h.foes.flatMap((f, k) => f.at.map((at, n): CellSpawn => {
  const p = inHaunt(h, at), to = f.by && f.by.reduce((a, b) => (Math.hypot(b[0] - at[0], b[1] - at[1]) < Math.hypot(a[0] - at[0], a[1] - at[1]) ? b : a)), look = to ? inHaunt(h, to) : { x: p.x + 1, z: p.z };
  return { key: `haunt.${h.id}.${k}.${n}`, enemy: foeOf(n === f.at.length - 1 ? f.last ?? f.enemy : f.enemy) as EnemyId, x: p.x, z: p.z, roam: f.doing ? 1 : f.roam ?? 3, level: strengthFor(h.power + (f.more ?? 0)), respawnMs: f.backMs ?? BACK_MS, ear: EAR_M, ...(f.doing ? { habit: { doing: f.doing, x: look.x, z: look.z } } : {}), ...({ camp: 800_000 + i * 1000 + k * 20 + (f.pair ? 0 : n) }) };
})));
export const haunts: LifeSource = { id: 'haunts', cell: (cx, cz) => { const spawns = SPAWNS.filter((s) => Math.floor(s.x / CELL_M) === cx && Math.floor(s.z / CELL_M) === cz); return spawns.length ? { spawns } : null; } };
