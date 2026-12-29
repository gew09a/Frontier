import { TALES, goalCountOf } from '@frontier/shared';
import { FRONT_PLAN, MASTER_MS, NOTHING_DONE, add, isOldOne, pointsOf, type Did, type DidLog, type KitId, type WarAct } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { refreshBuild } from '../../talents.ts';
import { hadCache } from '../incidents/caches.ts';

/**
 * Whoever was here while there were still ranks. He begins with the four things everybody begins with, and what he has done counts, as far as
 * anything of it can still be read off him: his quests, what he has made and marked, what he has fought with, and the caches of this week.
 */
const OF_ACT: Readonly<Partial<Record<WarAct, Did>>> = { camp: 'camp', captain: 'captain', held: 'banner', load: 'load', walk: 'wagon', raid: 'raid', hall: 'hall', build: 'build', give: 'gave', spare: 'spare', horn: 'horn', mark: 'marked' };
export function doneBefore(zone: Zone, p: PlayerEntity): DidLog {
  let d = NOTHING_DONE;
  for (const id of p.tales.done) for (const g of TALES[id]?.goals ?? []) {
    if (g.t === 'kill' && g.enemies.length === 1 && isOldOne(g.enemies[0]!)) { d = add(add(d, 'beast'), 'old', g.enemies[0]); continue; }
    if (g.t !== 'war') continue;
    const wild = g.act === 'trouble' ? FRONT_PLAN.wilds.find((w) => w.id === g.wild)?.kind : undefined, what = wild === 'rift' ? 'gate' : wild === 'den' || wild === 'ruin' ? wild : OF_ACT[g.act];
    if (what) d = add(d, what, g.act === 'hall' ? g.hall : g.act === 'captain' || g.act === 'held' ? g.node : undefined, goalCountOf(g));
  }
  for (const w of FRONT_PLAN.wilds) if (w.kind === 'cache' && hadCache(zone, p, w.id)) d = add(d, 'cache', w.id);
  if (p.crafts.made.length > 0) d = add(d, 'made', undefined, p.crafts.made.length);
  if (!d.marked && [...p.inv.bag, ...Object.values(p.inv.gear)].some((i) => i?.mark)) d = add(d, 'marked');
  for (const [kit, ms] of Object.entries(p.front?.mastery ?? {})) if (ms >= MASTER_MS && KINDS.has(kit)) d = add(d, 'mastered', kit);
  return d;
}
const KINDS: ReadonlySet<string> = new Set<KitId>(['shield', 'greataxe', 'ember', 'orb', 'longbow', 'crossbow']);

/** Said once, when he comes in for the first time since. */
export function toldOfLearning(zone: Zone, p: PlayerEntity): void {
  if (!p.front || p.front.learned !== null) return;
  const did = doneBefore(zone, p), points = pointsOf(did);
  p.front = { ...p.front, did, learned: [] };
  refreshBuild(p);
  p.saveNow = true;
  p.outbox.push({ t: 'notice', kind: 'heard', text: `Nobody over here asks for your rank any more, only for what you can do. You begin with four things. The book (P) says who teaches the rest, and where it lies about.${points > 0 ? ` What you have done counts: ${points} ${points === 1 ? 'point' : 'points'} for talents (N).` : ''}` });
}
