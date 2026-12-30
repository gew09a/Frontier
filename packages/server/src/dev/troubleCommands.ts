import { TROUBLES, openings, partsLeft, sayTrouble, stageNow, troubleSpot, type Trouble, type TroubleKind } from '@frontier/shared/frontline';
import type { FrontDevCommand } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { doTrouble } from '../world/frontline/incidents/run.ts';
import { troubleIn, type TroubleHere } from '../world/frontline/incidents/state.ts';
import { askCouncil, type CouncilRow } from '../world/frontline/master/desk.ts';
import { cabinetIn } from '../world/frontline/master/state.ts';

/** `/trouble …`: something behind the lines at once, without the hour it takes. The caller has checked that dev commands are enabled. */
type Answer = { ok: boolean; text: string };
const no = (text: string): Answer => ({ ok: false, text }), yes = (text: string): Answer => ({ ok: true, text });
const describe = (h: TroubleHere, t: Trouble): string => `${t.id}: ${stageNow(t).name} (${t.kind}, stage ${t.stage}) near ${h.f.plan.nodes.find((n) => n.id === t.node)!.name}, ${partsLeft(t)} of ${t.parts.length} left${t.keeper === 'none' ? '' : `, keeper ${t.keeper}`}, alone for ${Math.round(t.alone / 60_000)} min`;

export function runTroubleCommand(world: World, p: PlayerEntity, cmd: Extract<FrontDevCommand, { k: 'trouble' }>): Answer {
  const zone = zoneOf(world, p), h = troubleIn(zone);
  if (!h) return no('There is no such trouble here. It is in the other world: The Crossing.');
  const far = (t: Pick<Trouble, 'place'>): number => { const s = troubleSpot(h.f.plan, t); return Math.hypot(s.x - p.move.x, s.z - p.move.z); };
  if (cmd.do === 'list') return yes(h.q.list.length ? h.q.list.map((t) => describe(h, t)).join('. ') : `No trouble right now. The next in ${Math.round(Math.max(0, h.q.nextAt - h.q.played) / 60_000)} min of play.`);
  if (cmd.do === 'soon') { h.q = { ...h.q, nextAt: h.q.played }; return yes(openings(h.f.plan, h.f.war, h.q).length ? 'The next one starts in a moment.' : 'Nothing can start: it needs a settlement of ours next to it.'); }
  if (cmd.do === 'open') {
    const kind = cmd.id as TroubleKind;
    if (!Object.hasOwn(TROUBLES, kind)) return no(`Which kind? ${Object.keys(TROUBLES).join(', ')}`);
    // The nearest ground for it, whoever has the land round it.
    const place = h.f.plan.wilds.filter((w) => w.kind === TROUBLES[kind].where && !h.q.list.some((t) => t.place === w.id)).sort((a, b) => far({ place: a.id }) - far({ place: b.id }))[0];
    if (!place) return no('There is no free place for that.');
    doTrouble(h, { t: 'open', kind, place: place.id, stage: cmd.n ?? 0, by: 'master' });
    return yes(`${describe(h, h.q.list.at(-1)!)}, ${Math.round(far({ place: place.id }))} m from here. /trouble goto`);
  }
  const t = h.q.list.find((o) => String(o.id) === cmd.id) ?? [...h.q.list].sort((a, b) => far(a) - far(b))[0];
  if (!t) return no('No trouble right now. Use /trouble open rift');
  switch (cmd.do) {
    case 'goto': { const s = troubleSpot(h.f.plan, t), n = h.f.plan.nodes.find((o) => o.id === t.node)!, a = Math.atan2(n.x - s.x, n.z - s.z), d = s.r + stageNow(t).far + 16, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d; setOut(zone, { player: p, to: zone.def.id, at: { x, z, yaw: Math.atan2(s.x - x, s.z - z) } }); return yes(describe(h, t)); }
    case 'grow': doTrouble(h, { t: 'grow', id: t.id }); return yes(describe(h, h.q.list.find((o) => o.id === t.id) ?? t));
    case 'end': doTrouble(h, { t: 'end', id: t.id }); return yes('Removed.');
    case 'breach': h.q = { ...h.q, list: h.q.list.map((o) => (o === t ? { ...o, doesAt: 0 } : o)) }; return yes(stageNow(t).does ? `${sayTrouble(h.f.plan, { t: 'does', id: t.id, harm: stageNow(t).does!.harm }, t)?.text ?? 'Done.'} (Not while somebody stands there.)` : 'It has no effect yet: use /trouble grow');
  }
}

/** `/master …`: the desk for whoever tries things out in a sandbox, where nothing is saved and there is no desk. The same questions and the same checks. */
export function runMasterCommand(world: World, p: PlayerEntity, cmd: Extract<FrontDevCommand, { k: 'master' }>): Answer {
  const k = cabinetIn(zoneOf(world, p));
  if (!k) return no('The GM is only in The Crossing.');
  const row = (r: CouncilRow, i: number): string => `${i + 1}: ${r.said} Why: ${r.why}${r.objections.length ? ` Against it: ${r.objections.join(' ')}` : ''}`;
  const seen = askCouncil(k, { do: 'look' }), waiting = seen.ok ? seen.view.orders.filter((o) => o.status === 'waiting').reverse() : [];
  if (cmd.do === 'list') return yes(waiting.length ? waiting.map(row).join(' | ') : `Nothing waits.${seen.ok ? seen.view.orders.slice(0, 3).map((o) => ` ${o.status}: ${o.said} ${o.outcome ?? ''}`).join(' ') : ''}`);
  if (cmd.do === 'propose') { const r = askCouncil(k, { do: 'propose', order: null }); return r.ok ? yes(`${row(r.view.orders.find((o) => o.id === r.id)!, waiting.length)} /master yes ${waiting.length + 1}`) : no(r.reason); }
  // Everybody on a server for building the game has these commands. The yes belongs to the owner, and wherever there is a desk it is said there.
  if (k.alone) return no('Use the desk for that: /admin.html, The Crossing.');
  const r = waiting[(cmd.n ?? 1) - 1];
  if (!r) return no('There is no order with that number. Use /master propose');
  const done = askCouncil(k, cmd.do === 'yes' ? { do: 'yes', id: r.id, order: r.order } : { do: 'no', id: r.id });
  return done.ok ? yes(cmd.do === 'yes' ? `Approved. ${r.said}` : 'Rejected.') : no(done.reason);
}
