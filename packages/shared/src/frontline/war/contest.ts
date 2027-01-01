import { siegeStep } from '../outposts/mesh/cut.ts';
import { sendFrom } from '../outposts/ready.ts';
import { linksOf } from '../paths.ts';
import { isWon, type NodeWar } from '../state.ts';
import { WAR } from '../tuning.ts';
import { landOf, type Good, type NodeId, type PlotKind } from '../types.ts';
import { HOUR, seatAt, shaken, spend, type Step } from './step.ts';
import { backToThem, kindAt, menAt, wholeAt } from './theirs.ts';
import { beginLoading } from './wagons.ts';

/**
 * A banner that is fought over. Ours that has just been planted (`taking`) has to stand through three or four waves, made for the group that has taken the place.
 * One that they come for (`keeping`) is besieged: with people there it is a fight, without them soldiers, walls and stores hold out for a while, and then it is
 * lost. Nothing falls while nobody is on.
 */
const wallsOf = (n: NodeWar): number => 1 + (n.plots.palisade ?? 0) * WAR.besieged.palisade + (n.growth >= 3 ? WAR.besieged.stone : 0) + (n.plots.workshop ?? 0) * WAR.besieged.workshop;
/** Hours until a place falls to so many at whom nobody else fights. */
export const hoursLeft = (n: NodeWar, men: number): number => (men < 1 ? Infinity : ((WAR.besieged.hours + WAR.besieged.perMan * n.garrison * wallsOf(n)) * WAR.besieged.against) / men);
export function contest(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now, dt } = s, c = n.contest!, seen = s.a.acted?.[id], sec = dt / 1000;
  if (!c.planted) { if (w.online === 0) c.nextAt += dt; else if (now >= c.nextAt) { backToThem(s, id, c.cut ? WAR.waves.cutBack : 0.6); s.news.push({ t: 'rallied', node: id }); } return; }
  // Nobody of ours is left in the whole land: they do not take in the night what nobody defends. They wait; but whoever has come at it from behind goes as he came.
  if (w.online === 0 && !c.night) { if (c.why === 'keeping' && c.by !== undefined) { for (const o of c.from) if (w.nodes[o].phase === 'enemy') w.budget[o] = Math.min(wholeAt(s.plan, o), menAt(w, o) + c.left / c.from.length); keep(s, n); } return; }
  if (c.why === 'taking' && c.wave < c.of && (now >= c.nextAt || (c.left < 0.5 && c.wave > 0 && now >= c.nextAt - WAR.waves.every + WAR.waves.breath))) {
    // From the neighbours who still belong to them; and a few always come out of the hills: a banner nobody shakes at would be no deed.
    const men = Math.max(1, Math.round(WAR.waves.men[kindAt(s.plan, id)][c.wave]! * (c.cut ? WAR.waves.cut : 1))), from = c.cut ? [] : linksOf(s.plan, id).map((l) => l.to).filter((o) => w.nodes[o].phase === 'enemy').sort((a, b) => menAt(w, b) - menAt(w, a)).slice(0, 2);
    for (const o of from) sendFrom(s.plan, w, o, (men * 0.5) / from.length);
    c.wave++; c.left += men; c.from = from; c.nextAt = now + WAR.waves.every;
    s.news.push({ t: 'wave', node: id, wave: c.wave, of: c.of, men, from });
  }
  // Behind the first lot of those who want it back there are more of them.
  if (c.why === 'keeping' && c.wave < c.of && (now >= c.nextAt || (c.left < 0.5 && now >= c.nextAt - WAR.waves.every + WAR.waves.breath))) {
    const men = Math.round((c.came ?? WAR.press.five) * WAR.press.grows ** c.wave); c.wave++; c.left += men; c.nextAt = now + WAR.waves.every; s.news.push({ t: 'wave', node: id, wave: c.wave, of: c.of, men, from: c.from });
  }
  if (seen) n.until = Math.max(now + (c.of - c.wave) * WAR.waves.every, now + 1000);
  if (seen) c.hold = shaken(c.hold, seen, sec);
  else if (c.left > 0) {
    const h = dt / HOUR, kills = Math.min(c.left, n.garrison * wallsOf(n) * WAR.besieged.kills * h), armed = c.why === 'taking' || spend(n.goods, kills / WAR.besieged.shots);
    c.hold -= h / hoursLeft(n, c.left);
    c.left = Math.max(0, c.left - (armed ? kills : kills * 0.3)); n.garrison = Math.max(0, n.garrison - c.left * WAR.besieged.hurts * h);
    // Fractions of a man do not go on for ever.
    if (c.left < 0.3) c.left = 0;
  } else c.hold = Math.min(1, c.hold + sec / WAR.banner.mendS);
  if (c.hold <= 0) return c.why === 'taking' ? (backToThem(s, id, c.cut ? WAR.waves.cutBack : 0.5), void s.news.push({ t: 'bannerDown', node: id })) : lose(s, id, n);
  // The last ones who hang about without anybody to fight go home after a while.
  if (c.wave < c.of || (c.left >= 0.5 && (c.why === 'keeping' || now < c.nextAt - WAR.waves.every + WAR.waves.last))) return;
  s.news.push({ t: 'held', node: id, why: c.why });
  if (c.why === 'keeping') { keep(s, n); return; }
  Object.assign(n, { phase: 'staging', since: now, until: null, contest: null, captain: 'dead' } satisfies Partial<NodeWar>);
  beginLoading(s, id, n, false);
}
export function keep(s: Step, n: NodeWar): void { Object.assign(n, { phase: 'front', since: s.now, until: null, contest: null } satisfies Partial<NodeWar>); }
/** Buildings are damaged and not gone, and half of what lay there is still there for whoever comes back. */
function lose(s: Step, id: NodeId, n: NodeWar): void {
  const { w } = s, /** What was announced takes the walls, not what people have put away. */ safe = n.contest?.night === true, { armoury } = n;
  backToThem(s, id, 0.7);
  if (safe && armoury) n.armoury = armoury;
  for (const k of Object.keys(n.plots) as PlotKind[]) n.plots[k] = Math.round(n.plots[k]! * 50) / 100;
  if (!safe) for (const g of Object.keys(n.goods) as Good[]) n.goods[g] = Math.floor(n.goods[g]! / 2);
  // They have what they wanted, and grow easy for a while.
  const land = w.lands[landOf(id)]!; land.alert *= 0.8; n.alert *= 0.6; land.restUntil = Math.max(land.restUntil, s.now + WAR.press.rest);
  // Their main place is theirs again, and so is the war in that land.
  if (seatAt(s, id)) land.wonAt = null;
  s.news.push({ t: 'lost', node: id });
}
/** Whoever commands there is dead: some of those who still live get to the next place of theirs, the others are never seen again. */
export function scatter(s: Step, id: NodeId): number {
  const { w, plan } = s, left = Math.floor(menAt(w, id) * WAR.waves.flee), to = siegeStep(w.front, id) ? [] : linksOf(plan, id).map((l) => l.to).filter((o) => w.nodes[o].phase === 'enemy' && landOf(o) === landOf(id) && !isWon(w, landOf(o)));
  w.budget[id] = 0; for (const o of to) w.budget[o] = Math.min(wholeAt(plan, o), menAt(w, o) + left / to.length);
  return to.length ? left : 0;
}
