import { moveItem } from '../world/bank.ts';
import { skin } from '../world/crafts/gather.ts';
import { craftAction } from '../world/crafts/make.ts';
import { chooseAtFind } from '../world/finds/meet.ts';
import { takeWay } from '../world/aldermark/ways.ts';
import { frontAsk } from '../world/frontline/settle.ts';
import { interact } from '../world/interact.ts';
import { questAction } from '../world/questGiver.ts';
import { consumeGood } from '../world/purse.ts';
import { dismount, getOff, mountUp } from '../world/riding.ts';
import { civic } from '../world/settlements/acts.ts';
import { useTool } from '../world/realm/tools.ts';
import { learnTalents, respec, setBar } from '../world/talents.ts';
import { answer, serve, taleAction } from '../world/vale/talk.ts';
import { sellJunk, trade } from '../world/vale/trade.ts';
import { learn } from '../world/vale/training.ts';
import { noteAction } from './activity.ts';
import { gearAction } from './combat/gear.ts';
import { lootCorpse } from './combat/loot.ts';
import { handleCast, handleStopCast } from './combat/playerCasts.ts';
import { respawn } from './combat/death.ts';
import { livingFoe } from './combat/rules.ts';
import type { PendingAction } from './control.ts';
import type { PlayerEntity } from './entities.ts';
import type { Zone } from './zone.ts';

const HANDS: ReadonlySet<PendingAction['msg']['t']> = new Set(['cast', 'auto', 'interact', 'useGood', 'fly', 'loot', 'tool', 'skin', 'craft', 'front'] as const);
/** Everything a player can do besides walking, executed in the order it was sent. */
export function runAction(zone: Zone, p: PlayerEntity, { msg, at }: PendingAction): void {
  noteAction(p, msg, at);
  // On a boat, a rope or a line one looks about, and has no hand free.
  if ((p.aboard || zone.duel?.watches(p.id)) && HANDS.has(msg.t)) return;
  switch (msg.t) {
    case 'cast': handleCast(zone, p, msg, at); break;
    case 'stopCast': handleStopCast(zone, p, at); break;
    case 'target':
      // An unknown id is a race with something that just despawned, not an error.
      if (msg.id === null || zone.entities.has(msg.id)) p.target = msg.id;
      break;
    case 'auto': p.self.auto = msg.on && p.state !== 'dead' && livingFoe(zone, p, p.target) !== null && getOff(zone, p); break;
    // Whoever falls in a match gets up with the others, when the round is over.
    case 'respawn': if (!zone.duel) respawn(zone, p); break;
    case 'loot': lootCorpse(zone, p, msg.id); break;
    case 'equip': case 'unequip': case 'swapWorn': case 'destroyItem': case 'moveItem': case 'sortBag': gearAction(zone, p, msg); break;
    case 'bank': moveItem(zone, p, msg.action, msg.uid); break;
    case 'interact': interact(zone, p, msg.id, at); break;
    case 'quest': msg.questId.startsWith('tale:') ? taleAction(zone, p, msg.action, msg.questId, msg.rewardChoice) : questAction(zone, p, msg.action, msg.questId); break;
    case 'tool': useTool(zone, p, msg.tale, msg.target); break;
    case 'service': serve(zone, p, msg.npc, msg.what); break;
    case 'answer': answer(zone, p, msg.npc, msg.tale, msg.goal); break;
    case 'trade': trade(zone, p, msg.action, msg.id, msg.n ?? 1); break;
    case 'sellJunk': sellJunk(zone, p); break;
    case 'train': learn(zone, p, msg.abil); break;
    case 'way': takeWay(zone, p, msg.to); break;
    case 'find': chooseAtFind(zone, p, msg.npc, msg.pick); break;
    case 'craft': craftAction(zone, p, msg, at); break;
    case 'skin': skin(zone, p, msg.id, at); break;
    case 'civic': civic(zone, p, msg.act); break;
    case 'fly': if (msg.on ?? p.mount === null) mountUp(zone, p); else dismount(zone, p); break;
    case 'useGood': consumeGood(zone, p, msg.id, at); break;
    case 'talents': learnTalents(zone, p, msg.talents); break;
    case 'respec': respec(zone, p); break;
    case 'front': frontAsk(zone, p, msg); break;
    case 'bar': setBar(p, msg.bar); break;
  }
}
