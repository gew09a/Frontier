import { between, roll } from '../dice.ts';
import { MASTER } from '../master/limits.ts';
import { fieldAt, groundIsOurs, openToThem, placesOf } from '../outposts/war.ts';
import { linksOf } from '../paths.ts';
import { PLACE_SIZE } from '../size.ts';
import { isOurs, isWon, type ConvoyWar, type War } from '../state.ts';
import { WAR } from '../tuning.ts';
import { landOf, type FrontPlan, type LandDef, type NodeId } from '../types.ts';
import { endsOf, goFor } from './pickets.ts';
import { isCut, send, type Step } from './step.ts';
import { isBesieged, kindAt, menAt, wholeAt } from './theirs.ts';
import { lastsAt } from './wagons.ts';

/** What comes back. Every attack is made for a group: five of us where a small place sends it, ten where a large one does. The more of the land is ours, the sooner the next one follows. */
export const lostBy = (w: War, land: LandDef): number => land.nodes.filter((n) => n.ring > 0 && isOurs(w.nodes[n.id])).length;
export const restOf = (w: War, land: LandDef): number => Math.max(WAR.press.least, WAR.press.rest - lostBy(w, land) * WAR.press.sooner);
/** How large a party is that sets out from there. */
export const partyOf = (plan: FrontPlan, from: NodeId): number => (PLACE_SIZE[kindAt(plan, from)].people <= 5 ? WAR.press.five : WAR.press.ten);

/** With the front: no more than those who are on could hope to stop. An attack made for ten does not come at four people at five in the morning. */
export const partyFor = (men: number, online: number): number => Math.max(Math.min(men, WAR.press.few), Math.min(men, Math.round(online * WAR.press.each)));

/** With the front they march out of those who lie ready round a place: nobody leaves its streets empty to attack one of ours. */
const canSend = (plan: FrontPlan, w: War, id: NodeId): boolean => (w.front ? fieldAt(plan, w, id) >= WAR.press.ten * 0.5 : menAt(w, id) > wholeAt(plan, id) * 0.3);
/** Once a minute for every land there is war in. */
export function attack(s: Step, l: LandDef): void {
  const { w, plan, now } = s, q = w.lands[l.id]!, mine = (id: NodeId): boolean => landOf(id) === l.id; if (w.online === 0 || q.mode !== 'war' || q.wonAt !== null || now < q.restUntil || now - w.onlineSince < WAR.press.welcome) return;
  const about = w.convoys.filter((c) => c.hostile && c.picket === undefined && mine(c.via.at(-1)!)).length + l.nodes.filter((n) => w.nodes[n.id].contest?.why === 'keeping').length;
  if (about >= WAR.press.atOnce + Math.floor(lostBy(w, l) / WAR.press.more)) return;
  const from = (to: NodeId): NodeId | undefined => linksOf(plan, to).filter((k) => w.nodes[k.to].phase === 'enemy' && !isWon(w, landOf(k.to)) && canSend(plan, w, k.to) && !isBesieged(w.nodes[k.to], now) && !isCut(plan, w, k.way)).sort((a, b) => menAt(w, b.to) - menAt(w, a.to))[0]?.to;
  const aims = (w.will?.aims ?? []).filter((o) => o.until > now), list: { weight: number; go: () => ConvoyWar | null }[] = [];
  for (const n of l.nodes) {
    const o = w.nodes[n.id]; if (n.ring === 0 || o.phase !== 'front' || now - o.ownSince < WAR.press.grace || (w.front && (!openToThem(plan, w, n.id) || groundIsOurs(plan, w, n.id)))) continue;
    // Whoever holds a picket on the road there has to be thrown off it first: they go for him, and not past him.
    const by = from(n.id); if (!by) continue; const men = w.front ? partyFor(partyOf(plan, by), w.online) : partyOf(plan, by);
    // They know where people are hungry. Whoever has set his mind on something looks at that first, and at the rest with half an eye.
    list.push({ weight: (1 + Math.max(0, 1 - lastsAt(plan, o, n.id))) * (aims.length ? (aims.some((a) => a.at === n.id) ? MASTER.aimed : MASTER.elsewhere) : 1), go: () => { launch(s, by, n.id, men); return s.w.convoys.at(-1)!; } });
  }
  for (const p of plan.pickets) {
    const o = w.pickets[p.id]!; if (!mine(p.near) || o.by !== 'ours' || o.fight || now - o.since < WAR.press.grace) continue;
    const by = endsOf(plan, p.id).find((e) => w.nodes[e].phase === 'enemy' && !isWon(w, landOf(e)) && !isBesieged(w.nodes[e], now)), men = WAR.press.picket; if (!by || w.convoys.some((c) => c.picket === p.id)) continue;
    list.push({ weight: WAR.press.pickets, go: () => { const c = goFor(s, p.id, by, men); if (c) s.news.push({ t: 'picketMarch', picket: p.id, node: p.near, from: by, men, convoy: c.id }); return c; } });
  }
  if (!list.length) return;
  let k = roll(w) * list.reduce((m, o) => m + o.weight, 0), i = 0; while (i < list.length - 1 && (k -= list[i]!.weight) > 0) i++;
  if (list[i]!.go()) q.restUntil = now + restOf(w, l) * between(w, 0.8, 1.2);
}
/** So many men of a place set out for one of ours: by themselves, or by order (master/, dev). */
export function launch(s: Step, from: NodeId, to: NodeId, men: number): void {
  const { w } = s; if (w.front) placesOf(s.plan, w).move(from, -men * 0.5); else w.budget[from] = Math.max(0, menAt(w, from) - men * 0.5);
  const c = send(s, { kind: men >= WAR.press.ten ? 'siege' : 'warband', ours: false, from, via: [to], count: men, guard: 0, load: {}, hostile: true });
  s.news.push({ t: 'marching', from, to, men, convoy: c.id });
}
