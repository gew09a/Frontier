import { stirUp } from '../alert.ts';
import { linkBetween, whereIs } from '../paths.ts';
import { whose } from '../line/whose.ts';
import { cameIn } from '../places/alarm.ts';
import { cameToCamp } from '../places/answer.ts';
import { isOurs, type ConvoyWar, type NodeWar } from '../state.ts';
import { WAR } from '../tuning.ts';
import type { Good, NodeId } from '../types.ts';
import { cameToOurs, engineLost } from './before.ts';
import { cameForIt } from './pickets.ts';
import { HOUR, gone, type Step } from './step.ts';
import { menAt, wholeAt } from './theirs.ts';
import { beginLoading, layAmbush, roomAt } from './wagons.ts';

/** Whoever is on a road, once a step: numbers that go from yard to yard. */
export const what = (c: ConvoyWar): 'pioneers' | 'supply' => (c.kind === 'pioneers' ? 'pioneers' : 'supply');

export function march(s: Step, c: ConvoyWar): void {
  const { w, plan, now, dt } = s, sec = dt / 1000;
  if (s.a.held?.has(c.id) && !c.ambush?.out) return;
  if (c.ours) {
    const a = c.ambush;
    // Nobody of theirs lies in wait on ground of ours: further on, or not at all.
    if (a && !a.out && c.at >= a.at && w.front) { const p = whereIs(plan, c); if (whose(plan, w, p.x, p.z) === 'ours') a.at = c.at + 40; }
    if (a && !a.out && c.at >= a.at) { a.out = true; s.news.push({ t: 'ambush', convoy: c.id, from: c.from, to: c.via[0]!, men: a.men, what: what(c) }); }
    if (a?.out) {
      c.halted = true;
      const seen = s.a.wagons?.[c.id];
      if (seen) { if (seen.foes > 0) c.hurt += (sec / WAR.ambush.lostS) * Math.min(1.5, seen.foes / 3) * (seen.friends > 0 ? 0.4 : 1); }
      else { const k = (dt / HOUR) * 40, g = c.guard; c.guard = Math.max(0, g - a.men * k); a.men = Math.max(0, a.men - g * k * 1.4); if (a.men < 0.4) a.men = 0; if (c.guard < 0.4) c.hurt += sec / WAR.ambush.lostS; }
      if (a.men < 0.5) { c.ambush = null; c.halted = false; stirUp(plan, w, c.from, WAR.alert.beaten, now); s.news.push({ t: 'saved', convoy: c.id, what: what(c) }); }
      else if (c.hurt >= 1) { gone(w, c); engineLost(s, c); s.news.push({ t: 'wagonLost', convoy: c.id, what: what(c), to: c.via.at(-1)! }); const n = w.nodes[c.via.at(-1)!]; if (c.kind === 'pioneers' && n.loading?.convoy === c.id) beginLoading(s, c.via.at(-1)!, n, true); return; }
    }
    if (c.halted) return;
  } else if (c.hostile && holdsBack(s, c)) return;
  c.at += c.mps * sec;
  if (c.stopAt !== undefined && c.via.length === 1 && c.at >= c.stopAt) { gone(w, c); if (c.picket !== undefined) cameForIt(s, c); else cameToOurs(s, c, c.via[0]!); return; }
  if (c.at < c.length) return;
  // Over the last point, and on along the next way.
  const here = c.via[0]!, rest = c.via.slice(1);
  if (rest.length && (c.ours ? isOurs(w.nodes[here]) : w.nodes[here].phase === 'enemy') && linkBetween(plan, here, rest[0]!)) { const l = linkBetween(plan, here, rest[0]!)!; Object.assign(c, { from: here, via: rest, at: c.at - c.length, way: l.way, length: l.length }); if (c.ours) layAmbush(s, c, 0.6); return; }
  arrive(s, c, here);
}
/** With nobody on they stay within sight of the fires and wait, and for a while after somebody has come back. */
function holdsBack(s: Step, c: ConvoyWar): boolean {
  if (c.night) { c.halted = false; return false; }
  const { w, now } = s, goal = c.via[0]!, end = c.stopAt ?? c.length, close = c.via.length === 1 && end - c.at <= (c.picket === undefined ? WAR.press.waitM : 60), busy = c.picket === undefined && w.nodes[goal].phase === 'contested', wait = close && (w.online === 0 || now - w.onlineSince < WAR.press.welcome || busy);
  if (wait && !c.halted) { c.halted = true; if (!busy && c.picket === undefined) s.news.push({ t: 'waiting', to: goal, men: Math.round(c.count) }); }
  if (!wait) c.halted = false;
  return c.halted;
}
export function arrive(s: Step, c: ConvoyWar, id: NodeId): void {
  const { w, now, plan } = s, n = w.nodes[id];
  gone(w, c);
  if (c.ours) {
    if (c.kind === 'pioneers') { if (n.phase === 'staging' && n.loading?.convoy === c.id) { n.loading.unpackAt = now + WAR.unpack; n.until = n.loading.unpackAt; stirUp(plan, w, id, WAR.alert.wagon, now); s.news.push({ t: 'arrived', node: id, convoy: c.id }); } return; }
    if (!isOurs(n)) return;
    for (const [g, v] of Object.entries(c.load) as [Good, number][]) n.goods[g] = Math.min(roomAt(plan, n, id), (n.goods[g] ?? 0) + v);
    s.news.push({ t: 'supplied', node: id, from: c.from, convoy: c.id });
    return;
  }
  if (!c.hostile || !isOurs(n)) {
    // Soldiers who come to stand guard, a part of a war camp, or simply men for whoever is short of them: all of them belong to that place from now on.
    const at = n.phase === 'enemy' ? id : c.from; w.budget[at] = Math.min(wholeAt(plan, at), menAt(w, at) + c.count);
    cameIn(s, id, c.id); cameToCamp(s, id, c.id); if (n.phase === 'enemy') s.news.push({ t: 'joined', node: id, from: c.from, men: Math.round(c.count), convoy: c.id });
    return;
  }
  const party = Math.round(c.count);
  Object.assign(n, { phase: 'contested', since: now, until: null, contest: { why: 'keeping', planted: true, wave: 1, of: WAR.press.lots, left: party, came: party, nextAt: now + WAR.waves.every, hold: 1, from: [c.from], ...(c.night ? { night: true as const } : {}) } } satisfies Partial<NodeWar>);
  s.news.push({ t: 'planted', node: id, why: 'keeping' });
}
