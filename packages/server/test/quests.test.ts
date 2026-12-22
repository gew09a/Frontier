import { CARRY_SPEED, FRONTIER, INVENTORY_SIZE, MAX_ACTIVE_QUESTS, NODES, PLAYER_SPEED, QUEST_COOLDOWN_MS, SANDBOX, nodePoints, rollItem, type NodeId, type QuestOffer, type ServerMsg, type WireQuest } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { setNode } from '../src/dev/worldCommands.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { die } from '../src/sim/combat/death.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { NpcEntity } from '../src/sim/entities.ts';
import { movePlayer } from '../src/sim/world.ts';
import { elderBusiness } from '../src/world/questGiver.ts';
import { interactMeta } from '../src/world/interact.ts';
import type { WorldStore } from '../src/world/types.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';

const saves: (readonly string[])[] = [];
const store: WorldStore = { load: () => Promise.resolve(null), save: (_, characters = []) => { saves.push(characters); }, count: () => {} };

function setup(): { a: Arena; s: SimPlayer } {
  const a = createArena(FRONTIER, 3, { store });
  const s = a.join('warrior', NODES.dawnhold.x + 1, NODES.dawnhold.z + 4);
  s.p.characterId = 'hero';
  a.run(100);
  return { a, s };
}
const npc = (a: Arena, node: NodeId, role: NpcEntity['role']): NpcEntity => [...a.zone.npcs.values()].find((e) => e.node === node && e.role === role)!;
function goTo(a: Arena, s: SimPlayer, e: NpcEntity): void {
  s.p.move.x = e.move.x + 1.2; s.p.move.z = e.move.z + 1.2;
  a.zone.grid.update(s.p);
  a.run(50);
}
const last = <T extends ServerMsg['t']>(s: SimPlayer, t: T): Extract<ServerMsg, { t: T }> | undefined => s.messages.findLast((m): m is Extract<ServerMsg, { t: T }> => m.t === t);
const offers = (s: SimPlayer): Record<string, QuestOffer['status']> => Object.fromEntries(last(s, 'offers')!.quests.map((q) => [q.def.id, q.status]));
const log = (s: SimPlayer): WireQuest[] => last(s, 'quests')?.log ?? [];
const notices = (s: SimPlayer): string[] => s.messages.flatMap((m) => (m.t === 'notice' ? [m.text] : []));
function kill(a: Arena, s: SimPlayer, node: NodeId, n: number): void {
  for (const e of [...a.zone.enemies.values()].filter((x) => x.slot?.spawn.node === node && x.state !== 'dead').slice(0, n)) { e.credit.add(s.p.id); die(a.zone, e, s.p.id); }
  a.run(50);
}

describe('taking and handing in', () => {
  it('runs a cull from offer to reward', () => {
    const { a, s } = setup();
    const elder = npc(a, 'dawnhold', 'elder');
    goTo(a, s, elder);
    expect(interactMeta(a.zone, s.p, elder)).toEqual({ use: 'talk', usable: true, ms: 0, quest: 'available', mark: '!' });
    s.do({ t: 'interact', id: elder.id });
    a.run(50);
    expect(last(s, 'offers')).toMatchObject({ npc: elder.id, node: 'dawnhold' });
    expect(offers(s)).toEqual({ 'cull:dawnhold': 'available', 'supply:dawnhold': 'available' });
    s.do({ t: 'quest', action: 'accept', questId: 'cull:dawnhold' });
    a.run(50);
    expect(offers(s)['cull:dawnhold']).toBe('active');
    expect(log(s)).toMatchObject([{ progress: 0, status: 'active', goal: null }]);
    // Kills elsewhere do not count.
    kill(a, s, 'highmoor', 3);
    expect(s.p.quests.active[0]!.progress).toBe(0);
    s.do({ t: 'quest', action: 'turnin', questId: 'cull:dawnhold' });
    a.run(50);
    expect(notices(s)).toContain('That quest is not finished yet.');

    kill(a, s, 'dawnhold', 6);
    const giver = nodePoints('dawnhold').giver;
    expect(log(s)).toMatchObject([{ progress: 6, status: 'ready', goal: { x: giver.x, z: giver.z } }]);
    expect(elderBusiness(a.world.living!, s.p, 'dawnhold')).toBe('ready');
    const xp = s.p.self.xp, level = s.p.level, town = a.world.living!.states.dawnhold.xp;
    saves.length = 0;
    s.do({ t: 'quest', action: 'turnin', questId: 'cull:dawnhold' });
    a.run(50);
    expect(s.p.quests.active).toEqual([]);
    expect(s.p.level > level || s.p.self.xp > xp).toBe(true);
    expect(a.world.living!.states.dawnhold.xp - town).toBe(60);
    // Character and town are saved together, in the tick of the reward.
    expect(saves).toEqual([['hero']]);
    expect(offers(s)['cull:dawnhold']).toBe('cooldown');
    s.do({ t: 'quest', action: 'accept', questId: 'cull:dawnhold' });
    a.run(QUEST_COOLDOWN_MS);
    expect(s.p.quests.active).toEqual([]);
    s.do({ t: 'quest', action: 'accept', questId: 'cull:dawnhold' });
    a.run(100);
    expect(s.p.quests.active).toHaveLength(1);
  });

  it('checks range, level, giver and the size of the log, and never in place of the client', () => {
    const { a, s } = setup();
    const ask = (action: 'accept' | 'turnin' | 'abandon', questId: string): void => { s.do({ t: 'quest', action, questId }); a.run(50); };
    s.p.move.x = 40;
    ask('accept', 'cull:dawnhold');
    expect(s.p.quests.active).toEqual([]);
    goTo(a, s, npc(a, 'dawnhold', 'elder'));
    ask('accept', 'cull:millbrook');
    ask('accept', 'raid:nowhere');
    expect(s.p.quests.active).toEqual([]);
    goTo(a, s, npc(a, 'stonewake', 'elder'));
    ask('accept', 'raid:stonewake');
    expect(notices(s)).toContain('You are not experienced enough for that yet.');
    s.p.level = 5;
    for (const [node, ids] of [['stonewake', ['raid', 'cull', 'supply']], ['highmoor', ['raid', 'cull', 'supply']]] as const) {
      goTo(a, s, npc(a, node, 'elder'));
      for (const kind of ids) ask('accept', `${kind}:${node}`);
    }
    expect(s.p.quests.active).toHaveLength(MAX_ACTIVE_QUESTS);
    expect(notices(s)).toContain(`You cannot follow more than ${MAX_ACTIVE_QUESTS} quests at once.`);
    // Handing in far away is refused, giving up is not.
    s.p.quests = { ...s.p.quests, active: s.p.quests.active.map((q) => (q.def.id === 'cull:stonewake' ? { ...q, progress: 6, status: 'ready' as const } : q)) };
    ask('turnin', 'cull:stonewake');
    expect(notices(s)).toContain('Stonewake is waiting to hear about that.');
    s.p.move.x = 0; s.p.move.z = 120;
    ask('turnin', 'cull:stonewake');
    expect(s.p.quests.active).toHaveLength(MAX_ACTIVE_QUESTS);
    ask('abandon', 'cull:highmoor');
    expect(s.p.quests.active).toHaveLength(MAX_ACTIVE_QUESTS - 1);
    // At an elder, giving up also refreshes the open dialog.
    goTo(a, s, npc(a, 'highmoor', 'elder'));
    expect(interactMeta(a.zone, s.p, npc(a, 'highmoor', 'elder'))).toMatchObject({ quest: 'available' });
    s.messages.length = 0;
    ask('abandon', 'raid:highmoor');
    expect(offers(s)).toMatchObject({ 'raid:highmoor': 'available' });
  });

  it('gives an item the class can use, and waits when the bag is full', () => {
    const { a, s } = setup();
    setNode(a.world.living!, { node: 'dawnhold', ruined: true });
    goTo(a, s, npc(a, 'dawnhold', 'elder'));
    s.do({ t: 'quest', action: 'accept', questId: 'reclaim:dawnhold' });
    a.run(50);
    s.p.quests = { ...s.p.quests, active: s.p.quests.active.map((q) => ({ ...q, progress: 8, status: 'ready' as const })) };
    s.p.inv = { ...s.p.inv, bag: Array.from({ length: INVENTORY_SIZE }, (_, i) => rollItem('charm', 1, 'common', () => 0.5, `b${i}`)) };
    s.do({ t: 'quest', action: 'turnin', questId: 'reclaim:dawnhold' });
    a.run(50);
    expect(s.p.quests.active).toHaveLength(1);
    s.p.inv = { ...s.p.inv, bag: s.p.inv.bag.slice(1) };
    s.do({ t: 'quest', action: 'turnin', questId: 'reclaim:dawnhold' });
    a.run(50);
    expect(s.p.quests.active).toEqual([]);
    expect(s.p.inv.bag).toHaveLength(INVENTORY_SIZE);
    expect(['sword', 'plate', 'charm', 'ember']).toContain(s.p.inv.bag.at(-1)!.base);
    expect(a.world.living!.states.dawnhold.xp).toBe(120);
  });
});

describe('supply runs', () => {
  function withSupplyQuest(): { a: Arena; s: SimPlayer; crate: NpcEntity; chest: NpcEntity } {
    const { a, s } = setup();
    goTo(a, s, npc(a, 'dawnhold', 'elder'));
    s.do({ t: 'quest', action: 'accept', questId: 'supply:dawnhold' });
    a.run(50);
    const to = s.p.quests.active[0]!.def.node;
    return { a, s, crate: npc(a, 'dawnhold', 'supply_crate'), chest: npc(a, to, 'storehouse_chest') };
  }

  it('lifts a crate through the cast bar, carries it slowly, and pays at the destination', () => {
    const { a, s, crate, chest } = withSupplyQuest();
    expect(log(s)[0]!.goal).toMatchObject({ x: crate.move.x, z: crate.move.z });
    expect(interactMeta(a.zone, s.p, crate)).toEqual({ use: 'take', usable: true, ms: 2000, quest: null, mark: null });
    expect(interactMeta(a.zone, s.p, chest)).toEqual({ use: null, usable: false, ms: 0, quest: null, mark: null });
    goTo(a, s, crate);
    s.do({ t: 'interact', id: crate.id });
    a.run(50);
    expect(s.p.cast).toMatchObject({ abil: 'use_crate', target: crate.id });
    expect(a.events('castStart').at(-1)).toMatchObject({ src: s.p.id, abil: 'use_crate', target: crate.id });
    a.run(1900);
    expect(s.p.carrying).toBeNull();
    a.run(150);
    expect(s.p.carrying).toBe('supply:dawnhold');
    expect(s.p.cast).toBeNull();
    expect(last(s, 'quests')).toMatchObject({ carrying: 'supply:dawnhold', log: [{ goal: { x: chest.move.x, z: chest.move.z } }] });
    expect(s.p.wire.meta).toEqual({ carrying: true });
    s.input.mz = 1;
    a.run(500);
    expect(Math.hypot(s.p.move.vx, s.p.move.vz)).toBeCloseTo(PLAYER_SPEED * CARRY_SPEED, 3);
    s.halt();
    // Not here.
    goTo(a, s, npc(a, 'dawnhold', 'storehouse_chest'));
    s.do({ t: 'interact', id: npc(a, 'dawnhold', 'storehouse_chest').id });
    a.run(50);
    expect(notices(s)).toContain('This crate is meant for somewhere else.');
    goTo(a, s, chest);
    const before = a.world.living!.states[chest.node!].xp;
    s.do({ t: 'interact', id: chest.id });
    a.run(50);
    expect(s.p.carrying).toBeNull();
    expect(s.p.quests.active).toEqual([]);
    // Good news is in the log, not in a notice: the client tells it in its own way.
    expect(s.messages.some((m) => m.t === 'notice' && m.kind === 'quest')).toBe(false);
    expect(a.world.living!.states[chest.node!].xp).toBeGreaterThan(before);
    expect(s.p.wire.meta).toEqual({ carrying: false });
  });

  it('is interrupted by walking and by damage, and refused without the quest', () => {
    const { a, s, crate } = withSupplyQuest();
    goTo(a, s, crate);
    s.do({ t: 'interact', id: crate.id });
    a.run(500);
    s.input.mx = 1;
    a.run(50);
    expect(a.events('castStop').at(-1)).toMatchObject({ abil: 'use_crate', reason: 'moved' });
    s.halt();
    a.run(200);
    s.do({ t: 'interact', id: crate.id });
    a.run(500);
    const foe = [...a.zone.enemies.values()][0]!;
    damage(a.zone, snapshotAttacker(foe), s.p, { base: 1, coeff: 0, school: 'fire', abil: null, kind: 'direct' });
    a.run(50);
    expect(a.events('castStop').at(-1)).toMatchObject({ abil: 'use_crate', reason: 'interrupted', by: foe.id });
    a.run(3000);
    expect(s.p.carrying).toBeNull();
    s.do({ t: 'quest', action: 'abandon', questId: 'supply:dawnhold' });
    s.do({ t: 'interact', id: crate.id });
    a.run(50);
    expect(notices(s)).toContain('Nobody asked you to move these.');
  });

  it('drops the crate on death, on giving up and on leaving the map; the quest goes on', () => {
    const { a, s, crate } = withSupplyQuest();
    const lift = (): void => { goTo(a, s, crate); s.do({ t: 'interact', id: crate.id }); a.run(2200); expect(s.p.carrying).not.toBeNull(); };
    lift();
    die(a.zone, s.p, null);
    a.run(50);
    expect(s.p.carrying).toBeNull();
    expect(s.p.quests.active).toHaveLength(1);
    s.do({ t: 'respawn' });
    a.run(100);
    lift();
    s.do({ t: 'quest', action: 'abandon', questId: 'supply:dawnhold' });
    a.run(50);
    expect(s.p.carrying).toBeNull();
  });
});

describe('talking and travelling', () => {
  it('answers small talk only to the one who asked', () => {
    const { a, s } = setup();
    const v = npc(a, 'dawnhold', 'villager');
    goTo(a, s, v);
    s.do({ t: 'interact', id: v.id });
    a.run(50);
    expect(a.events('say')).toMatchObject([{ id: v.id }]);
  });

  it('moves between zones only out of combat and leaves the crate behind', async () => {
    const { createWorld, spawnPlayer, tickWorld } = await import('../src/sim/world.ts');
    const world = createWorld([SANDBOX, FRONTIER], 1, 1000, { start: 'frontier' });
    const p = spawnPlayer(world.startZone, 'Asta', 'mage');
    const stone = [...world.startZone.npcs.values()].find((e) => e.role === 'waystone')!;
    const { queueAction } = await import('../src/sim/control.ts');
    const step = (n: number): void => { for (let i = 0; i < n; i++) tickWorld(world, world.now + 50); };
    p.carrying = 'supply:dawnhold';
    p.lastCombatAt = world.now;
    step(1);
    queueAction(p.control, { t: 'interact', id: stone.id }, world.now);
    step(1);
    expect(p.zoneId).toBe('frontier');
    p.lastCombatAt = -Infinity;
    step(2);
    queueAction(p.control, { t: 'interact', id: stone.id }, world.now);
    step(1);
    expect(p).toMatchObject({ zoneId: 'sandbox', carrying: null, viewReset: true });
    expect(world.zones.get('sandbox')!.players.has(p.id)).toBe(true);
    expect(world.startZone.players.size).toBe(0);
    const back = [...world.zones.get('sandbox')!.npcs.values()].find((e) => e.role === 'waystone')!;
    p.move.x = back.move.x + 1; p.move.z = back.move.z;
    step(1);
    queueAction(p.control, { t: 'interact', id: back.id }, world.now);
    step(1);
    expect(p.zoneId).toBe('frontier');
    expect(movePlayer(world, p, 'sandbox')).toBe(true);
  });
});
