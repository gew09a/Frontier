import type { FrontDevCommand } from '@frontier/shared';
import { POST, isKey, outpostNet, siteNo, groundAt, frontOf, cutOffAt, homeOf, placeOnWay, siteName, wayOfBand, metresAlong, type OutpostDef } from '@frontier/shared/frontline';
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
  if (cmd.do === 'patrol') { const b = f.war.front.bands.filter((q) => q.job === 'round').map((q) => ({ q, at: placeOnWay(wayOfBand(f.plan, q), metresAlong(f.plan, q) + 60) })).sort((q, r) => far(q.at) - far(r.at))[0]; if (!b) return no('No patrol is on its way just now.'); setOut(zone, { player: p, to: zone.def.id, at: { x: b.at.x + Math.cos(b.at.yaw) * 22, z: b.at.z - Math.sin(b.at.yaw) * 22, yaw: b.at.yaw - Math.PI * 0.75 } }); return { ok: true, text: `A patrol of ${Math.ceil(b.q.men)}.` }; }
  // Everything round the nearest place of theirs is ours, and the way there from the portal: it is shut in.
  if (cmd.do === 'ring') { const n = [...f.plan.nodes].filter((q) => q.ring > 0 && f.war.nodes[q.id].phase === 'enemy').sort((q, r) => far(q) - far(r))[0]; if (!n) return no('There is no place of theirs left.'); let k = 0; const home = homeOf(f.plan), way = (d: OutpostDef): number => { const dx = n.x - home.x, dz = n.z - home.z, t = Math.max(0, Math.min(1, ((d.x - home.x) * dx + (d.z - home.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(home.x + dx * t - d.x, home.z + dz * t - d.z); }; for (const d of postsOf(f)) { const m = Math.hypot(d.x - n.x, d.z - n.z); if (m > 300 && (m < 570 || way(d) < 220)) { act(f, { t: 'front', d: { t: 'give', id: d.id, by: 'ours', men: 5, built: 2 } }); k++; } } return { ok: true, text: `${n.name}: ${k} outposts round it are ours.` }; }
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
