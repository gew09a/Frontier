import { tierAt } from '../alert.ts';
import type { News } from '../news.ts';
import type { NodeWar, War } from '../state.ts';
import { nodeOf } from '../theatre.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { STREET, calledBy, heldBy, isBegun, newSiege, stageMen, streetsOf, type Siege, type Stage, type ThingKey } from './streets.ts';

/** How the fight through a town goes (streets.ts), by rules alone. All of it writes to `w`. */
export interface Storm {
  readonly plan: FrontPlan; readonly w: War; readonly now: number; readonly news: News[];
  /** Nothing before the streets keeps us out any more: the ward is down, and the roads that feed the place are ours. */ open(id: NodeId): boolean;
  /** The last stage is ours: whoever has the say comes out. */ out(id: NodeId, n: NodeWar): void;
}
/** Men who run and get somewhere later. */
const send = (c: Siege['stages'][number], men: number, at: number): void => { if (men <= 0) return; c.due += men; c.dueAt = Math.max(c.dueAt, at); };
/** Those who still stand in a camp outside when it breaks: into the street, as long as that is theirs and has room for them. The others have seen enough. */
export function runForTheGate(s: Pick<Storm, 'now' | 'w'>, n: NodeWar, men: number): void { const q = n.siege; if (q && q.won < 3) { const c = q.stages[q.won]!; send(c, Math.min(men, roomIn(s.w, c)), s.now + STREET.runMs); } }
const roomIn = (w: War, c: Siege['stages'][number]): number => Math.max(0, Math.ceil(c.full * (w.online <= 2 ? 1 : STREET.crammed) - c.men - c.due - 1e-6));

/** Once a step for every place of theirs that has streets, as long as the war is in its land. `people`: of ours who are there. */
export function tendStreets(s: Storm, id: NodeId, n: NodeWar, people: number): void {
  const { plan, w, now } = s, d = nodeOf(plan, id), def = streetsOf(d); if (!def) return;
  const tier = tierAt(plan, w, id), many = Math.max(people, 1 + (Math.max(1, w.online) - 1) / 2), q = n.siege ??= newSiege(d.ring, tier, many, now);
  // At night, with nobody of ours in the whole country, nothing is lost here either: the time begins when the first of us is back.
  if (people > 0 || (w.online === 0 && isBegun(q) && now - q.aboutAt <= STREET.holds)) q.aboutAt = now;
  if (now - q.aboutAt > STREET.holds && (isBegun(q) || n.captain === 'out')) {
    // Nobody has been seen for so long: they are back in every street.
    if (q.won > 0) s.news.push({ t: 'streetsLost', node: id });
    n.siege = newSiege(d.ring, tier, many, now); if (n.captain === 'out') { n.captain = 'hidden'; n.until = null; } return;
  }
  q.stages.forEach((c, i) => {
    const k = i as Stage;
    if (c.due > 0 && now >= c.dueAt) { c.men += c.due; c.due = 0; }
    if (k < q.won || c.men < c.full || c.due > 0) return;
    // As many as there are of us to fight. Whoever is one too many has never been there; whoever is added comes out of the houses.
    const want = stageMen(d.ring, k, tier, many) - (q.done.includes('store') && k === 2 ? 1 : 0);
    if (people === 0) c.men = c.full = want; else if (want > c.full) { send(c, want - c.full, now + 3000); c.full = want; }
  });
  if (q.push) {
    // Where nobody is they take nothing back this way: the streets are theirs again when we have been gone for long enough.
    if (people === 0) { if (now - q.aboutAt > STREET.fresh) delete q.push; }
    // One or two who have gone on already are left to finish what they have begun: nobody runs into their backs in the middle of it.
    else if (q.push.until === null) { if (now >= q.push.at && !(w.online <= 2 && now - (q.stages[q.won]?.hitAt ?? 0) < STREET.breathMs)) { q.push.until = now + STREET.pushFor; s.news.push({ t: 'push', node: id, stage: q.push.stage, men: q.push.men }); } }
    else if (q.push.men <= 0 || now >= q.push.until) beatenOff(s, id, q);
  }
  if (q.won === 3 || !s.open(id)) return;
  const k = q.won as Stage, c = q.stages[k]!, hot = people > 0 && now - c.hitAt < STREET.fresh, call = calledBy(def, q, k)?.calls, each = (call?.everyMs ?? 0) * (STREET.callsFew[Math.ceil(many) - 1] ?? 1);
  if (!hot) { q.callAt = Math.max(q.callAt, now + each * 0.6); q.sendAt = Math.max(q.sendAt, now + STREET.sendsMs); }
  if (call && now >= q.callAt) { q.callAt = now + each; send(c, Math.min(Math.max(1, Math.round(c.full * call.share)), Math.ceil(c.full - c.men - c.due)), now + 1000); }
  if (now >= q.sendAt) {
    q.sendAt = now + STREET.sendsMs;
    const from = n.camps.reduce((a, o) => (o.men > (a?.men ?? 0) ? o : a), null as NodeWar['camps'][number] | null);
    if (from) { const men = Math.min(STREET.sends, from.men); from.men -= men; from.hitAt = now; send(c, men, now + STREET.runMs); s.news.push({ t: 'sent', node: id, men }); }
  }
  breaks(s, id, n, people > 0 && c.men <= c.full * STREET.weary && now - c.hitAt > STREET.wearyMs);
}

/** They have not got it. Against more of us there is one more lot of them behind. */
function beatenOff(s: Storm, id: NodeId, q: Siege): void {
  const p = q.push!; if (p.more > 0) { q.push = { ...p, men: Math.max(3, Math.round((q.stages[p.stage + 1] ?? q.stages[p.stage]!).full * STREET.push)), at: s.now + STREET.againMs, until: null, more: p.more - 1 }; return; }
  s.news.push({ t: 'pushed', node: id, stage: p.stage }); delete q.push;
}
/** A stage with hardly anybody left in it breaks, and whoever is left runs back to the next. */
function breaks(s: Storm, id: NodeId, n: NodeWar, weary = false): void {
  const q = n.siege, d = nodeOf(s.plan, id), def = streetsOf(d); if (!q || !def) return;
  while (q.won < 3 && s.open(id)) {
    const k = q.won as Stage, c = q.stages[k]!, left = c.men + c.due;
    if ((left > c.full * STREET.breaks && !weary) || heldBy(def, q, k) || q.push) return;
    weary = false;
    c.men = 0; c.due = 0; q.won++; q.callAt = q.sendAt = 0;
    const next = q.stages[k + 1] ?? c, party = s.w.online >= STREET.again; const come = k < 2 ? Math.min(left, roomIn(s.w, next)) : 0; send(next, come, s.now + STREET.runMs);
    if (k < 2 || party) q.push = { stage: k, men: s.w.online <= 1 ? 2 : Math.max(3, Math.round(next.full * STREET.push)), at: s.now + (s.w.online <= 2 ? STREET.pushMsFew : STREET.pushMs), until: null, more: party && k < 2 ? 1 : 0 };
    s.news.push({ t: 'street', node: id, stage: k, left });
    if (q.won === 3) s.out(id, n);
  }
}

/** One of a stage has fallen. */
export function streetFell(s: Storm, id: NodeId, n: NodeWar, stage: Stage, worth: number, runs = false): void { const c = n.siege?.stages[stage]; if (!c) return; if (runs) c.due = Math.max(0, c.due - worth); else { c.men = Math.max(0, c.men - worth); c.hitAt = s.now; } breaks(s, id, n); }
/** One of those who have come for a stage of ours has fallen. */
export function pusherFell(s: Storm, id: NodeId, n: NodeWar): void { const q = n.siege; if (!q?.push) return; q.push.men = Math.max(0, q.push.men - 1); if (q.push.men === 0) { beatenOff(s, id, q); breaks(s, id, n); } }
/** Somebody has seen to one of the things there. */
export function thingDone(s: Storm, id: NodeId, n: NodeWar, key: ThingKey): void {
  const q = n.siege, t = streetsOf(nodeOf(s.plan, id))?.things.find((o) => o.key === key); if (!q || !t || q.done.includes(key) || q.won > t.stage) return;
  q.done = [...q.done, key]; const c = q.stages[t.stage]!;
  if (t.thins) { const gone = Math.min(c.men, Math.round(c.full * t.thins)); c.men -= gone; c.full = Math.max(1, c.full - gone); }
  s.news.push({ t: 'thing', node: id, key }); breaks(s, id, n);
}
/** One of those who have the say has fallen. True: he was the last of them. */
export function sayFell(s: Storm, id: NodeId, n: NodeWar, who: string): boolean {
  const q = n.siege; if (!q) return true;
  if (!q.down.includes(who)) { q.down = [...q.down, who]; const left = STREET.say.filter((o) => !q.down.includes(o)).length; if (left > 0) s.news.push({ t: 'sayFell', node: id, left }); }
  return STREET.say.every((o) => q.down.includes(o));
}
