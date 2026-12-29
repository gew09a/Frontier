import {
  AT_HOME, NO_TALENTS, barAfter, barFrom, buildProblem, coinText, fillTree, knownWith, onlyAdds, plainBuild, pointsSpent, respecCost, sameBar, talentPoints, treeOf, untaughtKnown,
  type BarEntry, type Known, type Talents, type TreeId,
} from '@frontier/shared';
import { kitKnown, marksWorn, pointsOf, sameMarks, swapsBetween, withKnack, withMarks } from '@frontier/shared/frontline';
import { removeAuras } from '../sim/combat/auras.ts';
import { callHound, dismissHound } from '../sim/combat/companions.ts';
import { sendInventory } from '../sim/combat/loot.ts';
import { recalcStats } from '../sim/combat/progression.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { emitAt, type Zone } from '../sim/zone.ts';
import { canDo } from './frontline/gear/did.ts';
import { changePurse } from './purse.ts';
import { personInReach } from './vale/reach.ts';

/** Talents and the action bar of the living: what may be learned is decided by the rules in shared/src/talents, here it is done. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

/** What somebody was taught. Null skills: never met a trainer, so everything of their level comes by itself. */
export const taughtTo = (p: PlayerEntity): Known => (AT_HOME ? p.skills ?? untaughtKnown(p.classId, p.level) : canDo(p));
/** What lessons and talents go by: the level, or in the second world how many points he has had out of what he has done for the first time. */
export const schoolingOf = (p: PlayerEntity): number => (AT_HOME ? p.level : pointsOf(p.front?.did));
/** Hands have changed: the other weapon's abilities lie where this one's lay, as far as he has learned them. */
function changeHands(p: PlayerEntity, before: Known, known: Known): void {
  const swaps = swapsBetween(kitKnown(p.classId, before), kitKnown(p.classId, known));
  if (p.self.bar.some((e) => e !== null && Object.hasOwn(swaps, e))) p.self.bar = p.self.bar.map((e) => (e !== null && Object.hasOwn(swaps, e) ? known[swaps[e]!] ? swaps[e]! : null : e));
}

/** After anything about level, lessons or talents has changed: what they can do now, and where it lies on the bar. */
export function refreshBuild(p: PlayerEntity): void {
  // Only a dev command takes levels away. Then there may be more talents than points.
  if (p.talents !== NO_TALENTS && buildProblem(p.classId, schoolingOf(p), p.talents)) p.talents = NO_TALENTS;
  const before = p.build.known, known = knownWith(taughtTo(p), schoolingOf(p), p.talents);
  if (!AT_HOME) changeHands(p, before, known);
  // A weapon somebody has come to know adds its own, and so does what is marked on his gear; those are no talents, so they are not among them.
  if (!AT_HOME) { const marks = marksWorn(p.inv.gear); if (!sameMarks(p.self.marks ?? {}, marks)) p.self.marks = marks; }
  p.build = plainBuild(p.classId, known, AT_HOME ? p.talents : withMarks(p.classId, withKnack(p.classId, known, p.talents, p.front?.mastery), p.self.marks));
  p.self.known = known;
  p.self.talents = p.talents;
  if (p.front) { p.self.mastery = p.front.mastery; p.self.did = p.front.did; }
  const bar = barAfter(p.self.bar, before, known);
  if (!sameBar(bar, p.self.bar)) p.self.bar = bar;
}

/** Talents have changed: strength, abilities, and what no longer has a reason to be there. */
function takeOn(zone: Zone, p: PlayerEntity, talents: Talents): void {
  p.talents = talents;
  refreshBuild(p);
  recalcStats(p);
  // Whatever came from an ability that is gone goes with it.
  const { known } = p.build;
  removeAuras(zone, p, (a) => a.by.id === p.id && a.def.empowers !== undefined && !a.def.empowers.of.some((id) => known[id]));
  if (known.call_hound) { if (!p.hound) callHound(zone, p); } else if (p.hound) dismissHound(zone, p);
}

/** The player has confirmed a preview. The whole set comes at once and is judged as a whole. */
export function learnTalents(zone: Zone, p: PlayerEntity, talents: Talents): void {
  if (p.state === 'dead') return;
  if (p.self.combat || p.casting) return refuse(p, 'Not in the middle of a fight.');
  if (!onlyAdds(p.talents, talents)) return refuse(p, 'What is learned is learned. A trainer can help you forget.');
  if (buildProblem(p.classId, schoolingOf(p), talents)) return refuse(p, 'That does not add up.');
  if (pointsSpent(talents) === pointsSpent(p.talents)) return;
  const before = p.build.known;
  takeOn(zone, p, { ...talents });
  for (const abil of Object.keys(p.build.known)) if (!before[abil]) emitAt(zone, { e: 'learned', abil, rank: p.build.known[abil]! }, p.move.x, p.move.z, p.id);
}

/** All points back, for coin, at one's own trainer. */
export function respec(zone: Zone, p: PlayerEntity): void {
  // Over there nobody has a trainer: whoever changes his mind by the fire has changed it.
  if (AT_HOME && (p.trainerOpen === null || p.state === 'dead' || personInReach(zone, p, p.trainerOpen)?.person?.trainer !== p.classId)) return refuse(p, 'Speak with your trainer first.');
  if (p.self.combat) return refuse(p, 'Not in the middle of a fight.');
  if (pointsSpent(p.talents) === 0) return refuse(p, 'There is nothing to forget.');
  const cost = respecCost(schoolingOf(p));
  if (p.inv.coins < cost) return refuse(p, `Forgetting costs ${coinText(cost)}.`);
  p.inv = changePurse(p.inv, -cost);
  forgetTalents(zone, p);
  sendInventory(p);
  p.outbox.push({ t: 'notice', text: `${talentPoints(schoolingOf(p))} talent points to spend again.`, kind: 'info' });
}
export function forgetTalents(zone: Zone, p: PlayerEntity): void { p.procReady.clear(); takeOn(zone, p, NO_TALENTS); }

/** The whole bar as the player has laid it out. Nothing on it is trusted; what does not belong there is left out. */
export function setBar(p: PlayerEntity, raw: readonly BarEntry[]): void {
  const bar = barFrom(raw, p.classId);
  if (!bar) return;
  // Also when nothing had to be corrected: the answer is how the client knows that it was heard.
  p.self.bar = bar;
  p.barSaved = true;
}

/** Dev: forget everything and put so many points into one tree. */
export function takeTree(zone: Zone, p: PlayerEntity, id: TreeId, points = talentPoints(schoolingOf(p))): string | null {
  const tree = treeOf(id);
  if (tree.classId !== p.classId) return `The ${tree.name} is for a ${tree.classId}.`;
  p.procReady.clear();
  takeOn(zone, p, fillTree(tree, Math.min(points, talentPoints(schoolingOf(p)))));
  return null;
}
