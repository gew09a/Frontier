import { pathToFileURL } from 'node:url';
import { FRONT_PLAN, advance, answerFor, deed, idsOf, isBesieged, letsGo, menAt, nodeOf, sendersFor, wholeAt, newWar, type NodeId, type War } from '@frontier/shared/frontline';

/**
 * Can raids behind the lines empty a land? By rules alone, over weeks: so many groups raise an alarm every so many minutes, day and night, somewhere else each time,
 * and kill everybody who comes. The worst there can be; people sleep, lose, and get away. Without raids beside it: what the war does by itself.
 *   WORLD=frontline npx tsx tests/bots/frontRaids.ts [days 14] [groups 10] [people in one 5] [minutes between two alarms of one 6]
 */
export interface Raided { all: number; least: number; lowest: { place: string; share: number }; mean: number; away: number; awayMost: number; fell: number; alarms: number; unanswered: number; alert: number; /** Hours after the last raid until nobody is missing any more. */ backH: number }
const MIN = 60_000, STEP = 20_000, spare = (w: War, id: NodeId): number => (isBesieged(w.nodes[id], w.now) ? 0 : letsGo(w.nodes[id], wholeAt(FRONT_PLAN, id), menAt(w, id)));
export function raids(days: number, groups: number, people: number, every: number, o: { dies?: number; rest?: number } = {}): Raided {
  const plan = FRONT_PLAN, ids = idsOf(plan).filter((id) => nodeOf(plan, id).ring > 0), whole = ids.reduce((n, id) => n + wholeAt(plan, id), 0), sum = (w: War): number => ids.reduce((n, id) => n + menAt(w, id), 0);
  let w = newWar(plan, 0, 3), out: { of: NodeId; men: number; at: number }[] = [], next = Array.from({ length: groups }, (_, i) => (i / Math.max(1, groups)) * every * MIN), k = 0, least = 1, total = 0, steps = 0, awaySum = 0, fell = 0, alarms = 0, unanswered = 0, awayMost = 0, low = { place: '', share: 1 }, backH = NaN; const end = days * 24 * 60 * MIN, stop = end + (o.rest ?? 48) * 60 * MIN;
  for (let now = 0; now <= stop; now += STEP) {
    w = advance(plan, w, { now, online: 50 }).war;
    // They are there after a minute and a half, and nobody of them goes home.
    for (const h of out.filter((q) => q.at <= now)) { const dead = Math.round(h.men * (o.dies ?? 1)); w = deed(plan, w, { t: 'back', node: h.of, men: h.men - dead, fell: dead }).war; fell += dead; } out = out.filter((q) => q.at > now);
    if (now < end) next = next.map((at) => {
      if (now < at) return at; const place = nodeOf(plan, ids[k++ % ids.length]!), far = (id: NodeId): number => Math.hypot(nodeOf(plan, id).x - place.x, nodeOf(plan, id).z - place.z) * 1.2 + 350; alarms++; w = deed(plan, w, { t: 'bell', node: place.id }).war;
      const sent = sendersFor(answerFor(people), ids.filter((id) => w.nodes[id].phase === 'enemy').map((id) => ({ id, spare: spare(w, id), far: far(id) }))); if (!sent.length) unanswered++;
      for (const s of sent) { w = deed(plan, w, { t: 'sent', node: s.id, men: s.men }).war; out.push({ of: s.id, men: s.men, at: now + 5 * MIN }); } return at + every * MIN;
    });
    const all = sum(w), away = out.reduce((n, q) => n + q.men, 0);
    if (now < end) { least = Math.min(least, all / whole); total += all / whole; steps++; awaySum += away; awayMost = Math.max(awayMost, away); for (const id of ids) { const share = menAt(w, id) / wholeAt(plan, id); if (share < low.share) low = { place: nodeOf(plan, id).name, share }; } } else if (Number.isNaN(backH) && all >= whole - 2) backH = (now - end) / 60 / MIN;
  }
  return { all: whole, least, lowest: low, mean: total / steps, away: awaySum / steps, awayMost, fell, alarms, unanswered, alert: Object.values(w.lands)[0]!.alert, backH };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [days = 14, groups = 10, people = 5, every = 6] = process.argv.slice(2).map(Number), p = (v: number): string => `${Math.round(v * 100)} %`;
  for (const [g, n, e] of process.argv.length > 3 ? [[groups, people, every]] as const : [[10, 5, 6], [10, 5, 60], [4, 20, 20]] as const) {
    const r = raids(days, g, n, e); console.log(`${days} days, ${g} groups of ${n}, an alarm every ${e} min each: of ${r.all} men there were ${p(r.mean)} on average, ${p(r.least)} at the least; the emptiest place ${r.lowest.place} at ${p(r.lowest.share)}; away at once ${r.away.toFixed(0)}, at most ${r.awayMost}; dead an hour ${(r.fell / days / 24).toFixed(0)}; ${r.alarms} alarms, ${p(r.unanswered / Math.max(1, r.alarms))} unanswered; whole again after ${r.backH.toFixed(1)} h`);
  }
}
