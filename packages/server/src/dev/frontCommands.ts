import { INSIDE, READY_WORDS, SQUADS, WAR, fallen, roadStretch, wayOpen, TIER_WORDS, campFrom, campNeeds, depthOf, enginesFor, etaOf, freshPicket, oursBeside, picketsOn, linkBetween, homeOf, isNode, isOurs, isSeat, landDef, heldBy, landOf, newWar, nodeId, nodeOf, roadsTo, streetsOf, tierOf, whereIs, whyInside, whyNotCamp, type LandDef, type NodeId } from '@frontier/shared/frontline';
import type { FrontDevCommand as AnyFrontCommand } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { tellReturned } from '../world/frontline/war/away.ts';
import { act } from '../world/frontline/war/run.ts';
import { lendHand, warIn, type FrontWar } from '../world/frontline/war/state.ts';

/** `/node …` and `/war …`: every step of the war without the walk and the wait. The caller has checked that dev commands are enabled. */
type FrontDevCommand = Exclude<AnyFrontCommand, { k: 'trouble' | 'master' | 'hall' | 'picket' | 'line' | 'deep' }>;
type Answer = { ok: boolean; text: string };
const no = (text: string): Answer => ({ ok: false, text }), yes = (text: string): Answer => ({ ok: true, text });

const plain = (s: string): string => s.toLowerCase().replace(/['’]/g, '').replace(/[_-]+/g, ' ').replace(/^the /, '').trim();
const nearest = (f: FrontWar, p: PlayerEntity): NodeId => [...f.plan.nodes].sort((a, b) => Math.hypot(a.x - p.move.x, a.z - p.move.z) - Math.hypot(b.x - p.move.x, b.z - p.move.z))[0]!.id;
/** The one I stand at; `3` or `n3`: of the land I stand in; `shore.3`; or by its name, wherever it is. */
function which(f: FrontWar, p: PlayerEntity, id: string | undefined): NodeId | null {
  const here = nearest(f, p);
  if (id === undefined) return here;
  const key = plain(id), n = /^n?(\d{1,2})$/.exec(key), by = n ? nodeId(landOf(here), Number(n[1])) : id.toLowerCase();
  return isNode(f.plan, by) ? by : f.plan.nodes.find((o) => plain(o.name) === key)?.id ?? f.plan.nodes.find((o) => plain(o.name).includes(key))?.id ?? null;
}
/** The land I stand in, or the one named. */
const whichLand = (f: FrontWar, p: PlayerEntity, id: string | undefined): LandDef => f.plan.lands.find((l) => id !== undefined && (l.id === id.toLowerCase() || plain(l.name) === plain(id))) ?? landDef(f.plan, landOf(nearest(f, p)));
const minutes = (ms: number): string => (ms < 90_000 ? `${Math.round(ms / 1000)} s` : `${Math.round(ms / 60_000)} min`);
function describe(f: FrontWar, id: NodeId): string {
  const n = f.war.nodes[id], c = n.contest, l = n.loading;
  return `${nodeOf(f.plan, id).name} (${id}): ${n.phase}${n.phase === 'enemy' ? `, camps ${n.camps.map((q) => `${Math.ceil(q.men)}/${q.full}`).join(' ')}, ${n.quarters.length ? `quarters ${n.quarters.map((q) => `${Math.ceil(q.men)}/${q.full}${q.officer ? '*' : ''}`).join(' ')}, ` : ''}captain ${n.captain}${n.before ? `, our camp ${Math.round(n.before.built * 100)} % with ${Math.floor(n.before.given)} of ${n.before.need} goods and ${n.before.engines} rams` : ''}${n.siege ? `, streets ${n.siege.won} of 3 (${n.siege.stages.map((q) => `${Math.ceil(q.men)}/${q.full}`).join(' ')})${n.siege.done.length ? `, ${n.siege.done.join(' and ')} seen to` : ''}` : ''}, ${READY_WORDS[n.ready].toLowerCase()}, troops ${Math.round(f.war.budget[id] ?? 0)}` : `, growth ${n.growth}, ${Math.ceil(n.garrison)} soldiers`}${c ? c.planted ? `, wave ${c.wave} of ${c.of}, ${Math.ceil(c.left)} of them left, banner ${Math.round(c.hold * 100)}%` : ', no banner yet' : ''}${l ? `, wagons ${l.convoy === null ? `loading ${Math.round(l.done * 100)}% at ${nodeOf(f.plan, l.from).name}` : l.unpackAt === null ? 'on the road' : 'unpacking'}` : ''}${n.until !== null && !c ? `, ${minutes(n.until - f.war.now)} to go` : ''}`;
}

/** Whoever stands before it. */
function fallCamps(f: FrontWar, id: NodeId): void { f.war.nodes[id].camps.forEach((c, camp) => { if (c.men > 0) act(f, { t: 'camp', node: id, camp, worth: Math.ceil(c.men) }); }); }

export function runFrontCommand(world: World, p: PlayerEntity, cmd: Extract<FrontDevCommand, { k: 'node' | 'war' }>): Answer {
  const zone = zoneOf(world, p), f = warIn(zone);
  if (!f) return no('There is no such war here. It is in the other world: The Crossing.');
  if (cmd.k === 'node') {
    if (cmd.do === 'list') {
      const l = whichLand(f, p, cmd.id), alert = f.war.lands[l.id]!.alert, on = f.war.convoys.map((c) => `${c.kind} from ${nodeOf(f.plan, c.from).name} to ${nodeOf(f.plan, c.to).name}, ${minutes(etaOf(f.plan, c) * 1000)}`), more = f.plan.lands.filter((o) => o !== l);
      return yes(`${l.name} (${l.id}), alert ${Math.round(alert)}: ${TIER_WORDS[tierOf(alert)]}. ${l.nodes.map((n) => describe(f, n.id)).join('. ')}${on.length ? `. On the road: ${on.join('; ')}` : ''}${more.length ? `. Other lands: ${more.map((o) => o.id).join(', ')}` : ''}`);
    }
    const id = which(f, p, cmd.id);
    if (!id) return no('There is no such node: its number in this land, <land>.<number>, or its name.');
    const d = nodeOf(f.plan, id), n = f.war.nodes[id];
    switch (cmd.do) {
      case 'goto': {
        // Down the road by which one comes, with a view of it. At one of ours: in the yard.
        const home = homeOf(f.plan).id, way = f.plan.ways.filter((w) => w.a === id || w.b === id).map((w) => ({ w, far: roadsTo(f.plan, w.a === id ? w.b : w.a, (o) => o === home) })).sort((a, b) => a.far - b.far)[0]!.w, pts = way.a === id ? way.points : [...way.points].reverse(), out = n.phase === 'enemy' ? Math.max(95, d.r + 8) : 16, at = pts.find(([x, z]) => Math.hypot(x - d.x, z - d.z) > out) ?? pts.at(-1)!;
        setOut(zone, { player: p, to: zone.def.id, at: { x: at[0], z: at[1], yaw: Math.atan2(d.x - at[0], d.z - at[1]) } });
        return yes(describe(f, id));
      }
      case 'phase': if (!cmd.to) return no('Which? enemy, contested, staging, front or pacified.'); act(f, { t: 'phase', node: id, to: cmd.to }); break;
      case 'wake': act(f, { t: 'wake', node: id, to: Math.max(0, Math.min(3, Math.round(cmd.n ?? 1))) as 0 | 1 | 2 | 3 }); return yes(`${d.name}: ${READY_WORDS[f.war.nodes[id].ready]}.`);
      case 'pitch': if (!isSeat(d)) return no('The Vhar only build a war camp at the main fortress of a region.'); act(f, { t: 'pitch', node: id }); return yes(`${d.name}: ${f.war.nodes[id].camps.length - d.camps.length} part${f.war.nodes[id].camps.length - d.camps.length === 1 ? "" : "s"} of a war camp stand.`);
      case 'street': {
        if (!streetsOf(d)) return no('Only a Vhar fortress or war camp has streets.'); if (n.phase !== 'enemy') return no('The Vhar don\'t hold it.');
        // As if we had come that far: the camps lie in ashes, the ward is down.
        const to = Math.max(0, Math.min(3, Math.round(cmd.n ?? 1))); if (!n.siege) return no('The front is not there yet: use /war before it first.');
        fallCamps(f, id); lendHand(f, id, [p]); act(f, { t: 'ward', node: id });
        const why = whyInside(f.plan, f.war, id); if (why && why !== 'streets') return no(`${INSIDE[why]} (/war before it, /node siege 3)`);
        for (let k = 0; k < 9 && (f.war.nodes[id].siege?.won ?? 3) < to; k++) { const q = f.war.nodes[id].siege!, stage = q.won as 0 | 1 | 2, held = heldBy(streetsOf(d)!, q, stage); delete q.push; if (held) act(f, { t: 'thing', node: id, key: held.key }); act(f, { t: 'street', node: id, stage, officer: true }); act(f, { t: 'street', node: id, stage, worth: 999 }); }
        return yes(describe(f, id));
      }
      case 'siege': {
        if (n.phase !== 'enemy') return no('The Vhar don\'t hold it.'); if (campNeeds(f.plan, id) === 0) return no('This place doesn\'t need a siege camp.');
        const from = oursBeside(f.plan, f.war, id)[0]?.to; if (!from) return no('None of our settlements is next to it: use /war before it first.');
        // The roads to it, as if somebody had been there: theirs on them keep every wagon back.
        for (const q of picketsOn(f.plan, linkBetween(f.plan, from, id)!.way)) if (f.war.pickets[q.id]!.by === 'them') Object.assign(f.war.pickets[q.id]!, freshPicket(f.war.now), { by: 'none', men: 0 });
        const st = roadStretch(f.plan, from, id); if (st && f.war.line && !wayOpen(f.plan, f.war.line, from, id)) { let line = f.war.line; for (const man of [...SQUADS.gate, ...SQUADS.back]) line = fallen(f.plan, line, st.id, man, f.war.now).line; f.war = { ...f.war, line }; }
        if (!f.war.nodes[id].before) { if (!campFrom(f.plan, f.war, id)) return no(whyNotCamp(f.plan, f.war, id) ?? 'Not possible.'); act(f, { t: 'dig', node: id }); }
        const to = Math.round(cmd.n ?? 3), b = f.war.nodes[id].before; if (b && to >= 1) b.given = b.need; if (b && to >= 2) { if (to >= 3) b.engines = enginesFor(f.plan, id); act(f, { t: 'raise', node: id, ms: WAR.siege.ms }); }
        return yes(describe(f, id));
      }
      case 'quarter': {
        if (!n.quarters.length) return no('This place has streets and no quarters: /node street.'); lendHand(f, id, [p]); fallCamps(f, id);
        for (let k = 0; k < Math.min(n.quarters.length, Math.round(cmd.n ?? 1)); k++) { const q = f.war.nodes[id].quarters[k]!; if (q.officer) act(f, { t: 'quarter', node: id, quarter: k, officer: true }); if (f.war.nodes[id].quarters[k]!.men > 0) act(f, { t: 'quarter', node: id, quarter: k, worth: 999 }); }
        return yes(describe(f, id));
      }
      case 'camps': fallCamps(f, id); break;
      case 'captain': lendHand(f, id, [p]); fallCamps(f, id); act(f, { t: 'captain', node: id }); break;
    }
    return yes(describe(f, id));
  }
  switch (cmd.do) {
    case 'alert': { const l = whichLand(f, p, cmd.id); act(f, { t: 'alert', n: Math.min(100, cmd.n ?? 50), land: l.id }); const n = f.war.lands[l.id]!.alert; return yes(`${l.name}, alert ${Math.round(n)}: ${TIER_WORDS[tierOf(n)]}.`); }
    case 'fast': f.fast = Math.max(1, Math.min(60, cmd.n ?? 10)); return yes(f.fast === 1 ? 'The war runs at normal speed again.' : `The war and the wagons run ${f.fast} times as fast. Use /war fast 1 to go back to normal.`);
    case 'before': {
      const id = which(f, p, cmd.id); if (!id) return no('There is no such node.');
      // As it would be when people get there: walls and a workshop, something in store, and every land behind it won.
      const deep = depthOf(f.plan, id), behind = f.plan.nodes.filter((n) => n.ring > 0 && depthOf(f.plan, n.id) < deep);
      for (const n of behind) if (!isOurs(f.war.nodes[n.id])) act(f, { t: 'phase', node: n.id, to: 'front' });
      for (const n of behind) Object.assign(f.war.nodes[n.id], { growth: Math.max(2, f.war.nodes[n.id].growth), garrison: 10, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 }, goods: { ...f.war.nodes[n.id].goods, timber: 25, [n.good]: 30 } });
      for (const l of f.plan.lands) if (l.nodes.some((n) => isSeat(n) && depthOf(f.plan, n.id) < deep)) f.war.lands[l.id]!.wonAt ??= f.war.now;
      return yes(`Everything before ${nodeOf(f.plan, id).name} is ours, ${behind.length} places. /node goto ${id}`);
    }
    case 'reset': f.war = { ...newWar(f.plan, f.war.now, zone.tick), ids: f.war.ids }; f.fast = 1; return yes('The war has been reset.');
    case 'wreck': { const near = [...f.war.convoys].filter((o) => o.ours && f.carts.has(o.id)).sort((a, b) => { const q = whereIs(f.plan, a), r = whereIs(f.plan, b); return Math.hypot(q.x - p.move.x, q.z - p.move.z) - Math.hypot(r.x - p.move.x, r.z - p.move.z); })[0]; if (!near) return no('There is no wagon nearby.'); near.ambush = { at: near.at, men: Math.max(3, near.ambush?.men ?? 0), from: near.ambush?.from ?? near.via[0]!, out: true }; near.hurt = 0.9999; near.guard = 0; return yes('The wagon has been destroyed.'); }
    case 'raid': { const c = f.war.convoys.find((o) => o.ours && !o.ambush); if (!c) return no('There is no wagon on the road.'); act(f, { t: 'raid', convoy: c.id }); return yes(`The Vhar will ambush the ${c.kind === 'pioneers' ? 'settlers' : 'wagon'} to ${nodeOf(f.plan, c.to).name} in 25 m.`); }
    case 'attack': { const id = which(f, p, cmd.id); if (!id) return no('There is no such node.'); const had = f.war.convoys.length; act(f, { t: 'attack', to: id, men: Math.max(1, Math.min(40, Math.round(cmd.n ?? 6))) }); return f.war.convoys.length > had ? yes(`A Vhar attack on ${nodeOf(f.plan, id).name} has started.`) : no(`No Vhar garrison next to ${nodeOf(f.plan, id).name} can attack, or it is not ours.`); }
    case 'away': return tellReturned(zone, p, Math.max(1, cmd.n ?? 24) * 3_600_000) ? yes('Showing the summary for returning players.') : no('Nothing worth reporting has happened since then.');
    case 'goods': { const id = which(f, p, undefined)!; act(f, { t: 'give', node: id, good: nodeOf(f.plan, id).good, n: Math.round(cmd.n ?? 20) }); return yes(describe(f, id)); }
  }
}
