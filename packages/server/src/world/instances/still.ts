import { ENEMY_ABILITIES } from '@frontier/shared';
import { applyEffects, payloadOf } from '../../sim/combat/effects.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import type { EnemyEntity } from '../../sim/entities.ts';
import { entityOf, isInside, type BossRun } from './bosses.ts';
import type { DungeonLife } from './life.ts';
import { forceCast } from './script.ts';

/** "Stand still": a cast at whose end nobody may be on his feet. Whoever runs, jumps or slides in the last moment of it gets what it carries, once. */
export interface Stillness { abil: string; by: BossRun; attempt: number; at: number; caught: Set<number> }

/** The last moment. Long enough that nobody gets through by letting go of the keys for an instant. */
const LAST_MS = 500;
/** Somebody's last step is still on its way when the bar is full on his side. */
const LATE_MS = 100;

export function holdStill(life: DungeonLife, by: BossRun, boss: EnemyEntity, abil: string): true {
  const def = ENEMY_ABILITIES[abil]!;
  forceCast(life, boss, def);
  life.stills.push({ abil, by, attempt: by.attempt, at: life.zone.now + def.castMs, caught: new Set() });
  return true;
}

export function runStill(life: DungeonLife): void {
  if (life.stills.length === 0) return;
  const { now } = life.zone;
  for (const s of life.stills) {
    const boss = entityOf(life, s.by);
    if (!boss || s.by.attempt !== s.attempt || now < s.at - LAST_MS + LATE_MS) continue;
    // Everybody in the room: whoever has done nothing to him yet hears the bell as well.
    for (const p of life.zone.players.values()) if (p.state !== 'dead' && p.control.moving && !s.caught.has(p.id) && isInside(s.by, life, p)) { s.caught.add(p.id); applyEffects(life.zone, snapshotAttacker(boss), payloadOf(ENEMY_ABILITIES[s.abil]!), p); }
  }
  life.stills = life.stills.filter((s) => s.by.attempt === s.attempt && now < s.at);
}
