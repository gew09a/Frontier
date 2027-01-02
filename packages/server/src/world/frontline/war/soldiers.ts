import { TICK_MS, resolveCollisions } from '@frontier/shared';
import { isVhar } from '@frontier/shared/frontline';
import { holdUp, isHeld } from '../../../sim/ai/scuffle.ts';
import { steerToward } from '../../../sim/ai/steering.ts';
import { emitFire, launch } from '../../../sim/combat/effects.ts';
import type { Payload } from '../../../sim/combat/model.ts';
import { canSee, snapshotAttacker } from '../../../sim/combat/rules.ts';
import type { EnemyEntity, Entity, NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, removeEntity, type Zone } from '../../../sim/zone.ts';
import { COVER, fightBehind, foeBehind, isOutside } from '../outposts/ours/behind.ts';
import { marchAlong } from './horn.ts';
import { SOLDIERS_SAY } from './sayings.ts';
import type { FrontWar, Soldier } from './state.ts';

/**
 * Soldiers of the crossing. They stand their post, or walk beside a wagon, go for whoever fights near them and come back. Each is worth
 * about a third of a careful player, and never more. Whoever of the many he gets to has his hands full with him (sim/ai/scuffle.ts), until one
 * of the two is down: they hold somebody up until a player is there, and do not win a war alone.
 */
const SEES_M = 17, REACH_M = 2.3, RUN = 4.9, WALK = 1.5, STRIKE_MS = 1600, LOOK_MS = 300;
/** Share of a foe's full health in one blow, by his rank. */
const SHARE: Readonly<Record<EnemyEntity['def']['rank'], number>> = { normal: 0.055, elite: 0.022, champion: 0.006, boss: 0.002 };
/** A foe who has nobody better to hit takes this much of a soldier in a second; on the ground he stays so long. */
const HURT_PER_S = 0.045, MEND_PER_S = 0.05, DOWN_MS = 35_000;
/** One he has got to stays with him for so long. Whoever marches with somebody and falls lies there for so long, and then he is dead. */
const HOLDS_MS = 20_000, LOST_MS = 60_000;
/** Whoever marches along fights whoever fights his man, this far from him. */
const HELPS_M = 27;
const near: Entity[] = [];

export const freshSoldier = (o: Pick<Soldier, 'post' | 'node' | 'convoy'> & Partial<Soldier>): Soldier => ({ squad: null, strong: 1, route: null, leg: 0, rest: 0, aside: 0, behind: 0, foe: null, lookAt: 0, strikeAt: 0, side: 0, hurt: 0, downUntil: 0, ...o });

/** Whoever is fighting, or has come to: nobody runs out to wake a camp. */
const isFoe = (f: FrontWar, e: Entity): e is EnemyEntity => e.kind === 'enemy' && e.state !== 'dead' && e.state !== 'evade' && !e.friend && (f.foes.has(e.id) || e.threat.entries.size > 0);
/**
 * And behind our own line, or right before it, any of the Vhar, whatever he is at (the owner, 2 January: soldiers of both sides stood at the same fire). Nobody of theirs should be there at all
 * (shared haunts/theirs.ts); this is only so that the two never stand side by side. Who stands behind the works does not leave them for it (outposts/ours/behind.ts).
 */
const isAtUs = (f: FrontWar, e: NpcEntity, s: Soldier, o: Entity): o is EnemyEntity => s.outpost !== undefined && o.kind === 'enemy' && o.state !== 'dead' && o.state !== 'evade' && !(o as EnemyEntity).friend && isVhar((o as EnemyEntity).def.id) && Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z) < SIDE_M && canSee(f.zone, e, o);
const SIDE_M = 20, minds = (f: FrontWar, e: NpcEntity, s: Soldier, o: Entity): o is EnemyEntity => isFoe(f, o) || isAtUs(f, e, s, o);
/** Where he belongs at the moment: his post, or the one he marches with. */
const placeOf = (f: FrontWar, s: Soldier): { x: number; z: number; r: number } => { const p = s.squad === null ? undefined : f.zone.players.get(s.squad); return p ? { x: p.move.x, z: p.move.z, r: HELPS_M } : { x: s.post.x, z: s.post.z, r: SEES_M + 6 }; };
function foeFor(f: FrontWar, e: NpcEntity, s: Soldier): EnemyEntity | null {
  if (s.help !== undefined) return null; if (s.cover) return foeBehind(f, e, s, (o): o is EnemyEntity => minds(f, e, s, o));
  let best: EnemyEntity | null = null, d = Infinity;
  if (s.speaks) { for (const o of f.zone.grid.query(e.move.x, e.move.z, 4, near)) if (isFoe(f, o) && isHeld(o) && o.duel!.by === e.id) return o; return null; }
  const at = placeOf(f, s);
  for (const o of f.zone.grid.query(e.move.x, e.move.z, s.squad === null ? SEES_M : HELPS_M, near)) if (minds(f, e, s, o)) {
    // Rather one whom nobody has yet.
    const q = Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z) + (o.id % 5) * 0.4 + (isHeld(o) && o.duel!.by !== e.id ? 7 : 0), from = Math.hypot(o.move.x - at.x, o.move.z - at.z);
    if (q < d && from < at.r) { d = q; best = o; }
  }
  return best;
}
/** A step towards somewhere, round what stands in the way. Returns how far it still is. */
export function walk(zone: Zone, e: NpcEntity, s: { side: number }, x: number, z: number, pace: number, stop = 0.25): number {
  const dx = x - e.move.x, dz = z - e.move.z, d = Math.hypot(dx, dz);
  if (d <= stop) { e.spd = 0; return d; }
  const dir = steerToward(zone.collision, e.move.x, e.move.z, x, z, e.radius, s.side), by = Math.min(d - stop * 0.5, (pace * TICK_MS) / 1000);
  s.side = dir.side;
  if (dir.x === 0 && dir.z === 0) { e.spd = 0; return d; }
  const to = resolveCollisions(zone.collision, e.move.x + dir.x * by, e.move.z + dir.z * by, e.radius, e.move.y, e.move.y + 0.6);
  e.move.x = to.x; e.move.z = to.z; e.move.y = zone.collision.height(to.x, to.z);
  turn(e, Math.atan2(dir.x, dir.z), 0.35); e.spd = pace;
  return d;
}
const turn = (e: NpcEntity, yaw: number, most: number): void => { const t = Math.atan2(Math.sin(yaw - e.move.yaw), Math.cos(yaw - e.move.yaw)); e.move.yaw += Math.max(-most, Math.min(most, t)); };

/** What a soldier on watch says to whoever comes by, now and then and one at a time. Nobody has to press anything for it. */
const HEARS_M = 5, FIRST_WORD_MS = 12_000, NEXT_WORD_MS = 50_000;
const said = new WeakMap<Zone, { at: number; n: number }>();
function remark(zone: Zone, e: NpcEntity): void {
  let w = said.get(zone); if (!w) said.set(zone, w = { at: zone.now + FIRST_WORD_MS, n: e.id });
  if (zone.now < w.at) return;
  for (const o of zone.grid.query(e.move.x, e.move.z, HEARS_M, near)) if (o.kind === 'player' && o.state !== 'dead' && !(o as PlayerEntity).self.combat) {
    w.at = zone.now + NEXT_WORD_MS; e.move.yaw = Math.atan2(o.move.x - e.move.x, o.move.z - e.move.z);
    emitAt(zone, { e: 'say', id: e.id, text: SOLDIERS_SAY[w.n++ % SOLDIERS_SAY.length]!, aside: true }, e.move.x, e.move.z); return;
  }
}

/** Somebody has helped him up. */
export function getUp(f: FrontWar, e: NpcEntity): boolean { const s = f.soldiers.get(e.id); if (!s || e.state !== 'dead') return false; e.state = 'idle'; s.hurt = 0.35; s.downUntil = 0; return true; }
/** Whoever is at the front has not got a bed behind the next wall: nobody helps him up, and he is dead. */
const atTheFront = (s: Soldier): boolean => s.outpost !== undefined || s.band !== undefined;
/** Every tick. `fallen`: told when one goes down; `lost`: when it is for good. */
export function runSoldiers(f: FrontWar, fallen: (s: Soldier) => void, lost: (s: Soldier, id: number) => void = () => {}): void {
  const { zone } = f;
  for (const [id, s] of f.soldiers) {
    const e = zone.npcs.get(id);
    if (!e) { f.soldiers.delete(id); continue; }
    if (e.state === 'dead') {
      if (zone.now < s.downUntil) continue;
      if (s.squad !== null || atTheFront(s)) { f.soldiers.delete(id); removeEntity(zone, id); lost(s, id); } else { e.state = 'idle'; s.hurt = 0.3; }
      continue;
    }
    if (zone.now >= s.lookAt) {
      s.lookAt = zone.now + LOOK_MS;
      const was = s.foe !== null ? zone.enemies.get(s.foe) : undefined;
      const at = placeOf(f, s);
      // Sent home, he leaves the fight: whoever he marched with may stay in one for as long as he likes.
      if (s.squad !== null && f.squads.get(s.squad)?.home) s.foe = null;
      else if (!was || !minds(f, e, s, was) || Math.hypot(was.move.x - at.x, was.move.z - at.z) > at.r + 2 || (isHeld(was) && was.duel!.by !== id)) s.foe = foeFor(f, e, s)?.id ?? null;
      beaten(f, e, s, fallen);
      if (s.foe === null && s.squad === null && s.convoy === null && s.job === undefined && s.band === undefined && e.state === 'idle') remark(zone, e);
    }
    const foe = s.foe === null ? undefined : zone.enemies.get(s.foe);
    e.target = foe?.id ?? null;
    if (foe && foe.state !== 'dead' && s.help === undefined) { if (!s.cover || !fightBehind(zone, e, s, foe)) { if (s.cover?.bow || s.up !== undefined || (s.cover && isOutside(s, foe))) home(zone, e, s); else fight(zone, e, s, foe); } continue; }
    if (e.state === 'combat') e.state = 'idle';
    if (s.squad !== null) marchAlong(f, e, s); else home(zone, e, s);
  }
}
function beaten(f: FrontWar, e: NpcEntity, s: Soldier, fallen: (s: Soldier) => void): void {
  let n = 0;
  for (const o of f.zone.grid.query(e.move.x, e.move.z, s.cover ? 5 : 3.4, near)) if (isFoe(f, o) && !o.mods.stunned && (isHeld(o) ? o.duel!.by === e.id : o.threat.entries.size === 0)) n += o.def.rank === 'normal' ? 1 : 2;
  s.hurt = n > 0 ? s.hurt + (HURT_PER_S * n * (s.cover ? COVER : 1) * (LOOK_MS / 1000)) / s.strong : Math.max(0, s.hurt - MEND_PER_S * (LOOK_MS / 1000));
  if (s.hurt < 1) return;
  e.state = 'dead'; e.spd = 0; s.downUntil = f.zone.now + (s.squad === null && s.no === undefined ? DOWN_MS : LOST_MS); s.foe = null;
  fallen(s);
}
function fight(zone: Zone, e: NpcEntity, s: Soldier, foe: EnemyEntity): void {
  e.state = 'combat'; e.lastCombatAt = zone.now;
  const reach = REACH_M + foe.radius, d = Math.hypot(foe.move.x - e.move.x, foe.move.z - e.move.z);
  // Round him, not all from the same side.
  if (d > reach) { const a = (e.id % 7) * 0.9, k = Math.min(1.3, d * 0.2); walk(zone, e, s, foe.move.x + Math.sin(a) * k, foe.move.z + Math.cos(a) * k, RUN, 0.4); return; }
  e.spd = 0; turn(e, Math.atan2(foe.move.x - e.move.x, foe.move.z - e.move.z), 0.5);
  holdUp(zone, foe, e, HOLDS_MS);
  if (zone.now < s.strikeAt) return;
  s.strikeAt = zone.now + STRIKE_MS * (0.9 + zone.rng() * 0.3);
  const hitAt = zone.now + 260;
  emitFire(zone, e, null, foe.id, hitAt);
  const payload: Payload = { abil: null, school: 'physical', effects: [{ t: 'damage', base: foe.stats.maxHp * SHARE[foe.def.rank] * s.strong, coeff: 0 }], kind: 'auto' };
  launch(zone, { at: hitAt, by: { ...snapshotAttacker(e), level: foe.level, crit: 0, threat: 0 }, payload, targets: [foe.id], zone: null });
}
function home(zone: Zone, e: NpcEntity, s: Soldier): void {
  // Up on a platform he stays where he is.
  if (s.up !== undefined && s.help === undefined && s.errand === undefined) { e.move.x = s.post.x; e.move.z = s.post.z; e.move.y = zone.collision.height(s.post.x, s.post.z) + s.up; e.move.grounded = false; e.spd = 0; turn(e, s.post.yaw, 0.06); return; }
  if (s.no !== undefined && !e.move.grounded) e.move.grounded = true;
  // Beside a wagon the place moves on by itself (road.ts), and he hurries after it if he has fallen behind.
  if (s.convoy !== null || s.job !== undefined || s.band !== undefined) { const d = Math.hypot(s.post.x - e.move.x, s.post.z - e.move.z);
    // Whoever goes out over our own line is let through by those who stand there.
    if (s.band !== undefined && d > 5) { const by = (RUN * TICK_MS) / 1000 / d; e.move.x += (s.post.x - e.move.x) * by; e.move.z += (s.post.z - e.move.z) * by; e.move.y = zone.collision.height(e.move.x, e.move.z); turn(e, Math.atan2(s.post.x - e.move.x, s.post.z - e.move.z), 0.35); e.spd = RUN; return; }
    if (d < 0.35) { e.spd = 0; turn(e, s.post.yaw, 0.1); } else walk(zone, e, s, s.post.x, s.post.z, d > 4 ? RUN : Math.min(3.2, 1.6 + d), 0.2); return; }
  if (s.route && s.route.length > 1) {
    if (zone.now < s.rest) { e.spd = 0; return; }
    const to = s.route[s.leg % s.route.length]!;
    if (walk(zone, e, s, to.x, to.z, WALK, 0.6) <= 0.6) { s.leg++; s.rest = zone.now + 4000; }
    return;
  }
  const d = Math.hypot(s.post.x - e.move.x, s.post.z - e.move.z);
  if (d < 0.45) { e.spd = 0; turn(e, s.post.yaw, 0.1); if (s.no !== undefined && s.help === undefined) e.doing = s.doing ?? null; } else { if (s.no !== undefined) e.doing = null; walk(zone, e, s, s.post.x, s.post.z, s.errand?.for === 'alarm' || s.help ? RUN : d > 9 && s.no === undefined ? RUN : 2.1, 0.3); }
}
