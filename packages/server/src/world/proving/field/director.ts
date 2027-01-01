import { ENEMY_ABILITIES } from '@frontier/shared';
import { GUARDED, HURRY, MENDING, MENDS, RAGE_AT, RAGE_AURA, deedsFor, modeOf, sizeFor, type Boss, type BossDeed, type ModeId } from '@frontier/shared/proving';
import { applyAura, removeAuras } from '../../../sim/combat/auras.ts';
import { giveHealth } from '../../../sim/combat/damage.ts';
import { edgeDistance, livingPlayer, snapshotAttacker } from '../../../sim/combat/rules.ts';
import { startTelegraphs, warnAt } from '../../../sim/combat/telegraphs.ts';
import { requestState } from '../../../sim/ai/types.ts';
import { beganCast } from '../../../sim/ai/abilities.ts';
import { round2, type EnemyEntity, type Entity, type PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';

/**
 * What a boss of the field does besides his plain blows: his timetable (shared proving/bosses.ts), one thing after the other, so that each can be seen
 * coming. He never does two at once that are casts; the marks on the ground go on beside them, but nothing begins in the same moment as something else.
 */
export interface Director {
  /** Once in every tick while there is a fight, as soon as he has been pulled. */
  tick(standing: readonly PlayerEntity[], helpers: number): void;
}
/** Nothing begins sooner after the last thing has ended, or begun beside it. */
const PAUSE_MS = 1300, BESIDE_MS = 1000;
/** Who stands nowhere near him may make him wait so long with what he does to whoever is in front of him; then he does something else. */
const LATER_MS = 1000;

export function createDirector(zone: Zone, boss: EnemyEntity, what: Boss, mode: ModeId, call: (n: number) => void): Director {
  const { people, longestMs } = modeOf(mode), size = sizeFor(what, people), began = zone.now;
  const plan = deedsFor(what, people).map((deed) => ({ deed, at: began + deed.firstMs }));
  let quietUntil = began, calls = Infinity, mendAt = Infinity, raging = false;

  const someOf = (all: readonly PlayerEntity[], n: number): PlayerEntity[] => {
    const left = [...all], out: PlayerEntity[] = [];
    while (out.length < n && left.length > 0) out.push(left.splice(Math.floor(zone.rng() * left.length), 1)[0]!);
    return out;
  };
  const yawTo = (o: Entity): number => Math.atan2(o.move.x - boss.move.x, o.move.z - boss.move.z);
  /** He winds up for it, where everybody sees it: turned to whoever it is for, and so he stays. */
  const order = (deed: BossDeed, foe: PlayerEntity, drawn: boolean): void => {
    const def = ENEMY_ABILITIES[deed.ability]!, start = zone.now, end = start + def.castMs, target = def.target === 'enemy' ? foe.id : null;
    boss.move.yaw = boss.ai.lookYaw = yawTo(foe);
    boss.casting = { def, target, start, end, leapt: false };
    boss.cast = { abil: def.id, start: round2(start), end: round2(end), target, interruptible: def.interruptible };
    beganCast(zone, boss, start);
    emitAt(zone, { e: 'castStart', src: boss.id, abil: def.id, target, start: boss.cast.start, end: boss.cast.end }, boss.move.x, boss.move.z);
    if (drawn) startTelegraphs(zone, boss, def, foe, start, end);
    requestState(boss, 'cast');
    quietUntil = end + PAUSE_MS;
  };
  /** False: not now. */
  const run = (deed: BossDeed, standing: readonly PlayerEntity[]): boolean => {
    const def = ENEMY_ABILITIES[deed.ability]!, foe = livingPlayer(zone, boss.target);
    if (!foe) return false;
    if (deed.how === 'marks') { for (const p of someOf(standing, size.marks)) warnAt(zone, boss, def, p.move.x, p.move.z); quietUntil = Math.max(quietUntil, zone.now + BESIDE_MS); return true; }
    if (boss.casting || (deed.how === 'cast' && edgeDistance(boss, foe) > def.ai.maxRange)) return false;
    if (deed.how === 'lines') { const at = someOf(standing, size.marks); order(deed, at[0] ?? foe, false); for (const p of at) warnAt(zone, boss, def, boss.move.x, boss.move.z, yawTo(p)); return true; }
    order(deed, foe, def.telegraph !== undefined);
    if (deed.how === 'helpers') calls = zone.now + def.castMs;
    return true;
  };

  return {
    tick(standing, helpers) {
      const { now } = zone;
      if (now >= calls) { calls = Infinity; call(size.helpers); helpers += size.helpers; }
      const guarded = boss.activeAuras.some((a) => a.def.id === GUARDED);
      if (helpers > 0 && !guarded) applyAura(zone, boss, GUARDED, snapshotAttacker(boss), now);
      else if (helpers === 0 && guarded) removeAuras(zone, boss, (a) => a.def.id === GUARDED);
      if (!boss.activeAuras.some((a) => a.def.id === MENDING)) mendAt = now + 1000;
      else if (now >= mendAt) { mendAt += 1000; giveHealth(zone, snapshotAttacker(boss), boss, boss.stats.maxHp * MENDS, MENDING, 'hot'); }
      if (!raging && now - began > longestMs * RAGE_AT) { raging = true; applyAura(zone, boss, RAGE_AURA, snapshotAttacker(boss), now); }
      if (now < quietUntil || standing.length === 0) return;
      const times = boss.hp < boss.stats.maxHp * HURRY.below ? HURRY.times : 1;
      for (const e of plan.filter((o) => o.at <= now).sort((a, b) => a.at - b.at)) {
        if (!run(e.deed, standing)) { e.at = Math.max(e.at, now - 1) + LATER_MS; continue; }
        e.at = now + e.deed.everyMs * times;
        return;
      }
    },
  };
}
