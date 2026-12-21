import type { DevCommand, ServerMsg } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { resetEnemies } from '../sim/spawner.ts';
import { teleportPlayer } from '../sim/teleport.ts';
import { spawnPoint } from '../sim/world.ts';
import type { Zone } from '../sim/zone.ts';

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
      restore(p);
      const at = spawnPoint(zone, 0);
      teleportPlayer(zone, p, at.x, at.z, at.yaw);
      p.outbox.push(notice('Scene: combat sandbox'));
      return;
    }
    case 'teleport':
      teleportPlayer(zone, p, cmd.x, cmd.z);
      return;
    case 'heal':
      restore(p);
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
    case 'giveItem':
    case 'kill':
      p.outbox.push(notice(`"${cmd.k}" arrives with combat (M2).`, 'error'));
  }
}

function restore(p: PlayerEntity): void {
  p.hp = p.stats.maxHp;
  p.self.res = p.self.mres;
}
