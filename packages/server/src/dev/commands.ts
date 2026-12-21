import { randomUUID } from 'node:crypto';
import { CLASSES, INVENTORY_SIZE, ITEM_BASES, rollItem, type DevCommand, type Rarity, type ServerMsg } from '@frontier/shared';
import { removeAuras } from '../sim/combat/auras.ts';
import { die } from '../sim/combat/death.ts';
import { sendInventory } from '../sim/combat/loot.ts';
import { resetCasting } from '../sim/combat/playerCasts.ts';
import { setLevel } from '../sim/combat/progression.ts';
import { livingEnemy } from '../sim/combat/rules.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { spawnPoint } from '../sim/spawnPoint.ts';
import { resetEnemies } from '../sim/spawner.ts';
import { teleportPlayer } from '../sim/teleport.ts';
import { emitAt, type Zone } from '../sim/zone.ts';

type Notice = Extract<ServerMsg, { t: 'notice' }>;
const notice = (text: string, kind: Notice['kind'] = 'info'): Notice => ({ t: 'notice', text, kind });

/** Test and debugging shortcuts. The caller has already checked that dev commands are enabled. */
export function runDevCommand(zone: Zone, p: PlayerEntity, cmd: DevCommand): void {
  switch (cmd.k) {
    case 'scene': {
      if (cmd.id !== 'combat_sandbox') {
        p.outbox.push(notice(`Scene "${cmd.id}" arrives with the 9-node world (M4).`, 'error'));
        return;
      }
      resetEnemies(zone);
      restore(zone, p);
      const at = spawnPoint(zone, 0);
      teleportPlayer(zone, p, at.x, at.z, at.yaw);
      p.outbox.push(notice('Scene: combat sandbox'));
      return;
    }
    case 'teleport':
      teleportPlayer(zone, p, cmd.x, cmd.z);
      return;
    case 'heal':
      restore(zone, p);
      p.outbox.push(notice('Restored.'));
      return;
    case 'resetZone':
      resetEnemies(zone);
      p.outbox.push(notice('Enemies reset.'));
      return;
    case 'god':
      p.god = cmd.on;
      p.outbox.push(notice(cmd.on ? 'God mode on.' : 'God mode off.'));
      return;
    case 'level':
      setLevel(zone, p, cmd.level);
      p.self.xp = 0;
      return;
    case 'giveItem': {
      if (!Object.hasOwn(ITEM_BASES, cmd.base)) { p.outbox.push(notice(`Unknown item "${cmd.base}".`, 'error')); return; }
      if (p.inv.bag.length >= INVENTORY_SIZE) { p.outbox.push(notice('Your bag is full.', 'error')); return; }
      const rarities: Rarity[] = ['common', 'uncommon', 'rare', 'epic'];
      const item = rollItem(cmd.base, cmd.ilvl, rarities[Math.floor(zone.rng() * rarities.length)]!, zone.rng, randomUUID());
      p.inv = { ...p.inv, bag: [...p.inv.bag, item] };
      emitAt(zone, { e: 'loot', items: [item] }, p.move.x, p.move.z, p.id);
      sendInventory(p);
      return;
    }
    case 'kill': {
      const e = livingEnemy(zone, cmd.id);
      if (!e) { p.outbox.push(notice('No such living enemy.', 'error')); return; }
      // Through the front door: loot, XP and respawn behave exactly like a real kill.
      e.credit.add(p.id);
      die(zone, e, p.id);
    }
  }
}

/** Full health and resources, no cooldowns, no lingering effects, back among the living. */
function restore(zone: Zone, p: PlayerEntity): void {
  if (p.state === 'dead') {
    p.state = 'idle';
    emitAt(zone, { e: 'respawn', id: p.id }, p.move.x, p.move.z);
  }
  removeAuras(zone, p, (a) => a.def.harmful);
  p.hp = p.stats.maxHp;
  // Rage is earned in combat; mana and focus are what "full" means for everyone else.
  const { regenOoc, start } = CLASSES[p.classId].resource;
  p.self.res = regenOoc > 0 ? p.self.mres : Math.max(p.self.res, start);
  resetCasting(p);
}
