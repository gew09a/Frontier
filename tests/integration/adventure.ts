import { ABILITIES, NODES, type InventoryState, type NodeId, type WireNode, type WireQuest } from '@frontier/shared';
import { expect } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { play, ready, sleep, spawnServer, type ChildServer, type Hero } from './support.ts';

/**
 * A player who achieves something on a real server process that is about to die. Shared by the
 * restart tests: restart.test.ts (characters) and restart-world.test.ts (the living world).
 */
export interface Progress { level: number; xp: number; inv: InventoryState; x: number; z: number }
export const inventory = (b: Bot): InventoryState => {
  let inv: InventoryState | null = null;
  for (const m of b.messages) if (m.t === 'welcome' || m.t === 'inv') inv = m.inv;
  return inv!;
};
export const progress = (b: Bot): Progress => ({ level: b.me.lvl, xp: b.self.xp, inv: inventory(b), x: b.server!.x, z: b.server!.z });
export const dev = (b: Bot, cmd: Extract<Parameters<Bot['send']>[0], { t: 'dev' }>['cmd']): void => b.send({ t: 'dev', cmd });

/** A real fight with real buttons, up to the last blow. */
async function fightSkirmisher(b: Bot): Promise<void> {
  const foe = [...b.entities.values()].filter((e) => e.d === 'skirmisher' && e.st !== 'dead').sort((p, q) => Math.hypot(p.x - b.me.x, p.z - b.me.z) - Math.hypot(q.x - b.me.x, q.z - b.me.z))[0]!;
  const before = b.events.filter((e) => e.e === 'xp').length;
  b.send({ t: 'target', id: foe.id });
  const limit = Date.now() + 45_000;
  while (b.entities.has(foe.id) && b.entities.get(foe.id)!.st !== 'dead') {
    if (Date.now() > limit) throw new Error(`the fight takes forever: ${JSON.stringify([b.me, b.entities.get(foe.id)])}`);
    const e = b.entities.get(foe.id)!;
    if (Math.hypot(e.x - b.predicted.x, e.z - b.predicted.z) > 2.2) b.moveToward(e.x, e.z);
    else {
      b.stop();
      b.input.yaw = Math.atan2(e.x - b.predicted.x, e.z - b.predicted.z);
      if (!b.self.auto) b.send({ t: 'auto', on: true });
      const press = (['savage_strike', 'cleave'] as const).find((a) => b.self.res >= ABILITIES[a]!.cost && !b.self.cds[a]);
      if (press && b.self.gcdEnd < b.serverNow()) b.cast(press, foe.id);
    }
    await sleep(100);
  }
  b.stop();
  await b.waitFor('experience', () => b.events.filter((e) => e.e === 'xp').length > before);
}

/** Kill, loot, equip, level up, move: all of it on the training ground, where the enemies stand close together. */
export async function adventure(b: Bot, fight = true): Promise<void> {
  dev(b, { k: 'scene', id: 'combat_sandbox' });
  await b.waitFor('enemies', () => [...b.entities.values()].filter((e) => e.k === 'enemy' && e.d !== 'cinderling').length === 7 && b.entities.has(b.id));
  // Win or lose is not the question here: a second enemy joining in must not decide this test.
  dev(b, { k: 'god', on: true });
  if (fight) {
    await fightSkirmisher(b);
    expect(b.self.xp).toBeGreaterThan(0);
  }

  // The champion always drops two items and is worth more than a level. Killing him takes three people, or a debug command.
  const boss = [...b.entities.values()].find((e) => e.d === 'champion')!;
  // Of his own level, as anybody is who gets that far: what he drops asks for it.
  dev(b, { k: 'level', level: 5 });
  dev(b, { k: 'teleport', x: boss.x, z: boss.z + 3 });
  dev(b, { k: 'kill', id: boss.id });
  await b.waitFor('the champion to drop something', () => b.entities.get(boss.id)?.loot === true && b.me.lvl >= 5);
  b.send({ t: 'loot', id: boss.id });
  await b.waitFor('loot', () => b.events.some((e) => e.e === 'loot'));
  // Nobody changes clothes in a fight: first whoever else has come running.
  const [first] = inventory(b).bag;
  for (let i = 0; i < 25 && !Object.values(inventory(b).gear).some((g) => g?.uid === first!.uid); i++) {
    for (const e of b.entities.values()) if (e.k === 'enemy' && e.st === 'combat') dev(b, { k: 'kill', id: e.id });
    await sleep(120);
    b.send({ t: 'equip', uid: first!.uid });
    await sleep(120);
  }
  await b.waitFor('the item to be worn', () => Object.values(inventory(b).gear).some((i) => i?.uid === first!.uid));
  dev(b, { k: 'teleport', x: 2, z: 11 });
  await b.waitFor('arrival', () => Math.abs(b.server!.z - 11) < 0.01);
}

export const start = async (db: string, env: Record<string, string> = {}): Promise<{ child: ChildServer; http: string; url: string; api: Awaited<ReturnType<typeof ready>>['api'] }> => {
  const child = spawnServer({ DATABASE_URL: db, ...env });
  return { child, ...(await ready(child)) };
};
/** Same login as before the restart: tokens survive it too. */
export const returnTo = async (db: string, hero: Hero, env?: Record<string, string>): Promise<Awaited<ReturnType<typeof start>> & { b: Bot }> => {
  const s = await start(db, env);
  return { ...s, b: await play(s.url, hero) };
};

/** The map as this player knows it: everything on joining, then what changed. */
export function worldOf(b: Bot): { day: number; nodes: Record<NodeId, WireNode> } {
  let day = 0;
  const nodes = {} as Record<NodeId, WireNode>;
  for (const m of b.messages) if (m.t === 'world') { day = m.day; for (const n of m.nodes) nodes[n.id] = n; }
  return { day, nodes };
}
export const quests = (b: Bot): WireQuest[] => { let log: WireQuest[] = []; for (const m of b.messages) if (m.t === 'quests') log = m.log; return log; };
export const questXp = (b: Bot): number => b.events.filter((e) => e.e === 'xp' && e.reason === 'quest').length;

/** Changes the map in every way there is, turns one quest in to the elder of Dawnhold and leaves another half done. */
export async function shapeTheWorld(b: Bot): Promise<void> {
  await b.waitFor('the map', () => Object.keys(worldOf(b).nodes).length === 9);
  dev(b, { k: 'god', on: true });
  dev(b, { k: 'setNode', node: 'stonewake', owner: 'player', tier: 3 });
  dev(b, { k: 'setNode', node: 'ashen_ford', owner: 'ai', stronghold: 2 });
  dev(b, { k: 'setNode', node: 'millbrook', ruined: true });
  dev(b, { k: 'advanceDays', days: 2 });
  dev(b, { k: 'addNodeXp', node: 'amberfield', amount: 33 });
  await b.waitFor('the new map', () => { const { nodes: n } = worldOf(b); return n.stonewake.tier === 3 && n.ashen_ford.stronghold === 2 && n.millbrook.ruined && n.amberfield.xp > 0; });
  await turnIn(b, 'cull:dawnhold', 6);
  dev(b, { k: 'quest', id: 'cull:amberfield', progress: 3 });
  await b.waitFor('the second quest', () => quests(b).some((q) => q.def.id === 'cull:amberfield' && q.progress === 3));
}
/** Go and stand in front of the elder of a town. */
export async function elder(b: Bot, node: NodeId = 'dawnhold'): Promise<number> {
  const town = NODES[node];
  const here = () => [...b.entities.values()].find((e) => e.d === 'elder' && Math.hypot(e.x - town.x, e.z - town.z) < town.radius);
  dev(b, { k: 'teleport', x: town.x, z: town.z + 8 });
  await b.waitFor('the elder', () => here() !== undefined);
  const { x, z } = here()!;
  // Every teleport makes the client forget who is around, so wait until they are back in sight.
  dev(b, { k: 'teleport', x, z: z + 2 });
  await b.waitFor('standing in front of them', () => Math.hypot(x - b.server!.x, z - b.server!.z) < 4 && here() !== undefined);
  return here()!.id;
}
export async function turnIn(b: Bot, id: string, progress: number): Promise<void> {
  dev(b, { k: 'quest', id, progress });
  await b.waitFor('the quest to be done', () => quests(b).some((q) => q.def.id === id && q.status === 'ready'));
  await elder(b);
  const before = questXp(b);
  b.send({ t: 'quest', action: 'turnin', questId: id });
  await b.waitFor('the reward', () => questXp(b) === before + 1);
}
