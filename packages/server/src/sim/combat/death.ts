import { CORPSE_MS, ENEMIES, ENEMY_ABILITIES, HUNTERS_M, RESPAWN_AURA, removeThreat, respawnFactor, trueDx, trueX } from '@frontier/shared';
import type { EnemyEntity, Entity, PlayerEntity } from '../entities.ts';
import { teleportPlayer } from '../teleport.ts';
import { onEnemyDied, onPlayerDied } from '../../world/events.ts';
import { dismount } from '../../world/riding.ts';
import { homeOf, wakesBlessed } from '../../world/settlements/towns.ts';
import { respawnPoint } from '../spawnPoint.ts';
import { emitAt, removeEntity, rouse, type Zone } from '../zone.ts';
import { applyAura } from './auras.ts';
import { leaveArms } from '../../world/frontline/gear/arms.ts';
import { leaveHides } from '../../world/crafts/gather.ts';
import { rollDrops } from './loot.ts';
import { withParty } from '../../world/party/credit.ts';
import { NEUTRAL_MODS } from './model.ts';
import { clearQueue, resetCasting } from './playerCasts.ts';
import { grantKillXp } from './progression.ts';
import { snapshotAttacker } from './rules.ts';
import { stopCasting } from './stopCasting.ts';
import { cancelTelegraphs, warnAt } from './telegraphs.ts';

/** Hit points ran out. Called once per life, by whoever dealt the last blow. */
export function die(zone: Zone, e: Entity, by: number | null): void {
  if (e.state === 'dead') return;
  rouse(zone, e);
  stopCasting(zone, e, 'dead');
  const last = e.kind === 'enemy' ? e.activeAuras.find((a) => a.def.onDeath)?.def.onDeath : undefined;
  e.hp = 0;
  e.state = 'dead';
  e.activeAuras = [];
  e.auras = [];
  e.mods = NEUTRAL_MODS;
  emitAt(zone, { e: 'death', id: e.id, by }, e.move.x, e.move.z);
  if (e.kind === 'player') playerDied(zone, e); else if (e.kind === 'enemy') {
    enemyDied(zone, e, by);
    if (last) warnAt(zone, e, ENEMY_ABILITIES[last]!, e.move.x, e.move.z);
  }
}

function playerDied(zone: Zone, p: PlayerEntity): void {
  dismount(zone, p);
  clearQueue(p, 'dead');
  p.self.auto = false;
  for (const e of zone.enemies.values()) {
    if (e.credit.has(p.id) && e.state !== 'dead') e.victorious = true;
    removeThreat(e.threat, p.id);
  }
  onPlayerDied(zone, p);
}

function enemyDied(zone: Zone, e: EnemyEntity, by: number | null): void {
  cancelTelegraphs(zone, e.id, true);
  e.target = null;
  e.threat.entries.clear();
  e.threat.target = null;
  e.corpseUntil = zone.now + CORPSE_MS;
  // On the Proving Ground nothing is earned: no experience, nothing in his pockets, and no quest has heard of it.
  if (zone.proving) return;
  // The next one is on its way; the body stays for the looters independently of that.
  const { slot } = e;
  if (e.slot) {
    const wait = e.slot.spawn.respawnMs ?? ENEMIES[e.slot.spawn.enemy].respawnMs;
    e.slot.entityId = null;
    let hunters = 0;
    for (const p of zone.players.values()) if (Math.hypot(trueDx(e.move.x, p.move.x), p.move.z - e.move.z) < HUNTERS_M) hunters++;
    // Not all of a camp in the same second.
    e.slot.respawnAt = wait > 0 ? zone.now + wait * (wait >= 60_000 ? respawnFactor(hunters) * (0.85 + zone.rng() * 0.3) : 1) : Infinity;
    e.slot = null;
  }
  // Leading a pack to the town guards is a rescue, not a harvest.
  const earned = e.guardDamage < e.stats.maxHp / 2;
  const earners = earned ? withParty(e, [...e.credit].map((id) => zone.players.get(id)).filter((p): p is PlayerEntity => !!p)) : [];
  grantKillXp(zone, e, earners, by);
  leaveHides(zone, e, earners);
  rollDrops(zone, e, earners);
  if (zone.front) leaveArms(zone, e);
  onEnemyDied(zone, e, slot, earners);
}

/** Player pressed "respawn": back at the nearest safe waystone, whole, briefly untouchable. Nothing is lost. */
export function respawn(zone: Zone, p: PlayerEntity): void {
  if (p.state !== 'dead') return;
  const friends = p.party?.members.flatMap(({ player: f }) => (f && f !== p && f.state !== 'dead' && f.zoneKey === p.zoneKey ? [{ x: trueX(f.move.x), z: f.move.z, level: f.level }] : [])) ?? [];
  const at = respawnPoint(zone, p.move.x, p.move.z, p.id % 8, p.ways, homeOf(zone, p), p.level, friends, p);
  p.state = 'idle';
  p.hp = p.stats.maxHp;
  p.target = null;
  p.lastCombatAt = -Infinity;
  resetCasting(p);
  zone.dungeon?.risen(p);
  teleportPlayer(zone, p, at.x, at.z, at.yaw);
  applyAura(zone, p, RESPAWN_AURA, snapshotAttacker(p), zone.now);
  if (wakesBlessed(zone, p)) applyAura(zone, p, 'blessed_long', snapshotAttacker(p), zone.now);
  emitAt(zone, { e: 'respawn', id: p.id }, p.move.x, p.move.z);
}

export function runCorpses(zone: Zone): void {
  for (const e of zone.awake.values()) if (e.state === 'dead' && zone.now >= e.corpseUntil) removeEntity(zone, e.id);
}
