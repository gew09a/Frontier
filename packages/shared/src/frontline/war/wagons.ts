import { stirUp, tierAt } from '../alert.ts';
import { between, roll } from '../dice.ts';
import { MASTER } from '../master/limits.ts';
import { maySend, sendFrom } from '../outposts/ready.ts';
import { linksOf, route } from '../paths.ts';
import { alongFrom, picketsOn } from '../pickets.ts';
import { STREET } from '../places/streets.ts';
import { alertIn, isOurs, type ConvoyWar, type NodeWar, type War } from '../state.ts';
import { idsOf, nodeOf } from '../theatre.ts';
import { WAR } from '../tuning.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';
import { farAt, inLine, isBarred, oursBeside, ringOf, roadsOut, send, spend, takeOut, total, type Step } from './step.ts';
import { backToThem, menAt, kindAt } from './theirs.ts';

/** Our wagons: pioneers for a place we have held, supplies from one place to the next, and who lies in wait for them. */

// ── Wagons for a new node ───────────────────────────────────────────────────────

/** From the nearest of ours that has a yard for it; null: no neighbour has. */
export function yardFor(plan: FrontPlan, w: War, id: NodeId): NodeId | null { const least = nodeOf(plan, id).ring >= WAR.loading.walls ? 2 : 1; return oursBeside(plan, w, id).filter((l) => w.nodes[l.to].growth >= least)[0]?.to ?? null; }
export function beginLoading(s: Step, id: NodeId, n: NodeWar, again: boolean): void {
  const from = yardFor(s.plan, s.w, id) ?? oursBeside(s.plan, s.w, id)[0]?.to;
  if (!from) { backToThem(s, id, 0.3); s.news.push({ t: 'lost', node: id }); return; }
  const ms = again ? WAR.loading.again : WAR.loading.ms[kindAt(s.plan, id)];
  n.loading = { from, done: 0, ms, given: 0, convoy: null, unpackAt: null };
  n.until = s.now + ms;
  s.news.push({ t: 'loading', node: id, from, ms });
}
export function loading(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now, dt } = s, l = n.loading;
  if (!l) return beginLoading(s, id, n, true);
  if (l.unpackAt !== null) { if (now >= l.unpackAt) settle(s, id, n); return; }
  if (l.convoy !== null) return;
  if (!isOurs(w.nodes[l.from])) return beginLoading(s, id, n, true);
  if (w.online === 0) { n.until = (n.until ?? now) + dt; n.since += dt; return; }
  const fed = spend(w.nodes[l.from].goods, (WAR.loading.needs[kindAt(s.plan, id)] * dt) / l.ms), pace = fed ? 1 : WAR.loading.idle;
  l.done = Math.min(1, l.done + (dt / l.ms) * pace);
  // A place that has been taken and held does not stay empty because nobody carries: at the latest then they set out with what there is.
  const latest = n.since + WAR.loading.latest; if (now >= latest) l.done = 1;
  n.until = Math.min(latest, Math.round(now + ((1 - l.done) * l.ms) / pace));
  if (l.done < 1) return;
  const c = send(s, { kind: 'pioneers', ours: true, from: l.from, via: [id], count: 3, guard: WAR.guard.pioneers + (w.nodes[l.from].growth >= 2 ? WAR.guard.walls : 0), load: { timber: 20 }, hostile: false });
  l.convoy = c.id; n.until = null;
  layAmbush(s, c, 1);
  s.news.push({ t: 'rolling', node: id, from: l.from, convoy: c.id });
}
/** A main place has fallen, with its whole land: nobody loads anything first. Our wagons have been waiting down the road, out of sight, and roll in through the gate. */
export function moveIn(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now } = s, from = yardFor(s.plan, w, id) ?? oursBeside(s.plan, w, id)[0]?.to;
  delete n.siege; delete n.before; if (!from) return settle(s, id, n);
  const c = send(s, { kind: 'pioneers', ours: true, from, via: [id], count: 3, guard: WAR.guard.pioneers + WAR.guard.walls, load: { timber: 20 }, hostile: false }); c.at = Math.max(0, c.length - STREET.wagonsM);
  Object.assign(n, { phase: 'staging', since: now, until: null, contest: null, captain: 'dead', garrison: WAR.garrison.perGrowth, ownSince: now, loading: { from, done: 1, ms: WAR.loading.again, given: 0, convoy: c.id, unpackAt: null } } satisfies Partial<NodeWar>);
  w.budget[id] = 0;
  s.news.push({ t: 'rolling', node: id, from, convoy: c.id });
}
/** The first tents: it is ours. What was left in our siege camp comes along. */
export function settle(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now } = s;
  Object.assign(n, { phase: 'front', since: now, until: null, loading: null, contest: null, captain: 'dead', growth: 1, garrison: WAR.garrison.perGrowth, ownSince: now, supplyAt: now + 6 * 60_000, calmSince: null, aboutAt: now } satisfies Partial<NodeWar>);
  n.goods.timber = (n.goods.timber ?? 0) + 15 + WAR.loading.needs[kindAt(s.plan, id)] + Math.round((n.before?.given ?? 0) * 0.4);
  delete n.before; delete n.siege; delete n.shares;
  w.budget[id] = 0;
  stirUp(s.plan, w, id, WAR.alert.taken, now);
  s.news.push({ t: 'front', node: id, fresh: true });
}

// ── Supplies ────────────────────────────────────────────────────────────────────

/** What a place of ours eats in a day: those who live there and for whom everything has to be carried, the further the more, and its soldiers. The portal feeds itself. */
export function eatsAt(plan: FrontPlan, n: Pick<NodeWar, 'garrison' | 'phase'>, id: NodeId): number {
  if (nodeOf(plan, id).ring === 0) return 0;
  return (WAR.goods.eats + WAR.goods.perRoad * roadsOut(plan, id) + WAR.goods.perMan * n.garrison) * (n.phase === 'pacified' ? WAR.goods.peace : 1);
}
/** Days its stores last. */
export const lastsAt = (plan: FrontPlan, n: Pick<NodeWar, 'garrison' | 'phase' | 'goods'>, id: NodeId): number => { const e = eatsAt(plan, n, id); return e > 0 ? total(n.goods) / e : Infinity; };
export const roomAt = (plan: FrontPlan, n: Pick<NodeWar, 'growth'>, id: NodeId): number => (nodeOf(plan, id).ring === 0 ? WAR.goods.portal : WAR.goods.room[n.growth]!);
/** From where there is plenty to whoever will be hungry first, two roads away at most. `through`: only into a land where there is war. */
export function supply(s: Step, id: NodeId, n: NodeWar, through: boolean): void {
  const { w, plan } = s, ok = (o: NodeId): boolean => isOurs(w.nodes[o]) && w.nodes[o].phase !== 'contested', keeps = Math.max(30, eatsAt(plan, n, id) * WAR.supply.keeps), home = ringOf(s, id) === 0;
  if (total(n.goods) < keeps * (home ? 0.5 : 1) + WAR.supply.load) return;
  const coming = (o: NodeId): number => w.convoys.reduce((m, c) => m + (c.ours && c.stopAt === undefined && c.via.at(-1) === o ? total(c.load) : 0), 0);
  // How long it lasts there, with what is on the road; whoever lies nearer to the war goes first when there is little between them.
  const days = (o: NodeId): number => (total(w.nodes[o].goods) + coming(o)) / Math.max(15, eatsAt(plan, w.nodes[o], o) || 15) + Math.min(3, farAt(s, o)) * 0.35, mine = days(id);
  const to = idsOf(plan).filter((o) => o !== id && ok(o) && ringOf(s, o) > 0 && (!through || (landOf(o) !== landOf(id) && w.lands[landOf(o)]!.mode === 'war')) && total(w.nodes[o].goods) + coming(o) + WAR.supply.load <= roomAt(plan, w.nodes[o], o)).map((o) => ({ o, way: route(plan, id, o, ok) })).filter((q) => q.way && q.way.length <= 2 && q.way.every(ok) && (home || days(q.o) < mine - 0.5)).sort((a, b) => days(a.o) - days(b.o))[0];
  if (!to) return;
  layAmbush(s, send(s, { kind: 'supply', ours: true, from: id, via: to.way!, count: 1, guard: WAR.guard.supply + (n.growth >= 2 ? WAR.guard.walls : 0), load: takeOut(n.goods, WAR.supply.load), hostile: false }), 1);
}
/** In a land at rest nobody needs to see every wagon: what a place has too much of is one road nearer to the front after a while. So what lies far behind still feeds it, through any number of lands. */
export function drift(s: Step, id: NodeId, n: NodeWar): void {
  const { w, plan, dt } = s, to = linksOf(plan, id).map((l) => l.to).filter((o) => w.lands[landOf(o)]!.mode === 'rest' && farAt(s, o) < farAt(s, id)).sort((a, b) => total(w.nodes[a].goods) - total(w.nodes[b].goods))[0];
  if (!to) return;
  const much = Math.min(dt / WAR.lands.drift, total(n.goods) - WAR.lands.keep, roomAt(plan, w.nodes[to], to) - total(w.nodes[to].goods)); if (much <= 0) return;
  const load = takeOut(n.goods, much), there = w.nodes[to].goods; for (const [g, v] of Object.entries(load) as [keyof typeof load, number][]) there[g] = (there[g] ?? 0) + v;
}
/** An enemy next to this piece of road may have sent somebody ahead. Taken out of what he has there. Where a picket of theirs stands beside it nobody has to be sent. */
export function layAmbush(s: Step, c: ConvoyWar, luck: number): void {
  const { w, plan } = s, to = c.via[0]!, near = [c.from, to].flatMap((o) => linksOf(plan, o).map((l) => l.to)).filter((o) => w.nodes[o].phase === 'enemy' && maySend(plan, w, o, WAR.ambush.men[3], menAt(w, o) >= 25));
  if (w.online === 0) return;
  const p = isBarred(plan, w, c.way) ? picketsOn(plan, c.way).find((q) => w.pickets[q.id]?.by === 'them' && !inLine(plan, w, q.id)) : undefined;
  if (p) { const q = w.pickets[p.id]!, men = Math.min(WAR.ambush.picket, Math.floor(q.men)); if (men >= 3) { q.men -= men; c.ambush = { at: Math.min(c.length - 20, Math.max(10, alongFrom(plan, p.id, c.from) - 30)), men, from: p.near, out: false }; return; } }
  if (!near.length) return;
  const alert = Math.max(alertIn(w, to), w.nodes[to].alert) / 100, chance = Math.max(c.kind === 'pioneers' ? WAR.ambush.pioneers : 0, WAR.ambush.least + (WAR.ambush.most - WAR.ambush.least) * alert) * luck * (w.will?.raids.some((r) => r.until > s.now && (r.node === to || r.node === c.from)) ? MASTER.robbers : 1);
  if (roll(w) >= chance) return;
  const from = near[Math.floor(roll(w) * near.length)]!, men = WAR.ambush.men[tierAt(plan, w, from)];
  sendFrom(plan, w, from, men);
  c.ambush = { at: c.length * between(w, WAR.ambush.from, WAR.ambush.to), men, from, out: false };
}
