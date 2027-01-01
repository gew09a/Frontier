import { ENEMY_ABILITIES, TICK_MS, isWall, xFor } from '@frontier/shared';
import { caveWay } from './caveWay.ts';
import { enemySwing } from '../combat/autoAttack.ts';
import { canSee, distance } from '../combat/rules.ts';
import type { EnemyEntity, Entity, PlayerEntity } from '../entities.ts';
import { inTown } from '../safe.ts';
import { girth, terrain, type Zone } from '../zone.ts';
import { continueCast, tryAbility } from './abilities.ts';
import { losesNerve, noticed } from './nerve.ts';
import { NOTICES, RUNNING } from './runner.ts';
import { currentFoe, foeAtHand } from './senses.ts';
import { steerToward } from './steering.ts';
import { atWallsEnd, roundabout } from './wayRound.ts';
import { isBeyond, stopMoving, type AiState, type AiStateId } from './types.ts';

/** Distances beyond this make an enemy a ranged fighter. */
const RANGED_FROM = 6;
/** Slack between "close enough to stop" and "too far, move again", so nobody stutters on the edge. */
const STOP_SLACK = 0.25;
const GO_SLACK = 0.9;
/** Free arc between two attackers around the same target, metres. */
const ELBOW_ROOM = 0.35;
/** Ranged enemies back off when the target is closer than this share of their preferred range... */
const CROWDED = 0.45;
/** ...for this long, and not again for a while. */
const RETREAT_MS = 1100;
const RETREAT_EVERY_MS = 7000;

export const isRanged = (e: EnemyEntity): boolean => e.def.preferredRange > RANGED_FROM;
const yawTo = (e: Entity, t: Entity): number => Math.atan2(xFor(e.move.x, t.move.x) - e.move.x, t.move.z - e.move.z);

/** Farthest a ranged enemy stands from its target and still reaches it with its main spell. */
function castReach(e: EnemyEntity): number {
  let r = e.def.preferredRange;
  for (const id of e.def.abilities) r = Math.max(r, (ENEMY_ABILITIES[id]?.ai.maxRange ?? 0) * 0.85);
  return r;
}

function inPosition(zone: Zone, e: EnemyEntity, foe: PlayerEntity, slack: number): boolean {
  const d = distance(e, foe);
  return isRanged(e) ? d <= castReach(e) + slack && canSee(zone, e, foe) : d <= e.def.preferredRange + slack;
}

/**
 * Who stands about somebody who is being fought, and at which bearing from him: looked up once in a step for all who go for him. Nobody has moved until
 * all have thought. In a war only those who are after him: thirty friends side by side have hundreds about them, and a thirtieth of those is his.
 */
interface Round { tick: number; r: number; who: EnemyEntity[]; yaw: number[]; d2: number[] }
const rounds = new WeakMap<PlayerEntity, Round>(), near: Entity[] = [];
function roundOf(zone: Zone, foe: PlayerEntity, r: number): Round {
  let q = rounds.get(foe);
  if (q && q.tick === zone.tick && q.r >= r) return q;
  if (!q) rounds.set(foe, (q = { tick: -1, r: 0, who: [], yaw: [], d2: [] }));
  // All in one look: those in the rows are asked for a moment later anyhow.
  if (zone.front) r = Math.max(r, ROWS_M);
  q.tick = zone.tick; q.r = r; q.who.length = q.yaw.length = q.d2.length = 0;
  for (const o of zone.grid.query(foe.move.x, foe.move.z, r, near)) if (o.kind === 'enemy' && (!zone.front || (o.target === foe.id && o.state !== 'dead'))) { q.who.push(o); q.yaw.push(yawTo(foe, o)); q.d2.push((o.move.x - foe.move.x) ** 2 + (o.move.z - foe.move.z) ** 2); }
  return q;
}

/**
 * Where on the ring around the target this enemy wants to stand: straight ahead, shifted away
 * from others who fight the same target. A pack flows around the player instead of queueing.
 */
function ringBearing(zone: Zone, e: EnemyEntity, foe: PlayerEntity, ring: number): number {
  const mine = yawTo(foe, e);
  let shift = 0;
  const { who, yaw, d2 } = roundOf(zone, foe, ring + 3), r2 = (ring + 3) ** 2, /** Where they stand in rows only those of his own mind him. */ rows = zone.front !== null && who.length > FIRST_ROW;
  for (let i = 0; i < who.length; i++) {
    const o = who[i]!;
    if (o === e || o.target !== foe.id || o.state === 'dead' || d2[i]! > r2 || (rows && Math.abs(Math.sqrt(d2[i]!) - ring) > ROW_M * 0.6)) continue;
    const need = (e.radius + o.radius + ELBOW_ROOM) / Math.max(1, ring);
    let diff = mine - yaw[i]!;
    // Most of a throng is on another side of him: seen without working it out.
    const far = Math.abs(diff); if (far > need + 1e-6 && far < Math.PI * 2 - need - 1e-6) continue;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (Math.abs(diff) >= need) continue;
    // Ties break by id, so two enemies in line step to opposite sides.
    const side = Math.abs(diff) < 0.02 ? (e.id < o.id ? 1 : -1) : Math.sign(diff);
    shift += side * (need - Math.abs(diff));
  }
  return mine + Math.max(-0.9, Math.min(0.9, shift));
}

/**
 * In a war there are more of them than there is room round one person. So many stand in the first row and strike; the others wait behind them, row
 * after row, look at him and step up when somebody falls. Without it a hundred stood in one another's boots, and all hundred struck. Fewer than that
 * on one never happens to notice it. Only for whoever fights hand to hand, and only in the second world.
 */
const FIRST_ROW = 7, ROW_M = 1.9, ROWS_M = 13, SHOULDERS_M = 1.8;
const rowAt = (ring: number, row: number): number => ring + 0.5 + row * ROW_M;
const strikes = (e: EnemyEntity): boolean => e.ai.state === 'attack' || e.ai.state === 'cast';
function rowOf(ring: number, before: number): number { let row = 0; for (let room = FIRST_ROW; before >= room; room = Math.floor((2 * Math.PI * rowAt(ring, row)) / SHOULDERS_M)) { before -= room; row++; } return row; }
/** How far from him somebody has to wait, or null: it is his turn. */
function waitsAt(zone: Zone, e: EnemyEntity, foe: PlayerEntity, ring: number): number | null {
  if (!zone.front) return null;
  const { who, d2 } = roundOf(zone, foe, ROWS_M), mine = (e.move.x - foe.move.x) ** 2 + (e.move.z - foe.move.z) ** 2;
  if (who.length <= FIRST_ROW || mine > ROWS_M * ROWS_M) { e.ai.row = 0; return null; }
  // Whoever is at it stays at it, and of the others the nearest is the next: nobody is pushed out of his place by somebody who has come up beside him.
  let before = 0; const at = strikes(e);
  for (let i = 0; i < who.length; i++) { const o = who[i]!; if (o === e || o.target !== foe.id || o.state === 'dead' || isRanged(o)) continue; const his = strikes(o); if (his !== at ? his : d2[i]! < mine || (d2[i]! === mine && o.id < e.id)) before++; }
  // He steps up as soon as there is room, and back only when there are two too many: or the rows would never come to rest.
  const { ai } = e, now = rowOf(ring, before); ai.row = now > ai.row ? Math.max(ai.row, rowOf(ring, before - 2)) : now;
  return ai.row === 0 ? null : rowAt(ring, ai.row);
}

export function walkTo(zone: Zone, e: EnemyEntity, x: number, z: number, pace: number): void {
  const { ai, move } = e, way = zone.dungeon ? zone.dungeon.way(e, x, z) : caveWay(zone, move.x, move.z, x, z);
  // Indoors: round the corner first. In a cave as well, and through its mouth.
  if (way) { x = way.x; z = way.z; } else x = xFor(move.x, x);
  // The safe circle is not an obstacle here: they run up to its edge and stand there, glaring.
  const dir = steerToward(zone.collision, move.x, move.z, x, z, girth(zone, e), ai.side);
  ai.side = dir.side;
  ai.wishX = dir.x;
  ai.wishZ = dir.z;
  ai.wishPace = dir.x === 0 && dir.z === 0 ? 0 : pace;
  if (pace < 1 && !zone.dungeon && ai.wishPace > 0 && overEdge(zone, e, dir.x, dir.z)) { stopMoving(ai); ai.drift = -ai.drift; }
}
/** Whoever only shifts his feet in a fight does not step over the edge of a wall: he would slide down it and stand at its foot. Running after somebody is another matter. */
const EDGE_M = [0.5, 1] as const;
function overEdge(zone: Zone, e: EnemyEntity, dx: number, dz: number): boolean {
  const land = terrain(zone, e), { x, y, z } = e.move;
  return EDGE_M.some((m) => land.height(x + dx * m, z + dz * m) < y - 0.2 && isWall(land, x + dx * m, z + dz * m));
}

export const alertState: AiState = {
  enter(zone, e) {
    stopMoving(e.ai);
    e.ai.bestDist = Infinity;
    // The give-up clock starts with the fight, not with the spawn.
    e.ai.usefulAt = zone.now;
    e.ai.reachedAt = zone.now;
    e.ai.rush = 0;
    e.state = 'combat';
  },
  tick(zone, e) {
    if (zone.front && RUNNING.get(e)?.ended === null) return 'runs';
    if (e.stand) return 'stand';
    const foe = currentFoe(zone, e);
    if (!foe) return 'evade';
    e.ai.lookYaw = yawTo(e, foe);
    e.ai.usefulAt = zone.now;
    if (zone.now < e.ai.reactAt) return null;
    noticed(zone, e, foe);
    if (zone.front) for (const n of NOTICES) if (n(zone, e, foe)) return 'runs';
    // Nobody opens with everything at once: abilities and first swings start a little apart.
    e.nextAbilityAt = Math.max(e.nextAbilityAt, zone.now + 200 + zone.rng() * 600);
    e.nextSwingAt = Math.max(e.nextSwingAt, zone.now + zone.rng() * 300);
    return 'chase';
  },
};

/**
 * Being kited is normal, being stuck is not: running after a moving target counts as getting
 * somewhere, and so does closing in on a standing one. Pacing in front of it does not, nor
 * at the foot of a rock on which somebody dances and shoots.
 */
function noteProgress(zone: Zone, e: EnemyEntity, foe: PlayerEntity): void {
  const { ai } = e;
  const d = distance(e, foe);
  const kited = foe.spd > 1 && e.spd > 1 && !atWallsEnd(zone, e);
  if (!kited && d > ai.bestDist - 0.1) return;
  ai.bestDist = d;
  ai.usefulAt = zone.now;
}

/** Out of reach for this long, and it stops trotting. */
const RUSH_AFTER_MS = 1000;
/** Eased in, so that it reads as somebody getting angry and not as a jump. */
const RUSH_IN_PER_TICK = TICK_MS / 1200;
const RUSH_OUT_PER_TICK = TICK_MS / 700;
/** Slower than this and the prey is not running. */
const RUNNING_SPEED = 3;

/**
 * Nobody outruns an enemy just by walking away from it. Having caught up it keeps the pace for as
 * long as the prey runs; standing and fighting calms it down.
 */
function workUp(zone: Zone, e: EnemyEntity, foe: PlayerEntity, reached: boolean): void {
  const { ai } = e;
  if (reached && (foe.spd <= RUNNING_SPEED || ai.rush === 0)) ai.reachedAt = zone.now;
  const angry = zone.now - ai.reachedAt > RUSH_AFTER_MS;
  ai.rush = Math.max(0, Math.min(1, ai.rush + (angry ? RUSH_IN_PER_TICK : -RUSH_OUT_PER_TICK)));
}

/** Things both fighting states do first. Returns the state to switch to, or the foe to fight. */
function act(zone: Zone, e: EnemyEntity): AiStateId | PlayerEntity {
  const foe = e.stand ? foeAtHand(zone, e, e.stand) : currentFoe(zone, e);
  if (!foe || (e.stand?.over !== undefined && !isRanged(e) && isBeyond(e.stand, foe.move))) return e.stand ? 'stand' : 'evade';
  if (losesNerve(zone, e)) return 'break';
  // Whoever is inside a town cannot be hurt from outside either.
  if (inTown(zone, foe.move.x, foe.move.z)) return foe;
  const cast = tryAbility(zone, e, foe);
  if (cast) return cast;
  if (enemySwing(zone, e, foe)) e.ai.usefulAt = zone.now;
  noteProgress(zone, e, foe);
  return foe;
}

export const chaseState: AiState = {
  enter() {},
  tick(zone, e) {
    const foe = act(zone, e);
    if (typeof foe === 'string') return foe;
    const reached = inPosition(zone, e, foe, STOP_SLACK) && (isRanged(e) || waitsAt(zone, e, foe, e.def.preferredRange) === null);
    workUp(zone, e, foe, reached);
    if (reached) return 'attack';
    const { ai } = e;
    const corner = roundabout(zone, e, foe);
    // Straight to the corner: that way has been looked at already, and it may be a narrow one.
    if (corner) { const cx = corner.x - e.move.x, cz = corner.z - e.move.z, n = Math.hypot(cx, cz) || 1; ai.side = 0; ai.wishX = cx / n; ai.wishZ = cz / n; ai.wishPace = 1; }
    else if (isRanged(e)) walkTo(zone, e, foe.move.x, foe.move.z, 1);
    else {
      // Far away run straight at the target; pick a place on the ring only when it matters.
      const ring = e.def.preferredRange, out = waitsAt(zone, e, foe, ring);
      if (out !== null) { inRow(zone, e, foe, out); return null; }
      const b = distance(e, foe) < ring + 4 ? ringBearing(zone, e, foe, ring) : yawTo(foe, e);
      walkTo(zone, e, foe.move.x + Math.sin(b) * ring * 0.9, foe.move.z + Math.cos(b) * ring * 0.9, 1);
    }
    ai.lookYaw = ai.wishPace > 0 ? Math.atan2(ai.wishX, ai.wishZ) : yawTo(e, foe);
    return null;
  },
};

/** Behind those who are fighting him: he keeps his distance, makes room for the others of his row, and is not helpless while he waits. */
function inRow(zone: Zone, e: EnemyEntity, foe: PlayerEntity, out: number): void {
  const { ai } = e, d = distance(e, foe), mine = yawTo(foe, e), b = ringBearing(zone, e, foe, out);
  ai.usefulAt = ai.reachedAt = zone.now;
  if (d > out - 0.9 && d < out + 0.7 && Math.abs(b - mine) * out < 0.8) stopMoving(ai);
  // Nobody goes through the row before him; he only draws back when it comes at him.
  else walkTo(zone, e, foe.move.x + Math.sin(b) * out, foe.move.z + Math.cos(b) * out, d > out + 2 ? 1 : 0.45);
  ai.lookYaw = ai.wishPace > 0.6 ? Math.atan2(ai.wishX, ai.wishZ) : yawTo(e, foe);
}

export const attackState: AiState = {
  enter(zone, e) {
    stopMoving(e.ai);
    e.ai.drift = 0;
    e.ai.nextDriftAt = zone.now + 1200 + zone.rng() * 2000;
  },
  tick(zone, e) {
    const foe = act(zone, e);
    if (typeof foe === 'string') return foe;
    if (!inPosition(zone, e, foe, GO_SLACK) || (!isRanged(e) && waitsAt(zone, e, foe, e.def.preferredRange) !== null)) return 'chase';
    workUp(zone, e, foe, true);
    if (isRanged(e) && !inTown(zone, foe.move.x, foe.move.z)) e.ai.usefulAt = zone.now;
    e.ai.lookYaw = yawTo(e, foe);
    if (isRanged(e)) reposition(zone, e, foe); else holdRing(zone, e, foe);
    return null;
  },
};

/** Melee: stay put, make room for friends, and shift weight now and then so the fight looks alive. */
function holdRing(zone: Zone, e: EnemyEntity, foe: PlayerEntity): void {
  const { ai } = e;
  if (zone.now >= ai.nextDriftAt) {
    // Alternates between a short sidestep and standing.
    ai.drift = ai.drift !== 0 ? 0 : zone.rng() < 0.5 ? -0.35 : 0.35;
    ai.nextDriftAt = zone.now + (ai.drift !== 0 ? 450 : 1600 + zone.rng() * 2400);
  }
  const ring = e.def.preferredRange;
  const mine = yawTo(foe, e);
  const b = ringBearing(zone, e, foe, ring) + ai.drift;
  const d = distance(e, foe);
  // Too close counts too: standing inside the player hides both of them.
  const radial = Math.abs(d - ring) > 0.6;
  if (Math.abs(b - mine) < 0.12 && !radial) { stopMoving(ai); return; }
  walkTo(zone, e, foe.move.x + Math.sin(b) * ring, foe.move.z + Math.cos(b) * ring, 0.4);
}

/** Ranged: stand and cast; when crowded, back off briefly. */
function reposition(zone: Zone, e: EnemyEntity, foe: PlayerEntity): void {
  const { ai, move } = e;
  if (zone.now < ai.until) {
    const d = distance(e, foe) || 1;
    walkTo(zone, e, move.x + ((move.x - xFor(move.x, foe.move.x)) / d) * 3, move.z + ((move.z - foe.move.z) / d) * 3, 0.9);
    return;
  }
  stopMoving(ai);
  if (distance(e, foe) < e.def.preferredRange * CROWDED && zone.now >= ai.nextRetreatAt) {
    ai.until = zone.now + RETREAT_MS;
    ai.nextRetreatAt = zone.now + RETREAT_EVERY_MS;
    // Retreating and casting exclude each other: this step costs them their next spell.
    e.nextAbilityAt = Math.max(e.nextAbilityAt, ai.until);
  }
}

export const castState: AiState = {
  enter(_zone, e) { stopMoving(e.ai); },
  tick(zone, e) {
    if (!continueCast(zone, e)) return 'attack';
    // Bolts keep tracking their victim; a drawn warning keeps the caster's heading.
    if (e.casting && !e.casting.def.telegraph && e.casting.target !== null) {
      const foe = zone.players.get(e.casting.target);
      if (foe) e.ai.lookYaw = yawTo(e, foe);
    }
    return null;
  },
};
