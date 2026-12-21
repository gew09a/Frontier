import type { ClientMsg } from '@frontier/shared';
import { runDevCommand } from '../dev/commands.ts';
import { enqueueCommands, queueAction } from '../sim/control.ts';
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

const later = (): void => {};

/**
 * What each validated intent does between ticks. Handlers only record what the player wants;
 * the simulation acts on it during the next tick, so nothing here can change the world mid-tick.
 */
const HANDLERS: Handlers = {
  input: ({ player, now }, msg) => enqueueCommands(player.control, msg.c, now),
  target: ({ zone, player }, msg) => {
    // An unknown id is a race with something that just despawned, not an error.
    if (msg.id === null || zone.entities.has(msg.id)) player.target = msg.id;
  },
  cast: ({ player, now }, msg) => {
    if (!queueAction(player.control, msg, now)) player.outbox.push({ t: 'castResult', req: msg.req, ok: false, reason: 'casting' });
  },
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
  // Combat and loot: M2. Quests: M4.
  stopCast: later,
  auto: later,
  interact: later,
  loot: later,
  equip: later,
  unequip: later,
  destroyItem: later,
  respawn: later,
  quest: later,
};

export function applyIntent(ctx: IntentContext, msg: PlayerIntent): void {
  // The mapped type above guarantees the pairing; TypeScript cannot follow it through the index.
  (HANDLERS[msg.t] as (ctx: IntentContext, msg: PlayerIntent) => void)(ctx, msg);
}
