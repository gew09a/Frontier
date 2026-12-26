import { ENEMY_ABILITIES, inConvex, type Act } from '@frontier/shared';
import { applyAura, removeAuras } from '../../sim/combat/auras.ts';
import { applyEffects, payloadOf } from '../../sim/combat/effects.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { entityOf, type BossRun } from './bosses.ts';
import { levelNow, type DungeonLife } from './life.ts';
import { forceCast, happen } from './script.ts';

/** Pools that rise and fall. The client draws the same curve from the same four numbers. */
export type Flood = Extract<Act, { t: 'flood' }>;
interface LiveFlood { act: Flood; run: BossRun; attempt: number; strikesAt: number; struck: boolean; backAt: number }
const floods = new WeakMap<DungeonLife, LiveFlood[]>();

export function turnWater(life: DungeonLife, pool: string, level: string, seconds: number, alarm?: readonly [number, number]): void {
  const p = life.pools[pool]!, def = life.def.pools.find((x) => x.id === pool)!, { now } = life.zone, from = levelNow(life, pool);
  life.pools[pool] = { from, to: def.levels[level]!, start: now, end: now + seconds * 1000, level, told: false, ...(alarm ? { alarm } : {}) };
  void p;
  life.version++;
}

/** Up to here one wades without noticing. */
const WAIST_M = 0.8;
/** Alone there is more time to find a dry place. */
const ALONE_EXTRA_MS = 700;
/** How long it stands high after it has struck. */
const HOLD_MS = 700;

export function startFlood(life: DungeonLife, run: BossRun, boss: EnemyEntity, act: Flood): true {
  const { now } = life.zone, def = ENEMY_ABILITIES[act.abil]!, ms = def.castMs + (run.fight.size === 1 ? ALONE_EXTRA_MS : 0), strikesAt = now + ms;
  forceCast(life, boss, def, ms);
  turnWater(life, act.pool, act.warn, (ms / 1000) * 0.82, [now, strikesAt]);
  const list = floods.get(life) ?? [];
  list.push({ act, run, attempt: run.attempt, strikesAt, struck: false, backAt: strikesAt + HOLD_MS });
  floods.set(life, list);
  return true;
}

/** A fight is over in the middle of one: the water goes back to where it belongs. */
export function calmWaters(life: DungeonLife, run: BossRun): void {
  const list = floods.get(life);
  if (!list) return;
  for (const f of list) if (f.run === run) turnWater(life, f.act.pool, f.act.back, 2);
  floods.set(life, list.filter((f) => f.run !== run));
}

export function runWaters(life: DungeonLife): void {
  const { zone, def } = life;
  for (const id in life.pools) { const p = life.pools[id]!; if (!p.told && zone.now >= p.end) { p.told = true; happen(life, `pool:${id}:${p.level}`); } }
  const list = floods.get(life);
  if (list && list.length > 0) {
    for (const f of list) {
      if (!f.struck && zone.now >= f.strikesAt) { f.struck = true; turnWater(life, f.act.pool, f.act.to, 0.25, [f.strikesAt, f.strikesAt]); strike(life, f); }
      if (f.struck && zone.now >= f.backAt) turnWater(life, f.act.pool, f.act.back, f.act.backSeconds);
    }
    floods.set(life, list.filter((f) => zone.now < f.backAt));
  }
  if (zone.tick % 4 !== 0) return;
  for (const p of zone.players.values()) {
    if (p.state === 'dead') continue;
    let depth = 0;
    for (const pool of def.pools) if (pool.shapes.some((s) => inConvex(s, p.move.x, p.move.z))) depth = Math.max(depth, levelNow(life, pool.id) - zone.collision.height(p.move.x, p.move.z));
    const wading = p.activeAuras.some((a) => a.def.id === 'wading');
    if (depth > WAIST_M && !wading) applyAura(zone, p, 'wading', snapshotAttacker(p), zone.now); else if (wading && depth < WAIST_M - 0.12) removeAuras(zone, p, (a) => a.def.id === 'wading');
  }
}

/** Is this player's floor under this pool when it stands at `level`? Being in the air does not help. */
export function wetFeet(life: DungeonLife, p: PlayerEntity, pool: string, level: number): boolean {
  const def = life.def.pools.find((x) => x.id === pool)!, { x, z } = p.move;
  return life.zone.collision.height(x, z) < level - 0.03 && def.shapes.some((s) => inConvex(s, x, z));
}

function strike(life: DungeonLife, f: LiveFlood): void {
  const boss = entityOf(life, f.run), level = life.def.pools.find((x) => x.id === f.act.pool)!.levels[f.act.to]!;
  if (!boss || f.run.attempt !== f.attempt) return;
  const payload = payloadOf(ENEMY_ABILITIES[f.act.abil]!), by = snapshotAttacker(boss);
  for (const p of life.zone.players.values()) if (p.state !== 'dead' && wetFeet(life, p, f.act.pool, level)) applyEffects(life.zone, by, payload, p);
}
