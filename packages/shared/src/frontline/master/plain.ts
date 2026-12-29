import { TROUBLES, openings } from '../incidents/index.ts';
import { linksOf } from '../paths.ts';
import { roll } from '../dice.ts';
import { isOurs } from '../state.ts';
import { nodeOf } from '../theatre.ts';
import type { NodeId } from '../types.ts';
import { LIEUTENANTS, MASTER } from './limits.ts';
import { meansAt, mostMen, objections, snapshotOf, type Table } from './rules.ts';
import type { Order } from './types.ts';

/**
 * The plain master: no language model, only eyes. He looks at how people are doing and proposes the one thing that would make the evening better,
 * with the reason. He is no enemy: he does not want to win. Whatever he proposes has passed the same checks as anything else, and waits like anything else.
 */
export interface Advice { order: Order; why: string }
export function advise(t: Table, luck: { dice: number }): Advice | null {
  const { plan, war: w, trouble: q } = t, s = snapshotOf(t), ideas: Advice[] = [], pick = <T,>(l: readonly T[]): T | undefined => l[Math.floor(roll(luck) * l.length)];
  const front = s.nodes.filter((n) => n.phase === 'front' && n.ring > 0 && n.far === 1), busy = [...s.nodes].filter((n) => isOurs(w.nodes[n.id]) && n.ring > 0).sort((a, b) => b.minutes24 - a.minutes24), last = s.history.at(-1);
  /** Who next to it could spare most men. */
  const against = (to: NodeId): { from: NodeId; can: number } | null => linksOf(plan, to).map((l) => ({ from: l.to, can: meansAt(w, l.to) })).sort((a, b) => b.can - a.can)[0] ?? null;
  const add = (order: Order, why: string): void => { ideas.push({ order, why }); };
  if (s.people.deathsPerHour > MASTER.struggling * 0.7) {
    // Something to be proud of, and no new worry.
    const n = busy[0]; if (n) add({ type: 'rumour', node: n.id, text: `They say the Vhar at the edge of ${n.name} have stopped singing in the evening. They are tired, too.`, bounty: { for: 'escort', pieces: 12, hours: 12 } }, `People die ${s.people.deathsPerHour} times in an hour of play. A breath, and something easy that pays.`);
    return first(t, ideas);
  }
  const eager = s.week.taken > s.week.lost + 1, robbed = s.week.wagons ? s.week.robbed / s.week.wagons : 0;
  if (eager && w.online >= MASTER.siege.people) for (const n of front) { const a = against(n.id), men = a ? Math.min(a.can, Math.round(mostMen(w) * 1.3)) : 0; if (a && men >= MASTER.siege.men) add({ type: 'siege', from: a.from, to: n.id, men }, `${s.week.taken} places taken and ${s.week.lost} lost: it goes too easily, and ${nodeOf(plan, a.from).name} has ${a.can} men with nothing to do.`); }
  if (eager) for (const n of front) { const a = against(n.id), who = pick(Object.keys(LIEUTENANTS)), men = a ? Math.min(a.can, mostMen(w), 6 + s.people.online * 2) : 0; if (a && who && men >= 5) add({ type: 'lieutenant', who, from: a.from, to: n.id, men }, `${n.name} is at the front and nobody has come for it. Somebody with a name makes it a story.`); }
  if (!s.trouble.length && w.online > 0) for (const o of openings(plan, w, q).filter((x) => x.kind === 'rift')) add({ type: 'rift', place: o.place.id }, `All quiet behind the lines near ${nodeOf(plan, o.place.near).name}, and ${TROUBLES.rift.stages[0]!.name.toLowerCase()} is something for ${TROUBLES.rift.stages[0]!.people} or more.`);
  if (robbed < 0.1 && s.week.wagons > 6) { const n = pick(busy.filter((o) => o.goods > 25)); if (n) add({ type: 'raid', node: n.id, hours: 2 }, `Of ${s.week.wagons} wagons this week ${s.week.robbed} were robbed. Two hours in which it is worth walking beside one.`); }
  if (s.people.minutes.h24 > 120 && s.people.most24 >= 3) for (const n of front.filter((o) => o.growth >= 2)) { const a = against(n.id), men = a ? Math.min(a.can, MASTER.night.most, Math.max(6, Math.round(n.garrison * 1.1))) : 0; if (a && men >= 6) add({ type: 'night', from: a.from, to: n.id, men, inHours: 8 }, `${n.name} has walls and ${n.garrison} soldiers. Something can happen tonight that one reads about tomorrow; it may well hold.`); }
  for (const n of front) { const a = against(n.id); if (a && a.can > 8) add({ type: 'aim', from: a.from, at: n.id, hours: 6 }, `${nodeOf(plan, a.from).name} has ${a.can} men and no plan. Now it has one.`); }
  const quiet = busy.at(-1); if (quiet) add({ type: 'rumour', node: quiet.id, text: `Somebody has seen lights near ${quiet.name}. Nobody has seen who was carrying them.`, bounty: { for: 'trouble', pieces: 10, hours: 12 } }, `Hardly anybody goes to ${quiet.name}.`);
  // Not the same thing twice.
  return first(t, [...ideas.filter((i) => i.order.type !== last?.type), ...ideas]);
}
const first = (t: Table, l: readonly Advice[]): Advice | null => l.find((i) => objections(t, i.order).length === 0) ?? null;
