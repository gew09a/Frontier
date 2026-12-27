import { craftCommand } from '../world/crafts/dev.ts';
import { findCommand } from '../world/finds/dev.ts';
import { CLASSES, GOODS, isUnder, type DevCommand } from '@frontier/shared';
import { removeAuras } from '../sim/combat/auras.ts';
import { die } from '../sim/combat/death.ts';
import { sendInventory } from '../sim/combat/loot.ts';
import { resetCasting } from '../sim/combat/playerCasts.ts';
import { setLevel, setXpRate } from '../sim/combat/progression.ts';
import { livingEnemy } from '../sim/combat/rules.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { resetEnemies } from '../sim/spawner.ts';
import { teleportPlayer } from '../sim/teleport.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { emitAt, setOut, type Zone } from '../sim/zone.ts';
import { changePurse } from '../world/purse.ts';
import { forgetTalents, takeTree } from '../world/talents.ts';
import { tryPiece } from '../world/vale/pieces.ts';
import { tryWayside } from '../world/wayside/index.ts';
import { setTale } from '../world/vale/tales.ts';
import { learnAll } from '../world/vale/training.ts';
import { devDungeon, devDungeonAt } from '../world/instances/dev.ts';
import { makeReady } from './ready.ts';
import { goTo, hurry } from './placeCommands.ts';
import { toPage } from './pageCommand.ts';
import { runTownCommand } from './townCommands.ts';
import { runWarCommand } from './warCommands.ts';
import { giveItem, giveSet } from './gearCommands.ts';
import { enterScene, runWorldCommand } from './worldCommands.ts';

const note = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'info'): void => { p.outbox.push({ t: 'notice', text, kind }); };

/** Test and debugging shortcuts. The caller has already checked that dev commands are enabled. */
export function runDevCommand(world: World, p: PlayerEntity, cmd: DevCommand): void {
  const zone = zoneOf(world, p);
  switch (cmd.k) {
    case 'scene': {
      const text = enterScene(world, p, cmd.id);
      if (text.ok) restore(zoneOf(world, p), p);
      return note(p, text.message, text.ok ? 'info' : 'error');
    }
    case 'craft': return note(p, craftCommand(p, cmd));
    case 'find': case 'finds': return note(p, findCommand(zoneOf(world, p), p, cmd));
    case 'goto': { const r = goTo(world, p, cmd.to); return note(p, r.text, r.ok ? 'info' : 'error'); }
    case 'town': { const r = runTownCommand(world, p, cmd); return note(p, r.text, r.ok ? 'info' : 'error'); }
    case 'hold': { const r = runWarCommand(world, p, cmd); return note(p, r.text, r.ok ? 'info' : 'error'); }
    case 'ready': { const text = makeReady(world, p, cmd.level, cmd.tree, cmd.stay); restore(zoneOf(world, p), p); return note(p, text); }
    case 'page': { const r = toPage(world, p, cmd.n, cmd.land); if (r.ok) restore(zoneOf(world, p), p); return note(p, r.text, r.ok ? 'info' : 'error'); }
    case 'event': return note(p, tryWayside(zoneOf(world, p), p, cmd.name) ?? tryPiece(zoneOf(world, p), p, cmd.name));
    case 'xp': setXpRate(p, cmd.factor); return note(p, `${cmd.factor} times the experience, until you leave.`);
    case 'speed': return note(p, hurry(p, cmd.factor).text);
    // Handled where it waits for its step: net/intents.ts.
    case 'fly': return;
    case 'teleport':
      // On the big land the ground may have to be planted first.
      return zone.land && !isUnder(cmd.x) ? setOut(zone, { player: p, to: zone.def.id, at: { x: cmd.x, z: cmd.z, yaw: p.move.yaw } }) : teleportPlayer(zone, p, cmd.x, cmd.z);
    case 'dungeon': return devDungeon(world, p, cmd.id);
    case 'dungeonAt': return devDungeonAt(zone, p, cmd.room, cmd.clear === true);
    case 'heal':
      restore(zone, p);
      return note(p, 'Restored.');
    case 'god':
      p.god = cmd.on;
      return note(p, cmd.on ? 'God mode on.' : 'God mode off.');
    case 'level':
      setLevel(zone, p, cmd.level);
      p.self.xp = 0;
      return;
    case 'giveItem': return giveItem(zone, p, cmd);
    case 'giveSet': return giveSet(p, zone.rng, cmd);
    case 'giveGood':
      if (!Object.hasOwn(GOODS, cmd.id)) return note(p, `Unknown good "${cmd.id}".`, 'error');
      p.inv = changePurse(p.inv, 0, { [cmd.id]: cmd.n });
      return sendInventory(p);
    case 'coins':
      p.inv = changePurse(p.inv, cmd.amount);
      return sendInventory(p);
    case 'learnAll':
      learnAll(p, cmd.rank);
      return note(p, `Everything learned up to rank ${cmd.rank}.`);
    case 'respec': forgetTalents(zone, p); return note(p, 'All talent points are back.');
    case 'talentTree': { const why = takeTree(zone, p, cmd.tree, cmd.points); return note(p, why ?? 'Talents set.', why ? 'error' : 'info'); }
    case 'tale': return setTale(p, cmd.id, cmd.state, cmd.parts) ? undefined : note(p, `Unknown tale "${cmd.id}".`, 'error');
    case 'kill': {
      const e = livingEnemy(zone, cmd.id);
      if (!e) return note(p, 'No such living enemy.', 'error');
      // Through the front door: loot, XP and respawn behave exactly like a real kill.
      e.credit.add(p.id);
      return die(zone, e, p.id);
    }
    case 'resetZone':
      resetEnemies(zone);
      if (zone.living) runWorldCommand(zone.living, p, cmd);
      return note(p, 'Enemies reset.');
    default:
      if (!world.living) return note(p, 'There is no living world on this server.', 'error');
      return runWorldCommand(world.living, p, cmd);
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
