import { CORPSE_MS, ENEMIES, RESPAWN_AURA, removeThreat } from '@frontier/shared';
import type { EnemyEntity, Entity, PlayerEntity } from '../entities.ts';
import { teleportPlayer } from '../teleport.ts';
import { spawnPoint } from '../spawnPoint.ts';
import { emitAt, removeEntity, type Zone } from '../zone.ts';
import { applyAura } from './auras.ts';
import { rollDrops } from './loot.ts';
import { NEUTRAL_MODS } from './model.ts';
import { clearQueue, resetCasting } from './playerCasts.ts';
import { grantKillXp } from './progression.ts';
import { snapshotAttacker } from './rules.ts';
import { stopCasting } from './stopCasting.ts';
import { cancelTelegraphs } from './telegraphs.ts';

/** Hit points ran out. Called once per life, by whoever dealt the last blow. */
export function die(zone: Zone, e: Entity, by: number | null): void {
  if (e.state === 'dead') return;
  stopCasting(zone, e, 'dead');
  e.hp = 0;
  e.state = 'dead';
  e.activeAuras = [];
  e.auras = [];
  e.mods = NEUTRAL_MODS;
  emitAt(zone, { e: 'death', id: e.id, by }, e.move.x, e.move.z);
  if (e.kind === 'player') playerDied(zone, e); else enemyDied(zone, e);
}

function playerDied(zone: Zone, p: PlayerEntity): void {
  clearQueue(p, 'dead');
  p.self.auto = false;
  for (const e of zone.enemies.values()) removeThreat(e.threat, p.id);
}

function enemyDied(zone: Zone, e: EnemyEntity): void {
  cancelTelegraphs(zone, e.id, true);
  e.target = null;
  e.threat.entries.clear();
  e.threat.target = null;
  e.corpseUntil = zone.now + CORPSE_MS;
  // The next one is on its way; the body stays for the looters independently of that.
  if (e.slot) {
    const wait = e.slot.spawn.respawnMs ?? ENEMIES[e.slot.spawn.enemy].respawnMs;
    e.slot.entityId = null;
    e.slot.respawnAt = wait > 0 ? zone.now + wait : Infinity;
    e.slot = null;
  }
  const earners = [...e.credit].map((id) => zone.players.get(id)).filter((p): p is PlayerEntity => !!p);
  grantKillXp(zone, e, earners);
  rollDrops(zone, e, earners);
}

/** Player pressed "respawn": back at the zone spawn, whole, briefly untouchable. Nothing is lost. */
export function respawn(zone: Zone, p: PlayerEntity): void {
  if (p.state !== 'dead') return;
  const at = spawnPoint(zone, p.id % 8);
  p.state = 'idle';
  p.hp = p.stats.maxHp;
  p.target = null;
  p.lastCombatAt = -Infinity;
  resetCasting(p);
  teleportPlayer(zone, p, at.x, at.z, at.yaw);
  applyAura(zone, p, RESPAWN_AURA, snapshotAttacker(p), zone.now);
  emitAt(zone, { e: 'respawn', id: p.id }, p.move.x, p.move.z);
}

export function runCorpses(zone: Zone): void {
  for (const e of zone.enemies.values()) if (e.state === 'dead' && zone.now >= e.corpseUntil) removeEntity(zone, e.id);
}
