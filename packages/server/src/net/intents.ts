import type { ClientMsg } from '@frontier/shared';
import { runDevCommand } from '../dev/commands.ts';
import { enqueueCommands, queueAction, type ActionIntent } from '../sim/control.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { emitAt, type Zone } from '../sim/zone.ts';

export interface IntentContext {
  zone: Zone;
  player: PlayerEntity;
  now: number;
  devCommands: boolean;
  /** Say something to every connected player. */
  broadcastChat(from: string, text: string): void;
}

/** `join` and `ping` are connection business and are handled by the gateway. */
type PlayerIntent = Exclude<ClientMsg, { t: 'join' } | { t: 'ping' }>;
type Handlers = { [T in PlayerIntent['t']]: (ctx: IntentContext, msg: Extract<PlayerIntent, { t: T }>) => void };

/** Actions wait their turn behind the movement commands sent before them (see sim/actions.ts). */
const act = ({ player, now }: IntentContext, msg: ActionIntent): void => {
  if (queueAction(player.control, msg, now) || msg.t !== 'cast') return;
  player.outbox.push({ t: 'castResult', req: msg.req, ok: false, reason: 'casting' });
};
/** Quests and people to talk to arrive with the world (M4). */
const later = (): void => {};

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
  destroyItem: act,
  respawn: act,
  chat: ({ zone, player, broadcastChat }, msg) => {
    // Control, zero-width and bidi-override characters: invisible, and only good for spoofing.
    const text = msg.text.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim();
    if (!text) return;
    broadcastChat(player.name, text);
    emitAt(zone, { e: 'say', id: player.id, text }, player.move.x, player.move.z);
  },
  dev: ({ zone, player, devCommands }, msg) => {
    if (devCommands) runDevCommand(zone, player, msg.cmd);
    else player.outbox.push({ t: 'notice', text: 'Dev commands are disabled on this server.', kind: 'error' });
  },
  interact: later,
  quest: later,
};

export function applyIntent(ctx: IntentContext, msg: PlayerIntent): void {
  // The mapped type above guarantees the pairing; TypeScript cannot follow it through the index.
  (HANDLERS[msg.t] as (ctx: IntentContext, msg: PlayerIntent) => void)(ctx, msg);
}
