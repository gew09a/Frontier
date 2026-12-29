import { openings, troubleSpot, wildOf } from '../incidents/index.ts';
import type { Troubles } from '../incidents/types.ts';
import { linksOf, roadsFrom, roadsTo, route } from '../paths.ts';
import { isOurs, isWon, type War } from '../state.ts';
import { isNode, nodeOf } from '../theatre.ts';
import { WAR } from '../tuning.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';
import { BOUNTY_WORDS, LIEUTENANTS, MASTER, lastThatFits } from './limits.ts';
import type { Council, Hour, Order, OrderRecord, Will, WarSnapshot } from './types.ts';

/** What the checks look at. Asked when something is proposed, when somebody says yes, and once more when it begins: the world moves in between. */
export interface Table { plan: FrontPlan; war: War; trouble: Troubles; council: Council }
const HOUR = 3_600_000;

// ── What people have done ───────────────────────────────────────────────────────
const KEEP_HOURS = 7 * 24;
export const noCouncil = (now: number): Council => ({ orders: [], hours: [], nextAt: now + MASTER.every, nightAt: null });
/** Writes to `c`: this hour. */
export function hourOf(c: Council, now: number): Hour {
  const hour = Math.floor(now / HOUR), last = c.hours.at(-1);
  if (last?.hour === hour) return last;
  const h: Hour = { hour, minutes: 0, at: {}, most: 0, deaths: 0, kills: 0, taken: 0, lost: 0, held: 0, sent: 0, robbed: 0 };
  c.hours.push(h); while (c.hours.length > KEEP_HOURS) c.hours.shift();
  return h;
}
const lately = (c: Council, now: number, hours: number): Hour[] => c.hours.filter((h) => h.hour > Math.floor(now / HOUR) - hours);
type Count = Exclude<keyof Hour, 'hour' | 'at' | 'most'>;
const sum = (l: readonly Hour[], k: Count): number => l.reduce((n, h) => n + h[k], 0);
/** Of everybody together, in an hour that one of them plays. */
export const deathsPerHour = (c: Council, now: number): number => { const l = lately(c, now, 3), m = sum(l, 'minutes'); return m < 10 ? 0 : (sum(l, 'deaths') / m) * 60; };
const minutesAt = (c: Council, now: number, id: NodeId): number => lately(c, now, 24).reduce((n, h) => n + (h.at[id] ?? 0), 0);

export function snapshotOf({ plan, war: w, trouble: q, council: c }: Table, takenAt = new Date().toISOString()): WarSnapshot {
  const r = (n: number): number => Math.round(n * 10) / 10, day = lately(c, w.now, 24), week = lately(c, w.now, KEEP_HOURS), ours = roadsFrom(plan, (id) => isOurs(w.nodes[id])), theirs = roadsFrom(plan, (id) => !isOurs(w.nodes[id])), hours = (ms: number): number => r(ms / HOUR);
  return {
    version: 1, takenAt,
    people: { online: w.online, minutes: { h3: Math.round(sum(lately(c, w.now, 3), 'minutes')), h24: Math.round(sum(day, 'minutes')), h48: Math.round(sum(lately(c, w.now, 48), 'minutes')) }, most24: Math.max(0, ...day.map((h) => h.most)), deathsPerHour: r(deathsPerHour(c, w.now)), kills24: sum(day, 'kills') },
    lands: plan.lands.map((l) => ({ id: l.id, name: l.name, mode: w.lands[l.id]!.mode, alert: Math.round(w.lands[l.id]!.alert), ours: l.nodes.filter((n) => isOurs(w.nodes[n.id])).length, of: l.nodes.length, won: isWon(w, l.id) })),
    nodes: plan.nodes.map((d) => { const n = w.nodes[d.id], mine = isOurs(n); return { id: d.id, name: d.name, land: landOf(d.id), ring: d.ring, phase: n.phase, far: (mine ? theirs : ours).get(d.id) ?? 99, growth: n.growth, garrison: Math.round(n.garrison), goods: Math.round(Object.values(n.goods).reduce((a, b) => a + (b ?? 0), 0)), troops: mine ? 0 : Math.round(w.budget[d.id] ?? 0), ready: n.ready, next: linksOf(plan, d.id).map((l) => l.to), minutes24: Math.round(minutesAt(c, w.now, d.id)), since: hours(w.now - n.ownSince) }; }),
    week: { taken: sum(week, 'taken'), lost: sum(week, 'lost'), held: sum(week, 'held'), wagons: sum(week, 'sent'), robbed: sum(week, 'robbed') },
    road: { ours: w.convoys.filter((o) => o.ours).length, theirs: w.convoys.filter((o) => o.hostile).length },
    trouble: q.list.map((t) => ({ kind: t.kind, near: t.node, stage: t.stage, alone: Math.round(t.alone / 60_000) })),
    running: c.orders.filter((o) => o.status === 'running').map((o) => ({ type: o.order.type, at: placeOfOrder(plan, o.order), hoursLeft: o.until === null ? null : hours(Math.max(0, o.until - w.now)) })),
    history: c.orders.filter((o) => o.status !== 'waiting').slice(-12).map((o) => ({ type: o.order.type, status: o.status, hoursAgo: r((Date.parse(takenAt) - o.at) / HOUR), outcome: o.outcome, note: o.note })),
  };
}
/** The place it is about. */
export function placeOfOrder(plan: FrontPlan, o: Order): NodeId | null { switch (o.type) { case 'aim': return o.at; case 'raid': case 'rumour': return o.node; case 'rift': return wildOf(plan, o.place)?.near ?? null; default: return o.to; } }

// ── What he may do ──────────────────────────────────────────────────────────────

const force = (w: War): number => 1 + Math.max(0, w.online - 2) * WAR.troops.perPerson;
/** Men who could set out from there, with those left at home who always stay. */
export const meansAt = (w: War, id: NodeId): number => (w.nodes[id].phase === 'enemy' ? Math.max(0, Math.floor(((w.budget[id] ?? 0) - MASTER.home) * force(w) + 1e-6)) : 0);
export const mostMen = (w: War): number => lastThatFits(MASTER.men, w.online).most;
const HEAVY: ReadonlySet<Order['type']> = new Set(['lieutenant', 'siege', 'night', 'raid', 'rift', 'aim']);
/** Everything that speaks against it, in sentences for whoever decides. Empty: it can be done. `beginning`: it has been said yes to and is about to begin. */
export function objections({ plan, war: w, trouble: q, council: c }: Table, o: Order, beginning = false): string[] {
  const out: string[] = [], no = (t: string): void => { out.push(t); }, name = (id: NodeId): string => nodeOf(plan, id).name;
  for (const id of o.type === 'aim' ? [o.from, o.at] : o.type === 'rift' ? [] : o.type === 'raid' || o.type === 'rumour' ? [o.node] : [o.from, o.to]) if (!isNode(plan, id)) return [`There is no place called ${id}.`];
  if (HEAVY.has(o.type) && deathsPerHour(c, w.now) > MASTER.struggling) no(`People are dying ${Math.round(deathsPerHour(c, w.now))} times in an hour of play: nothing now that makes it harder.`);
  if (HEAVY.has(o.type) && !beginning) { const most = lastThatFits(MASTER.atOnce, w.online).most, on = c.orders.filter((r) => r.status === 'running' && HEAVY.has(r.order.type)).length; if (on >= most) no(`${on} of his orders are running already, and that is all ${w.online} people should have at once.`); }
  const ours = (id: NodeId): boolean => isOurs(w.nodes[id]);
  const marches = (from: NodeId, to: NodeId, men: number, most: number): void => {
    if (nodeOf(plan, to).ring === 0) no('Nothing ever comes at the portal itself.');
    else if (!ours(to)) no(`${name(to)} is not ours.`);
    else if (w.nodes[to].phase === 'contested') no(`${name(to)} is being fought over as it is.`);
    if (w.nodes[from].phase !== 'enemy' || isWon(w, landOf(from))) { no(`${name(from)} is not theirs to march from.`); return; }
    if (!route(plan, from, to, (id) => w.nodes[id].phase === 'enemy')) no(`No road that is still theirs leads from ${name(from)} to ${name(to)}.`);
    const can = meansAt(w, from);
    if (men < MASTER.least) no(`${men} men are no party.`);
    if (men > can) no(`${name(from)} can send ${can}, not ${men}. What marches is missing there.`);
    if (men > most) no(`${men} are too many for ${w.online} people; at most ${most}.`);
  };
  switch (o.type) {
    case 'aim': {
      if (w.nodes[o.from].phase !== 'enemy') no(`${name(o.from)} is not theirs.`);
      if (!ours(o.at) || nodeOf(plan, o.at).ring === 0) no(`${name(o.at)} is not a place of ours they could want.`); else if (roadsTo(plan, o.from, (id) => id === o.at) > MASTER.aim.roads) no(`${name(o.at)} is too far from ${name(o.from)}.`);
      if (o.hours > MASTER.aim.hours) no(`Nobody wants anything for more than ${MASTER.aim.hours} hours.`);
      break;
    }
    case 'lieutenant': if (!Object.hasOwn(LIEUTENANTS, o.who)) no(`Nobody is called ${o.who}: ${Object.keys(LIEUTENANTS).join(', ')}.`); marches(o.from, o.to, o.men, mostMen(w)); if (c.orders.some((r) => r.status === 'running' && r.order.type === 'lieutenant' && r.order.who === o.who && !beginning)) no('He is out already.'); break;
    case 'siege': if (w.online < MASTER.siege.people && !beginning) no(`A siege is for ${MASTER.siege.people} people at least; ${w.online} are on.`); marches(o.from, o.to, o.men, Math.round(mostMen(w) * 1.5)); if (o.men < MASTER.siege.men) no(`${o.men} are no siege: send a lieutenant.`); break;
    case 'night': {
      marches(o.from, o.to, o.men, MASTER.night.most);
      if (!beginning && o.inHours < MASTER.night.notice) no(`Everybody has to hear of it ${MASTER.night.notice} hours before.`);
      if (o.inHours > MASTER.night.longest) no(`Nobody remembers a warning for longer than ${MASTER.night.longest} hours.`);
      if (!beginning && c.nightAt !== null && Math.abs(w.now + o.inHours * HOUR - c.nightAt) < MASTER.night.apart * HOUR) no('One place in a night, and one night after the other is too much.');
      const n = w.nodes[o.to]; if (ours(o.to) && w.now - n.ownSince < MASTER.night.held * HOUR) no(`${name(o.to)} has hardly become ours.`);
      if (sum(lately(c, w.now, 24), 'minutes') < MASTER.night.minutes) no('Hardly anybody has played today: nobody would hear of it.');
      break;
    }
    case 'raid': if (!ours(o.node)) no(`No wagon of ours goes to ${name(o.node)}.`); if (o.hours > MASTER.raid.hours) no(`At most ${MASTER.raid.hours} hours.`); if (!linksOf(plan, o.node).some((l) => w.nodes[l.to].phase === 'enemy' || linksOf(plan, l.to).some((k) => w.nodes[k.to].phase === 'enemy'))) no(`Nobody of theirs is near the roads of ${name(o.node)}.`); break;
    case 'rift': { const p = wildOf(plan, o.place); if (!p) no(`There is no ground called ${o.place}.`); else if (!openings(plan, w, q).some((x) => x.kind === 'rift' && x.place.id === o.place)) no(p.kind !== 'rift' ? 'Their singers have no ground for a gate there.' : ours(p.near) ? 'There is one already, or the ground has not come to rest.' : `${name(p.near)} is not ours: behind the lines means behind ours.`); break; }
    case 'rumour': {
      if (!o.text.trim()) no('A rumour wants words.'); if (o.text.length > MASTER.words) no(`At most ${MASTER.words} letters.`);
      const b = o.bounty; if (b && (b.pieces < MASTER.bounty.pieces[0] || b.pieces > MASTER.bounty.pieces[1])) no(`A bounty is ${MASTER.bounty.pieces[0]} to ${MASTER.bounty.pieces[1]} pieces of stuff.`); if (b && (b.hours <= 0 || b.hours > MASTER.bounty.hours)) no(`A bounty stands for ${MASTER.bounty.hours} hours at most.`);
      break;
    }
  }
  if ('hours' in o && o.hours <= 0) no('It would be over before it has begun.');
  return out;
}
/** What of his orders weighs in the war's own dice now. */
export const willOf = (c: Council, now: number): Will => {
  const on = c.orders.filter((r) => r.status === 'running' && r.until !== null && r.until > now);
  return { aims: on.flatMap((r) => (r.order.type === 'aim' ? [{ from: r.order.from, at: r.order.at, until: r.until! }] : [])), raids: on.flatMap((r) => (r.order.type === 'raid' ? [{ node: r.order.node, until: r.until! }] : [])) };
};
/** One line for whoever decides: what will happen. */
export function saidOf(plan: FrontPlan, o: Order): string {
  const n = (id: NodeId): string => (isNode(plan, id) ? nodeOf(plan, id).name : id);
  switch (o.type) {
    case 'aim': return `For ${o.hours} hours whoever commands at ${n(o.from)} wants ${n(o.at)} more than anything else.`;
    case 'lieutenant': return `${LIEUTENANTS[o.who]?.name ?? o.who} sets out from ${n(o.from)} for ${n(o.to)} with ${o.men} men. They march, and are missing at home.`;
    case 'siege': return `${o.men} men march from ${n(o.from)} on ${n(o.to)}, all at once.`;
    case 'night': return `In ${o.inHours} hours ${o.men} men come from ${n(o.from)} for ${n(o.to)}, whether anybody is on or not. Everybody is told now. If it falls, buildings are damaged, and goods and gear in store are safe.`;
    case 'raid': return `For ${o.hours} hours more than twice as many wagons to and from ${n(o.node)} are robbed.`;
    case 'rift': { const p = wildOf(plan, o.place); return p ? `Their singers raise a war gate near ${n(p.near)}, at ${Math.round(troubleSpot(plan, { place: p.id }).x)}, ${Math.round(p.z)}.` : `Their singers raise a war gate at ${o.place}.`; }
    case 'rumour': return `Everybody hears: "${o.text}"${o.bounty ? ` And for ${o.bounty.hours} hours ${o.bounty.pieces} pieces of good stuff, once for each, for ${BOUNTY_WORDS[o.bounty.for]}.` : ''}`;
  }
}
/** Whatever has been written by an older version, or by nobody. */
export function councilFrom(now: number, saved: unknown, orders: readonly OrderRecord[]): Council {
  const s = saved as Partial<Council> | null | undefined, fresh = noCouncil(now);
  return { ...fresh, ...(s && Array.isArray(s.hours) ? { hours: s.hours.slice(-KEEP_HOURS) } : {}), ...(typeof s?.nextAt === 'number' ? { nextAt: Math.min(s.nextAt, now + MASTER.every) } : {}), nightAt: s?.nightAt ?? null, orders: [...orders].sort((a, b) => a.at - b.at) };
}
