import { NODES, TIER_NAMES, addNodeXp, nodeAt, type NodeId } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { nodeXpMult } from './modifiers.ts';
import { cry, describeNode, mutateNodes, type LivingWorld } from './living.ts';

/** Being told once in a while is information; at every kill it would be noise. */
const CAPPED_NOTICE_EVERY_MS = 10 * 60_000;

/** Node experience from kills, quests and objectives, through the shared growth rules, with the news it causes. */
export function giveNodeXp(w: LivingWorld, id: NodeId, amount: number, by: PlayerEntity | null = null): void {
  const before = w.states[id].owner;
  const g = mutateNodes(w, (states) => addNodeXp(states, id, amount * nodeXpMult(w, id)));
  const s = w.states[id], { name } = NODES[id];
  if (g.ruinCleared) cry(w, `${name} has been reclaimed from the ruins!`);
  else if (g.tierUp) cry(w, before === 'player' ? `${name} has grown into a ${describeNode(s)}!` : `Settlers have raised a ${describeNode(s)} at ${name}!`);
  if (g.cappedBy) tellCapped(w, id, g.cappedBy, by);
}

function tellCapped(w: LivingWorld, id: NodeId, blocker: NodeId, by: PlayerEntity | null): void {
  const { zone } = w;
  if (zone.now < (w.cappedAt[id] ?? 0)) return;
  w.cappedAt[id] = zone.now + CAPPED_NOTICE_EVERY_MS;
  const s = w.states[id], big = w.states[blocker];
  const text = `${NODES[id].name} cannot grow past ${TIER_NAMES[s.tier]} while ${NODES[blocker].name} is a ${TIER_NAMES[big.tier]}.`;
  for (const p of zone.players.values()) if (p === by || nodeAt(p.move.x, p.move.z) === id) p.outbox.push({ t: 'notice', text, kind: 'zone' });
}
