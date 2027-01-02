import { homeOf } from '../theatre.ts';
import type { FrontPlan, LandId, NodeId } from '../types.ts';
import { bySomeone } from './given.ts';
import { wantOf, waysTo, weightOf, type Lay } from './front.ts';
import { linkNo, metresAll, metresOf, netOf, siteNo } from './net.ts';
/* After net.ts, never before it: they know each other. */
import { isHomely } from './first.ts';
import { backingOf } from './mesh/mesh.ts';
import { sharesOf } from './mesh/push.ts';
import { grownBy } from './mesh/want.ts';
import { roundFrom } from './ring.ts';
import { warAt, type Band, type OutpostsWar, type OutpostWar, type Places } from './state.ts';
import { answerAt, surgeAt, type Answer } from './pace.ts';
import { backerOf, lineNeeds } from './ours/rules.ts';
import { OURS } from './ours/tuning.ts';
import { PUSH } from './push/tuning.ts';
import { CLASH, HEAT, MEN, MESH, PACE, POST, STRIP, STUFF, TAKE } from './tuning.ts';
import type { Net, Side, SiteId } from './types.ts';

/** Who is sent where, and who is on the road. Nobody comes out of nothing: whoever stands at an outpost has come on foot from a place, or from an outpost that could spare him; and what he builds with has come on a wagon. */
export interface Round { readonly plan: FrontPlan; readonly net: Net; readonly o: OutpostsWar; readonly p: Places; readonly l: Lay; readonly now: number; readonly dt: number; readonly alarm: number; /** How each zone answers (pace.ts). */ readonly ans: Readonly<Record<LandId, Answer>>; /** It has gone back as far as it may in a day (pace.ts, `atFloor`). */ readonly low?: boolean; /** Places on whose ground we have broken in just now. */ readonly urgent?: ReadonlySet<NodeId> }
export const linkBetween = (net: Net, a: SiteId, b: SiteId): number => { const k = linkNo(net, `${a}|${b}`); return k >= 0 ? k : linkNo(net, `${b}|${a}`); };
export const legOf = (plan: FrontPlan, b: Pick<Band, 'from' | 'via'>): number => { const k = b.via[0] ? linkBetween(netOf(plan), b.from, b.via[0]) : -1; return k < 0 ? 0 : metresOf(plan, k); };
/** A wagon is slower than men with nothing but their packs. */
export const paceOf = (b: Pick<Band, 'job'>): number => (b.job === 'haul' ? STUFF.mps : MEN.mps);
/** Metres they still have to go, and so how long until they are there, if nobody stops them. */
export const leftOf = (plan: FrontPlan, b: Pick<Band, 'from' | 'via' | 'at'>): number => { let m = -b.at, from = b.from; for (const id of b.via) { m += legOf(plan, { from, via: [id] }); from = id; } return Math.max(0, m); };
export const etaMs = (plan: FrontPlan, b: Pick<Band, 'from' | 'via' | 'at' | 'job'>): number => (leftOf(plan, b) / paceOf(b)) * 1000;
/** Those of a side who are on their way there to stay; and what they bring. */
const STAY: ReadonlySet<Band['job']> = new Set(['man', 'join', 'haul']);
export const coming = (o: OutpostsWar, id: SiteId, side: Side): number => o.bands.reduce((m, b) => (b.side === side && STAY.has(b.job) && b.via.at(-1) === id ? m + b.men : m), 0);
const bringing = (o: OutpostsWar, id: SiteId, side: Side): number => o.bands.reduce((m, b) => (b.side === side && STAY.has(b.job) && b.via.at(-1) === id ? m + b.load : m), 0);
export const wants = (s: Round, i: number): { stage: number; men: number } => wantHere(s, i);
/** With what the zone answers by now: more men at each of theirs, and nobody thinks any more that it is quiet. */
function wantHere(s: Round, i: number): { stage: number; men: number } { const a = answerAt(s.net, s.ans, i); return wantOf(s.net, s.o, s.l, i, Math.max(s.alarm, a.tier, grownBy(s.o).tier), s.now, a.men * surgeAt(a, s.l.push?.at[i] ?? 0, 'men')); }
/** Something still stands there that has to come down, or lies there to be loaded: as long as that is so two of them stay. */
const busy = (s: Round, i: number, w: OutpostWar): boolean => !s.l.front[i] && (w.built > wants(s, i).stage + 0.01 || w.stuff >= STUFF.least);
/** More of them there than are wanted, who may leave. */
function spareAt(s: Round, i: number): number {
  const w = warAt(s.net, s.o, i); if (!w) { const id = s.net.sites[i]!.id as NodeId; if (pooled(s, 'ours', i)) return s.o.reserve!; return s.p.spare(id, s.urgent?.has(id)); }
  return w.fight || w.idle === undefined || s.now - w.idle < POST.stays ? 0 : surplus(s, i);
}
export const surplus = (s: Round, i: number): number => { const w = warAt(s.net, s.o, i)!; return w.fight ? 0 : w.men - Math.max(wants(s, i).men, busy(s, i, w) ? STRIP.hands : 0); };
/** Whoever waits to go to our line, at the portal or in the place of ours that is nearest to where he is needed (state.ts, `reserve`): not those who keep the place, whom nobody draws on. */
const pooled = (s: Round, side: Side, i: number): boolean => side === 'ours' && s.o.reserve !== undefined && !s.net.sites[i]!.post && s.l.side[i] === 'ours';
export function setOut(s: Round, side: Side, job: Band['job'], from: number, next: Readonly<Record<number, number>>, to: number, men: number, load = 0): Band {
  const via: SiteId[] = []; for (let i = from; i !== to; ) { i = next[i]!; via.push(s.net.sites[i]!.id); }
  const w = warAt(s.net, s.o, from), home = s.net.sites[from]!.id; if (w) { w.men -= men; w.stuff = Math.max(0, w.stuff - load); } else { /* With nobody waiting there any more whoever keeps the place goes with a wagon. */ if (pooled(s, side, from) && s.o.reserve! >= men) s.o.reserve! -= men; else s.p.move(home as NodeId, -men); s.o.stock[home as NodeId] = Math.max(0, (s.o.stock[home as NodeId] ?? 0) - load); }
  const b: Band = { id: s.o.ids++, side, job, men, came: men, load, home, from: home, via, at: 0 }; s.o.bands.push(b); return b;
}
export const metres = (s: Round): ((k: number) => number) => { const all = metresAll(s.plan); return (k) => all[k]!; };
/** What men who go somewhere to stay can carry of what lies where they set out. */
export const packs = (s: Round, from: number, men: number): number => Math.min(men * STUFF.back, warAt(s.net, s.o, from)?.stuff ?? s.o.stock[s.net.sites[from]!.id as NodeId] ?? 0);
/** Where some of them could come from: the nearest outpost, or place, that can spare any. `lend`: it is urgent, an outpost keeps only one or two for itself. `through`: they go over ground of the others if they have to. `than`: so much does it matter; an outpost at the front that matters a good deal less gives of its own then, down to who sits at a fire. */
export function sourceFor(s: Round, side: Side, to: number, least: number, o: { lend?: boolean; through?: boolean; than?: number; /** Nobody from where they have been for less than this; round the portal they always have. */ settled?: number } = {}): { from: number; next: Int32Array; men: number } | null {
  const { net, l } = s, foreign = (j: number): number => ((warAt(net, s.o, j)?.men ?? 9) >= 0.5 && l.side[j] !== null ? TAKE.manned : TAKE.foreign), fire = POST.men[side][1];
  const { order, next } = waysTo(net, l, side, to, metres(s), o.through ? foreign : undefined, side === 'ours' ? OURS.far : MEN.far);
  for (const i of order) {
    if (i === to || l.side[i] !== side || !l.fed[i]) continue; const w = warAt(net, s.o, i), free = w !== null && !w.fight; if (w && o.settled && s.now - w.at < o.settled && !isHomely(s.plan, net, i)) continue; const men = Math.floor(Math.max(spareAt(s, i), o.lend && free ? w.men - TAKE.keeps : 0, o.than !== undefined && free && w.men > fire + 1 && weightOf(net, s.o, l, i, wants(s, i).men) + MEN.gives < o.than ? w.men - fire : 0));
    if (men >= least) return { from: i, men, next };
  }
  return null;
}
/** Ours take no ground by themselves: the line moves behind the players, and with nobody on it stays where it is. */
export const following = (o: OutpostsWar): boolean => (o.crowd ?? 0) >= 0.5;
/** Left by the others, or never anybody's, beside ground of this side: some go there when it has been empty for a while. Theirs do not go back into a corner they have just left. */
export function openTo(s: Round, i: number, w: OutpostWar, side: Side): boolean {
  const { net, l, o } = s; /* Between two of ours, one of them just taken by one of us, nobody of theirs is left: a front has width, and ours go there by themselves. */
  if (side === 'ours' && following(o) && l.side[i] === 'theirs' && l.reach[i] && !l.camp[i] && !w.fight && w.men < 0.5 && !w.lent) return !bySomeone(o, net.sites[i]!.x, net.sites[i]!.z) && s.now - (w.hitAt ?? -Infinity) >= TAKE.again && net.near[i]!.some((j) => l.side[j] === 'ours' && l.fed[j] && s.now - (warAt(net, o, j)?.won ?? -Infinity) < PUSH.part) && net.near[i]!.filter((j) => l.side[j] === 'ours' && l.fed[j]).length >= 2 && !o.bands.some((b) => b.via.at(-1) === net.sites[i]!.id);
  if ((side === 'ours' && !following(o)) || l.side[i] !== null || (side === 'ours' && !l.reach[i]) || w.held || s.now - w.at < TAKE.empty || o.bands.some((b) => b.via.at(-1) === net.sites[i]!.id)) return false;
  const own = net.near[i]!.filter((j) => l.side[j] === side && l.fed[j]).length; return own >= (side === 'ours' ? 1 : 2);
}
/** Of ours at the front: what closes the ring round a place of theirs, and whatever hangs on one other of ours at most. One of these with two men in it has opened many a ring. */
export function weakPoints(s: Pick<Round, 'net' | 'o' | 'l'>): ReadonlySet<number> {
  const { net, o, l } = s, { part, shut } = backingOf(net, o, l), round = new Set<number>(), shares = sharesOf(s), out = new Set<number>(); net.sites.forEach((q, i) => { if (!q.post && shut.has(q.id as NodeId)) round.add(part[i]!); });
  net.sites.forEach((q, i) => { if (!q.post || l.side[i] !== 'ours' || !l.front[i]) return; const near = net.near[i]!; if (near.filter((j) => l.side[j] === 'ours' && l.fed[j]).length <= 1 || near.some((j) => round.has(part[j]!)) || (q.post.of !== null && (shares.get(q.post.of) ?? 0) >= MESH.sally.from && s.l.side[siteNo(net, q.post.of)] === 'theirs')) out.add(i); }); return out;
}
/** So many for whom there is nobody, and it is looked at again the next time. */
const FAILS = 6;
/** Once in a while, for both sides: whoever is wanted somewhere is sent there, the most important first; whoever nobody wants goes home. */
export function look(s: Round, side: Side): void {
  const { net, o, l } = s, list: { i: number; men: number; v: number }[] = [];
  net.sites.forEach((q, i) => {
    const w = warAt(net, o, i); if (!w) return; if (l.side[i] !== side) { if (openTo(s, i, w, side)) list.push({ i, men: MEN.least, v: weightOf(net, o, l, i, 0) }); return; } const want = wants(s, i).men;
    if (w.men > want + 0.5) w.idle ??= s.now; else delete w.idle;
    const lack = Math.round(want - w.men - (w.lent ?? 0) - coming(o, q.id, side)); if (lack > 0 && l.fed[i] && (side === 'theirs' || l.reach[i])) list.push({ i, men: lack, v: weightOf(net, o, l, i, want) });
  });
  if (side === 'ours') { const first = weakPoints(s); for (const q of list) { const have = (warAt(net, o, q.i)?.men ?? 0) + coming(o, net.sites[q.i]!.id, side); if (have < OURS.join && first.has(q.i)) { q.v += 200; q.men = Math.max(1, Math.min(q.men, OURS.join - Math.floor(have))); } else if (have < 3) q.v += 100; } }
  list.sort((a, b) => b.v - a.v || a.i - b.i);
  let sent = 0, failed = 0; const about = (): number => o.bands.filter((b) => b.side === side && b.job === 'man').length, most = MEN.about[side] + (side === 'theirs' ? s.alarm * 3 + 2 * Math.max(0, ...Object.values(s.ans).map((a) => a.more)) : Math.floor((o.crowd ?? 0) / PACE.crowd.ours) + Math.min(OURS.parties[1], Math.max(0, Math.floor(l.ours.lacks / OURS.parties[0]))));
  for (const { i, men, v } of list) {
    if (sent >= MEN.atOnce || about() >= most) break;
    const least = Math.min(men, MEN.least), back = side === 'ours' ? backerOf(net, l, i, warAt(net, o, i)!) : i; if (back < 0) continue; const from = (back === i ? null : fromBacker(s, i, back, least)) ?? sourceFor(s, side, i, least) ?? sourceFor(s, side, i, least, { than: v }); if (!from) { if (++failed > FAILS) break; continue; } const n = Math.min(men, from.men, side === 'ours' ? OURS.party : MEN.most[side]); setOut(s, side, 'man', from.from, from.next, i, n, packs(s, from.from, n)); sent++;
  }
  // Whoever has waited long enough and is wanted nowhere goes back to the place that is nearest, with what lies there.
  if (sent) return;
  net.sites.forEach((_, i) => {
    const w = warAt(net, o, i); if (!w || l.side[i] !== side || w.idle === undefined || s.now - w.idle < POST.stays * 3) return; const men = Math.floor(spareAt(s, i)); if (men < 1) return; const to = homeward(s, side, i); if (to) setOut(s, side, 'home', i, to.next, to.to, men);
  });
}
/** Of ours: its strong point sends one of those it has over, and asks for others in his stead. */
function fromBacker(s: Round, i: number, back: number, least: number): ReturnType<typeof sourceFor> { const w = warAt(s.net, s.o, back); if (!w || w.fight) return null; const men = Math.floor(w.men - wants(s, back).men + OURS.spare); if (men < least) return null; const { next } = waysTo(s.net, s.l, 'ours', i, metres(s), undefined, OURS.far); return next[back]! < 0 ? null : { from: back, men, next }; }
/** The way to the nearest place of one's own: the way from there, turned round. */
function homeward(s: Round, side: Side, i: number): { to: number; next: Int32Array } | null {
  const { order, next } = waysTo(s.net, s.l, side, i, metres(s)), to = order.find((j) => s.net.sites[j]!.post === null); if (to === undefined) return null;
  const back = new Int32Array(next.length).fill(-1); for (let j = to; j !== i; j = next[j]!) back[next[j]!] = j; return { to, next: back };
}
// ── Along the line ─────────────────────────────────────────────────────────────
/** At the end of their round: back the way along the line, or another one if it has moved. */
function turnRound(s: Round, b: Band, i: number): boolean {
  const via = roundFrom(s.net, s.l, i); if (via.length < 2) return false; b.at = 0; b.from = s.net.sites[i]!.id; b.via = via.map((j) => s.net.sites[j]!.id); b.turn = (b.turn ?? 0) + 1; return true;
}
/** For so many of them somebody looks for a wagon in one step; the next time for the next ones. */
const LOOKS = 5;
/** Wagons: what lies at an outpost behind the front goes to the nearest one in front that wants to build, and only what it lacks then is fetched from a place. What nobody needs goes home. */
export function haul(s: Round, side: Side): void {
  const { net, o, l } = s, list: { i: number; need: number; v: number }[] = []; const about = o.bands.filter((b) => b.side === side && b.job === 'haul').length; if (side === 'theirs' && about >= STUFF.about) return; const needs = side === 'ours' ? lineNeeds(net, o) : null;
  net.sites.forEach((q, i) => {
    const w = warAt(net, o, i); if (!w || l.side[i] !== side || !(side === 'theirs' ? l.camp[i] : l.front[i]) || !l.fed[i] || w.fight) return; const want = wants(s, i), top = Math.max(want.stage, want.stage && w.heat >= HEAT.calm ? 2 : 0); const line = needs?.get(q.id) ?? 0; if (top <= w.built && line <= w.stuff) return;
    // Where there is fighting tents and a barricade are sent for before anybody may put them up.
    let need = 0; for (let k = Math.floor(w.built + 0.001) + 1; k <= top; k++) need += POST.loads[k as 1] * Math.min(1, k - w.built); need += line - w.stuff - bringing(o, q.id, side); if (need > 0.02) list.push({ i, need: Math.max(STUFF.least, need + 0.5), v: weightOf(net, o, l, i, want.men) + (side === 'theirs' ? (l.push?.at[i] ?? 0) * PUSH.help.matters : 0) });
  });
  if (side === 'ours') { /* Timber comes through the portal as men do: as much as is missing out there. */ const lacks = list.reduce((m, q) => m + q.need, 0), full = Math.min(lacks, OURS.timber); net.sites.forEach((q, i) => { const had = o.stock[q.id as NodeId] ?? 0; if (!q.post && l.side[i] === 'ours' && had < full) o.stock[q.id as NodeId] = had + (full - had) * (1 - 0.5 ** (MEN.look / OURS.calls)); }); if (about >= STUFF.about + Math.min(OURS.wagons[1], Math.floor(lacks / OURS.wagons[0]))) return; }
  list.sort((a, b) => b.v - a.v || a.i - b.i); const crew = STUFF.crew, first = list.length > LOOKS ? (Math.floor(s.now / MEN.look) * LOOKS) % list.length : 0;
  for (const { i, need } of [...list.slice(first), ...list.slice(0, first)].slice(0, LOOKS)) {
    const { far, next, order } = waysTo(net, l, side, i, metres(s), undefined, side === 'ours' ? OURS.far : MEN.far); let from = -1, d = Infinity, load = 0, men = 0;
    for (const j of order) {
      if (j === i || l.side[j] !== side) continue; const w = warAt(net, o, j), id = net.sites[j]!.id as NodeId, at = far[j]! + (w ? 0 : STUFF.rather); if (far[j]! >= d) break; if (at >= d) continue;
      if (w) { const c = cartload(s, j, w); if (c) { d = at; from = j; load = c.load; men = c.men; } continue; }
      const has = o.stock[id] ?? 0; if ((s.p.spare(id) < crew && !(pooled(s, side, j) && o.reserve! >= crew)) || has < Math.min(need, STUFF.wagon / 2)) continue; d = at; from = j; load = Math.min(has, STUFF.wagon, need); men = crew;
    }
    if (from >= 0) { setOut(s, side, 'haul', from, next, i, men, load); return; }
  }
  if (list.length) return;
  for (let i = 0; i < net.sites.length; i++) { const w = warAt(net, o, i); if (!w || l.side[i] !== side || w.built > wants(s, i).stage + 0.01) continue; const c = cartload(s, i, w), to = c && homeward(s, side, i); if (c && to) { setOut(s, side, 'haul', i, to.next, to.to, c.men, c.load); return; } }
}
/** What can be fetched from an outpost behind the front: one wagon with a driver as soon as it is worth the way, and with the last of it whoever is left there and not wanted. */
function cartload(s: Round, i: number, w: OutpostWar): { load: number; men: number } | null {
  if (s.l.front[i] || s.l.camp[i] || w.fight || w.held || w.stuff < STUFF.least || w.men < 1) return null; const want = wants(s, i), down = w.built <= want.stage + 0.01;
  return down ? { load: Math.min(w.stuff, STUFF.wagon * 2), men: Math.max(1, Math.floor(w.men - want.men)) } : w.stuff >= STUFF.wagon * 0.6 && w.men >= STRIP.hands ? { load: Math.min(w.stuff, STUFF.wagon), men: 1 } : null;
}

/** Where on a link a party is, from its first end; and those of the two sides who have run into each other: they stand and fight, and nobody of them gets on before the others are gone. */
function meet(s: Round, seen: ReadonlySet<string>): Set<Band> {
  const { o, net, plan } = s, at = new Map<number, { b: Band; m: number }[]>(), stand = new Set<Band>();
  for (const b of o.bands) { const id = b.via[0]; if (!id) continue; const k = linkBetween(net, b.from, id); if (k < 0) continue; const m = net.sites[net.links[k]!.a]!.id === b.from ? b.at : metresOf(plan, k) - b.at, l = at.get(k); if (l) l.push({ b, m }); else at.set(k, [{ b, m }]); }
  for (const l of at.values()) for (const p of l) for (const q of l) if (p.b.side === 'ours' && q.b.side === 'theirs' && p.b.men > 0 && q.b.men > 0 && Math.abs(p.m - q.m) < CLASH.meet) { stand.add(p.b); stand.add(q.b); if (!seen.has(`band:${p.b.id}`) && !seen.has(`band:${q.b.id}`)) { const had = p.b.men; blows(p.b, q.b, s.dt); fallen(o, had - p.b.men); } }
  return stand;
}
/** Ours are missing for long: nobody takes the place of one who has fallen until another one has come through the portal for him (ours/rules.ts). */
export const fallen = (o: OutpostsWar, n: number): void => { if (n > 0) o.fell = (o.fell ?? 0) + n; };
/** So long a blow of each side's men, one on one, where numbers decide. */
export function blows(a: { men: number }, b: { men: number }, dt: number, x = 1, y = 1): void { const n = a.men, k = (CLASH.blow * dt) / 1000; a.men = Math.max(0, a.men - b.men * k * y); b.men = Math.max(0, b.men - n * k * x); if (a.men < 0.5) a.men = 0; if (b.men < 0.5) b.men = 0; }
/**
 * They go on. Whoever is to join an outpost far out goes through the others' ground if there is no other way: past one that is empty, and where somebody sits he has to fight him.
 * Anybody else whom the next site does not let through any more has arrived (step.ts, `arrive`).
 */
export function walk(s: Round, seen: ReadonlySet<string>, arrive: (b: Band, site: number) => void): void {
  const { o, net, plan } = s, done = new Set<Band>(), stand = meet(s, seen);
  for (const b of [...o.bands]) {
    if (seen.has(`band:${b.id}`)) b.metAt = s.now; if (stand.has(b) || b.men < 0.5 || seen.has(`band:${b.id}`)) continue;
    const next = siteNo(net, b.via[0] ?? ''), leg = legOf(plan, b), w = next < 0 ? null : warAt(net, o, next), foe = b.job === 'join' && b.via.length > 1 && w && w.by !== null && w.by !== b.side && w.men >= 0.5;
    if (foe && leg - b.at < CLASH.meet) { if (!seen.has(b.via[0]!)) { const had = b.men; blows(b, w, s.dt, 1, CLASH.gives[Math.min(4, Math.floor(w.built)) as 0]); if (b.side === 'ours') fallen(o, had - b.men); } continue; }
    b.at += (paceOf(b) * s.dt) / 1000;
    for (let m = leg; b.at >= m && !done.has(b); m = legOf(plan, b)) {
      const i = siteNo(net, b.via[0]!), last = b.via.length === 1; if (last && b.job === 'round' && i >= 0 && s.l.side[i] === b.side && turnRound(s, b, i)) continue; if (i < 0 || last || (s.l.side[i] !== b.side && b.job !== 'join')) { done.add(b); if (i >= 0) arrive(b, i); } else { b.at -= m; b.from = b.via.shift()!; }
    }
  }
  o.bands = o.bands.filter((b) => b.men >= 0.5 && !done.has(b));
}
