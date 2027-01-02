import type { TaleDef } from '../../realm/tale.ts';
import type { NodeId } from '../types.ts';
import { FRONT_PLAN } from '../plan.ts';
import { LAND_BOOKS } from './index.ts';
import { homeOfPerson } from './people.ts';

/**
 * How many quests somebody is offered. The owner, 2 January: "the NUMBER of quests that you get, especially from the forward scouts is insane. My quest log is WAY too full for barely starting. Make some of
 * them chains if you have to." And an hour later: "no hard rules on quests like that. It's okay for a quest giver to have more than one, but that should be an exception, or as you enter a new zone. But it
 * should take a while, and effort running around, before you should have more than 5-10 at a time."
 *
 * So it is a measure and no law. Nothing is taken out of the book: whoever has done one is offered the next. What is offered is what is over a head, on the map, in a talk and at the end of the arrow.
 *  - The pages of the first evening always come.
 *  - **Room:** besides the pages a newcomer has two things to do, whoever is past them four, and one more for every four quests he has done, up to ten. What is over that waits until he has room again.
 *  - **It is spread:** whoever has nothing of somebody yet is asked by him first; a second one from the same person comes only where there is room left and nobody else has anything, or where one has just come to:
 *    in a place of which he has done nothing yet up to three people or three things are for him at once.
 *  - **A scout before a place of theirs** has nothing for whoever is still on the first evening, and then one step of the way after the other: outpost, line, goods, camps, captain.
 *  - One lesson of the class at a time. War boards begin after the first evening; two of their notices can be carried.
 */
export const PACE = { /** Off: everything that could be told is told (tests, tools). */ on: true, newcomer: 2, later: 4, /** One more for so many done, up to. */ each: 4, most: 10, lessons: 1, board: 2, /** From one place at once, while there is room; from one person at a place that is new to him. */ place: 3, fresh: 3 };
type Is = (id: string) => boolean;
type Sort = 'page' | 'chain' | 'board' | 'lesson' | 'side';
/** The way of a place from theirs to ours (chain.ts), in its order. */
const STEPS: readonly string[] = ['go', 'picket', 'line', 'goods', 'camps', 'captain', 'wagon', 'build', 'after'];
const stepOf = (t: TaleDef): number => STEPS.indexOf(/:([a-z]+)_\d+$/.exec(t.id)?.[1] ?? '');
const sortOf = (t: TaleDef): Sort => (t.page !== undefined ? 'page' : t.front!.board ? 'board' : stepOf(t) >= 0 ? 'chain' : t.rewards.learns ? 'lesson' : 'side');
const scouts = new Set(LAND_BOOKS.flatMap((b) => b.people.filter((p) => p.scout).map((p) => p.id as string)));
/** The last page of the first evening, land by land: who has done one of them is no newcomer anywhere. */
const LAST: readonly string[] = LAND_BOOKS.flatMap((b) => (b.ready ? [`tale:${b.land}:${b.ready}`] : []));
/** Where everybody begins: nothing is new to anybody there. */
const HOME: NodeId = FRONT_PLAN.nodes.find((n) => n.ring === 0)!.id;
const nodeOfGiver = (t: TaleDef): NodeId => homeOfPerson(t.giver) ?? t.front!.node;

/** Of everything that could be told (`told`, in the order of the book) what is: pure. `done` and `has` as in told.ts; `has` is done or carried. */
export function paced(all: readonly TaleDef[], told: (t: TaleDef) => boolean, done: Is, has: Is): ReadonlySet<string> {
  const out = new Set<string>(), carried = all.filter((t) => has(t.id) && !done(t.id)), open = all.filter((t) => !has(t.id) && told(t)), newcomer = LAST.length > 0 && !LAST.some(done);
  const isScout = (t: TaleDef): boolean => scouts.has(t.giver) || /:lookout\d+$/.test(t.giver);
  for (const t of open) if (sortOf(t) === 'page') out.add(t.id);
  // A captain who names three places to go for wants one of them to be chosen.
  const going = new Set(carried.filter((t) => stepOf(t) === 0).map((t) => t.giver));
  if (!newcomer) {
    for (const t of open) if (stepOf(t) === 0 && !going.has(t.giver)) out.add(t.id);
    const under = new Set(carried.filter((t) => stepOf(t) > 0).map((t) => t.front!.node));
    for (const t of open.filter((o) => sortOf(o) === 'chain' && stepOf(o) > 0).sort((a, b) => stepOf(a) - stepOf(b))) {
      // One step of a place after the other, whoever asks for it.
      if (!under.has(t.front!.node)) { out.add(t.id); under.add(t.front!.node); }
    }
    if (carried.filter((t) => sortOf(t) === 'board').length < PACE.board) for (const t of open) if (sortOf(t) === 'board') out.add(t.id);
  }
  const side = (t: TaleDef): boolean => sortOf(t) === 'side' || sortOf(t) === 'lesson', mine = carried.filter(side), behind = all.filter((t) => side(t) && done(t.id));
  const count = <K>(l: readonly TaleDef[], of: (t: TaleDef) => K): Map<K, number> => { const m = new Map<K, number>(); for (const t of l) m.set(of(t), (m.get(of(t)) ?? 0) + 1); return m; };
  const at = count(mine, nodeOfGiver), by = count([...carried, ...all.filter((t) => out.has(t.id))].filter((t) => t.page === undefined && !t.front!.board), (t) => t.giver), known = new Set(behind.map(nodeOfGiver)), here = new Map<NodeId, number>();
  const measure = newcomer ? PACE.newcomer : Math.min(PACE.most, PACE.later + Math.floor(behind.length / PACE.each)), room = measure - mine.length, place = Math.max(PACE.place, Math.ceil(measure * 0.6)); let lessons = PACE.lessons - mine.filter((t) => sortOf(t) === 'lesson').length;
  // A lesson first, and then what has come up last: that belongs to where he is in the story.
  const byId = new Map(all.map((t) => [t.id, t])), depth = (t: TaleDef): number => Math.max(0, ...t.after.map((id) => { const a = byId.get(id); return a ? a.page ?? depth(a) : 0; }));
  const list = open.filter(side).map((t, i) => ({ t, i, d: depth(t) + (sortOf(t) === 'lesson' ? 100 : 0) })).sort((a, b) => b.d - a.d || a.i - b.i).map((o) => o.t);
  // First everybody who has nothing with him yet, then a second one, and a third only where he is new. What is offered in one place takes no room from another: he cannot be at both.
  for (const most of [1, 2, PACE.fresh]) for (const t of list) {
    const n = nodeOfGiver(t), fresh = !newcomer && n !== HOME && !known.has(n), lesson = sortOf(t) === 'lesson'; if (out.has(t.id) || (newcomer && isScout(t)) || (by.get(t.giver) ?? 0) >= (fresh ? most : Math.min(2, most))) continue;
    if (room - (here.get(n) ?? 0) <= 0 || (at.get(n) ?? 0) + (here.get(n) ?? 0) >= place || (lesson && lessons <= 0)) continue;
    out.add(t.id); here.set(n, (here.get(n) ?? 0) + 1); by.set(t.giver, (by.get(t.giver) ?? 0) + 1); if (lesson) lessons--;
  }
  return out;
}
