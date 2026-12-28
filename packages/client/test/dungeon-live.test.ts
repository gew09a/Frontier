import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DUNGEONS, gateColliderOf, onSheet, sheetOfTier, trueX } from '@frontier/shared';
import { join, startServer, type Player, type TestServer } from './headless.ts';

/** The real client without a screen, in a dungeon of a real server. */
let server: TestServer, me: Player | null = null;
// Before the clock runs: with the machine full of other work the start alone has taken 47 seconds, and all that is asked below 7.
beforeAll(async () => { server = await startServer(40); }, 300_000);
afterAll(async () => { me?.close(); await server?.close(); });

describe('in a dungeon', () => {
  it('knows the doors as they stand, also after it has been put somewhere else inside', async () => {
    const p = me = await join(server, 'warrior'), id = 'drowned_abbey', def = DUNGEONS[id];
    p.dev({ k: 'dungeon', id });
    await p.until('the dungeon', () => p.core.state.zone === id && p.core.state.dungeon !== null);
    const last = def.rooms.at(-1)!.id, shut = (): string[] => def.gates.filter((g) => { const c = gateColliderOf(id, g.id); return p.core.session.world!.query(g.tier ? onSheet(g.x, sheetOfTier(def, g.tier)) : g.x, g.z, 1).includes(c); }).map((g) => g.id).sort();
    const said = (): string[] => def.gates.filter((g) => !p.core.state.dungeon!.open.includes(g.id)).map((g) => g.id).sort(), before = said();
    expect(shut()).toEqual(before); expect(before.length).toBeGreaterThan(0);
    p.dev({ k: 'dungeonAt', room: last, clear: true });
    await p.until('open doors', () => said().length < before.length); await p.run(300);
    expect(shut()).toEqual(said());
    // Released at a checkpoint, hauled through the air, back on the edge he fell from: the walls are built anew each time, and no news of the doors comes with it.
    const at = p.core.state.me!, was = p.core.session.world;
    p.dev({ k: 'teleport', x: trueX(at.x) + 1, z: at.z });
    await p.until('the jump', () => p.core.session.world !== was); await p.run(300);
    expect(shut()).toEqual(said());
    // And as it happens to everybody: dead, and released.
    const then = p.core.session.world, { world } = server as unknown as { world: { zones: Map<string, { def: { id: string }; players: Map<number, unknown> }> } }, z = [...world.zones.values()].find((q) => q.def.id === id)!;
    const { die } = await import(/* @vite-ignore */ new URL('../../server/src/sim/combat/death.ts', import.meta.url).href) as { die(zone: unknown, who: unknown, by: null): void };
    die(z, [...z.players.values()][0], null); await p.until('death', () => p.core.state.me!.state === 'dead');
    p.core.session.send({ t: 'respawn' }); await p.until('the release', () => p.core.state.me!.state !== 'dead' && p.core.session.world !== then); await p.run(300);
    expect(shut()).toEqual(said()); expect(said().length).toBeLessThan(before.length);
  }, 60_000);
});
