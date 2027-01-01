import { hypot } from '../../../exact.ts';
import { between, roll } from '../../dice.ts';
import type { NodeId } from '../../types.ts';
import { isHomely } from '../first.ts';
import { setOut, type Round } from '../men.ts';
import { siteNo } from '../net.ts';
import { answerAt, surgeAt } from '../pace.ts';
import { warAt, type Band } from '../state.ts';
import type { OutpostsAround } from '../step.ts';
import { OURS } from '../ours/tuning.ts';
import { MESH, PACE, PRESS } from '../tuning.ts';
import type { OutpostId } from '../types.ts';
import { backingOf } from './mesh.ts';
import { PUSH } from '../push/tuning.ts';
import { pushBack } from '../push/back.ts';
import { inRing, strikes, tired, watched } from './ring.ts';
import { canGive, giverFor, nextOf } from './send.ts';
import { chainTo, spread } from './spread.ts';

/**
 * What they do against us. A few men out of a small node, now and then; a camp that wants one back; a town that is being surrounded, the harder the further we are round it, and
 * what comes at a ring that is closed (ring.ts). Every man of it is missing where he has come from: a camp that has just lost such a fight is weak, and that is the moment to go for it.
 */
export function pushTheirs(s: Round, a: OutpostsAround): void { pushBack(s, a); small(s, a); towns(s, a); if (s.now >= s.o.pressAt) retake(s, a); }
const go = (s: Round, why: NonNullable<Band['why']>, chain: readonly number[], men: number): void => { setOut(s, 'theirs', 'take', chain[0]!, nextOf(chain), chain.at(-1)!, men).why = why; };
/** Of ours, or held by us, where they may come at all just now. */
function open(s: Round, a: OutpostsAround, i: number): { near: number; homely: boolean } | null {
  const { net, o, l, plan } = s, w = warAt(net, o, i); if (!w || l.side[i] !== 'ours' || !l.front[i] || w.fight || s.now - w.at < PRESS.grace) return null; const near = a.near?.[net.sites[i]!.id as OutpostId] ?? 0; return !near && s.low ? null : { near, homely: isHomely(plan, net, i) };
}
function pick<T extends { readonly v: number }>(a: OutpostsAround, all: readonly T[]): T { const sum = all.reduce((m, q) => m + Math.max(0.5, q.v), 0); let at = roll(a.dice) * sum; for (const q of all) { at -= Math.max(0.5, q.v); if (at <= 0) return q; } return all[0]!; }

function small(s: Round, a: OutpostsAround): void {
  const { net, o, l, now } = s, q = MESH.push; if (a.online <= 0) { o.pushAt = now + q.every; return; } if (now < (o.pushAt ??= now + q.every * 0.5)) return;
  o.pushAt = now + (q.every * between(a.dice, 0.6, 1.4)) / (1 + (o.crowd ?? a.online) / q.per); const aims: { i: number; j: number; men: number; v: number }[] = [];
  const ringed = inRing(net, o); net.sites.forEach((_, i) => { const w = ringed(i) ? null : open(s, a, i); if (w) for (const j of net.near[i]!) { const from = l.side[j] === 'theirs' && l.fed[j] && !l.camp[j] ? warAt(net, o, j) : null; if (!from || from.fight || from.men - q.keeps < q.men[0]) continue; aims.push({ i, j, men: Math.min(q.men[1], Math.floor(from.men - q.keeps)), v: 1 + 4 * Math.min(3, w.near) + (warAt(net, o, i)!.men < 0.5 ? 3 : 0) }); } });
  if (aims.length) { const { i, j, men } = pick(a, aims); go(s, 'push', [j, i], men); }
}
/** The larger ones: where we are weak and it is worth something, with as many as it takes for whoever is there; as long as whoever backs that ground has them. */
function retake(s: Round, a: OutpostsAround): void {
  const { net, o, l, now, ans } = s, loud = Object.values(ans).reduce((m, q) => (q.rate > m.rate ? q : m), Object.values(ans)[0]!), alarm = Math.max(0, Math.min(3, Math.max(Math.floor(s.alarm), loud.tier))) as 0 | 1 | 2 | 3, mine = l.side.filter((v, i) => v === 'ours' && l.front[i]).length, about = o.bands.filter((b) => b.job === 'take' && b.why !== 'push').length + Object.values(o.posts).filter((w) => w.fight).length;
  if (about >= PRESS.atOnce + Math.floor(mine / PRESS.more) + loud.more) return; o.pressAt = now + (PRESS.rest[alarm] * between(a.dice, 0.8, 1.2) * (a.online > 0 ? 1 : PACE.night.asleep)) / loud.rate;
  const gates = new Set<number>(); for (const id of backingOf(net, o, l).shut) for (const i of wayOut(s, siteNo(net, id))?.ours ?? []) gates.add(i);
  const aims: { i: number; men: number; v: number }[] = [], ringed = ringedBy(s), closed = inRing(net, o), struck = (o.struck ?? []).filter((q) => now < q.until), spots = struck.map((q) => net.sites[siteNo(net, q.at)]!); net.sites.forEach((q, i) => {
    const here = open(s, a, i), k = l.push?.of[i] ?? -1; /* Where we push they gather for it (push/back.ts). */ if (k >= 0 && o.pushes?.[k] && o.pushes[k].force >= PUSH.back.from) return; if (!here || !net.near[i]!.some((j) => l.side[j] === 'theirs' && l.fed[j]) || ringed.has(q.post!.of) || closed(i) || /* One has just been near there: whoever holds that ground has a while to go on with what he is doing. */ spots.some((v) => hypot(v.x - q.x, v.z - q.z) < MESH.retake.near)) return; const w = warAt(net, o, i)!, { near } = here, of = q.post!.of, walls = of !== null && s.p.side(of) === 'theirs', ans_ = answerAt(net, ans, i), come = ans_.come * surgeAt(ans_, l.push?.at[i] ?? 0, 'come') * (walls ? PACE.walls.come : 1);
    const men = Math.min(PRESS.mostMen, Math.round(near ? ((PRESS.men[near] ?? near * PRESS.each) + (alarm > 1 ? 2 : 0)) * Math.sqrt(come) : PRESS.alone[alarm] * come));
    // Round the portal a handful may try our barricade; it never falls.
    aims.push({ i, men: here.homely ? Math.min(OURS.tries, men) : men, v: (here.homely ? 0 : 4) + q.post!.worth * 0.6 + w.heat * 2 - w.men * 1.2 - w.built * 1.5 + near * 1.5 + (walls ? PACE.walls.pull : 0) + (gates.has(i) ? MESH.retake.gate : 0) + (now - w.at < MESH.retake.within ? MESH.retake.fresh : 0) });
  });
  if (!aims.length) return; const aim = pick(a, aims), g = giverFor(s, aim.i, Math.max(3, Math.ceil(aim.men * 0.6)), true); if (!g) return; go(s, 'retake', g.chain, Math.min(aim.men, g.can)); o.struck = [...struck, { at: net.sites[aim.i]!.id, until: now + between(a.dice, MESH.retake.every[0], MESH.retake.every[1]) }];
}

/** From somebody of theirs who is cut off, or nearly, to the next of theirs who are not: over whose ground, and what of it is ours, in order. Where many of ours sit they would rather go round. */
export function wayOut(s: Round, from: number): { readonly ours: readonly number[]; /** The first of theirs beyond. */ readonly to: number } | null {
  const { net, o, l } = s, b = backingOf(net, o, l), me = b.part[from]!, whole = (i: number): boolean => { const k = b.town.from[i]!; return k >= 0 && b.part[i] !== me && !b.shut.has(net.sites[k]!.id as NodeId); };
  const q = spread(net, [from], () => true, 5000, (i) => (l.side[i] === 'theirs' ? 1 : 1.5 + 0.08 * (warAt(net, o, i)?.men ?? 40))); let to = -1; q.far.forEach((m, i) => { if (m < (to < 0 ? Infinity : q.far[to]!) && l.side[i] === 'theirs' && whole(i)) to = i; }); if (to < 0) return null;
  return { ours: chainTo(q, to).filter((i) => l.side[i] !== 'theirs'), to };
}
/** The way from inside to the first of ours on it. */
function outTo(s: Round, from: number, aim: number): readonly number[] | null { const q = spread(s.net, [from], (i) => i === aim || s.l.side[i] === 'theirs', 5000); return q.from[aim]! < 0 ? null : chainTo(q, aim); }
/** Cut off and near the end: half of them go for the spot that would open the way. At a ring that nobody of us watches they keep to what goes for everybody there (ring.ts). True: they have gone. */
export function breakOut(s: Round, i: number, men: number): boolean { const out = wayOut(s, i), chain = out?.ours.length ? outTo(s, i, out.ours[0]!) : null; if (!chain || warAt(s.net, s.o, chain.at(-1)!)?.fight) return false; if (watched(s, chain.at(-1)!) === false) { if (tired(s, chain.at(-1)!)) return false; men = Math.min(men, MESH.ring.few[1]); } go(s, 'retake', chain, men); return true; }

/** Places that are being surrounded, and already have a camp of theirs on its way against our ring: the town itself strikes at it (`towns`), and the camps round it one after the other, not all at once. */
export function ringedBy(s: Pick<Round, 'net' | 'l' | 'o'>): ReadonlySet<NodeId | null> {
  const out = new Set<NodeId | null>(Object.entries(s.o.towns ?? {}).flatMap(([id, t]) => (t.cut === undefined ? [] : [id as NodeId]))), { net, o } = s, busy = new Set<NodeId>(); for (const b of o.bands) if (b.why === 'retake') { const of = net.sites[siteNo(net, b.via.at(-1)!)]?.post?.of; if (of) busy.add(of); } if (busy.size) for (const [id, v] of sharesOf(s)) if (v >= MESH.sally.from && busy.has(id)) out.add(id); return out;
}
/** So much of the ground round each place is ours, and joined to our lines. */
export function sharesOf(s: Pick<Round, 'net' | 'l'>): ReadonlyMap<NodeId, number> { const all = new Map<NodeId, number>(), own = new Map<NodeId, number>(); s.net.sites.forEach((q, i) => { const of = q.post?.of; if (!of) return; all.set(of, (all.get(of) ?? 0) + 1); if (s.l.side[i] === 'ours' && s.l.fed[i]) own.set(of, (own.get(of) ?? 0) + 1); }); return new Map([...all].map(([id, n]) => [id, (own.get(id) ?? 0) / n])); }
function towns(s: Round, a: OutpostsAround): void {
  const { net, o, now, plan, p } = s, q = MESH.sally, shares = sharesOf(s), all = (o.towns ??= {}), night = a.online > 0 ? 1 : PACE.night.asleep;
  for (const d of plan.nodes) {
    const share = shares.get(d.id) ?? 0, had = all[d.id]; if (had?.cut !== undefined) { if (p.side(d.id) === 'theirs') strikes(s, a, d, had); continue; } if (d.ring === 0 || p.side(d.id) !== 'theirs' || share < q.from) { delete all[d.id]; continue; }
    const k = (share - q.from) / (1 - q.from), every = q.every[0] + (q.every[1] - q.every[0]) * k, t = (all[d.id] ??= { sallyAt: now + every * between(a.dice, 0.5, 1) }), from = siteNo(net, d.id); if (now < t.sallyAt) continue;
    t.sallyAt = now + every * between(a.dice, 0.8, 1.2) * night; const aim = wayOut(s, from)?.ours[0] ?? nearestOurs(s, d.id), men = Math.min(canGive(s, from, true), Math.round((q.men[0] + (q.men[1] - q.men[0]) * k) * Math.sqrt(answerAt(net, s.ans, from).come)));
    const chain = aim >= 0 && men >= 4 && open(s, a, aim) ? outTo(s, from, aim) : null; if (chain) go(s, 'sally', chain, men);
  }
}
/** Of ours in the ground of a place, next to theirs: the one nearest to its walls. */
function nearestOurs(s: Round, id: NodeId): number { const { net, l } = s, at = net.sites[siteNo(net, id)]!; let best = -1, m = Infinity; net.sites.forEach((q, i) => { if (q.post?.of !== id || l.side[i] !== 'ours' || !net.near[i]!.some((j) => l.side[j] === 'theirs' && l.fed[j])) return; const d = Math.abs(q.x - at.x) + Math.abs(q.z - at.z); if (d < m) { m = d; best = i; } }); return best; }
