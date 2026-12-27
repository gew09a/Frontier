import { ENEMY_ABILITIES, INPUT_DT, forPlayers, startDash, type CarryDef } from '@frontier/shared';
import { removeAuras } from '../../sim/combat/auras.ts';
import { applyEffects, payloadOf } from '../../sim/combat/effects.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import { stopCasting } from '../../sim/combat/stopCasting.ts';
import { resetCasting } from '../../sim/combat/playerCasts.ts';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';
import { emitAt } from '../../sim/zone.ts';
import { fighters, type BossRun } from './bosses.ts';
import type { DungeonLife } from './life.ts';
import { forceCast } from './script.ts';

/**
 * Being carried off (CarryDef). Both go the same straight way at the same pace: it is one long, slow dash for him and for whom he
 * holds, which movement knows on both sides, so nothing jerks. It ends when his cast does: broken, bought off with blows, or there.
 */
export interface Carry { who: number; /** What he had when he took hold. */ hp: number; until: number }

/** He holds him about this far before him. */
const ARM_M = 1.5;

export function runCarry(life: DungeonLife, run: BossRun, e: EnemyEntity): void {
  const c = run.def.carries;
  if (!c) return;
  const { zone } = life;
  if (run.carry) {
    const p = zone.players.get(run.carry.who), going = e.casting?.def.id === c.abil;
    if (p && p.state !== 'dead' && going && e.hp <= run.carry.hp - forPlayers(c.free, run.fight.size) * e.stats.maxHp) { stopCasting(zone, e, 'interrupted', p.id); letGo(life, run, e); return; }
    if (p && p.state !== 'dead' && going) return;
    const there = p && p.state !== 'dead' && zone.now >= run.carry.until;
    letGo(life, run, e);
    if (there) applyEffects(zone, snapshotAttacker(e), payloadOf(ENEMY_ABILITIES[c.abil]!), p);
    return;
  }
  if (e.casting || e.move.dashT > 0 || run.going || e.state !== 'combat') return;
  const p = fighters(life, run).find((q) => q.activeAuras.some((a) => a.def.id === c.aura));
  if (p) take(life, run, e, p, c);
}

function take(life: DungeonLife, run: BossRun, e: EnemyEntity, p: PlayerEntity, c: CarryDef): void {
  const { zone } = life, abil = ENEMY_ABILITIES[c.abil]!, ms = abil.castMs * (abil.interruptible ? life.castScale(e) : 1);
  const to = c.to.map((m) => life.def.marks[m]!).sort((a, b) => Math.hypot(a.x - e.move.x, a.z - e.move.z) - Math.hypot(b.x - e.move.x, b.z - e.move.z))[0]!;
  const line = (m: { x: number; z: number }): { x: number; z: number; d: number } => { const x = to.x - m.x, z = to.z - m.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, d }; }, his = line(e.move), mine = line(p.move);
  resetCasting(p);
  e.ai.lookYaw = e.move.yaw = Math.atan2(his.x, his.z);
  forceCast(life, e, abil, ms);
  // Whom he holds gets there first, and he an arm behind.
  const secs = ms / 1000 - 3 * INPUT_DT;
  startDash(p.move, mine.x, mine.z, mine.d, secs);
  startDash(e.move, his.x, his.z, Math.max(0.3, his.d - e.radius - ARM_M), secs);
  emitAt(zone, { e: 'dash', id: p.id }, p.move.x, p.move.z);
  if (c.say) emitAt(zone, { e: 'say', id: e.id, text: c.say }, e.move.x, e.move.z);
  run.carry = { who: p.id, hp: e.hp, until: zone.now + ms };
}

/** Out of his hands, wherever that is. */
export function letGo(life: DungeonLife, run: BossRun, e: EnemyEntity | null): void {
  const c = run.carry;
  run.carry = null;
  if (!c) return;
  const p = life.zone.players.get(c.who);
  if (e) e.move.dashT = 0;
  if (!p) return;
  p.move.dashT = 0;
  if (run.def.carries) removeAuras(life.zone, p, (a) => a.def.id === run.def.carries!.aura);
}
