import { tierAt } from '../alert.ts';
import { between, roll } from '../dice.ts';
import { plentyAt } from '../halls/gifts.ts';
import { MASTER } from '../master/limits.ts';
import { linksOf } from '../paths.ts';
import { isOurs, isWon, type ConvoyWar, type War } from '../state.ts';
import { nodeOf } from '../theatre.ts';
import { WAR } from '../tuning.ts';
import { landOf, type FrontPlan, type LandDef, type NodeId } from '../types.ts';
import { endsOf, goFor } from './pickets.ts';
import { DAY, isCut, send, type Step } from './step.ts';
import { forceAt, fullAt, kindAt } from './theirs.ts';
import { lastsAt } from './wagons.ts';

/** What comes back. They press the harder the more they have lost: in men a day, whether ten of us are on or a hundred. */
export const lostBy = (w: War, land: LandDef): number => land.nodes.filter((n) => n.ring > 0 && isOurs(w.nodes[n.id])).length;
export const pressOf = (w: War, land: LandDef): number => { const k = lostBy(w, land); return k === 0 ? 0 : WAR.press.base + k * WAR.press.perPlace; };
/** They gather, for as long as it takes; never more than for a day. */
export function gather(s: Step, l: LandDef): void { const q = s.w.lands[l.id]!; if (q.wonAt !== null) { q.wrath = 0; return; } const a = pressOf(s.w, l); q.wrath = Math.min(Math.max(q.wrath, a * WAR.press.days), q.wrath + (a * s.dt) / DAY); }
/** How large a party is that sets out from there. */
export const partyOf = (plan: FrontPlan, w: War, from: NodeId): number => Math.round(WAR.press.men[kindAt(plan, from)] * (1 + (tierAt(plan, w, from) / 3) * WAR.press.awake) * plentyAt(w, from));

/** Once a minute for every land there is war in. */
export function attack(s: Step, l: LandDef): void {
  const { w, plan, now } = s, q = w.lands[l.id]!; if (w.online === 0 || q.mode !== 'war' || q.wonAt !== null || now < q.restUntil || now - w.onlineSince < WAR.press.welcome) return;
  const mine = (id: NodeId): boolean => landOf(id) === l.id, about = w.convoys.filter((c) => c.hostile && c.picket === undefined && mine(c.via.at(-1)!)).length + l.nodes.filter((n) => w.nodes[n.id].contest?.why === 'keeping').length;
  if (about >= WAR.press.atOnce + Math.floor(lostBy(w, l) / WAR.press.more)) return;
  const from = (to: NodeId, open: boolean): NodeId | undefined => linksOf(plan, to).filter((k) => w.nodes[k.to].phase === 'enemy' && !isWon(w, landOf(k.to)) && forceAt(w, k.to) > fullAt(plan, k.to) * 0.1 && (!open || !isCut(plan, w, k.way))).sort((a, b) => forceAt(w, b.to) - forceAt(w, a.to))[0]?.to;
  const aims = (w.will?.aims ?? []).filter((o) => o.until > now), list: { weight: number; go: () => ConvoyWar | null; men: number }[] = [];
  for (const n of l.nodes) {
    const o = w.nodes[n.id]; if (n.ring === 0 || o.phase !== 'front' || now - o.ownSince < WAR.press.grace) continue;
    // Whoever holds a picket on the road there has to be thrown off it first: they go for him, and not past him.
    const by = from(n.id, true); if (!by) continue; const men = partyOf(plan, w, by);
    // They know where people are hungry. Whoever has set his mind on something looks at that first, and at the rest with half an eye.
    list.push({ weight: (1 + Math.max(0, 1 - lastsAt(plan, o, n.id))) * (aims.length ? (aims.some((a) => a.at === n.id) ? MASTER.aimed : MASTER.elsewhere) : 1), men, go: () => { const c = send(s, { kind: men >= 100 ? 'siege' : 'warband', ours: false, from: by, via: [n.id], count: men, guard: 0, load: {}, hostile: true }); s.news.push({ t: 'marching', from: by, to: n.id, men, convoy: c.id }); return c; } });
  }
  for (const p of plan.pickets) {
    const o = w.pickets[p.id]!; if (!mine(p.near) || o.by !== 'ours' || o.fight || now - o.since < WAR.press.grace) continue;
    const by = endsOf(plan, p.id).find((e) => w.nodes[e].phase === 'enemy' && !isWon(w, landOf(e))); if (!by || w.convoys.some((c) => c.picket === p.id)) continue;
    // Where it is all that bars their road to a place of ours they come with more.
    const men = endsOf(plan, p.id).some((e) => isOurs(w.nodes[e]) && nodeOf(plan, e).ring > 0) ? Math.max(WAR.press.picket, Math.round(partyOf(plan, w, by) * WAR.press.bars)) : WAR.press.picket;
    list.push({ weight: WAR.press.pickets, men, go: () => { const c = goFor(s, p.id, by, men); if (c) s.news.push({ t: 'picketMarch', picket: p.id, node: p.near, from: by, men, convoy: c.id }); return c; } });
  }
  if (!list.length) return;
  let k = roll(w) * list.reduce((m, o) => m + o.weight, 0), i = 0; while (i < list.length - 1 && (k -= list[i]!.weight) > 0) i++;
  const o = list[i]!; if (q.wrath < o.men * 0.6 || !o.go()) return;
  q.wrath = Math.max(0, q.wrath - o.men); q.restUntil = now + WAR.press.rest * between(w, 0.75, 1.25);
}
/** So many out of the troops of a place, by order (master/, dev). */
export function launch(s: Step, from: NodeId, to: NodeId, men: number): void {
  const { w } = s; w.budget[from] = Math.max(0, forceAt(w, from) - men);
  const c = send(s, { kind: men >= 100 ? 'siege' : 'warband', ours: false, from, via: [to], count: men, guard: 0, load: {}, hostile: true });
  s.news.push({ t: 'marching', from, to, men, convoy: c.id });
}
