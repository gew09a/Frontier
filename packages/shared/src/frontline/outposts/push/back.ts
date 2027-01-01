import { hypot } from '../../../exact.ts';
import { between } from '../../dice.ts';
import { homeOf } from '../../theatre.ts';
import { isHomely } from '../first.ts';
import { coming, setOut, type Round } from '../men.ts';
import { canGive, nextOf } from '../mesh/send.ts';
import { spread } from '../mesh/spread.ts';
import { siteNo } from '../net.ts';
import { answerAt, curve, surgeAt } from '../pace.ts';
import { warAt, type OutpostsWar, type OutpostWar, type Party, type Push } from '../state.ts';
import type { OutpostsAround } from '../step.ts';
import { CLASH, MEN, PRESS } from '../tuning.ts';
import type { OutpostId } from '../types.ts';
import type { NodeId } from '../../types.ts';
import { PUSH } from './tuning.ts';

/**
 * Their own push against ours. A camp or a town near it gathers a party, out of its own men and of those who come to help, for some minutes and for everybody to see. Then it goes for the one of ours whose
 * loss hurts most: where what lies further out would be cut off, or where hardly anybody stands. What falls of them while they gather does not come; and a camp whose party has been beaten is short of men.
 */
export function pushBack(s: Round, a: OutpostsAround): void {
  const { o, now } = s, q = PUSH.back; if (a.online <= 0) turnBack(s); if (!o.pushes) return; if (a.online > 0) goOn(s, a); const set = (k: number, p: Push): void => { o.pushes = o.pushes!.map((was, j) => (j === k ? p : was)); };
  o.pushes.forEach((p, k) => {
    const { party, ...rest } = p, off = (wait: number): void => { set(k, { ...rest, nextAt: now + wait }); if (party?.told) a.news.push({ t: 'gathersOff', from: party.at, aim: party.aim }); }, pause = (): number => between(a.dice, q.rest[0], q.rest[1]) / Math.max(1, Math.min(q.oftener, p.people / Math.max(q.few, p.knot * 0.75)));
    if (a.online <= 0) { if (party) off(q.first); return; }
    if (!party) {
      if (p.nextAt === undefined) { set(k, { ...p, nextAt: p.since + q.first }); return; } if (now < p.nextAt || p.force < q.from) return; const next = plan(s, a, p, k); if (!next) { set(k, { ...p, nextAt: now + q.waits }); return; }
      set(k, { ...p, party: next }); return;
    }
    const from = siteNo(s.net, party.at), w = warAt(s.net, o, from); let aim = siteNo(s.net, party.aim); if (s.l.side[from] !== 'theirs' || !s.l.fed[from]) { off(pause()); return; }
    // What they wanted is not ours any more, or is being fought over, or no way of theirs leads there now: the next best. With nothing in reach they stay together for a while and wait for their chance.
    let way = wayTo(s, from, aim); if (s.l.side[aim] !== 'ours' || warAt(s.net, o, aim)?.fight || !way) { const next = aimsOf(s, a, p, k, party.men).find((i) => wayTo(s, from, i)); way = null; if (next !== undefined) { aim = next; way = wayTo(s, from, next); set(k, { ...p, party: { ...party, aim: s.net.sites[next]!.id as OutpostId } }); } }
    // It is said as soon as those who are to come along have set out: then it is known about how many they will be.
    if (!party.told && now - party.since >= q.tells) { const who = o.pushes![k]!; set(k, { ...who, party: { ...who.party!, told: true } }); a.news.push({ t: 'gathers', from: party.at, aim: who.party!.aim, men: partyOf(o, party), ms: Math.max(0, party.until - now) }); }
    if (now < party.until || w?.fight) return; const all = hasFor(s, from), long = now - party.until;
    if (way && all >= Math.max(q.least, party.men * q.half)) {
      // Together, they fall in and stand for a moment before they go: whoever is near sees how many there are.
      if (now - (party.ready ?? now) < q.stands || party.ready === undefined) { if (party.ready === undefined) { const who = o.pushes![k]!; set(k, { ...who, party: { ...who.party!, ready: now } }); } return; }
      leave(way, aim, Math.min(all, sizeOf(s, a, p, aim))); return; }
    // Too few have come for what they wanted, and hardly anybody is still on his way: for one of ours with nobody of us beside it they may still do.
    if (long >= q.waits && all >= q.least && coming(o, party.at, 'theirs') < q.least) { const next = aimsOf(s, a, { ...p, rounds: 0 }, k, all - 1).find((i) => !(a.near?.[s.net.sites[i]!.id as OutpostId]) && wayTo(s, from, i)); if (next !== undefined) { leave(wayTo(s, from, next)!, next, Math.min(all, Math.max(q.least, takes(warAt(s.net, o, next)!) + 2))); return; } }
    if (long >= q.patience) off(pause());
    function leave(chain: readonly number[], to: number, n: number): void { setOut(s, 'theirs', 'take', from, nextOf(chain), to, n).why = 'back'; if (w) w.short = now + q.short; set(k, { ...rest, nextAt: now + pause(), rounds: (p.rounds ?? 0) + 1 }); }
  });
}
/** With nobody of us on they do not come: whoever is on his way stays where he has got to. */
function turnBack(s: Round): void { s.o.bands = s.o.bands.filter((b) => { if (b.why !== 'back') return true; const w = warAt(s.net, s.o, siteNo(s.net, b.from)); if (w ? w.by !== 'theirs' : s.p.side(b.from as NodeId) !== 'theirs') return true; if (w) w.men += b.men; else s.p.move(b.from as NodeId, b.men); return false; }); }
/** So many of them it takes for one of ours that only its own men defend. */
function takes(w: OutpostWar): number { const k = Math.min(4, Math.floor(w.built + 0.05)) as 0; return Math.ceil(w.men * Math.sqrt(CLASH.gives[k] / CLASH.spares[k]) * PUSH.back.over) + 1; }
/** Whoever of theirs has just taken one back, and is more than it needs, does not wait until others have come after him: he goes on to the next of ours beside it where nobody of us stands, if they are enough for that; until somebody stops them or there are too few left. */
function goOn(s: Round, a: OutpostsAround): void {
  const { net, l, o, now } = s, q = PUSH.back; if (s.low) return;
  net.sites.forEach((t, i) => {
    const w = warAt(net, o, i); if (!w || !(l.side[i] === 'theirs' || w.held?.by === 'theirs') || (l.push?.of[i] ?? -1) < 0 || w.fight || now - w.at > q.on.within || w.men < q.on.stays + 2) return; let best = -1, least = Infinity;
    for (const j of net.near[i]!) { const x = warAt(net, o, j); if (!x || l.side[j] !== 'ours' || x.fight || isHomely(s.plan, net, j) || (a.near?.[net.sites[j]!.id as OutpostId] ?? 0) > 0 || now - x.at < PRESS.grace || o.bands.some((b) => b.job === 'take' && b.via.at(-1) === net.sites[j]!.id)) continue; const n = takes(x); if (n <= w.men - q.on.stays && n < least) { least = n; best = j; } }
    if (best >= 0) setOut(s, 'theirs', 'take', i, { [i]: best }, best, Math.floor(w.men - q.on.stays)).why = 'back';
  });
}
/** So many will go with it as it looks now: who is there beside those who stay, and who is on his way there. */
export const partyOf = (o: OutpostsWar, p: Party): number => { const w = o.posts[p.at as OutpostId]; return w ? Math.max(PUSH.back.least, Math.min(p.men, Math.round(w.men - PUSH.back.keeps + coming(o, p.at, 'theirs')))) : p.men; };
/** So many can leave with it. */
const hasFor = (s: Round, from: number): number => { const w = warAt(s.net, s.o, from); return w ? Math.floor(w.men - PUSH.back.keeps) : canGive(s, from, true); };
/** As large as it takes for those of us who go together there, and a little by how serious it is. */
function sizeOf(s: Round, a: OutpostsAround, p: Push, aim: number): number {
  const q = PUSH.back, x = s.net.sites[aim]!, there = Object.entries(a.near ?? {}).reduce((m, [id, n]) => { const t = s.net.sites[siteNo(s.net, id as OutpostId)]; return t && hypot(t.x - x.x, t.z - x.z) < PUSH.hears ? m + (n ?? 0) : m; }, 0), us = Math.max(3, Math.round(Math.max(there, p.knot))), ans = answerAt(s.net, s.ans, aim);
  const large = Math.min(q.men.at(-1)!, Math.round(curve(us, q.us, q.men) * (q.share[0] + (q.share[1] - q.share[0]) * Math.min(1, p.force)) * Math.sqrt(surgeAt(ans, s.l.push?.at[aim] ?? 0, 'come')))), w = warAt(s.net, s.o, aim);
  /* A smaller one is still as large as it takes for those of ours who sit there. */ return shareOf(p) < 1 ? Math.min(large, Math.max(Math.round(large * shareOf(p)), w ? takes(w) + 1 : 0)) : large;
}
const shareOf = (p: Push): number => PUSH.back.rounds[(p.rounds ?? 0) % PUSH.back.rounds.length]!;
/** Over their own ground, and the last step onto ours. */
function wayTo(s: Round, from: number, aim: number): number[] | null { const { l } = s, { far, next } = spread(s.net, [aim], (j) => l.side[j] === 'theirs' && l.fed[j]!, PUSH.back.reach * 1.3); if (!(far[from]! < Infinity)) return null; const out = [from]; for (let i = from; i !== aim;) { i = next[i]!; out.push(i); } return out; }
/** What of ours `men` of them would go for, the best first. */
function aimsOf(s: Round, a: OutpostsAround, p: Push, k: number, men: number): number[] {
  const { net, o, l, now } = s, q = PUSH.back, side = shareOf(p) < 1, aims: { i: number; v: number }[] = [];
  net.sites.forEach((t, i) => {
    const w = warAt(net, o, i); if (!w || l.side[i] !== 'ours' || l.push?.of[i] !== k || !l.front[i] || w.fight || now - w.at < PRESS.grace || isHomely(s.plan, net, i) || (s.low && !a.near?.[t.id as OutpostId]) || !net.near[i]!.some((j) => l.side[j] === 'theirs' && l.fed[j]) || /* Nobody runs at a strong point that holds out against all of them. */ takes(w) > men) return;
    aims.push({ i, v: Math.min(q.cutsMost, hangOn(s, i)) * q.cuts * (side ? q.side.cuts : 1) + t.post!.worth * 0.25 - w.men * q.man - w.built * q.built - (a.near?.[t.id as OutpostId] ?? 0) * q.near * (side ? q.side.near : 1) + between(a.dice, 0, 1.5) });
  });
  return aims.sort((b, c) => c.v - b.v || b.i - c.i).map((x) => x.i);
}
/** What they go for, where they gather, how many, and how long it takes until they are together. */
function plan(s: Round, a: OutpostsAround, p: Push, k: number): Party | null {
  const { net, o, l, now } = s, q = PUSH.back;
  for (const i of aimsOf(s, a, p, k, curve(Math.max(3, p.knot), q.us, q.men)).slice(0, 6)) {
    const { far } = spread(net, [i], (j) => l.side[j] === 'theirs' && l.fed[j]!, q.reach), size = sizeOf(s, a, p, i); let best = -1, least = Infinity;
    net.sites.forEach((t, j) => { if (!(far[j]! < Infinity) || j === i) return; const w = warAt(net, o, j); if (w ? !l.camp[j] || w.fight || w.men < q.keeps || (w.short ?? 0) > now : s.p.side(t.id as NodeId) !== 'theirs') return; const m = far[j]! + Math.max(0, size - hasFor(s, j)) * q.lacks + (l.front[j] ? q.open : 0); if (m < least) { least = m; best = j; } }); if (best < 0) continue;
    const men = Math.min(size, /* More than that find no room in a camp. */ net.sites[best]!.post ? q.room - q.keeps : Infinity), /* Whoever is to come along has to walk there. */ helps = hasFor(s, best) >= men ? 0 : nearestHelp(s, best);
    return { at: net.sites[best]!.id, aim: net.sites[i]!.id as OutpostId, men, since: now, until: now + Math.max(q.gathers[0], Math.min(q.gathers[1], (helps / MEN.mps) * 1000 + 60_000)) };
  }
  return null;
}
function nearestHelp(s: Round, to: number): number { const { net, l } = s, x = net.sites[to]!; let m = Infinity; net.sites.forEach((t, j) => { if (j !== to && l.side[j] === 'theirs' && (l.camp[j] || !t.post)) m = Math.min(m, hypot(t.x - x.x, t.z - x.z) * 1.3); }); return m; }
/** So many of ours have no way home any more if this one falls. */
function hangOn(s: Round, i: number): number {
  const { net, l } = s, home = siteNo(net, homeOf(s.plan).id), seen = new Set([i]), list: number[] = []; net.sites.forEach((t, j) => { if (j === home || (!t.post && l.side[j] === 'ours')) { seen.add(j); list.push(j); } }); for (const j of list) for (const n of net.near[j]!) if (!seen.has(n) && l.side[n] === 'ours') { seen.add(n); list.push(n); }
  let all = 0; net.sites.forEach((t, j) => { if (t.post && l.side[j] === 'ours' && l.fed[j]) all++; }); return Math.max(0, all - [...seen].filter((j) => net.sites[j]!.post && j !== i).length - 1);
}
