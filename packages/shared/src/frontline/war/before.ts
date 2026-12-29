import { linkBetween } from '../paths.ts';
import { isOurs, type ConvoyWar, type NodeWar, type SiegeCamp, type War } from '../state.ts';
import { nodeOf } from '../theatre.ts';
import { WAR } from '../tuning.ts';
import type { FrontPlan, Good, NodeId } from '../types.ts';
import { isBarred, oursBeside, send, spend, takeOut, total, type Step } from './step.ts';
import { kindAt, whyInside } from './theirs.ts';

/**
 * Our siege camp before a place of theirs. Nobody storms a wall out of his pocket: first the goods, brought by whoever carries something and by wagons from the
 * place behind it; then hands; then rams and ladders from its workshop, on the road like everything else. What a camp costs and how many engines it takes goes by
 * how large the place is and by nothing else.
 */
export const campNeeds = (plan: FrontPlan, id: NodeId): number => WAR.siege.goods[kindAt(plan, id)];
export const enginesFor = (plan: FrontPlan, id: NodeId): number => WAR.siege.engines[kindAt(plan, id)];
/** From where its wagons would come: next to it, ours, and no picket of theirs on the road. */
export const campFrom = (plan: FrontPlan, w: War, id: NodeId): NodeId | null => oursBeside(plan, w, id).filter((l) => w.nodes[l.to].phase !== 'contested' && !isBarred(plan, w, l.way)).sort((a, b) => Number((w.nodes[b.to].plots.workshop ?? 0) >= 1) - Number((w.nodes[a.to].plots.workshop ?? 0) >= 1) || a.length - b.length)[0]?.to ?? null;
export function whyNotCamp(plan: FrontPlan, w: War, id: NodeId): string | null {
  const n = w.nodes[id];
  if (n.phase !== 'enemy') return 'Nobody has to be thrown out of here.'; if (n.before) return 'Our camp stands here already.';
  if (oursBeside(plan, w, id).length === 0) return 'No place of ours is next door. No wagon would ever get here.';
  return campFrom(plan, w, id) === null ? 'A picket of theirs sits on the road behind us. As long as it does no wagon gets through.' : null;
}
export function beginCamp(s: Step, id: NodeId): void {
  const from = campFrom(s.plan, s.w, id); if (whyNotCamp(s.plan, s.w, id) !== null || !from) return;
  s.w.nodes[id].before = { from, given: 0, need: campNeeds(s.plan, id), built: 0, engines: 0, rolling: 0, making: 0, wagonAt: s.now + 60_000 };
  s.news.push({ t: 'campBegun', node: id, from });
}
/** Metres along the road to it at which a wagon has come to our camp. */
const stopFor = (s: Step, id: NodeId, from: NodeId): number => { const l = linkBetween(s.plan, from, id)!; return Math.max(l.length * 0.5, l.length - nodeOf(s.plan, id).r - WAR.siege.outM); };
/** How far it can be built with what is there. */
const upTo = (b: SiegeCamp): number => Math.min(1, b.given / b.need);
/** What somebody has brought there himself. */
export function bring(s: Step, id: NodeId, much: number): void { const b = s.w.nodes[id].before; if (b) b.given = Math.min(b.need, b.given + much); }
export function raise(s: Step, id: NodeId, ms: number): void {
  const n = s.w.nodes[id], b = n.before; if (!b || b.built >= 1) return;
  b.built = Math.min(upTo(b), b.built + ms / WAR.siege.ms);
  if (b.built >= 1) s.news.push({ t: 'campUp', node: id });
}
/** One turn of somebody who works at the rams in the yard they come from. */
export function forge(s: Step, id: NodeId, ms: number): void {
  const b = s.w.nodes[id].before, want = enginesFor(s.plan, id); if (!b || b.built < 1 || b.engines + b.rolling >= want) return;
  const at = s.w.nodes[b.from]; if ((at.plots.workshop ?? 0) < 1) return;
  const by = Math.min(1 - b.making, ms / WAR.siege.engineMs); if (!spend(at.goods, by * WAR.siege.engineGoods)) return;
  b.making += by; if (b.making < 0.9999) return;
  b.making = 0; b.rolling++;
  const c = send(s, { kind: 'supply', ours: true, from: b.from, via: [id], count: 1, guard: WAR.guard.supply + WAR.guard.walls, load: {}, hostile: false, engines: 1, stopAt: stopFor(s, id, b.from) });
  s.news.push({ t: 'engine', node: id, from: b.from, convoy: c.id });
}
/** Once a step, while the place is theirs. */
export function tendCamp(s: Step, id: NodeId, n: NodeWar): void {
  const { w, plan, now, dt } = s, b = n.before; if (!b) return;
  // With the place its wagons come from lost there is nobody in it any more. Another one next door will do as well.
  if (!isOurs(w.nodes[b.from])) { const to = campFrom(plan, w, id); if (to) { b.from = to; b.rolling = 0; } else { delete n.before; s.news.push({ t: 'campLost', node: id }); return; } }
  if (w.online === 0) return;
  raise(s, id, dt * 0.35); if (b.built >= 1) forge(s, id, dt);
  const at = w.nodes[b.from], coming = w.convoys.reduce((m, c) => m + (c.ours && c.stopAt !== undefined && c.via.at(-1) === id && !c.engines ? total(c.load) : 0), 0), miss = b.need - b.given - coming;
  if (miss < 1 || now < b.wagonAt || total(at.goods) < 25) return;
  b.wagonAt = now + WAR.siege.wagonMs;
  send(s, { kind: 'supply', ours: true, from: b.from, via: [id], count: 1, guard: WAR.guard.supply, load: takeOut(at.goods, Math.min(miss, WAR.supply.load, total(at.goods) - 15)), hostile: false, stopAt: stopFor(s, id, b.from) });
}
/** A wagon has come to it. */
export function cameToOurs(s: Step, c: ConvoyWar, id: NodeId): void {
  const n = s.w.nodes[id], b = n.phase === 'enemy' ? n.before : undefined;
  // Nobody there any more: it turns round, and the stores have it back.
  if (!b) { const at = s.w.nodes[c.from]; if (isOurs(at)) for (const [g, v] of Object.entries(c.load) as [Good, number][]) at.goods[g] = (at.goods[g] ?? 0) + v; return; }
  if (c.engines) { b.rolling = Math.max(0, b.rolling - c.engines); b.engines += c.engines; } else bring(s, id, total(c.load));
  s.news.push({ t: 'supplied', node: id, from: c.from, convoy: c.id });
}
export const engineLost = (s: Step, c: ConvoyWar): void => { const b = s.w.nodes[c.via.at(-1)!].before; if (b && c.engines) b.rolling = Math.max(0, b.rolling - c.engines); };

/** Why nobody can sound the storm; null: go on. */
export const STORM_SAID = {
  men: 'They still have men to send out. More of them have to fall first.', camp: 'Nobody storms a wall out of his pocket. Our camp before it has to stand first.', rams: 'Rams and ladders are missing. The workshop behind us makes them.',
  ward: 'A ward hangs in the gate. It takes several voices to speak it down.', yard: 'The gate is open. In with you.', streets: 'The gate is open. In with you.',
} as const;
export function whyNotStorm(plan: FrontPlan, w: War, id: NodeId): string | null {
  if (w.nodes[id].phase !== 'enemy') return 'It is not theirs any more.';
  const why = whyInside(plan, w, id); return why === null ? STORM_SAID.yard : why === 'storm' ? null : STORM_SAID[why];
}
export function beginStorm(s: Step, id: NodeId): void { if (whyNotStorm(s.plan, s.w, id) !== null) return; s.w.nodes[id].stormUntil = s.now + WAR.siege.stormMs[kindAt(s.plan, id)]; s.news.push({ t: 'storm', node: id }); }
