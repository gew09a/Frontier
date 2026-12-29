import { HORN, STREET, advance, heldBy, streetsOf, deed, depthOf, homeOf, hornAnswers, idsOf, isOurs, linksOf, newWar, nodeOf, whyInside, whyNotPlant, type Around, type Deed, type News, type NodeId, type War } from '@frontier/shared/frontline';
import type { FrontPlan } from '@frontier/shared/frontline';
import { FIELD } from './frontField.ts';

/** The war by its rules alone: hours of it in milliseconds. */
export const MIN = 60_000, HOUR = 60 * MIN;
export interface Game { war: War; news: (News & { at: number })[]; pass(ms: number, a?: Omit<Around, 'now'>, step?: number): void; do(d: Deed): void }
export function game(seed = 1, plan: FrontPlan = FIELD): Game {
  const g: Game = {
    war: newWar(plan, 0, seed), news: [],
    pass(ms, a = { online: 1 }, step = 1000) { for (const end = g.war.now + ms; g.war.now < end;) { const r = advance(plan, g.war, { now: Math.min(end, g.war.now + step), ...a }); g.war = r.war; g.news.push(...r.news.map((n) => ({ ...n, at: g.war.now }))); } },
    do(d) { const r = deed(plan, g.war, d); g.war = r.war; g.news.push(...r.news.map((n) => ({ ...n, at: g.war.now }))); },
  };
  return g;
}
export const said = (g: Game, t: News['t']): (News & { at: number })[] => g.news.filter((n) => n.t === t);

/** People as numbers: so many who play from `from` to `to` o'clock. Each group of up to three does what needs doing most, takes its time to walk, and is no better than one is. One of each group blows the horn before a fight: whoever comes is taken from the nearest garrison and is worth a third of a person. */
export function play(people: number, hours: readonly [number, number], days: number, seed: number, plan: FrontPlan = FIELD): Game & { ours: number[]; taken: number; lost: number } {
  const g = game(seed, plan), ids = idsOf(plan), groups = Array.from({ length: Math.ceil(people / 3) }, () => ({ at: homeOf(plan).id, until: 0, /** With this convoy. */ with: 0, duel: null as NodeId | null, men: null as { node: NodeId; n: number; until: number } | null, hornAt: 0 })), ours: number[] = [], alone = people / Math.max(1, groups.length);
  let next = 0;
  for (const end = days * 24 * HOUR; g.war.now < end;) {
    const clock = (g.war.now / HOUR) % 24, on = people > 0 && clock >= hours[0] && clock < hours[1], step = on ? 5000 : 20_000;
    if (on) for (const q of groups) {
      if (g.war.now < q.until) continue;
      if (q.men && g.war.now >= q.men.until) { g.do({ t: 'home', node: q.men.node, n: q.men.n }); q.men = null; }
      const size = alone + (q.men?.n ?? 0) / 3;
      const near = (id: NodeId): number => (id === q.at ? 0 : linksOf(plan, q.at).some((l) => l.to === id) ? 1.5 : 4) * MIN;
      const go = (id: NodeId): boolean => { if (q.at === id) return false; q.until = g.war.now + near(id); q.at = id; return true; };
      /** Before a fight, wherever it is. */
      const horn = (): void => { if (q.men || g.war.now < q.hornAt) return; const d = nodeOf(plan, q.at), a = hornAnswers(plan, (id) => ({ phase: g.war.nodes[id].phase, gar: g.war.nodes[id].garrison, plots: g.war.nodes[id].plots, ring: nodeOf(plan, id).ring }), d.x, d.z); if (!a) return; g.do({ t: 'muster', node: a.node, n: a.men }); q.men = { node: a.node, n: a.men, until: g.war.now + HORN.forMs }; q.hornAt = g.war.now + HORN.againMs; };
      const beset = ids.find((id) => g.war.nodes[id].contest?.planted);
      if (beset) { if (go(beset)) continue; if (g.war.nodes[beset].contest!.left >= 1) for (let k = 0; k < size / 2 + 0.5; k++) g.do({ t: 'foe', node: beset }); q.until = g.war.now + 11_000; continue; }
      const plant = ids.find((id) => g.war.nodes[id].phase === 'contested' && whyNotPlant(plan, g.war, id) === null);
      if (plant) { if (!go(plant)) { g.do({ t: 'plant', node: plant }); q.until = g.war.now + 5000; } continue; }
      // One group walks with the pioneers.
      // Whoever has a foot in a town does not leave it for a wagon or a village.
      const foot = ids.find((id) => g.war.nodes[id].phase === 'enemy' && (g.war.nodes[id].siege?.won ?? 0) > 0 && (whyInside(plan, g.war, id) ?? 'streets') === 'streets');
      const cart = foot && !q.with ? undefined : g.war.convoys.find((c) => c.kind === 'pioneers' && (q.with === c.id || !groups.some((o) => o.with === c.id)));
      if (cart) { q.with = cart.id; q.at = cart.from; if (cart.ambush?.out && cart.ambush.men >= 1) for (let k = 0; k < size / 2; k++) g.do({ t: 'raider', convoy: cart.id }); q.until = g.war.now + 9000; if (cart.at > cart.length - 40) { q.at = cart.to; q.with = 0; } continue; }
      q.with = 0;
      if (q.duel) { if (g.war.nodes[q.duel].captain === 'out') g.do({ t: 'captain', node: q.duel }); q.duel = null; q.until = g.war.now + 20_000; continue; }
      const target = foot ?? ids.filter((id) => g.war.nodes[id].phase === 'enemy' && linksOf(plan, id).some((l) => isOurs(g.war.nodes[l.to]))).sort((a, b) => depthOf(plan, a) - depthOf(plan, b) || g.war.nodes[b].weak - g.war.nodes[a].weak)[0];
      if (!target || go(target)) continue;
      horn();
      const n = g.war.nodes[target], camp = n.camps.findIndex((c) => c.men > 0);
      if (n.captain === 'out') { q.duel = target; q.until = g.war.now + 30_000 + 120_000 / size; continue; }
      // The ward in the gate is spoken down as soon as nothing else keeps him inside.
      if (camp < 0 && whyInside(plan, g.war, target) === 'ward') { g.do({ t: 'ward', node: target }); q.until = g.war.now + 45_000; continue; }
      // Through the streets, stage by stage; whatever keeps one from breaking is seen to first.
      if (camp < 0 && whyInside(plan, g.war, target) === 'streets') { const s = n.siege!, k = s.won as 0 | 1 | 2, c = s.stages[k]!, t = heldBy(streetsOf(nodeOf(plan, target))!, s, k); if (s.push?.until) { for (let i = 0; i < size / 2 + 0.5; i++) g.do({ t: 'push', node: target }); q.until = g.war.now + 11_000; continue; } /* The lot that stands before it has to fall first: one of four. */ if (t && c.men <= c.full * 0.75) { g.do({ t: 'thing', node: target, key: t.key }); q.until = g.war.now + 12_000; continue; } if (c.men >= 1) { g.do({ t: 'street', node: target, stage: k }); /* There they come by themselves, and one does not walk from camp to camp. The bots of tests/bots/frontSolo.ts, between the first stage and the last (29 December, two runs each): one alone with four soldiers 14 to 17 seconds for each, three 5 to 6, six 3 to 4. */ q.until = g.war.now + 35_000 / size; continue; } }
      // A fight with one or two of them, and the breath after it.
      if (camp >= 0) g.do({ t: 'camp', node: target, camp });
      // Deep in the land whoever is alone takes one after the other and sits down after each; three do not notice. As the bots of tests/bots/frontSolo.ts have it.
      q.until = g.war.now + (8000 + 18_000 / size) * (alone < 2 ? [1, 1, 1.1, 1.9, 2.6][nodeOf(plan, target).ring]! : 1);
    }
    const near: Partial<Record<NodeId, number>> = {}; if (on) for (const q of groups) near[q.at] = (near[q.at] ?? 0) + alone;
    const acted: NonNullable<Around['acted']> = {}; for (const id of ids) { const c = g.war.nodes[id].contest; if (c?.planted && near[id]) acted[id] = { foes: Math.min(near[id]! * 2, Math.ceil(c.left)), friends: near[id]! }; }
    const wagons: Record<number, { foes: number; friends: number }> = {}; for (const c of g.war.convoys) if (c.ambush?.out && groups.some((q) => q.with === c.id)) wagons[c.id] = { foes: Math.min(6, Math.ceil(c.ambush.men)), friends: alone };
    g.pass(step, { online: on ? people : 0, near, acted, wagons }, step);
    if (g.war.now >= next) { next += HOUR; ours.push(ids.filter((id) => isOurs(g.war.nodes[id])).length); }
    if (plan.lands.every((l) => g.war.lands[l.id]!.wonAt !== null)) break;
  }
  return Object.assign(g, { ours, taken: said(g, 'front').filter((n) => n.t === 'front' && n.fresh).length, lost: said(g, 'lost').length });
}

