import type { FrontDevCommand } from '@frontier/shared';
import { POST, PUSH, nodeOf, outpostOf, ringRound, isKey, outpostNet, siteNo, groundAt, frontOf, cutOffAt, homeOf, placeOnWay, siteName, wayOfBand, metresAlong, type OutpostDef, type OutpostId } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { setOut } from '../sim/zone.ts';
import { postsOf } from '../world/frontline/outposts/state.ts';
import { act } from '../world/frontline/war/run.ts';
import { warIn } from '../world/frontline/war/state.ts';

/** `/post …`: about the nearest outpost of the front that moves, without the fight for it. The caller has checked that dev commands are enabled. */
const STAGE = ['nothing built', 'a campfire', 'a camp with a barricade', 'earthworks', 'a fort'] as const, FROM_M = 40;
type Answer = { ok: boolean; text: string };
export function runPostCommand(world: World, p: PlayerEntity, cmd: Extract<FrontDevCommand, { k: 'post' }>): Answer {
  const zone = zoneOf(world, p), f = warIn(zone), no = (text: string): Answer => ({ ok: false, text });
  if (!f) return no('That is in the other world: The Crossing.'); if (!f.war.front) return no('The front does not move on this server. Start it with FRONT=1.');
  const { x, z } = p.move, far = (q: { x: number; z: number }): number => Math.hypot(q.x - x, q.z - z), war = (d: OutpostDef) => f.war.front!.posts[d.id]!, all = [...postsOf(f)].sort((a, b) => far(a) - far(b));
  const what = (d: OutpostDef): string => {
    const w = war(d), q = frontOf(f.plan, f.war)!, whose = w.held ? `held by ${w.held.by === 'ours' ? 'us' : 'the Vhar'}` : w.by === 'ours' ? 'ours' : w.by === 'theirs' ? 'the Vhar\'s' : 'nobody\'s', name = siteName(f.plan, d.id);
    return `${name[0]!.toUpperCase()}${name.slice(1)} (${d.id}, ${Math.round(far(d))} m): ${whose}, ${Math.ceil(w.men)} men, ${STAGE[Math.min(4, Math.floor(w.built + 0.001)) as 0]}${w.fight ? `, attacked by ${Math.ceil(w.fight.left)}` : ''}${w.lent ? `, ${w.lent} out searching` : ''}${cutOffAt(q, d.x, d.z) ? ', behind their line' : ''}. You stand on ${{ ours: 'our ground', theirs: 'their ground', held: 'ground that is only held', nobody: 'nobody\'s ground' }[groundAt(q, x, z)]}.`;
  };
  // From the side of the portal, with a view of it.
  const before = (d: { x: number; z: number }, m = FROM_M): void => { const home = homeOf(f.plan), a = Math.atan2(home.x - d.x, home.z - d.z); setOut(zone, { player: p, to: zone.def.id, at: { x: d.x + Math.sin(a) * m, z: d.z + Math.cos(a) * m, yaw: a + Math.PI } }); };
  if (cmd.do === 'goto') { const d = all.filter((q) => war(q).by === 'theirs' && war(q).men >= 1)[cmd.n ?? 0]; if (!d) return no('There is no outpost of theirs with anybody in it.'); const text = what(d); before(d); return { ok: true, text }; }
  // The nearest of their camps, or the third after it.
  if (cmd.do === 'camp') { const net = outpostNet(f.plan), d = all.filter((q) => war(q).by === 'theirs' && war(q).camp !== undefined && war(q).men >= 1 && isKey(net, siteNo(net, q.id)))[cmd.n ?? 0]; if (!d) return no('There is no camp of theirs near the front.'); const text = what(d); before(d, 36); return { ok: true, text }; }
  // `patrol 1`: those who are on their way to push back.
  if (cmd.do === 'patrol') { const b = f.war.front.bands.filter((q) => (cmd.n ? q.why === 'back' : q.job === 'round')).map((q) => ({ q, at: placeOnWay(wayOfBand(f.plan, q), metresAlong(f.plan, q) + 60) })).sort((q, r) => far(q.at) - far(r.at))[0]; if (!b) return no(cmd.n ? 'Nobody of theirs is on his way to push back just now.' : 'No patrol is on its way just now.'); setOut(zone, { player: p, to: zone.def.id, at: { x: b.at.x + Math.cos(b.at.yaw) * 22, z: b.at.z - Math.sin(b.at.yaw) * 22, yaw: b.at.yaw - Math.PI * 0.75 } }); return { ok: true, text: `${cmd.n ? 'They push back with' : 'A patrol of'} ${Math.ceil(b.q.men)}.` }; }
  // Everything round the nearest place of theirs is ours, and the way there from the portal: it is shut in.
  if (cmd.do === 'ring') { const n = [...f.plan.nodes].filter((q) => q.ring > 0 && f.war.nodes[q.id].phase === 'enemy').sort((q, r) => far(q) - far(r))[0]; if (!n) return no('There is no place of theirs left.'); const net = outpostNet(f.plan), round = ringRound(net, siteNo(net, homeOf(f.plan).id), siteNo(net, n.id), 300, 570); for (const i of round) act(f, { t: 'front', d: { t: 'give', id: net.sites[i]!.post!.id, by: 'ours', men: 5, built: 2 } }); return { ok: true, text: `${n.name}: ${round.length} outposts round it are ours.` }; }
  // What they think of where we push: how seriously they take it, what they have got ready, and when they come. With a number: as if so many of us had just taken what lies round here.
  if (cmd.do === 'push') {
    const front = f.war.front, net = outpostNet(f.plan), name = (id: Parameters<typeof siteName>[1]): string => siteName(f.plan, id), mins = (ms: number): string => `${Math.max(0, ms / 60_000).toFixed(1)} min`;
    if (cmd.n) { const d = all.find((q) => war(q).by === 'ours'); if (!d || far(d) > PUSH.hears) return no('Nothing here is ours. Take a few of their outposts side by side first, or use /post ours.'); act(f, { t: 'front', d: { t: 'press', id: d.id, people: cmd.n } }); }
    const now = f.war.now, list = [...(f.war.front.pushes ?? [])].sort((a, b) => far(a) - far(b)); if (!list.length) return { ok: true, text: `They see no push of ours anywhere.${cmd.n ? ' Too little here is ours: take a few more side by side.' : ''}` };
    const sent = front.bands.filter((b) => b.side === 'theirs' && b.job === 'man').reduce((m, b) => m + b.men, 0);
    return { ok: true, text: `${list.map((q) => `${Math.round(far(q))} m from here: strength ${q.force} (${q.mass} taken lately, ${q.people} of us, ${q.knot} together), for ${mins(now - q.since)}. Furthest out: ${name(q.tip)}${q.town ? `, towards ${nodeOf(f.plan, q.town).name}` : ''}. They dig in at ${q.ahead.map((id: OutpostId) => `${name(id)} (${Math.ceil(front.posts[id]!.men)} men, stage ${front.posts[id]!.built.toFixed(1)}${outpostOf(net, id) ? `, ${Math.round(far(outpostOf(net, id)!))} m` : ''})`).join('; ') || 'nothing'}. ${q.party ? `About ${q.party.men} gather at ${name(q.party.at)} to attack ${name(q.party.aim)} in ${mins(q.party.until - now)}` : q.nextAt !== undefined ? `They gather next in ${mins(q.nextAt - now)}` : 'Nobody gathers yet'}.`).join(' ')} ${Math.round(sent)} men of theirs are on the road to where they are needed.` };
  }
  if (cmd.do === 'wagon') {
    const on = f.war.front.bands.map((b) => ({ b, at: placeOnWay(wayOfBand(f.plan, b), metresAlong(f.plan, b) + 40) })).sort((a, b) => Number(b.b.job === 'haul') - Number(a.b.job === 'haul') || far(a.at) - far(b.at))[0]; if (!on) return no('Nobody is on the road just now.');
    setOut(zone, { player: p, to: zone.def.id, at: { x: on.at.x + Math.cos(on.at.yaw) * 14, z: on.at.z - Math.sin(on.at.yaw) * 14, yaw: on.at.yaw - Math.PI * 0.75 } }); return { ok: true, text: `${on.b.side === 'ours' ? 'Ours' : 'The Vhar'}: ${on.b.job === 'haul' ? 'a wagon with ' : ''}${Math.ceil(on.b.men)} men on their way to ${siteName(f.plan, on.b.via.at(-1)!)}.` };
  }
  const d = all[0]!, w = war(d), give = (by: 'ours' | 'theirs' | null, stage: 0 | 1 | 2 | 3 | 4): void => { act(f, { t: 'front', d: { t: 'give', id: d.id, by, men: by ? POST.men[by][stage] : 0, built: stage } }); };
  switch (cmd.do) {
    case 'them': give('theirs', 2); break; case 'ours': give('ours', 2); break; case 'none': give(null, 0); break;
    case 'grow': if (!w.by) return no('It is nobody\'s: use /post ours or /post them first.'); give(w.by, Math.min(4, Math.floor(w.built + 0.001) + 1) as 1); break;
    case 'attack': if (w.by !== 'ours' && w.held?.by !== 'ours') return no('We don\'t hold it: use /post ours first.'); act(f, { t: 'front', d: { t: 'attack', id: d.id, n: Math.max(1, cmd.n ?? 4) } }); break;
    default: break;
  }
  return { ok: true, text: what(d) };
}
