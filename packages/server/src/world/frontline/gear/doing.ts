import { dayShare, nightAt, regionAt } from '@frontier/shared';
import { FRONT_PLAN, everDid, isOurs, isSeat, isWild, nodeOf, type Did, type NodeId } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { ON_MADE } from '../../crafts/make.ts';
import { wallClock } from '../../vale/night.ts';
import { ON_HALL } from '../halls/state.ts';
import { ON_TROUBLE } from '../incidents/state.ts';
import { ON_DEED, type FrontDeed } from '../war/run.ts';
import { warIn } from '../war/state.ts';
import { did } from './did.ts';

/**
 * Where the war, the halls, the bench and the country tell of what somebody has done, and what is read off him because nobody else would
 * tell: which country he stands in, whose horn has been answered, who has stayed out for a whole night. Everything ends in `did` (did.ts).
 */
const OF_DEED: Readonly<Partial<Record<FrontDeed | 'picket' | 'defended' | 'ward', Did>>> = { camp: 'camp', captain: 'captain', held: 'banner', escort: 'wagon', beaten: 'raid', load: 'load', build: 'build', give: 'gave', spare: 'spare', help: 'helped', picket: 'picket', defended: 'defended', ward: 'ward' };
/** Of what there are few of, which one it was. */
const NAMED: ReadonlySet<Did> = new Set<Did>(['captain', 'banner', 'picket']);
ON_DEED.push((zone, p, deed, node) => {
  const what = OF_DEED[deed];
  if (!what) return;
  did(zone, p, what, node && NAMED.has(what) ? node : undefined);
  if (what === 'captain' && node && isSeat(nodeOf(FRONT_PLAN, node as NodeId))) did(zone, p, 'warlord', node);
});
ON_HALL.push((zone, p, hall) => { did(zone, p, 'hall', hall); });
/** From this stage on nobody has seen to it for too long. */
const WIDE = 2;
ON_TROUBLE.push((zone, p, kind, stage) => { if (kind === 'rift') { did(zone, p, 'gate'); if (stage >= WIDE) did(zone, p, 'wide_gate'); } else did(zone, p, kind); });
ON_MADE.push((zone, p, best) => { if (zone.front) { did(zone, p, 'made'); if (best) did(zone, p, 'masterpiece'); } });

// ── What is read off him ────────────────────────────────────────────────────────
const LOOK_MS = 1000;
/** So far from every banner of ours that nobody would come running. */
const ALONE_M = 180;
/** Of the fifteen minutes or so that it is dark (day.ts), so many have to have been spent out there. */
const NIGHT_MS = 12 * 60_000;
const lookAt = new WeakMap<Zone, number>();
/** Since when he has been out there in the dark. Whoever comes in to the fire, or falls, has not been out all night. */
const out = new WeakMap<PlayerEntity, number>();
const blown = new WeakSet<object>();
/** How long each has fought with them and it has not been counted yet, and when he last had one of them before him: between two of them a fight goes on. */
const fights = new WeakMap<PlayerEntity, { ms: number; at: number }>();
const GOES_ON_MS = 6000, MINUTE = 60_000;
/** Whoever keeps others standing fights whom they fight. */
function facesThem(zone: Zone, p: PlayerEntity): boolean {
  const friend = p.target === null ? undefined : zone.players.get(p.target), e = zone.enemies.get((friend ? friend.target : p.target) ?? -1);
  return e !== undefined && e.state === 'combat' && e.def.id.startsWith('front:') && !isWild(e.def.id) && !e.def.id.startsWith('front:great_') && !e.def.id.startsWith('front:cave_');
}
function fighting(zone: Zone, p: PlayerEntity): void {
  let t = fights.get(p);
  if (!p.self.combat) return;
  if (!t) fights.set(p, t = { ms: 0, at: -Infinity });
  if (facesThem(zone, p)) t.at = zone.now;
  if (zone.now - t.at > GOES_ON_MS) return;
  t.ms += LOOK_MS;
  if (t.ms >= MINUTE) { t.ms -= MINUTE; did(zone, p, 'fought'); }
}
export function runDoing(zone: Zone): void {
  if (zone.now < (lookAt.get(zone) ?? 0)) return;
  lookAt.set(zone, zone.now + LOOK_MS);
  const f = warIn(zone), dark = nightAt(dayShare(wallClock.now())) > 0.5;
  for (const p of zone.players.values()) {
    const squad = f?.squads.get(p.id);
    if (squad && !blown.has(squad)) { blown.add(squad); did(zone, p, 'horn'); }
    if (p.state === 'dead') { out.delete(p); continue; }
    fighting(zone, p);
    const country = regionAt(p.move.x, p.move.z);
    if (country !== null && !everDid(p.front?.did, 'country', country)) did(zone, p, 'country', country);
    if (!f) continue;
    const safe = Math.hypot(FRONT_PLAN.portal.x - p.move.x, FRONT_PLAN.portal.z - p.move.z) < ALONE_M || FRONT_PLAN.nodes.some((n) => isOurs(f.war.nodes[n.id]) && Math.hypot(n.x - p.move.x, n.z - p.move.z) < ALONE_M);
    if (safe) out.delete(p); else if (dark && !out.has(p)) out.set(p, zone.now); else if (!dark && out.has(p)) { if (zone.now - out.get(p)! >= NIGHT_MS) did(zone, p, 'night_out'); out.delete(p); }
  }
}
