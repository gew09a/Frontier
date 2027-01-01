import { caveWay } from '../ai/caveWay.ts';
import { trueDx, xFor, COMMANDS_PER_TICK, TICK_MS, copyMoveState, createMoveState, hashString, resolveCollisions, startDash, stepMovement, talentMods, type MoveCommand } from '@frontier/shared';
import { createNpc, wrapAngle, type EnemyEntity, type Entity, type NpcEntity, type PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import { addEntity, removeEntity, type Zone, walks } from '../zone.ts';
import { emitFire, launch } from './effects.ts';
import type { Attacker, Payload } from './model.ts';
import { canSee, edgeDistance, livingFoe, onLevel, snapshotAttacker } from './rules.ts';

/**
 * Hounds. A companion follows its owner and bites whatever the owner is fighting, with a share of
 * the owner's strength. Nobody can hurt it and nobody tries: its threat, its credit and its luck are the
 * owner's. That keeps it out of the enemies' heads altogether, which know only players.
 */
const BITE = { everyMs: 1700, base: 2, coeff: 0.28, reach: 1.9, impactMs: 220 } as const;
/** Those who come back for a while are only half there. */
const PACK_SHARE = 0.75;
/** It grows up with its owner: half a dog at level 5, a whole one from 45 on. */
const grown = (level: number): number => Math.min(1, 0.5 + 0.0125 * Math.max(0, level - 5));
/** People look at whoever holds the lead. */
const THREAT_SHARE = 0.4;
const RUN = 9.2, AMBLE = 1.12;
const HEEL_M = 1.9, LOST_M = 38, STUCK_MS = 2500;
const TURN = 9;
const DT = TICK_MS / 1000;

const NAMES = ['Burr', 'Moss', 'Tinker', 'Old Tom', 'Sorrel', 'Nettle', 'Biscuit', 'Grim', 'Patch', 'Ash', 'Widow', 'Sergeant'] as const;
const nameFor = (p: PlayerEntity): string => NAMES[hashString(p.name) % NAMES.length]!;

export const houndOf = (zone: Zone, p: PlayerEntity): NpcEntity | null => (p.self.pet === null ? null : zone.npcs.get(p.self.pet) ?? null);

/** So much higher or lower than its owner a dog still stands beside him, on a stair or a slope. More is an edge. */
const STEP_M = 1.6;
/** Where heights count and there is an edge on that side: behind him, on the other side, close by, and at last where he stands himself. */
const ELSEWHERE = [[Math.PI, HEEL_M], [Math.PI / 2, HEEL_M], [-Math.PI / 2, HEEL_M], [Math.PI, 0.8]] as const;

/** Beside its owner, in this direction from him: on the bridge he stands on, and not in the water next to it. */
function beside(zone: Zone, p: PlayerEntity, a: number, far: number = HEEL_M): { x: number; z: number } {
  const { move } = p, world = zone.collision, at = (yaw: number, m: number): { x: number; z: number } => resolveCollisions(world, move.x + Math.sin(yaw) * m, move.z + Math.cos(yaw) * m, 0.4), first = at(a, far);
  if (!world.floors) return first;
  const y = world.height(move.x, move.z), firm = (q: { x: number; z: number }): boolean => Math.abs(world.height(q.x, q.z) - y) <= STEP_M;
  if (firm(first)) return first;
  for (const [turn, m] of ELSEWHERE) { const q = at(move.yaw + turn, m); if (firm(q)) return q; }
  return { x: move.x, z: move.z };
}

function bring(zone: Zone, p: PlayerEntity, name: string, body: string, side: number, until: number): NpcEntity {
  const at = beside(zone, p, p.move.yaw + (side * Math.PI) / 2 + Math.PI * 0.15 * side);
  const e = createNpc(zone.nextId(), 'companion', name, null, at.x, at.z, p.move.yaw, zone.collision, { body, pack: { owner: p.id, until, side, busyUntil: 0 } });
  e.level = p.level;
  zone.companions.add(e.id);
  addEntity(zone, e);
  return e;
}

/** Whistle. It comes, from wherever it was. */
export function callHound(zone: Zone, p: PlayerEntity): void {
  p.hound = true;
  const old = houndOf(zone, p);
  if (old) { heel(zone, p, old); return; }
  p.self.pet = bring(zone, p, nameFor(p), 'hound', -1, Infinity).id;
}
export function dismissHound(zone: Zone, p: PlayerEntity): void {
  p.hound = false;
  if (p.self.pet !== null) leave(zone, p.self.pet);
  p.self.pet = null;
}

export function callPack(zone: Zone, p: PlayerEntity, count: number, ms: number): void {
  for (let i = 0; i < count; i++) bring(zone, p, 'Old Friend', 'hound_pale', i % 2 ? 2 : 1, zone.now + ms);
}

function leave(zone: Zone, id: number): void {
  zone.companions.delete(id);
  removeEntity(zone, id);
}

function heel(zone: Zone, p: PlayerEntity, e: NpcEntity): void {
  const at = beside(zone, p, p.move.yaw + (e.pack!.side * Math.PI) / 2);
  copyMoveState(createMoveState(at.x, at.z, p.move.yaw, zone.collision), e.move);
}

/** The owner's strength, in the hound's teeth. */
function teeth(p: PlayerEntity, e: NpcEntity, by: Attacker = snapshotAttacker(p)): Attacker {
  const { pet } = talentMods(p.talents);
  return { ...by, id: e.id, owner: p.id, done: by.done * grown(p.level) * (1 + pet.damage) * (e.pack!.until === Infinity ? 1 : PACK_SHARE), crit: by.crit + pet.crit, critMult: by.critMult + pet.critDamage, threat: by.threat * THREAT_SHARE };
}

const orders = new Map<string, Payload>();
const BITTEN: Payload = { abil: null, school: 'physical', effects: [{ t: 'damage', base: BITE.base, coeff: BITE.coeff }], kind: 'auto' };

/** An order: a leap at the target, and a bite that counts for more. */
export function sendHound(zone: Zone, p: PlayerEntity, by: Attacker, abil: string, f: { base: number; coeff: number; aura?: string }, target: Entity): void {
  const e = houndOf(zone, p);
  if (!e?.pack) return;
  const dx = xFor(e.move.x, target.move.x) - e.move.x, dz = target.move.z - e.move.z, far = Math.hypot(dx, dz) || 1, reach = Math.max(0.2, far - target.radius - e.radius - 0.4);
  const ms = Math.max(240, Math.min(700, (reach / 24) * 1000));
  e.move.yaw = Math.atan2(dx, dz);
  startDash(e.move, dx / far, dz / far, reach, ms / 1000, 3.2);
  e.pack.busyUntil = zone.now + ms + 250;
  e.nextSwingAt = Math.max(e.nextSwingAt, e.pack.busyUntil + 200);
  let payload = orders.get(abil);
  if (!payload) orders.set(abil, payload = { abil, school: 'physical', effects: [{ t: 'damage', base: f.base, coeff: f.coeff }, ...(f.aura ? [{ t: 'aura', aura: f.aura, on: 'target' } as const] : [])], kind: 'direct' });
  launch(zone, { at: zone.now + ms, by: teeth(p, e, by), payload, targets: [target.id], zone: null });
}

/** What the owner is fighting. Merely looking at something is no order. */
function prey(zone: Zone, p: PlayerEntity): EnemyEntity | PlayerEntity | null {
  const e = livingFoe(zone, p, p.target);
  return e && e.state !== 'evade' && p.state !== 'dead' && (p.self.auto || (e.kind === 'enemy' && e.threat.entries.has(p.id))) ? e : null;
}

const cmd: MoveCommand = { seq: 0, mx: 0, mz: 0, yaw: 0, jump: false };

export function runCompanions(zone: Zone): void {
  // Came through a gate, or back into the world: the hound is right behind.
  for (const p of zone.players.values()) if (p.hound && p.mount === null && !houndOf(zone, p) && p.state !== 'dead') { p.self.pet = null; callHound(zone, p); }
  if (zone.companions.size === 0) return;
  // Those few, not everybody who lives in a land.
  const all = new Map<number, NpcEntity>();
  for (const id of zone.companions) { const e = zone.npcs.get(id); if (e) all.set(id, e); }
  forEach(zone, all, 'following', follow);
}

function follow(zone: Zone, e: NpcEntity): void {
  const { pack } = e;
  if (!pack) return;
  const p = zone.players.get(pack.owner);
  if (!p || zone.now >= pack.until || (pack.until === Infinity && p.self.pet !== e.id)) { leave(zone, e.id); return; }
  // No room for a dog in the saddle. It is there again when its owner has both feet on the ground.
  if (p.mount !== null) { if (p.self.pet === e.id) p.self.pet = null; leave(zone, e.id); return; }
  e.level = p.level;
  const foe = prey(zone, p), m = e.move;
  e.state = foe ? 'combat' : 'idle';
  e.target = foe?.id ?? null;
  // Its owner has gone into a cave: it goes after him, through the mouth.
  const px = xFor(m.x, p.move.x), away = Math.hypot(px - m.x, p.move.z - m.z);
  if (away > LOST_M) { heel(zone, p, e); return; }

  let gx: number, gz: number, stop: number;
  if (foe) { gx = xFor(m.x, foe.move.x); gz = foe.move.z; stop = foe.radius + e.radius + BITE.reach * 0.55; } else {
    const a = p.move.yaw + (pack.side * Math.PI) / 2 + Math.PI * 0.18 * Math.sign(pack.side);
    if (zone.collision.floors) { const at = beside(zone, p, a, HEEL_M * Math.abs(pack.side)); gx = xFor(m.x, at.x); gz = at.z; } else { gx = px + Math.sin(a) * HEEL_M * Math.abs(pack.side); gz = p.move.z + Math.cos(a) * HEEL_M * Math.abs(pack.side); }
    stop = 0.5;
  }
  const round = zone.dungeon ? null : caveWay(zone, m.x, m.z, foe ? foe.move.x : p.move.x, gz);
  if (round) { gx = round.x; gz = round.z; stop = 0.2; }
  const dx = gx - m.x, dz = gz - m.z, d = Math.hypot(dx, dz) || 1;
  // At heel it keeps still until its owner has really gone somewhere, or it would shuffle about with every turn.
  const go = m.dashT <= 0 && d > (foe || e.spd > 0.5 ? stop : 2.2);
  const speed = foe ? RUN : Math.max(3, Math.min(RUN, Math.max(p.spd * AMBLE, d * 1.6)));
  const want = go || foe ? Math.atan2(dx, dz) : m.yaw;
  m.yaw = wrapAngle(m.yaw + Math.max(-TURN * DT, Math.min(TURN * DT, wrapAngle(want - m.yaw))));
  const x0 = m.x, z0 = m.z;
  cmd.mx = go ? dx / d : 0; cmd.mz = go ? dz / d : 0; cmd.yaw = m.yaw;
  for (let i = 0; i < COMMANDS_PER_TICK; i++) stepMovement(m, cmd, speed, walks(zone, m.x), e.radius);
  e.spd = Math.hypot(trueDx(x0, m.x), m.z - z0) / DT;
  // Behind a house, on the wrong side of a wall, or fallen off the bridge its owner stands on.
  const below = foe ? !onLevel(zone, e, foe) && onLevel(zone, p, foe) : !onLevel(zone, e, p);
  if (below || (go && !foe && e.spd < 0.5 && away > 8)) { if (zone.now - e.lastCombatAt > STUCK_MS) { heel(zone, p, e); e.lastCombatAt = zone.now; } } else e.lastCombatAt = zone.now;
  if (foe) bite(zone, p, e, foe);
}

function bite(zone: Zone, p: PlayerEntity, e: NpcEntity, foe: EnemyEntity | PlayerEntity): void {
  if (zone.now < e.nextSwingAt || zone.now < e.pack!.busyUntil || edgeDistance(e, foe) > BITE.reach || !onLevel(zone, e, foe) || !canSee(zone, e, foe)) return;
  const hitAt = zone.now + BITE.impactMs, due = e.nextSwingAt > zone.now - TICK_MS ? e.nextSwingAt : zone.now;
  e.nextSwingAt = due + BITE.everyMs / ((1 + talentMods(p.talents).pet.haste) * p.mods.petHaste);
  emitFire(zone, e, null, foe.id, hitAt);
  launch(zone, { at: hitAt, by: teeth(p, e), payload: BITTEN, targets: [foe.id], zone: null });
}
