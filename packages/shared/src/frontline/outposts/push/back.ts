import { hypot } from '../../../exact.ts';
import { between } from '../../dice.ts';
import { homeOf } from '../../theatre.ts';
import { isHomely } from '../first.ts';
import { setOut, type Round } from '../men.ts';
import { canGive, nextOf } from '../mesh/send.ts';
import { spread } from '../mesh/spread.ts';
import { siteNo } from '../net.ts';
import { answerAt, curve, surgeAt } from '../pace.ts';
import { warAt, type Band, type OutpostWar, type Party, type Push } from '../state.ts';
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
  const { o, now } = s, q = PUSH.back; if (a.online <= 0) turnBack(s); if (!o.pushes) return; const set = (k: number, p: Push): void => { o.pushes = o.pushes!.map((was, j) => (j === k ? p : was)); };
  o.pushes.forEach((p, k) => {
    const { party, ...rest } = p, off = (wait: number): void => { set(k, { ...rest, nextAt: now + wait }); if (party) a.news.push({ t: 'gathersOff', from: party.at, aim: party.aim }); }, pause = (): number => between(a.dice, q.rest[0], q.rest[1]) / Math.max(1, Math.min(q.oftener, Math.sqrt(p.people / Math.max(4, p.knot))));
    if (a.online <= 0) { if (party) off(q.first); return; }
    if (!party) {
      if (p.nextAt === undefined) { set(k, { ...p, nextAt: p.since + q.first }); return; } if (now < p.nextAt || p.force < q.from) return; const next = plan(s, a, p, k); if (!next) { set(k, { ...p, nextAt: now + q.waits }); return; }
      set(k, { ...p, party: next }); a.news.push({ t: 'gathers', from: next.at, aim: next.aim, men: next.men, ms: next.until - now }); return;
    }
    // Their camp is lost, or what they wanted is not ours any more: somebody else will have to do it.
    const from = siteNo(s.net, party.at), aim = siteNo(s.net, party.aim), w = warAt(s.net, o, from), to = warAt(s.net, o, aim); if (s.l.side[from] !== 'theirs' || !s.l.fed[from]) { off(pause()); return; } if (s.l.side[aim] !== 'ours' || to?.fight) { off(q.waits); return; }
    if (now < party.until || w?.fight) return; const chain = wayTo(s, from, aim), men = Math.min(hasFor(s, from), sizeOf(s, a, p, aim));
    // Those who are late are waited for, once.
    if (!chain || men < q.least || (men < party.men * 0.6 && !party.late)) { if (party.late || !chain) off(pause()); else set(k, { ...p, party: { ...party, until: now + q.waits, late: true } }); return; }
    setOut(s, 'theirs', 'take', from, nextOf(chain), aim, men).why = 'back'; if (w) w.short = now + q.short; set(k, { ...rest, nextAt: now + pause(), rounds: (p.rounds ?? 0) + 1 });
  });
}
/** With nobody of us on they do not come: whoever is on his way stays where he has got to. */
function turnBack(s: Round): void { s.o.bands = s.o.bands.filter((b) => { if (b.why !== 'back') return true; const w = warAt(s.net, s.o, siteNo(s.net, b.from)); if (w ? w.by !== 'theirs' : s.p.side(b.from as NodeId) !== 'theirs') return true; if (w) w.men += b.men; else s.p.move(b.from as NodeId, b.men); return false; }); }
/** They are there. So many of them are more than it takes: with none of us there, and if nobody has held them up on the way, nobody is run over by a crowd that was meant for five of us. */
export function tooMany(w: OutpostWar, b: Band, here: number): number { if (here > 0 || w.held || b.men < b.came - 0.5) return 0; const k = Math.min(4, Math.floor(w.built + 0.05)) as 0; return Math.max(0, Math.floor(b.men - Math.ceil(w.men * Math.sqrt(CLASH.gives[k] / CLASH.spares[k]) * PUSH.back.over) - 1)); }
/** So many can leave with it. */
const hasFor = (s: Round, from: number): number => { const w = warAt(s.net, s.o, from); return w ? Math.floor(w.men - PUSH.back.keeps) : canGive(s, from, true); };
/** As large as it takes for those of us who go together there, and a little by how serious it is. */
function sizeOf(s: Round, a: OutpostsAround, p: Push, aim: number): number {
  const q = PUSH.back, x = s.net.sites[aim]!, there = Object.entries(a.near ?? {}).reduce((m, [id, n]) => { const t = s.net.sites[siteNo(s.net, id as OutpostId)]; return t && hypot(t.x - x.x, t.z - x.z) < PUSH.hears ? m + (n ?? 0) : m; }, 0), us = Math.max(3, Math.round(Math.max(there, p.knot))), ans = answerAt(s.net, s.ans, aim);
  return Math.min(q.men.at(-1)!, Math.round(curve(us, q.us, q.men) * (q.share[0] + (q.share[1] - q.share[0]) * Math.min(1, p.force)) * Math.sqrt(surgeAt(ans, s.l.push?.at[aim] ?? 0, 'come')) * shareOf(p)));
}
const shareOf = (p: Push): number => PUSH.back.rounds[(p.rounds ?? 0) % PUSH.back.rounds.length]!;
/** Over their own ground, and the last step onto ours. */
function wayTo(s: Round, from: number, aim: number): number[] | null { const { l } = s, { far, next } = spread(s.net, [aim], (j) => l.side[j] === 'theirs' && l.fed[j]!, PUSH.back.reach * 1.3); if (!(far[from]! < Infinity)) return null; const out = [from]; for (let i = from; i !== aim;) { i = next[i]!; out.push(i); } return out; }
/** What they go for, where they gather, how many, and how long it takes until they are together. */
function plan(s: Round, a: OutpostsAround, p: Push, k: number): Party | null {
  const { net, o, l, now } = s, q = PUSH.back, side = shareOf(p) < 1, x = (i: number): { readonly x: number; readonly z: number } => net.sites[i]!, aims: { i: number; v: number }[] = [];
  net.sites.forEach((t, i) => {
    const w = warAt(net, o, i); if (!w || l.side[i] !== 'ours' || l.push?.of[i] !== k || !l.front[i] || w.fight || now - w.at < PRESS.grace || isHomely(s.plan, net, i) || !net.near[i]!.some((j) => l.side[j] === 'theirs' && l.fed[j])) return;
    aims.push({ i, v: Math.min(q.cutsMost, hangOn(s, i)) * q.cuts * (side ? q.side.cuts : 1) + t.post!.worth * 0.25 - w.men * q.man - w.built * q.built - (a.near?.[t.id as OutpostId] ?? 0) * q.near * (side ? q.side.near : 1) + between(a.dice, 0, 1.5) });
  });
  for (const { i } of aims.sort((b, c) => c.v - b.v || b.i - c.i).slice(0, 5)) {
    const { far } = spread(net, [i], (j) => l.side[j] === 'theirs' && l.fed[j]!, q.reach); let best = -1, least = Infinity;
    net.sites.forEach((t, j) => { if (!(far[j]! < Infinity) || j === i) return; const w = warAt(net, o, j); if (w ? !l.camp[j] || w.fight || w.men < q.keeps || (w.short ?? 0) > now : s.p.side(t.id as never) !== 'theirs') return; const m = far[j]! - (w ? w.men * 25 : 0); if (m < least) { least = m; best = j; } }); if (best < 0) continue;
    const men = Math.min(sizeOf(s, a, p, i), /* More than that find no room in a camp. */ net.sites[best]!.post ? q.room - q.keeps : Infinity), has = hasFor(s, best), /* Whoever is to come along has to walk there. */ helps = has >= men ? 0 : nearestHelp(s, best); return { at: net.sites[best]!.id, aim: net.sites[i]!.id as OutpostId, men, since: now, until: now + Math.max(q.gathers[0], Math.min(q.gathers[1], (helps / MEN.mps) * 1000 + 60_000)) };
  }
  return null;
  function nearestHelp(r: Round, to: number): number { let m = Infinity; net.sites.forEach((t, j) => { if (j !== to && r.l.side[j] === 'theirs' && (r.l.camp[j] || !t.post)) m = Math.min(m, hypot(x(j).x - x(to).x, x(j).z - x(to).z) * 1.3); }); return m; }
}
/** So many of ours have no way home any more if this one falls. */
function hangOn(s: Round, i: number): number {
  const { net, l } = s, home = siteNo(net, homeOf(s.plan).id), seen = new Set([i]), list: number[] = []; net.sites.forEach((t, j) => { if (j === home || (!t.post && l.side[j] === 'ours')) { seen.add(j); list.push(j); } }); for (const j of list) for (const n of net.near[j]!) if (!seen.has(n) && l.side[n] === 'ours') { seen.add(n); list.push(n); }
  let all = 0; net.sites.forEach((t, j) => { if (t.post && l.side[j] === 'ours' && l.fed[j]) all++; }); return Math.max(0, all - [...seen].filter((j) => net.sites[j]!.post && j !== i).length - 1);
}
