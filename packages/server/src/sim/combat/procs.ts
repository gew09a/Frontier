import { rankFromLevel, rankMult, talentMods, type School, type Trigger } from '@frontier/shared';
import type { Entity, PlayerEntity } from '../entities.ts';
import { emitAt, type Zone } from '../zone.ts';
import { applyEffects, runSelfEffects } from './effects.ts';
import type { Payload } from './model.ts';
import { snapshotAttacker } from './rules.ts';

/**
 * Talents that act by themselves now and then. The server alone decides when; the client learns of
 * it from what follows (an aura, a cooldown that is over) and from the event `proc`, which is only for its owner.
 */
export interface TriggerContext { abil: string | null; school?: School; target: Entity | null; /** Of healing: how much. */ amount?: number }

export function trigger(zone: Zone, p: PlayerEntity, on: Trigger, ctx: TriggerContext): void {
  const { procs } = talentMods(p.build.talents);
  if (procs.length === 0 || p.state === 'dead') return;
  for (const proc of procs) {
    if (proc.on !== on || (proc.of && !(ctx.abil !== null && proc.of.includes(ctx.abil))) || (proc.schools && !(ctx.school && proc.schools.includes(ctx.school)))) continue;
    // The dice are thrown even while it rests, so that resting is not the same as good luck saved up.
    if (proc.chance < 1 && zone.rng() >= proc.chance) continue;
    if ((p.procReady.get(proc.id) ?? 0) > zone.now) continue;
    if (proc.everyMs) p.procReady.set(proc.id, zone.now + proc.everyMs);
    const by = snapshotAttacker(p);
    by.echo = true;
    // As good as its owner, like abilities that come from talents.
    by.skill = rankMult(rankFromLevel(p.level));
    const payload: Payload = { abil: proc.id, school: ctx.school ?? 'physical', effects: proc.then, kind: 'direct' };
    runSelfEffects(zone, p, by, { id: proc.id, effects: proc.then }, ctx.target);
    if (ctx.target) applyEffects(zone, by, payload, ctx.target, ctx.amount);
    if (proc.chance < 1 || proc.everyMs) emitAt(zone, { e: 'proc', talent: proc.id }, p.move.x, p.move.z, p.id);
  }
}
