import { ABILITIES, PLAYER_RADIUS, PLAYER_SPEED, insideShape, type GameEvent } from '@frontier/shared';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import type { Arena, SimPlayer } from './arena.ts';
import type { Role, Skill } from './rotations.ts';

/**
 * Somebody who knows exactly how fast everything is: runs whenever the enemy comes close, stops
 * only for as long as a spell takes, and uses every escape the moment it is ready. Whoever can be
 * beaten without a scratch by this player can be beaten that way by everyone who has seen the video.
 */

/** Room to keep between the enemy's longest reach and themselves. */
const MARGIN_M = 0.8;
/** They run circles inside the enemy's leash; the centre is where it lives. */
const LAP_M = 15;
const LOOKAHEAD_S = 0.5;

const gap = (s: SimPlayer, e: EnemyEntity): number => Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z) - e.radius;
/** Attack range is measured to the edge of the player, `gap` from the edge of the enemy. */
const reach = (e: EnemyEntity): number => e.def.auto.range + PLAYER_RADIUS - e.radius;

type Tele = Extract<GameEvent, { e: 'tele' }>;
function warnings(a: Arena, skill: Skill): Tele[] {
  const gone = new Set(a.events('teleStop').map((t) => t.id));
  return a.events('tele').filter((t) => t.end > a.now - 50 && a.now >= t.start + skill.reactionMs && !gone.has(t.id));
}
const hits = (w: readonly Tele[], x: number, z: number): boolean => w.some((t) => insideShape(t.shape, t.x, t.z, t.yaw, x, z, 0.7));

/** The heading that ends farthest from every enemy, inside the lap and outside of every warning. */
function flee(a: Arena, s: SimPlayer, e: EnemyEntity, skill: Skill): void {
  const { x, z } = s.p.move, warned = warnings(a, skill), chasers = [...a.zone.enemies.values()].filter((o) => o.state === 'combat');
  let best = -Infinity, bx = 0, bz = 0;
  for (let i = 0; i < 32; i++) {
    const dir = (i / 32) * Math.PI * 2, dx = Math.sin(dir), dz = Math.cos(dir);
    let score = 0;
    for (const t of [LOOKAHEAD_S, LOOKAHEAD_S * 4]) {
      const px = x + dx * PLAYER_SPEED * t, pz = z + dz * PLAYER_SPEED * t, out = Math.hypot(px - e.home.x, pz - e.home.z);
      score += Math.min(...chasers.map((o) => Math.hypot(o.move.x - px, o.move.z - pz) - (o === e ? 0 : 4))) - Math.max(0, out - LAP_M) * 1.6 - (hits(warned, px, pz) ? 30 : 0);
    }
    // Keep going the way they were going: a zigzag gives the pursuer every corner for free.
    score += (dx * s.input.mx + dz * s.input.mz) * 1.5;
    if (score > best) { best = score; bx = dx; bz = dz; }
  }
  s.input.mx = bx;
  s.input.mz = bz;
}

const has = (a: Arena, s: SimPlayer, abil: string): boolean => !s.p.queued && (s.p.self.cds[abil] ?? 0) <= a.now && s.p.self.res >= ABILITIES[abil]!.cost && s.p.level >= ABILITIES[abil]!.levelReq;
const free = (a: Arena, s: SimPlayer): boolean => !s.p.queued && !s.p.casting && s.p.self.gcdEnd <= a.now + 100;
const slowed = (a: Arena, e: EnemyEntity, ms: number): boolean => e.activeAuras.some((x) => x.def.speedMult && x.def.speedMult < 1 && x.end > a.now + ms);

/** Would there still be room when a spell of this length is done? */
function timeFor(a: Arena, s: SimPlayer, e: EnemyEntity, castMs: number, skill: Skill): boolean {
  if (hits(warnings(a, skill), s.p.move.x, s.p.move.z)) return false;
  return [...a.zone.enemies.values()].every((o) => {
    if (o.state !== 'combat') return true;
    // As fast as it has ever been seen to run; a caster rooted to the spot is a gift.
    const speed = Math.max(o.def.speed, o.def.chaseSpeed ?? 0) * (slowed(a, o, castMs) ? o.mods.speed : 1), rooted = o.casting ? Math.max(0, o.casting.end - a.now) : 0;
    return gap(s, o) - (speed * Math.max(0, castMs - rooted)) / 1000 > reach(o) + MARGIN_M;
  });
}

export function playKiter(a: Arena, s: SimPlayer, role: Role, skill: Skill): void {
  const e = role.target();
  if (s.p.state === 'dead' || !e) { s.halt(); return; }
  s.face(e.id);
  if (!s.p.self.auto || s.p.target !== e.id) s.attack(e.id);
  const mage = s.p.classId === 'mage', health = s.p.hp / s.p.stats.maxHp;
  // Opening shot from as far as it goes.
  if (e.state === 'idle') { s.halt(); if (free(a, s)) s.cast(mage ? 'firebolt' : 'aimed_shot', e.id); return; }
  if (s.p.casting) { if (hits(warnings(a, skill), s.p.move.x, s.p.move.z)) flee(a, s, e, skill); else s.halt(); return; }

  const near = Math.min(...[...a.zone.enemies.values()].filter((o) => o.state === 'combat').map((o) => gap(s, o)));
  if (mage && near < 6.4 && has(a, s, 'frost_nova') && free(a, s)) s.cast('frost_nova');
  if (!mage && near < 9 && has(a, s, 'volley') && free(a, s)) s.cast('volley', e.id);
  if (!mage && near < 4.6 && has(a, s, 'disengage')) { s.cast('disengage', null); return; }
  // Blink goes where the feet go, and they are already running the right way.
  if (mage && near < 3.6 && has(a, s, 'blink') && !has(a, s, 'frost_nova')) { flee(a, s, e, skill); s.cast('blink', null); return; }

  const slow = mage && health < 0.5 && has(a, s, 'arcane_mend') ? 'arcane_mend' : mage && has(a, s, 'meteor') && timeFor(a, s, e, ABILITIES.meteor!.castMs + 150, skill) ? 'meteor' : mage ? 'firebolt' : 'aimed_shot';
  // Instants first: they cost no step.
  const instant = mage ? 'arcane_blast' : has(a, s, 'poison_arrow') ? 'poison_arrow' : 'quick_shot';
  const inRange = gap(s, e) < 23;
  if (free(a, s) && has(a, s, slow) && inRange && timeFor(a, s, e, ABILITIES[slow]!.castMs + 150, skill)) { s.halt(); s.cast(slow, slow === 'arcane_mend' ? s.p.id : e.id); return; }
  if (free(a, s) && has(a, s, instant) && inRange) s.cast(instant, e.id);
  // Far enough away to stand and let the weapon do its work.
  if (inRange && timeFor(a, s, e, 700, skill) && gap(s, e) > 12) { s.halt(); return; }
  if (!inRange) { s.walkTo(e.move.x, e.move.z); return; }
  flee(a, s, e, skill);
}
