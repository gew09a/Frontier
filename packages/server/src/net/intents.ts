import type { ClientMsg } from '@frontier/shared';
import { isForDesk, runDevCommand } from '../dev/commands.ts';
import type { Desk } from '../dev/desk.ts';
import { describeDev, mayRun, refusal, type DevRights } from '../dev/own.ts';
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
  desk: Desk;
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
  // Whoever looks over somebody's shoulder has no hands there.
  if (!player.own?.watching && queueAction(player.control, msg, now) || msg.t !== 'cast') return;
  player.outbox.push({ t: 'castResult', req: msg.req, ok: false, reason: 'casting' });
};

/** Has the owner of the game told this one to be quiet for a while? Then that is all that comes of it. */
const isQuiet = ({ desk, player }: IntentContext): boolean => {
  const min = desk.quiet(player);
  if (min > 0) player.outbox.push({ t: 'notice', text: `You cannot write to anybody for ${min === 1 ? 'another minute' : `another ${min} minutes`}.`, kind: 'error' });
  return min > 0;
};
/** These take the one who gives them somewhere: he no longer looks over anybody's shoulder then. */
const GOES: ReadonlySet<string> = new Set(['goto', 'teleport', 'dungeon', 'dungeonAt', 'page', 'ready', 'find', 'toPoint', 'person:goto', 'person:bring', 'fly']);

/**
 * What each validated intent does between ticks. Handlers only record what the player wants;
 * the simulation acts on it during the next tick, so nothing here can change the world mid-tick.
 */
const HANDLERS: Handlers = {
  input: ({ player, now }, msg) => enqueueCommands(player.control, player.own?.watching ? msg.c.map(([seq, , , yaw]) => [seq, 0, 0, yaw, 0]) : msg.c, now),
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
  front: act,
  proving: ({ world, player }, msg) => zoneOf(world, player).proving?.ask(player, msg),
  skin: act,
  civic: act,
  talents: act,
  respec: act,
  bar: act,
  chat: (ctx, msg) => {
    const { world, player, broadcastChat } = ctx, text = spoken(msg.text);
    if (!text || isQuiet(ctx)) return;
    broadcastChat(player, text);
    // The same words over his head: they are kept from the same people, also from one who looks in from another land (dev/desk.ts).
    const not = new Set<number>(); for (const z of world.zones.values()) for (const o of z.players.values()) if (isMuted(world, player, o)) not.add(o.id);
    emitAt(zoneOf(world, player), { e: 'say', id: player.id, text }, player.move.x, player.move.z, null, not);
  },
  party: (ctx, msg) => { if (msg.cmd.k !== 'say' || !isQuiet(ctx)) partyCommand(ctx.world, ctx.player, msg.cmd); },
  partyMark: ({ world, player }, msg) => markCommand(world, player, msg.cmd),
  friend: ({ friends, player }, msg) => friends.command(player, msg.cmd),
  whisper: (ctx, msg) => { if (!isQuiet(ctx)) ctx.friends.whisper(ctx.player, msg.to, msg.text); },
  barter: ({ barter, player }, msg) => barter.command(player, msg.cmd),
  dev: ({ world, player, now, dev, desk, log }, { cmd }) => {
    if (!mayRun(dev, cmd.k)) {
      const why = refusal(dev, cmd.k);
      if (why) player.outbox.push({ t: 'notice', text: why, kind: 'error' });
      return;
    }
    if (GOES.has(cmd.k === 'person' ? `person:${cmd.do}` : cmd.k)) desk.stopWatching(player);
    // Takes off on the step the key was pressed on, so that the client can do the same at once.
    if (cmd.k === 'fly') return void queueAction(player.control, { t: 'fly', on: cmd.on ?? null, seq: Math.min(cmd.seq ?? 0, player.control.receivedSeq) }, now);
    // On a server where others play it can be read afterwards what came out of nowhere.
    if (dev === 'own' && !(cmd.k === 'accounts' && cmd.again)) log(`[dev] ${player.name}: ${describeDev(cmd)}${desk.whom(cmd)}`);
    if (isForDesk(cmd)) desk.run(player, cmd); else runDevCommand(world, player, cmd);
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
