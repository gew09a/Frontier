import type { ClientMsg } from '@frontier/shared';
import { runDevCommand } from '../dev/commands.ts';
import { describeDev, mayRun, type DevRights } from '../dev/own.ts';
import { enqueueCommands, queueAction, type ActionIntent } from '../sim/control.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { emitAt } from '../sim/zone.ts';
import { markCommand } from '../world/party/marks.ts';
import { isMuted, partyCommand } from '../world/party/parties.ts';
import type { Barter } from './barter.ts';
import type { Friends } from './friends.ts';
import { spoken } from './spoken.ts';

export interface IntentContext {
  world: World;
  player: PlayerEntity;
  now: number;
  /** Which dev commands this player may give, and where those of the owner on a public server are written down. */
  dev: DevRights;
  log(line: string): void;
  /** Say something to every connected player. */
  broadcastChat(from: PlayerEntity, text: string): void;
  friends: Friends;
  barter: Barter;
}

/** `join` and `ping` are connection business and are handled by the gateway. */
type PlayerIntent = Exclude<ClientMsg, { t: 'join' } | { t: 'ping' }>;
type Handlers = { [T in PlayerIntent['t']]: (ctx: IntentContext, msg: Extract<PlayerIntent, { t: T }>) => void };

/** Actions wait their turn behind the movement commands sent before them (see sim/actions.ts). */
const act = ({ player, now }: IntentContext, msg: ActionIntent): void => {
  if (queueAction(player.control, msg, now) || msg.t !== 'cast') return;
  player.outbox.push({ t: 'castResult', req: msg.req, ok: false, reason: 'casting' });
};

/**
 * What each validated intent does between ticks. Handlers only record what the player wants;
 * the simulation acts on it during the next tick, so nothing here can change the world mid-tick.
 */
const HANDLERS: Handlers = {
  input: ({ player, now }, msg) => enqueueCommands(player.control, msg.c, now),
  cast: act,
  stopCast: act,
  auto: act,
  target: act,
  loot: act,
  equip: act,
  unequip: act,
  swapWorn: act,
  destroyItem: act,
  moveItem: act,
  sortBag: act,
  bank: act,
  respawn: act,
  way: act,
  find: act,
  craft: act,
  skin: act,
  civic: act,
  talents: act,
  respec: act,
  bar: act,
  chat: ({ world, player, broadcastChat }, msg) => {
    const text = spoken(msg.text);
    if (!text) return;
    broadcastChat(player, text);
    // The same words over his head: they are kept from the same people.
    const zone = zoneOf(world, player), not = new Set<number>(); for (const o of zone.players.values()) if (isMuted(world, player, o)) not.add(o.id);
    emitAt(zone, { e: 'say', id: player.id, text }, player.move.x, player.move.z, null, not);
  },
  party: ({ world, player }, msg) => partyCommand(world, player, msg.cmd),
  partyMark: ({ world, player }, msg) => markCommand(world, player, msg.cmd),
  friend: ({ friends, player }, msg) => friends.command(player, msg.cmd),
  whisper: ({ friends, player }, msg) => friends.whisper(player, msg.to, msg.text),
  barter: ({ barter, player }, msg) => barter.command(player, msg.cmd),
  dev: ({ world, player, now, dev, log }, msg) => {
    // Takes off on the step the key was pressed on, so that the client can do the same at once.
    if (!mayRun(dev, msg.cmd.k)) player.outbox.push({ t: 'notice', text: dev === 'none' ? 'Dev commands are disabled on this server.' : 'Not here: that would change the world for everybody.', kind: 'error' });
    else if (msg.cmd.k === 'fly') queueAction(player.control, { t: 'fly', on: msg.cmd.on ?? null, seq: Math.min(msg.cmd.seq ?? 0, player.control.receivedSeq) }, now);
    else {
      // On a server where others play it can be read afterwards what came out of nowhere.
      if (dev === 'own') log(`[dev] ${player.name}: ${describeDev(msg.cmd)}`);
      runDevCommand(world, player, msg.cmd);
    }
  },
  interact: act,
  quest: act,
  service: act,
  answer: act,
  trade: act,
  sellJunk: act,
  train: act,
  useGood: act,
  tool: act,
};

export function applyIntent(ctx: IntentContext, msg: PlayerIntent): void {
  // The mapped type above guarantees the pairing; TypeScript cannot follow it through the index.
  (HANDLERS[msg.t] as (ctx: IntentContext, msg: PlayerIntent) => void)(ctx, msg);
}
