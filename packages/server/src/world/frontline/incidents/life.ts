import { CELL_M, regionAt, resolveCollisions, type EnemyId } from '@frontier/shared';
import { FRONT_PLAN, TOP_STRENGTH, foesAt, levelOf, stageNow, whoIn, wildOf, type Trouble, type WildDef } from '@frontier/shared/frontline';
import type { CellSpawn, LifeSource } from '../../../sim/regions.ts';
import { luckOf } from '../war/state.ts';
import type { TroubleHere } from './state.ts';

/** A spawn that knows which trouble it belongs to, and what of it it is. */
export interface TroubleSpawn extends CellSpawn { trouble: number; part: number | null; keeper: boolean }
export const troubleSpawn = (s: object | null | undefined): TroubleSpawn | null => (s && 'trouble' in s ? (s as TroubleSpawn) : null);
const NEVER_MS = 24 * 3_600_000, GUARD_BACK_MS = 9 * 60_000, NEAR_M = 30;
export const roomOf = (p: WildDef, t: Trouble): number => p.r + stageNow(t).far + NEAR_M;

const cell = (v: number): number => Math.floor(v / CELL_M);
/** What lives at a place of trouble, for the cells (sim/regions.ts): the posts, whoever is about, and whoever has come to see. */
export const troubleLife = (h: TroubleHere): LifeSource => {
  const known = new Map<string, readonly TroubleSpawn[]>();
  const of = (t: Trouble): readonly TroubleSpawn[] => {
    const key = `${t.id}.${t.turn}.${t.parts.join('')}.${t.keeper}`, had = known.get(key);
    if (had) return had;
    const p = wildOf(FRONT_PLAN, t.place)!, country = regionAt(p.x, p.z), level = levelOf(FRONT_PLAN, t.node, 0);
    const list = foesAt(p, t).map((q): TroubleSpawn => { const at = resolveCollisions(h.zone.collision, q.x, q.z, 0.5), own = q.part !== null || q.keeper; return { key: q.key, trouble: t.id, part: q.part, keeper: q.keeper, enemy: whoIn(q.who, country, luckOf(q.key)) as EnemyId, x: at.x, z: at.z, yaw: q.yaw, level: Math.min(TOP_STRENGTH, level + (own ? 1 : 0)), roam: own ? 0 : 3, respawnMs: own ? NEVER_MS : GUARD_BACK_MS, ...({ camp: 50_000 + t.id * 10 + q.group }) } as TroubleSpawn; });
    if (known.size > 60) known.clear();
    known.set(key, list);
    return list;
  };
  const near = (x: number, z: number): boolean => h.q.list.some((t) => { const p = wildOf(FRONT_PLAN, t.place)!; return Math.hypot(p.x - x, p.z - z) < p.r + stageNow(t).far + 6; });
  return {
    id: 'trouble',
    cell(cx, cz) { const spawns = h.q.list.flatMap((t) => of(t).filter((q) => cell(q.x) === cx && cell(q.z) === cz)); return spawns.length ? { spawns } : null; },
    owns: near, home: near, anywhere: true,
  };
};
