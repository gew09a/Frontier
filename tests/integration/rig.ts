import { FRONTIER, collisionForZone, type NodeState, type NodeStates } from '@frontier/shared';
import { openPersistence, type Persistence, type PersistenceOptions } from '../../packages/server/src/db/persistence.ts';
import { createPlayer, type PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { cleanup, freshName, sql } from './support.ts';

/** The database layer without a simulation: "ticks" happen when the test calls `saver.afterTick()`. */
export interface Rig { p: Persistence; logs: string[]; nodes: NodeStates; close(): Promise<string[]> }
export async function open(url: string, over: Partial<PersistenceOptions> = {}): Promise<Rig> {
  const logs: string[] = [];
  const p = await openPersistence({ databaseUrl: url, autoMigrate: true, giveUpMs: 60_000, flushCountersMs: 200, log: (l) => logs.push(l), ...over });
  let closed: Promise<string[]> | undefined;
  const close = (): Promise<string[]> => closed ??= p.close(10_000);
  cleanup(close);
  const loaded = (await p.world.load())!;
  return { p, logs, nodes: Object.fromEntries(loaded.nodes.map((n) => [n.id, { ...n }])) as NodeStates, close };
}
export const copy = (n: NodeState): NodeState => ({ ...n });
const collision = collisionForZone(FRONTIER);

let ids = 0;
export async function enter(p: Persistence, url: string, id?: string, account?: string): Promise<{ player: PlayerEntity; account: string }> {
  account ??= (await sql(url, 'insert into accounts (username, username_key, password_hash) values ($1, $1, $2) returning id', [`w${process.pid}x${++ids}`, 'x']))[0]!.id as string;
  id ??= (await p.characters.create(account, freshName('Hero'), 'warrior', 'frontier')).id;
  const c = (await p.characters.open(account, id))!;
  const player = createPlayer(++ids, c.name, c.classId, c.state.level, 0, 200, 0, collision);
  player.characterId = id;
  player.zoneId = 'frontier';
  player.self.xp = c.state.xp;
  player.inv = c.state.inv;
  player.bank = c.state.bank;
  player.quests = c.state.quests;
  p.saver.attach(player, c);
  return { player, account };
}
