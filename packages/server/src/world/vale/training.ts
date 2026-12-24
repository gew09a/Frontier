import { LESSONS, coinText, lessonState, startingKnown, taughtBy, teaches, MAX_LEVEL } from '@frontier/shared';
import { sendInventory } from '../../sim/combat/loot.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { refreshBuild, taughtTo } from '../talents.ts';
import { personInReach } from './reach.ts';

/** New in Briarvale: two abilities, a trainer for the rest, and the town itself is no discovery. */
export function beginInVale(p: PlayerEntity): void { p.skills = startingKnown(p.classId); p.seen = ['larkwell']; refreshBuild(p); }

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

export function learn(zone: Zone, p: PlayerEntity, abil: string): void {
  if (p.trainerOpen === null || p.state === 'dead' || !teaches(personInReach(zone, p, p.trainerOpen)?.person ?? {}, p.classId)) return refuse(p, 'Speak with your trainer first.');
  const known = taughtTo(p), lesson = LESSONS[p.classId].find((l) => l.abil === abil && l.rank === (known[abil] ?? 0) + 1);
  if (!lesson) return refuse(p, 'There is nothing more to learn about that.');
  switch (lessonState(lesson, known, p.level, p.inv.coins)) {
    case 'level': return refuse(p, `Come back at level ${lesson.level}.`);
    case 'coins': return refuse(p, `That lesson costs ${coinText(lesson.cost)}.`);
    case 'open': break;
    default: return;
  }
  p.inv = changePurse(p.inv, -lesson.cost);
  p.skills = { ...known, [abil]: lesson.rank };
  refreshBuild(p);
  sendInventory(p);
  emitAt(zone, { e: 'learned', abil, rank: lesson.rank }, p.move.x, p.move.z, p.id);
}

/** The first of them, from one's own trainer, for nothing (TaleDef.rewards.lesson). Whoever has it already gets nothing twice. */
export function teachFirst(zone: Zone, p: PlayerEntity): void {
  const known = taughtTo(p), first = LESSONS[p.classId][0]!;
  if (known[first.abil]) return;
  p.skills = { ...known, [first.abil]: first.rank };
  refreshBuild(p);
  emitAt(zone, { e: 'learned', abil: first.abil, rank: first.rank }, p.move.x, p.move.z, p.id);
}

/** Dev: everything up to a rank, whatever the level. */
export function learnAll(p: PlayerEntity, rank: number): void {
  p.skills = taughtBy(p.classId, MAX_LEVEL, rank);
  refreshBuild(p);
}
