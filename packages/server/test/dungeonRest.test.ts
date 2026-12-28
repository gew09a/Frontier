import { afterEach, describe, expect, it } from 'vitest';
import { DUNGEONS, SANDBOX, playedOf, type DungeonId } from '@frontier/shared';
import { die, respawn } from '../src/sim/combat/death.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { removeEntity } from '../src/sim/zone.ts';
import { happen, runPending } from '../src/world/instances/script.ts';
import { partyCommand } from '../src/world/party/parties.ts';

/**
 * Whoever has fallen gets up at a checkpoint, with his back to nobody: a boss sets it, and the pack behind him is still up. Holds for every
 * dungeon in shared/src/dungeons/list.ts, for one, three and five, because a party meets more people on the same spot.
 */
let world: World | undefined;
afterEach(() => { world = undefined; });
const QUIET_MS = 25_000;

describe('where one gets up again', () => {
  for (const id of Object.keys(DUNGEONS) as DungeonId[]) it.each([1, 3, 5])(`${id}: nobody comes, however long %i of us stand there`, (n) => {
    const def = playedOf(DUNGEONS[id]), came: string[] = [];
    for (const c of def.checkpoints) {
      const w = world = createWorld([{ ...SANDBOX, spawns: [] }], 3, 1000), run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { tickWorld(w, w.now + 50); each?.(); } };
      // Of the lowest level it is meant for: one is seen from furthest away then.
      const all = Array.from({ length: n }, (_, i) => { const p = spawnPlayer(w.startZone, `P${i}`, (['warrior', 'mage', 'ranger'] as const)[i % 3]!); setLevel(w.startZone, p, def.levels[0]); recalcStats(p); p.hp = p.stats.maxHp; return p; });
      for (const p of all.slice(1)) { partyCommand(w, all[0]!, { k: 'invite', name: p.name }); partyCommand(w, p, { k: 'accept' }); }
      for (const p of all) movePlayer(w, p, id);
      run(100);
      const zone = zoneOf(w, all[0]!), life = zone.dungeon!;
      // Everything done that opens the way there, and not one of those who stand about on it.
      life.inRoom(c.id, true);
      // The way can be open before the checkpoint is set: whatever sets it has happened too.
      const by = def.rules.find((r) => r.do.some((a) => a.t === 'checkpoint' && a.id === c.id));
      if (life.point !== c && by) {
        const run = life.bosses.get(by.on.split(':')[1]!);
        if (run) { run.state = 'down'; if (run.entity !== null) removeEntity(zone, run.entity); run.entity = null; }
        happen(life, by.on);
        runPending(life);
      }
      expect(life.checkpoint, `${id} ${c.id}`).toMatchObject({ x: c.x, z: c.z });
      for (const p of all) { die(zone, p, null); respawn(zone, p); }
      for (const p of all) expect(Math.hypot(p.move.x - c.x, p.move.z - c.z), `${id} ${c.id}`).toBeLessThan(5);
      const seen = new Set<string>();
      run(QUIET_MS, () => { for (const e of zone.enemies.values()) if (e.state !== 'dead' && all.some((p) => e.threat.entries.has(p.id))) seen.add(`${e.post?.pack ?? e.post?.boss ?? e.post?.of ?? ''} ${e.def.id}`); });
      for (const who of seen) came.push(`${c.id}: ${who.trim()}`);
    }
    expect(came).toEqual([]);
  }, 120_000);
});
