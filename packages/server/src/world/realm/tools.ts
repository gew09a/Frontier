import { TALES, TOOL } from '@frontier/shared';
import { die } from '../../sim/combat/death.ts';
import { canLoot, lootCorpse } from '../../sim/combat/loot.ts';
import { edgeDistance, livingEnemy } from '../../sim/combat/rules.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { friendsAt } from '../party/credit.ts';
import { advance, isShared, openGoals } from '../vale/tales.ts';
import { sendsHome } from './leavers.ts';

/** What a quest has given somebody to use on an enemy: salt on a body, a name read to somebody who is nearly done walking. */

const EVERY_MS = 900;
const last = new WeakMap<PlayerEntity, number>();
/** Bodies each player has used something on already. */
const used = new WeakMap<object, Set<number>>();
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

export function useTool(zone: Zone, p: PlayerEntity, tale: string, target: number): void {
  if (p.state === 'dead' || p.mods.stunned || zone.now - (last.get(p) ?? -Infinity) < EVERY_MS) return;
  const open = openGoals(p, 'useOn').find((o) => o.tale.id === tale), e = zone.enemies.get(target);
  if (!open || !e || !TALES[tale]) return;
  const { goal, i } = open;
  if (!goal.enemies.includes(e.def.id)) return refuse(p, 'That is not who it is for.');
  if (goal.when === 'dead') {
    const by = used.get(e) ?? new Set<number>();
    if (e.state !== 'dead') return refuse(p, 'Not while it is still moving.');
    if (edgeDistance(p, e) > TOOL.reachDead) return refuse(p, 'Too far away.');
    if (by.has(p.id)) return refuse(p, 'That has been seen to.');
    used.set(e, by.add(p.id));
  } else {
    if (livingEnemy(zone, target) === null) return;
    if (edgeDistance(p, e) > TOOL.reachWeak) return refuse(p, 'Too far away.');
    if (e.hp > e.stats.maxHp * TOOL.weak) return refuse(p, 'It is not nearly beaten yet.');
    if (!e.credit.has(p.id)) return refuse(p, 'That is somebody else\'s fight.');
  }
  last.set(p, zone.now);
  advance(p, tale, i);
  // Whoever lies there has been seen to for all of them, and whoever gives up does so only once.
  if (isShared(goal)) for (const o of friendsAt(p, e.move.x, e.move.z)) {
    if (used.get(e)?.has(o.id) || !openGoals(o, 'useOn').some((q) => q.tale.id === tale && q.i === i)) continue;
    advance(o, tale, i); if (goal.when === 'dead') used.get(e)!.add(o.id);
  }
  // Whoever has been marked, bottled or called by their name gives up.
  if (goal.when !== 'weak') return;
  die(zone, e, p.id);
  if (!goal.leaves) return;
  // What they had on them they leave here. Only with a full bag it stays where it is, and so do they.
  lootCorpse(zone, p, e.id, true);
  if (!canLoot(e, p.id)) sendsHome(zone, e, goal.leaves.to, goal.leaves.says[Math.floor(zone.rng() * goal.leaves.says.length)] ?? '');
}
