import type { TaleDef } from '../../realm/tale.ts';
import type { NodeId } from '../types.ts';
import { LAND_BOOKS } from './index.ts';
import { homeOfPerson } from './people.ts';
import { FEW } from './size.ts';

/**
 * How many quests somebody is offered at once. The owner, 2 January: "the NUMBER of quests that you get, especially from the forward scouts is insane. My quest log is WAY too full for barely starting.
 * Make some of them chains if you have to." Until then a new player had 13 before him when he stepped out of the portal, and 34 an hour later.
 *
 * Nothing is taken out of the book: whoever has done one is offered the next. What is offered is what is over a head, on the map, in a talk and at the end of the arrow, for server and page alike.
 *  - The pages of the first evening always come.
 *  - **Nobody has two for you at a time:** one person, one quest (and one more for a group, or for somebody alone if the other is for a group). So whatever a person has becomes a chain.
 *  - **A scout before a place of theirs** has nothing for whoever is still on the first evening, and then one step of the way after the other: outpost, line, goods, camps, captain.
 *  - **Besides the pages** a newcomer has two things to do at most, later five; three at most come from one place. Lessons of a class count among them, one at a time.
 *  - **War boards** begin after the first evening; two of their notices can be carried.
 */
export const PACE = { /** Off: everything that could be told is told (tests, tools). */ on: true, newcomer: 2, later: 5, place: 3, lessons: 1, board: 2 };
type Is = (id: string) => boolean;
type Sort = 'page' | 'chain' | 'board' | 'lesson' | 'side';
/** The way of a place from theirs to ours (chain.ts), in its order. */
const STEPS: readonly string[] = ['go', 'picket', 'line', 'goods', 'camps', 'captain', 'wagon', 'build', 'after'];
const stepOf = (t: TaleDef): number => STEPS.indexOf(/:([a-z]+)_\d+$/.exec(t.id)?.[1] ?? '');
const sortOf = (t: TaleDef): Sort => (t.page !== undefined ? 'page' : t.front!.board ? 'board' : stepOf(t) >= 0 ? 'chain' : t.rewards.learns ? 'lesson' : 'side');
const isBig = (t: TaleDef): boolean => t.group !== undefined && t.group > FEW;
const scouts = new Set(LAND_BOOKS.flatMap((b) => b.people.filter((p) => p.scout).map((p) => p.id as string)));
/** The last page of the first evening, land by land: who has done one of them is no newcomer anywhere. */
const LAST: readonly string[] = LAND_BOOKS.flatMap((b) => (b.ready ? [`tale:${b.land}:${b.ready}`] : []));
const nodeOfGiver = (t: TaleDef): NodeId => homeOfPerson(t.giver) ?? t.front!.node;

/** Of everything that could be told (`told`, in the order of the book) what is: pure. `done` and `has` as in told.ts; `has` is done or carried. */
export function paced(all: readonly TaleDef[], told: (t: TaleDef) => boolean, done: Is, has: Is): ReadonlySet<string> {
  const out = new Set<string>(), carried = all.filter((t) => has(t.id) && !done(t.id)), open = all.filter((t) => !has(t.id) && told(t)), newcomer = LAST.length > 0 && !LAST.some(done);
  /** What each person has for him already, offered or carried: one for somebody alone, one for a group. */
  const busy = new Set(carried.filter((t) => t.page === undefined && !t.front!.board).map((t) => `${t.giver}|${isBig(t)}`));
  const free = (t: TaleDef): boolean => !busy.has(`${t.giver}|${isBig(t)}`), give = (t: TaleDef): void => { out.add(t.id); busy.add(`${t.giver}|${isBig(t)}`); };
  const isScout = (t: TaleDef): boolean => scouts.has(t.giver) || /:lookout\d+$/.test(t.giver);
  for (const t of open) if (sortOf(t) === 'page') out.add(t.id);
  // A captain who names three places to go for wants one of them to be chosen.
  const going = new Set(carried.filter((t) => stepOf(t) === 0).map((t) => t.giver));
  if (!newcomer) {
    for (const t of open) if (stepOf(t) === 0 && !going.has(t.giver)) out.add(t.id);
    const under = new Set(carried.filter((t) => stepOf(t) > 0).map((t) => t.front!.node));
    for (const t of open.filter((o) => sortOf(o) === 'chain' && stepOf(o) > 0).sort((a, b) => stepOf(a) - stepOf(b))) {
      // One step of a place after the other, whoever asks for it.
      if (!under.has(t.front!.node)) { give(t); under.add(t.front!.node); }
    }
    if (carried.filter((t) => sortOf(t) === 'board').length < PACE.board) for (const t of open) if (sortOf(t) === 'board') out.add(t.id);
  }
  const side = (t: TaleDef): boolean => sortOf(t) === 'side' || sortOf(t) === 'lesson', mine = carried.filter(side), at = new Map<NodeId, number>();
  for (const t of mine) at.set(nodeOfGiver(t), (at.get(nodeOfGiver(t)) ?? 0) + 1);
  let room = (newcomer ? PACE.newcomer : PACE.later) - mine.length, lessons = PACE.lessons - mine.filter((t) => sortOf(t) === 'lesson').length;
  // So many at one place, and at each of several places: what is offered elsewhere takes nothing away here, what is carried does.
  // A lesson first, and then what has come up last: that belongs to where he is in the story.
  const depth = (t: TaleDef): number => Math.max(0, ...t.after.map((id) => { const a = byId.get(id); return a ? a.page ?? depth(a) : 0; })), byId = new Map(all.map((t) => [t.id, t]));
  for (const t of open.filter(side).map((t, i) => ({ t, i, d: depth(t) + (sortOf(t) === 'lesson' ? 100 : 0) })).sort((a, b) => b.d - a.d || a.i - b.i).map((o) => o.t)) {
    if (!free(t) || (newcomer && isScout(t))) continue;
    const n = nodeOfGiver(t), here = at.get(n) ?? 0, lesson = sortOf(t) === 'lesson';
    if (room <= 0 || here >= Math.min(PACE.place, room + mine.filter((o) => nodeOfGiver(o) === n).length) || (lesson && lessons <= 0)) continue;
    give(t); at.set(n, here + 1); if (lesson) lessons--;
  }
  return out;
}
