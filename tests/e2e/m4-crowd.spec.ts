import { expect, test } from '@playwright/test';
import { CLASS_IDS, NODES, roadExits } from '@frontier/shared';
import { createBot, type Bot } from '../bots/client.ts';
import { dev, inFrontier, setNode, travel } from './frontier.ts';
import { drawnFps, join, mark, read, since, snap, wsUrl } from './helpers.ts';
import { partner } from './partners.ts';

const BOTS = 24;

/**
 * How long a frame takes depends on who else is using this machine, so times are printed for a
 * person to judge and the test holds on to what does not: who is there, and how much is drawn.
 *
 * A raid on a citadel: 25 players and everything that lives there. A software renderer says nothing
 * about a graphics card, so this measures what the browser itself has to do per frame, plus the
 * draw calls it asks for.
 */
test('25 players storm a citadel and the frame stays cheap', async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  await join(page, { classId: 'warrior', name: 'Raider', scene: 'ai_stronghold' });
  await inFrontier(page);
  await dev(page, { k: 'level', level: 6 });
  await dev(page, { k: 'god', on: true });
  const { x, z, radius } = NODES.broken_spire;
  // Reinforcements do not appear among intruders and take their time, so wait outside and hurry them.
  await travel(page, x + Math.sin(roadExits.broken_spire[0]!) * 50, z + Math.cos(roadExits.broken_spire[0]!) * 50);
  await setNode(page, 'broken_spire', { owner: 'ai', stronghold: 3 });
  await dev(page, { k: 'resetZone' });
  await page.waitForFunction(({ x, z, radius }) => window.__GAME_DEBUG__!.entities.filter((e) => e.kind === 'enemy' && Math.hypot(e.x - x, e.z - z) < radius).length >= 12, { x, z, radius }, { timeout: 60_000 });

  const bots: Bot[] = [], stop: (() => void)[] = [];
  try {
    for (let i = 0; i < BOTS; i++) {
      const classId = CLASS_IDS[i % 3]!;
      const bot = await createBot({ url: wsUrl(baseURL), name: `Bot ${'ABCDEFGHIJKLMNOPQRSTUVWX'[i]}`, classId, sendEveryMs: 100 });
      bots.push(bot);
      bot.send({ t: 'dev', cmd: { k: 'scene', id: 'ai_stronghold' } });
      // Low enough that the garrison lasts longer than the measurement.
      bot.send({ t: 'dev', cmd: { k: 'level', level: 6 } });
      bot.send({ t: 'dev', cmd: { k: 'god', on: true } });
      bot.send({ t: 'dev', cmd: { k: 'teleport', x: x + Math.sin(i * 0.8) * 10, z: z + Math.cos(i * 0.8) * 10 } });
    }
    await dev(page, { k: 'teleport', x, z: z + 12 });
    for (const [i, bot] of bots.entries()) {
      stop.push(partner(bot, CLASS_IDS[i % 3]!, () => {
        let best: number | null = null, near = 40;
        for (const e of bot.entities.values()) {
          const d = Math.hypot(e.x - bot.predicted.x, e.z - bot.predicted.z);
          if (e.k === 'enemy' && e.st !== 'dead' && e.st !== 'evade' && d < near) { best = e.id; near = d; }
        }
        return best;
      }));
    }
    await page.waitForFunction((n) => window.__GAME_DEBUG__!.entities.filter((e) => e.kind === 'player' && e.hasView).length > n, BOTS);
    await page.evaluate(() => window.__GAME_DEBUG__!.look(Math.PI, 0.45));
    await page.waitForTimeout(6000);
    const t = await mark(page);
    await page.waitForTimeout(8000);
    const d = await read(page, (g) => ({
      cpu: g.cpu, fps: g.fps, draws: g.drawCalls, tris: g.triangles, net: g.net,
      players: g.entities.filter((e) => e.kind === 'player').length, enemies: g.entities.filter((e) => e.kind === 'enemy').length, fighting: g.entities.filter((e) => e.state === 'combat').length,
    }));
    const hits = (await since(page, t)).filter((e) => e.ev.e === 'dmg').length;
    const { sim, actors, env, modules } = d.cpu;
    const total = sim + actors + env + modules;
    const drawn = await drawnFps(page, 6000);
    console.log(`crowd: ${d.players} players, ${d.enemies} enemies, ${d.fighting} fighting, ${hits} hits in 8 s; js ${total.toFixed(1)} ms (sim ${sim.toFixed(1)}, actors ${actors.toFixed(1)}, env ${env.toFixed(1)}, ui+fx ${modules.toFixed(1)}), render ${d.cpu.render.toFixed(1)} ms, ${d.draws} draws, ${(d.tris / 1000).toFixed(0)}k tris, ${(d.net.bytesPerSec / 1024).toFixed(0)} kB/s`);
    console.log(`crowd: ${drawn.fps.toFixed(1)} fps with every frame drawn, on ${drawn.card}`);
    await snap(page, 'm4-crowd');
    expect(d.players).toBe(BOTS + 1);
    expect(d.enemies).toBeGreaterThan(20);
    expect(hits).toBeGreaterThan(50);
    expect(d.draws).toBeLessThan(300);
    expect(d.tris).toBeLessThan(900_000);
  } finally {
    for (const s of stop) s();
    await Promise.all(bots.map((b) => b.close()));
  }
});
