import { PLACE_SIZE } from '../size.ts';
import { linkBetween } from '../paths.ts';
import { alongFrom, picketOf, wayOf } from '../pickets.ts';
import { freshPicket, isOurs, isWon, type ConvoyWar, type PicketWar, type War } from '../state.ts';
import { WAR } from '../tuning.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';
import { DAY, HOUR, inLine, send, shaken, spend, total, type Step } from './step.ts';

/**
 * The pickets between the places. Whoever has one has its road: with theirs on it our pioneers do not get through, with ours on it none of their columns does.
 * They are made for one to three of us. Burnt, they are manned again out of the place they belong to, unless some of ours stay there; and whoever stays there is
 * wanted away.
 */
const P = WAR.picket, Z = PLACE_SIZE.picket;
export const endsOf = (plan: FrontPlan, id: string): readonly [NodeId, NodeId] => { const w = plan.ways[wayOf(plan, id)]!; return [w.a, w.b]; };
/** From where comes who holds it, and what he eats: a place of ours at the end of its road, or, where our siege camp stands before such a place, the one that feeds that. */
export const homeFor = (plan: FrontPlan, w: War, id: string): NodeId | null => endsOf(plan, id).flatMap((o) => { const b = w.nodes[o].before; return isOurs(w.nodes[o]) ? [o] : b && b.built >= 1 && isOurs(w.nodes[b.from]) ? [b.from] : []; }).sort((a, b) => total(w.nodes[b].goods) - total(w.nodes[a].goods))[0] ?? null;
const theirsBy = (plan: FrontPlan, w: War, id: string): NodeId | null => { const { near } = picketOf(plan, id)!; return [near, ...endsOf(plan, id)].find((o) => w.nodes[o].phase === 'enemy' && !isWon(w, landOf(o))) ?? null; };

/** Why nobody can stay there; null: go on. */
export function whyNotMan(plan: FrontPlan, w: War, id: string): string | null {
  const q = w.pickets[id]; if (!q) return 'There is nothing here.';
  if (inLine(plan, w, id)) return 'Their line runs through here. As long as it does nobody can stay.'; if (q.by === 'ours') return 'Ours hold it already.'; if (q.by === 'them') return 'Not while theirs stand here.';
  const home = homeFor(plan, w, id); if (!home) return 'Neither a place of ours nor a siege camp at either end of this road. Nobody would ever bring them anything.';
  if (Math.floor(w.nodes[home].garrison) < P.guard + 2) return 'Nobody can be spared for it at the moment.';
  return total(w.nodes[home].goods) < P.goods ? 'The stores next door are empty. They would have nothing to eat.' : null;
}
export function man(s: Step, id: string): void {
  const { w, plan, now } = s; if (whyNotMan(plan, w, id) !== null) return;
  const home = w.nodes[homeFor(plan, w, id)!], q = w.pickets[id]!; spend(home.goods, P.goods); home.garrison -= P.guard;
  Object.assign(q, { by: 'ours', since: now, guard: P.guard, men: 0, hitAt: now } satisfies Partial<PicketWar>); delete q.fight;
  s.news.push({ t: 'picket', picket: id, node: picketOf(plan, id)!.near, by: 'ours' });
}
/** One of theirs has fallen there. */
export function picketFell(s: Step, id: string, worth = 1): void {
  const q = s.w.pickets[id]; if (!q) return;
  if (q.fight) { q.fight.left = Math.max(0, q.fight.left - worth); return; }
  if (q.by !== 'them') return;
  q.men = Math.max(0, q.men - worth); q.hitAt = s.now;
  if (q.men < 0.5) { Object.assign(q, { by: 'none', since: s.now, men: 0 } satisfies Partial<PicketWar>); s.news.push({ t: 'picket', picket: id, node: picketOf(s.plan, id)!.near, by: 'none' }); }
}
/** They have come for it. */
export function cameForIt(s: Step, c: ConvoyWar): void {
  const q = s.w.pickets[c.picket!]; if (!q) return;
  if (q.by === 'ours') { q.fight = { left: (q.fight?.left ?? 0) + c.count, came: (q.fight?.came ?? 0) + c.count, hold: q.fight?.hold ?? 1, from: c.from }; s.news.push({ t: 'picketAsked', picket: c.picket!, node: picketOf(s.plan, c.picket!)!.near, men: Math.round(c.count) }); return; }
  if (q.by === 'none') { Object.assign(q, freshPicket(s.now), { men: Math.min(Z.stands, c.count), hitAt: s.now }); s.news.push({ t: 'picket', picket: c.picket!, node: picketOf(s.plan, c.picket!)!.near, by: 'them' }); return; }
  q.men = Math.min(Z.stands, q.men + c.count);
}
/** A party for a picket of ours, out of the place it was taken from. */
export function goFor(s: Step, id: string, from: NodeId, men: number): ConvoyWar | null {
  const [a, b] = endsOf(s.plan, id), to = from === a ? b : a; if (!linkBetween(s.plan, from, to)) return null;
  return send(s, { kind: 'warband', ours: false, from, via: [to], count: men, guard: 0, load: {}, hostile: true, picket: id, stopAt: Math.max(1, alongFrom(s.plan, id, from) - 25) });
}

/** Once a step. */
export function tendPicket(s: Step, id: string): void {
  const { w, plan, now, dt } = s, q = w.pickets[id]!, ends = endsOf(plan, id), them = theirsBy(plan, w, id);
  // Their line runs through it: whoever stood there belongs to that, and ours go home. When it moves on it is a picket again.
  if (inLine(plan, w, id)) { if (q.by === 'ours') { const home = homeFor(plan, w, id); if (home) w.nodes[home].garrison += q.guard; Object.assign(q, freshPicket(now)); delete q.fight; } return; }
  if (q.by === 'them') {
    // With no place of theirs at either end nobody stays.
    if (!them) { Object.assign(q, { by: 'none', since: now, men: 0 } satisfies Partial<PicketWar>); return; }
    // What has fallen stays down while somebody is about; left in peace it is whole again, out of the place it belongs to.
    if (q.men < Z.stands && !(s.a.round?.[id] ?? 0) && now - q.hitAt >= P.heals) { w.budget[them] = Math.max(0, (w.budget[them] ?? 0) - (Z.stands - q.men) * 0.5); q.men = Z.stands; }
    return;
  }
  if (q.by === 'none') {
    if (them && now - q.since >= P.mannedAfter && !(s.a.round?.[id] ?? 0)) { w.budget[them] = Math.max(0, (w.budget[them] ?? 0) - Z.stands * 0.5); Object.assign(q, freshPicket(now)); s.news.push({ t: 'picket', picket: id, node: picketOf(plan, id)!.near, by: 'them' }); }
    return;
  }
  // Ours. Between two places of ours nobody needs to stand by the road; they go home.
  const home = homeFor(plan, w, id);
  if (!q.fight && ends.every((o) => isOurs(w.nodes[o]))) { w.nodes[ends[0]].garrison += q.guard; Object.assign(q, { by: 'none', since: now, guard: 0 } satisfies Partial<PicketWar>); return; }
  if (!home) q.guard = Math.max(0, q.guard - (dt / DAY) * 12); else if (!q.fight && q.guard < P.guard && w.nodes[home].garrison > 4) { const k = Math.min(dt / WAR.garrison.each, P.guard - q.guard); q.guard += k; w.nodes[home].garrison -= k; }
  if (!q.fight) { if (q.guard < 0.5) lost(s, id, 0); return; }
  if (w.online === 0) return;
  const f = q.fight, seen = s.a.pickets?.[id], h = dt / HOUR;
  if (seen) f.hold = shaken(f.hold, seen, dt / 1000);
  else { f.left = Math.max(0, f.left - q.guard * WAR.besieged.kills * h); q.guard = Math.max(0, q.guard - f.left * WAR.besieged.hurts * h); f.hold -= dt / P.fallsIn; }
  if (f.left < 0.5) { delete q.fight; s.news.push({ t: 'picketHeld', picket: id, node: picketOf(plan, id)!.near }); } else if (f.hold <= 0) lost(s, id, f.left);
}
function lost(s: Step, id: string, left: number): void {
  const q = s.w.pickets[id]!; delete q.fight;
  if (left >= 1) { Object.assign(q, freshPicket(s.now), { men: Math.min(Z.stands, Math.max(6, left)) }); s.news.push({ t: 'picket', picket: id, node: picketOf(s.plan, id)!.near, by: 'them' }); }
  else Object.assign(q, { by: 'none', since: s.now, guard: 0 } satisfies Partial<PicketWar>);
}
