import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { join, startServers, type Player, type TestServer } from './headless.ts';

/**
 * The awkward moments: finger timing around casts, leaps and jumps, against the real server.
 * Each player walks through its scenarios in order; latencies run side by side to save time.
 */
type Scenario = [name: string, play: (p: Player, rtt: number) => Promise<void>];

/** Fresh enemies, the player on open ground with the champion in sight and selected. */
async function reset(p: Player, rtt: number): Promise<void> {
  p.keys.forward = p.keys.right = 0;
  p.dev({ k: 'resetZone' }); p.dev({ k: 'heal' }); p.dev({ k: 'teleport', x: 0, z: 4 });
  await p.run(500 + rtt);
  const champion = [...p.core.state.entities.values()].find((e) => e.def === 'champion')!;
  p.core.intents.setTarget(champion.id);
  p.camera.yaw = Math.PI;
  await p.run(200);
  p.events.length = 0;
}
const mine = (p: Player, e: 'dmg') => p.of(e).filter((x) => x.src === p.core.state.selfId);

const MAGE: Scenario[] = [
  ['casts when the key is pressed a moment before the feet stop', async (p, rtt) => {
    await reset(p, rtt);
    p.keys.right = 1;
    await p.run(400);
    p.core.intents.castAbility('firebolt');
    expect(p.core.state.queued).toBe('firebolt');
    await p.run(90);
    p.keys.right = 0;
    await p.run(60);
    expect(p.core.state.cast?.abil).toBe('firebolt');
    await p.until('damage', () => mine(p, 'dmg').some((d) => d.abil === 'firebolt'), 5000);
    expect(p.count('local:rollback')).toBe(0);
  }],
  ['lets a spell finish when the step comes in its last moments', async (p, rtt) => {
    await reset(p, rtt);
    p.core.intents.castAbility('firebolt');
    // Well inside the 200 ms in which a step no longer breaks a spell: a machine that stands still for a tenth of a second counts the whole of it as walked.
    await p.until('the last 70 ms', () => (p.core.state.cast?.end ?? 0) - p.core.state.serverNow() < 70);
    p.keys.right = 1;
    await p.run(400);
    p.keys.right = 0;
    await p.until('damage', () => mine(p, 'dmg').some((d) => d.abil === 'firebolt'), 5000);
    expect(p.of('local:castEnd')).toEqual([{ e: 'local:castEnd', abil: 'firebolt', completed: true }]);
    expect(p.count('local:rollback')).toBe(0);
  }],
  ['cancels on an early step, gives the GCD back, and the next cast survives the late news', async (p, rtt) => {
    await reset(p, rtt);
    p.core.intents.castAbility('firebolt');
    await p.run(500);
    p.keys.right = 1;
    await p.run(60);
    p.keys.right = 0;
    expect(p.of('local:castEnd').at(-1)).toMatchObject({ completed: false });
    await p.run(50);
    p.core.intents.castAbility('firebolt');
    await p.run(700);
    // The stop of the first cast has arrived by now; it must not have touched this one.
    expect(p.core.state.cast?.abil).toBe('firebolt');
    await p.until('damage', () => mine(p, 'dmg').some((d) => d.abil === 'firebolt'), 5000);
    expect(mine(p, 'dmg').filter((d) => d.abil === 'firebolt' && d.kind === 'direct')).toHaveLength(1);
    expect(p.count('local:rollback')).toBe(0);
  }],
  ['Esc stops the cast on both sides', async (p, rtt) => {
    await reset(p, rtt);
    p.core.intents.castAbility('firebolt');
    await p.run(600);
    expect(p.core.intents.cancel()).toBe(true);
    expect(p.core.state.cast).toBeNull();
    await p.run(1600 + rtt);
    expect(mine(p, 'dmg').filter((d) => d.abil === 'firebolt')).toEqual([]);
    expect(p.core.state.targetId).not.toBeNull();
    expect(p.core.intents.cancel()).toBe(true);
    expect(p.core.state.targetId).toBeNull();
  }],
  ['Blink goes where the feet go, at once, and the server agrees to the centimetre', async (p, rtt) => {
    await reset(p, rtt);
    // Backing away from the target one looks at: that is the way out, not the way in.
    p.keys.forward = -1;
    await p.run(200);
    const from = { x: p.core.state.me!.x, z: p.core.state.me!.z }, foe = p.core.state.target!, away = Math.hypot(from.x - foe.x, from.z - foe.z);
    p.core.prediction.resetStats();
    p.core.intents.castAbility('blink');
    await p.run(200);
    p.keys.forward = 0;
    const jumped = Math.hypot(p.core.state.me!.x - from.x, p.core.state.me!.z - from.z);
    expect(jumped).toBeGreaterThan(9);
    expect(Math.hypot(p.core.state.me!.x - foe.x, p.core.state.me!.z - foe.z)).toBeGreaterThan(away + 7);
    await p.run(700 + rtt);
    expect(p.core.prediction.errorStats().max).toBeLessThan(0.02);
    expect(p.count('local:rollback')).toBe(0);
  }],
  ['heals fall back to yourself with an enemy selected', async (p, rtt) => {
    p.dev({ k: 'talentTree', tree: 'hearthkeeper' });
    await reset(p, rtt);
    p.dev({ k: 'god', on: false });
    p.core.intents.castAbility('arcane_mend');
    await p.until('a heal', () => p.count('heal') > 0, 5000);
    expect(p.of('heal')[0]).toMatchObject({ dst: p.core.state.selfId, abil: 'arcane_mend' });
    expect(p.core.state.target?.hostile).toBe(true);
    p.dev({ k: 'god', on: true });
  }],
];

const RANGER: Scenario[] = [
  ['mashing one key every 80 ms fires on every GCD and is never contradicted', async (p, rtt) => {
    await reset(p, rtt);
    let next = 0;
    await p.run(4300, () => {
      if (performance.now() < next) return;
      next = performance.now() + 80;
      p.core.intents.castAbility('quick_shot');
    });
    await p.run(600 + rtt);
    expect(p.count('local:rollback')).toBe(0);
    const shots = mine(p, 'dmg').filter((d) => d.abil === 'quick_shot').length;
    expect(shots).toBe(p.of('local:cast').filter((c) => c.abil === 'quick_shot').length);
    expect(shots).toBeGreaterThanOrEqual(5);
  }],
  ['Disengage leaps about 9 m on the spot and the server agrees to the centimetre', async (p, rtt) => {
    await reset(p, rtt);
    const from = { x: p.core.state.me!.x, z: p.core.state.me!.z };
    p.core.prediction.resetStats();
    p.core.intents.castAbility('disengage');
    await p.run(120);
    // Already on the way long before the server can have answered.
    expect(Math.hypot(p.core.state.me!.x - from.x, p.core.state.me!.z - from.z)).toBeGreaterThan(1.2);
    await p.run(900 + rtt);
    const to = p.core.state.me!;
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    expect(d).toBeGreaterThan(8.6);
    expect(d).toBeLessThan(9.9);
    expect(p.core.prediction.errorStats().max).toBeLessThan(0.02);
    expect(p.count('local:rollback')).toBe(0);
  }],
  ['shoots on the run, strafing and jumping, without losing a press', async (p, rtt) => {
    await reset(p, rtt);
    p.core.prediction.resetStats();
    // By the clock and not by frames, which take as long as they take on a busy machine.
    const start = performance.now(); let t = 0, jumps = 0;
    await p.run(4200, () => {
      t = (performance.now() - start) / (1000 / 60);
      // Tight circles with W + strafe (the pillars must stay out of the line of fire), regular
      // jumps, and a press as soon as the GCD allows.
      p.keys.forward = t % 40 < 20 ? 1 : -1;
      p.keys.right = t % 80 < 40 ? 1 : -1;
      if (t >= (jumps + 1) * 50) { jumps++; p.core.local.jump(); }
      const s = p.core.state;
      if (!s.queued && s.gcdEnd - s.serverNow() < 200) p.core.intents.castAbility('quick_shot');
    });
    p.keys.forward = p.keys.right = 0;
    await p.run(800 + rtt);
    const casts = p.of('local:cast').filter((c) => c.abil === 'quick_shot').length;
    expect(p.of('local:castFail'), 'local refusals').toEqual([]);
    expect(casts).toBeGreaterThanOrEqual(4);
    expect(p.count('local:rollback')).toBe(0);
    expect(mine(p, 'dmg').filter((d) => d.abil === 'quick_shot')).toHaveLength(casts);
    expect(p.count('local:jump')).toBeGreaterThan(2);
    expect(p.core.prediction.errorStats().avg).toBeLessThan(0.01);
  }],
];

const RUNS = [0, 120, 200].flatMap((rtt) => [['mage', rtt, MAGE], ['ranger', rtt, RANGER]] as const);

describe('edges', () => {
  let servers: Map<string, TestServer>;
  beforeAll(async () => { servers = await startServers(RUNS.map(([c, rtt]) => ({ key: `${c}|${rtt}`, simLatencyMs: rtt, simJitterMs: rtt > 0 ? 6 : 0 }))); }, 120_000);
  afterAll(async () => { for (const s of servers.values()) await s.close(); });
  it.concurrent.each(RUNS)('%s at %d ms round trip', async (classId, rtt, scenarios) => {
    const p = await join(servers.get(`${classId}|${rtt}`)!, classId, `Edge ${classId}`);
    p.dev({ k: 'level', level: 10 }); p.dev({ k: 'god', on: true });
    try {
      for (const [name, play] of scenarios) {
        try { await play(p, rtt); } catch (err) { throw new Error(`"${name}": ${err instanceof Error ? err.message : String(err)}\n${p.wire.slice(-16).join('\n')}`, { cause: err }); }
      }
    } finally { p.close(); }
  }, 60_000);
});
