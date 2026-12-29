import { AT_HOME, type Known } from '@frontier/shared';
import { FIRSTS, MOST_POINTS, add, armsIn, foundNow, isDone, isOldOne, isWild, kitFor, knownBy, lessonOf, pointsOf, sortsOf, type Did } from '@frontier/shared/frontline';
import type { EnemyEntity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { refreshBuild } from '../../talents.ts';
import { insideOf } from '../playing.ts';
import { NOBODY_YET } from '../types.ts';

/**
 * Somebody has done something one tells of (shared/src/frontline/gear/did.ts). This is the only count there is of a life over here: points for talents
 * come of what was done for the first time (firsts.ts), abilities of what one comes upon or is taught for it (learning.ts). Whoever builds something
 * worth doing calls `did` once for everybody who had a part in it, and need not know what comes of it.
 */
/** Whoever has cleared a hall hears of it in there, and not on the land before its door. */
const whereHeIs = (zone: Zone, p: PlayerEntity): Zone => (zone.players.get(p.id) === p ? zone : insideOf(zone, p.id)?.zone ?? zone);
/** Quests that count this kind of thing (tales/lessons.ts). They hang themselves in here, because they load in a circle with this. */
export const ON_DID: ((zone: Zone, p: PlayerEntity, what: Did, which: string | undefined, n: number) => void)[] = [];

export function did(zone: Zone, p: PlayerEntity, what: Did, which?: string, n = 1): void {
  if (AT_HOME) return;
  const front = p.front ?? NOBODY_YET, now = add(front.did, what, which, n), had = pointsOf(front.did);
  p.front = { ...front, did: now };
  p.self.did = now;
  const news = FIRSTS.filter((f) => f.ask.what === what && isDone(f, now) && !isDone(f, front.did));
  if (news.length > 0) {
    let points = had;
    for (const f of news) emitAt(whereHeIs(zone, p), { e: 'first', id: f.id, point: ++points <= MOST_POINTS }, p.move.x, p.move.z, p.id);
    p.saveNow = true;
  }
  for (const l of foundNow(p.classId, p.front.learned ?? [], now)) learn(zone, p, l.abil);
  for (const tell of ON_DID) tell(zone, p, what, which, n);
}

/** An ability more, for good. False: he had it, or it is none of his. */
export function learn(zone: Zone, p: PlayerEntity, abil: string): boolean {
  const front = p.front ?? NOBODY_YET, l = lessonOf(abil), had = front.learned ?? [];
  if (l?.classId !== p.classId || had.includes(abil)) return false;
  const before = p.build.known;
  p.front = { ...front, learned: [...had, abil] };
  refreshBuild(p);
  for (const id of Object.keys(p.build.known)) if (!before[id]) emitAt(whereHeIs(zone, p), { e: 'learned', abil: id, rank: 1 }, p.move.x, p.move.z, p.id);
  p.saveNow = true;
  return true;
}
/** What he can do, with what he has in his hands. */
export const canDo = (p: PlayerEntity): Known => knownBy(p.classId, p.front?.learned ?? [], armsIn(p.activeAuras.map((a) => a.def))?.id ?? kitFor(p.classId, p.inv.gear));

/** Somebody has fallen, and these had a part in it. Whoever lives in a hall belongs to the hall: that counts when all of it is done. */
export function killed(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  if (zone.dungeon) return;
  // What comes in swarms is not worth counting, and thieves are ours.
  const { id } = e.def, kinds: readonly (readonly [Did, string?])[] = isOldOne(id) ? [['beast'], ['old', id]] : id.startsWith('front:great_') ? [['beast'], ['great', id]] : isWild(id) || id.startsWith('front:cave_') ? (e.def.small ? [] : [['beast']]) : !id.startsWith('front:') || id.startsWith('front:outlaw_') ? [] : [['vhar'], ...sortsOf(id).map((s) => [s] as const)];
  for (const p of earners) for (const [what, which] of kinds) did(zone, p, what, which);
}
