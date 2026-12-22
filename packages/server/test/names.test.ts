import { ENEMIES, FRONTIER, NODES, NODE_IDS, SANDBOX } from '@frontier/shared';
import { createCharacterSchema } from '@frontier/shared/validation';
import { describe, expect, it } from 'vitest';
import { createWorld, tickWorld } from '../src/sim/world.ts';

/** Nobody may speak with the voice of the world, or of whoever runs it. */
const ok = (name: string): boolean => createCharacterSchema.safeParse({ name, classId: 'mage' }).success;

describe('names players cannot take', () => {
  it('are those of everybody who stands in the world, and of its places', () => {
    const world = createWorld([SANDBOX, FRONTIER], 7, 0);
    for (let i = 1; i <= 5; i++) tickWorld(world, i * 50);
    // Every town at a size at which people live there, and no enemy ground in the way.
    const living = world.living!, seen = new Set<string>();
    for (const zone of world.zones.values()) for (const e of zone.npcs.values()) seen.add(e.name);
    expect(seen.size).toBeGreaterThan(8);
    for (const name of [...seen, ...NODE_IDS.map((id) => NODES[id].name), ...Object.values(ENEMIES).map((e) => e.name), 'Town Crier', 'Rumor']) if (name.length <= 16) expect(ok(name), name).toBe(false);
    expect(living.states.dawnhold.tier).toBe(1);
  });
  it('are those of whoever runs the game, alone or with a name behind', () => {
    for (const name of ['GM', 'Admin', 'Moderator', 'System', 'Frontier', 'Server', 'GM Tom', 'Tom GM', 'GMTom', 'Admin-Tom', "Mod'Tom", 'Support Anna', 'Game Master', 'Dungeonmaster']) expect(ok(name), name).toBe(false);
  });
  it('are not to be had in disguise', () => {
    for (const name of ['town crier', 'TownCrier', 'Town-Crier', "T'own Crier", 'Tówn Crïer', 'To wn Cri er', 'Eider Maren', 'EIder Maren', 'EIder Maren', 'Elder  Maren', 'Rurnor', 'Аdmin', 'Αdmin', 'Vаrgoth', 'Morghuł', 'Ｇ Ｍ', 'G-M', 'Ad min', 'Sуstem', 'Dawnho1d'.replace('1', 'I')]) expect(ok(name), name).toBe(false);
  });
  it('leave everybody else alone', () => {
    for (const name of ['Tom', 'Maren', 'Elderberry', 'Modred', 'Adminah', 'Gmork', 'Systema', 'Devon', 'Elara Moss', "Mor'dan Vex", 'Žofie Ångström', 'Анна', 'Ελένη', 'Guardian', 'Crierson', 'Tester A', 'Bota', 'Stafford']) expect(ok(name), name).toBe(true);
  });
});
