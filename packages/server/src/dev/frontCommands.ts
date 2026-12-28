import { NODE_IDS, READY_WORDS, TIER_WORDS, etaOf, newWar, nodeOf, tierOf, type NodeId } from '@frontier/shared/frontline';
import type { FrontDevCommand } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { act } from '../world/frontline/war/run.ts';
import { lendHand, warIn, type FrontWar } from '../world/frontline/war/state.ts';

/** `/node …` and `/war …`: every step of the war without the walk and the wait. The caller has checked that dev commands are enabled. */
type Answer = { ok: boolean; text: string };
const no = (text: string): Answer => ({ ok: false, text }), yes = (text: string): Answer => ({ ok: true, text });

function which(f: FrontWar, p: PlayerEntity, id: string | undefined): NodeId | null {
  if (id === undefined) return [...f.plan.nodes].sort((a, b) => Math.hypot(a.x - p.move.x, a.z - p.move.z) - Math.hypot(b.x - p.move.x, b.z - p.move.z))[0]!.id;
  const plain = (s: string): string => s.toLowerCase().replace(/['’]/g, '').replace(/[_-]+/g, ' ').replace(/^the /, '').trim(), key = plain(id);
  return NODE_IDS.find((n) => n === key || n === `n${key}`) ?? f.plan.nodes.find((n) => plain(n.name) === key)?.id ?? f.plan.nodes.find((n) => plain(n.name).includes(key))?.id ?? null;
}
const minutes = (ms: number): string => (ms < 90_000 ? `${Math.round(ms / 1000)} s` : `${Math.round(ms / 60_000)} min`);
function describe(f: FrontWar, id: NodeId): string {
  const n = f.war.nodes[id], c = n.contest, l = n.loading;
  return `${nodeOf(f.plan, id).name} (${id}): ${n.phase}${n.phase === 'enemy' ? `, camps ${n.camps.map((q) => `${Math.ceil(q.men)}/${q.full}`).join(' ')}, captain ${n.captain}, ${READY_WORDS[n.ready].toLowerCase()}, troops ${Math.round(f.war.budget[id] ?? 0)}` : `, growth ${n.growth}, ${Math.ceil(n.garrison)} soldiers`}${c ? c.planted ? `, wave ${c.wave} of ${c.of}, ${Math.ceil(c.left)} of them left, banner ${Math.round(c.hold * 100)}%` : ', no banner yet' : ''}${l ? `, wagons ${l.convoy === null ? `loading ${Math.round(l.done * 100)}% at ${nodeOf(f.plan, l.from).name}` : l.unpackAt === null ? 'on the road' : 'unpacking'}` : ''}${n.until !== null && !c ? `, ${minutes(n.until - f.war.now)} to go` : ''}`;
}

export function runFrontCommand(world: World, p: PlayerEntity, cmd: FrontDevCommand): Answer {
  const zone = zoneOf(world, p), f = warIn(zone);
  if (!f) return no('There is no such war here. It is in the other world: The Crossing.');
  if (cmd.k === 'node') {
    if (cmd.do === 'list') return yes(`Alert ${Math.round(f.war.alert)} (${TIER_WORDS[tierOf(f.war.alert)]}). ${NODE_IDS.map((id) => describe(f, id)).join('. ')}${f.war.convoys.length ? `. On the road: ${f.war.convoys.map((c) => `${c.kind} from ${nodeOf(f.plan, c.from).name} to ${nodeOf(f.plan, c.to).name}, ${minutes(etaOf(f.plan, c) * 1000)}`).join('; ')}` : ''}`);
    const id = which(f, p, cmd.id);
    if (!id) return no('There is no such node: a number from 0 to 8, or its name.');
    const d = nodeOf(f.plan, id), n = f.war.nodes[id];
    switch (cmd.do) {
      case 'goto': {
        // Down the road by which one comes, with a view of it. At one of ours: in the yard.
        const way = f.plan.ways.find((w) => (w.a === id || w.b === id) && (w.a < id || w.b < id)) ?? f.plan.ways.find((w) => w.a === id || w.b === id)!, pts = way.a === id ? way.points : [...way.points].reverse(), out = n.phase === 'enemy' ? 95 : 16, at = pts.find(([x, z]) => Math.hypot(x - d.x, z - d.z) > out) ?? pts.at(-1)!;
        setOut(zone, { player: p, to: zone.def.id, at: { x: at[0], z: at[1], yaw: Math.atan2(d.x - at[0], d.z - at[1]) } });
        return yes(describe(f, id));
      }
      case 'phase': act(f, { t: 'phase', node: id, to: cmd.to! }); break;
      case 'wake': act(f, { t: 'wake', node: id, to: Math.max(0, Math.min(3, Math.round(cmd.n ?? 1))) as 0 | 1 | 2 | 3 }); return yes(`${d.name}: ${READY_WORDS[f.war.nodes[id].ready]}.`);
      case 'camps': n.camps.forEach((c, camp) => { act(f, { t: 'camp', node: id, camp, worth: Math.ceil(c.men) }); }); break;
      case 'captain': lendHand(f, id, [p]); n.camps.forEach((c, camp) => { if (c.men > 0) act(f, { t: 'camp', node: id, camp, worth: Math.ceil(c.men) }); }); act(f, { t: 'captain', node: id }); break;
    }
    return yes(describe(f, id));
  }
  switch (cmd.do) {
    case 'alert': act(f, { t: 'alert', n: Math.min(100, cmd.n ?? 50) }); return yes(`Alert ${Math.round(f.war.alert)}: ${TIER_WORDS[tierOf(f.war.alert)]}.`);
    case 'fast': f.fast = Math.max(1, Math.min(60, cmd.n ?? 10)); return yes(f.fast === 1 ? 'The war takes its time again.' : `The war runs ${f.fast} times as fast, and so do the wagons. /war fast 1 and it is as it was.`);
    case 'reset': f.war = { ...newWar(f.plan, f.war.now, zone.tick), ids: f.war.ids }; f.fast = 1; return yes('The first morning again.');
    case 'raid': { const c = f.war.convoys.find((o) => o.ours && !o.ambush); if (!c) return no('No wagon is on the road.'); act(f, { t: 'raid', convoy: c.id }); return yes(`They are waiting for the ${c.kind === 'pioneers' ? 'pioneers' : 'wagon'} to ${nodeOf(f.plan, c.to).name}, twenty-five metres on.`); }
    case 'attack': { const id = which(f, p, cmd.id); if (!id) return no('There is no such node.'); const had = f.war.convoys.length; act(f, { t: 'attack', to: id, men: Math.max(1, Math.min(40, Math.round(cmd.n ?? 6))) }); return f.war.convoys.length > had ? yes(`They have set out for ${nodeOf(f.plan, id).name}.`) : no(`Nobody next to ${nodeOf(f.plan, id).name} could, or it is not ours.`); }
    case 'goods': { const id = which(f, p, undefined)!; act(f, { t: 'give', node: id, good: nodeOf(f.plan, id).good, n: Math.round(cmd.n ?? 20) }); return yes(describe(f, id)); }
  }
}
