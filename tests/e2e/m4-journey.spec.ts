import { expect, test, type Page } from '@playwright/test';
import { NODES, PLAYER_SPEED, TIER_XP, nodeLayout, nodePoints, roadExits } from '@frontier/shared';
import { approach, dev, inFrontier, newPlayer, node, photographFrom, setNode, travel, walkTo } from './frontier.ts';
import { closeWindows, mark, read, snap, waitEvent, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** The first evening of a new player, on a server that keeps everything. */
let game: PersistentGame;
let page: Page;
let errors: string[];
test.beforeAll(async ({ browser }) => {
  game = await startPersistentGame();
  page = await (await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1280, height: 720 } })).newPage();
  errors = watchErrors(page);
});
test.afterAll(async () => { await page?.close(); await game?.close(); });

const TOWN = NODES.dawnhold;

/** Fight like a player until `done`: walk up, face it, press what is ready. Distance is covered by teleport. */
async function fightUntil(done: () => Promise<boolean>, timeout = 150_000): Promise<void> {
  const end = Date.now() + timeout;
  while (!(await done())) {
    if (Date.now() > end) throw new Error(`gave up fighting: ${JSON.stringify(await read(page, (d) => ({ quests: d.quests, player: d.player, near: d.entities.slice(1, 5) })))}`);
    const far = await page.evaluate(({ x, z, influence }) => {
      const d = window.__GAME_DEBUG__!, p = d.player!;
      if (p.state === 'dead') { d.respawn(); return null; }
      const foes = d.entities.filter((e) => e.hostile && e.state !== 'dead' && e.state !== 'evade' && Math.hypot(e.x - x, e.z - z) < influence - 2);
      const e = foes.find((f) => f.target === p.id) ?? foes[0];
      if (!e) return { x, z: z + 40 };
      if (e.distance > 14) return { x: e.x + (p.x - e.x) * (7 / e.distance), z: e.z + (p.z - e.z) * (7 / e.distance) };
      const dx = e.x - p.x, dz = e.z - p.z;
      if (d.target?.id !== e.id) d.setTarget(e.id);
      d.look(Math.atan2(dx, dz));
      if (e.distance > 2.4) d.setMove(dx / e.distance, dz / e.distance); else d.setMove(0, 0);
      if (!p.auto) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', bubbles: true }));
      for (const a of ['savage_strike', 'shield_slam', 'cleave']) if (!d.cooldowns[a] && d.gcdRemaining === 0) d.castAbility(a);
      return null;
    }, { x: TOWN.x, z: TOWN.z, influence: TOWN.influence });
    if (far) await travel(page, far.x, far.z);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
}

/** Whoever falls together with the last raider, or while the photographer is at work, has done it all the same and gets up first. */
const onMyFeet = () => expect(async () => {
  await page.evaluate(() => { const d = window.__GAME_DEBUG__!; if (d.player!.state === 'dead') d.respawn(); });
  expect(await read(page, (d) => d.player!.state)).not.toBe('dead');
}).toPass({ timeout: 20_000, intervals: [500] });

test.describe.serial('M4 a new player in the living world', () => {
  test('wakes up in Dawnhold and finds it on the map', { tag: '@smoke' }, async () => {
    await newPlayer(page, 'juno.e2e', 'Juno', 'Warrior');
    const d = await read(page, (g) => ({ zone: g.zone, node: g.node, nodes: Object.keys(g.world!.nodes).length, p: g.player!, folk: g.entities.filter((e) => e.kind === 'npc').map((e) => e.def) }));
    expect(d.zone).toBe('frontier');
    expect(d.nodes).toBe(9);
    expect(d.node).toMatchObject({ id: 'dawnhold', name: 'Dawnhold', owner: 'player', tier: 1 });
    expect(d.p.node).toBe('dawnhold');
    expect(Math.hypot(d.p.x - TOWN.x, d.p.z - TOWN.z)).toBeLessThan(10);
    expect(d.folk).toContain('elder');
    await page.waitForTimeout(1500);
    await snap(page, 'm4-arrival');
    await page.keyboard.press('KeyM');
    await expect(page.locator('.win--map .map')).toBeVisible();
    await page.waitForTimeout(500);
    await snap(page, 'm4-map');
    await page.keyboard.press('KeyM');
    await expect(page.locator('.win--map .map')).toBeHidden();
  });

  test('walks out through a town gate without catching on it', async () => {
    await setNode(page, 'dawnhold', { tier: 2 });
    const gates = nodeLayout('dawnhold', { owner: 'player', tier: 2, stronghold: 0, ruined: false }).filter((s) => s.kind === 'palisade_gate');
    expect(gates.length).toBe(roadExits.dawnhold.length);
    const slowest: string[] = [];
    for (const g of gates) for (const aside of [0, 1.4, -2.3]) {
      const a = Math.atan2(g.x - TOWN.x, g.z - TOWN.z);
      const line = (d: number, s: number) => ({ x: g.x + Math.sin(a) * d + Math.cos(a) * s, z: g.z + Math.cos(a) * d - Math.sin(a) * s });
      if (aside === 0 && g === gates[0]) {
        const inside = line(-11, 0);
        await photographFrom(page, { from: inside, at: g, pitch: 0.18 }, 'm4-gate');
      }
      const from = line(-6, aside);
      await travel(page, from.x, from.z);
      // On foot, with the key a player would hold, and a little off centre like a player would be.
      const start = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
      await page.evaluate((yaw) => window.__GAME_DEBUG__!.look(yaw, 0.35), a);
      const run = page.evaluate(async () => {
        const d = window.__GAME_DEBUG__!, out: { t: number; x: number; z: number }[] = [];
        const first = d.net.commands, t0 = performance.now();
        await new Promise<void>((done) => {
          // Time in simulated steps, not on the wall: a browser that drops frames on a busy machine also
          // drops the walking that belongs to them, and that is not the gate's fault.
          const tick = () => {
            const t = ((d.net.commands - first) * 1000) / 60;
            out.push({ t, x: d.player!.x, z: d.player!.z });
            if (t < 2600 && performance.now() - t0 < 20_000) requestAnimationFrame(tick); else done();
          };
          requestAnimationFrame(tick);
        });
        return out;
      });
      await page.keyboard.down('KeyW');
      const path = await run;
      await page.keyboard.up('KeyW');
      const along = (p: { x: number; z: number }) => (p.x - start.x) * Math.sin(a) + (p.z - start.z) * Math.cos(a);
      const end = along(path.at(-1)!);
      // Speed over half-second windows once up to speed: catching on a post would show as a dent.
      let slow = Infinity;
      const moving = path.findIndex((p) => along(p) > 0.5);
      for (let i = moving, j = i; i < path.length; i++) {
        while (j < path.length && path[j]!.t - path[i]!.t < 500) j++;
        if (j >= path.length) break;
        slow = Math.min(slow, (along(path[j]!) - along(path[i]!)) / ((path[j]!.t - path[i]!.t) / 1000));
      }
      slowest.push(slow.toFixed(1));
      expect(end, `through the gate, ${aside} m off centre`).toBeGreaterThan(10); // of 15.6, less the way of the first key press
      expect(slow, `${aside} m off centre: slowest half second`).toBeGreaterThan(PLAYER_SPEED * (Math.abs(aside) > 2 ? 0.4 : 0.8));
    }
    console.log(`gate run: slowest half seconds ${slowest.join(', ')} m/s`);
    expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.05);
    await setNode(page, 'dawnhold', { tier: 1 });
  });

  test('takes a quest from the elder, fights for it and hands it in; the town grows', async () => {
    await dev(page, { k: 'level', level: 5 });
    await travel(page, nodePoints('dawnhold').respawn.x, nodePoints('dawnhold').respawn.z);
    await approach(page, 'elder');
    // Whoever is after me closes every conversation, and the cultists at the gate notice more than they used to.
    await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
    await expect(page.locator('.prompt')).toContainText('Elder Maren');
    await page.keyboard.press('KeyF');
    await expect(page.locator('.offers__name')).toBeVisible();
    await page.locator('.offer', { hasText: 'Raiders near Dawnhold' }).click();
    await page.waitForTimeout(400);
    await snap(page, 'm4-quest-dialog');
    await page.keyboard.press('Enter');
    await expect.poll(() => read(page, (d) => d.quests.log.map((q) => q.def.id))).toContain('cull:dawnhold');
    await closeWindows(page);

    const cull = () => read(page, (d) => d.quests.log.find((q) => q.def.id === 'cull:dawnhold')?.status);
    await fightUntil(async () => (await cull()) === 'ready');
    await snap(page, 'm4-quest-ready');

    await onMyFeet();
    const back = nodePoints('dawnhold').respawn;
    await travel(page, back.x, back.z);
    // Nobody hands in a quest in the middle of a fight.
    await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
    const before = await node(page, 'dawnhold'), xp = await read(page, (d) => d.player!.xp);
    const t = await mark(page);
    await approach(page, 'elder');
    await page.keyboard.press('KeyF');
    await expect(page.locator('.offers__name')).toContainText('Raiders near Dawnhold');
    await page.keyboard.press('Enter');
    await waitEvent(page, t, 'quest experience', (e) => e.e === 'xp' && e.reason === 'quest');
    await expect.poll(async () => (await node(page, 'dawnhold')).xp).toBeGreaterThanOrEqual(before.xp + 55);
    await expect.poll(() => read(page, (d) => d.player!.xp)).not.toBe(xp);
    expect(await cull()).toBeUndefined();
    await closeWindows(page);
  });

  test('carries a crate to the next town', async () => {
    const home = nodePoints('dawnhold').respawn;
    await travel(page, home.x, home.z);
    await approach(page, 'elder');
    await page.keyboard.press('KeyF');
    await page.locator('.offer', { hasText: 'Supplies for Millbrook' }).click();
    await page.keyboard.press('Enter');
    await expect.poll(() => read(page, (d) => d.quests.log.map((q) => q.def.id))).toContain('supply:dawnhold');
    await closeWindows(page);

    await approach(page, 'supply_crate');
    const pressed = await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true, cancelable: true }));
      return window.__GAME_DEBUG__!.cast?.abil ?? null;
    });
    // The bar is there before the server could possibly have answered.
    expect(pressed).toBe('use_crate');
    await page.waitForTimeout(200);
    await snap(page, 'm4-crate-lift');
    await expect.poll(() => read(page, (d) => d.quests.carrying)).toBe('supply:dawnhold');
    await page.waitForTimeout(500);
    await snap(page, 'm4-crate-carry');

    // Slower with a crate, and still without a single correction.
    await page.evaluate(() => window.__GAME_DEBUG__!.resetNetStats());
    const from = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    await walkTo(page, from.x + 1, from.z + 9, 0.6);
    expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.03);

    const mill = nodePoints('millbrook'), before = await node(page, 'millbrook');
    await travel(page, mill.respawn.x, mill.respawn.z);
    expect(await read(page, (d) => d.quests.carrying)).toBe('supply:dawnhold');
    await approach(page, 'storehouse_chest');
    await expect(page.locator('.prompt')).toBeVisible();
    const t = await mark(page);
    await page.keyboard.press('KeyF');
    await waitEvent(page, t, 'quest experience', (e) => e.e === 'xp' && e.reason === 'quest');
    await expect.poll(async () => (await node(page, 'millbrook')).xp).toBeGreaterThan(before.xp);
    expect(await read(page, (d) => d.quests.carrying)).toBeNull();
  });

  test('takes the waystone to the Proving Field and back', async () => {
    const home = nodePoints('dawnhold').respawn;
    await travel(page, home.x, home.z);
    await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
    await approach(page, 'waystone', 'Proving Field');
    await page.keyboard.press('KeyF');
    await expect.poll(() => read(page, (d) => d.zone)).toBe('sandbox');
    expect(await read(page, (d) => d.world)).toBeNull();
    await expect.poll(() => read(page, (d) => d.entities.some((e) => e.def === 'waystone' && e.hasView))).toBe(true);
    await page.waitForTimeout(500);
    await snap(page, 'm4-waystone-sandbox');
    await approach(page, 'waystone', 'Dawnhold');
    await page.keyboard.press('KeyF');
    await inFrontier(page);
    await expect.poll(() => read(page, (d) => d.node?.id)).toBe('dawnhold');
  });

  test('sees Millbrook held down by a bigger neighbour, and released when it falls', async () => {
    await setNode(page, 'dawnhold', { tier: 4 });
    await setNode(page, 'millbrook', { tier: 2 });
    const held = await node(page, 'millbrook');
    expect(held).toMatchObject({ cap: 2, capBy: 'dawnhold' });
    expect(held.rate).toBeLessThan(1);
    await dev(page, { k: 'addNodeXp', node: 'millbrook', amount: 50_000 });
    await expect.poll(async () => (await node(page, 'millbrook')).xp).toBe(TIER_XP[2]);
    expect((await node(page, 'millbrook')).tier).toBe(2);
    await page.keyboard.press('KeyM');
    await expect(page.locator('.win--map .map')).toBeVisible();
    await page.locator('[data-node=millbrook]').click();
    await page.waitForTimeout(400);
    await snap(page, 'm4-map-suppressed');
    await page.keyboard.press('KeyM');

    await setNode(page, 'dawnhold', { tier: 1 });
    await dev(page, { k: 'addNodeXp', node: 'millbrook', amount: 10 });
    await expect.poll(async () => (await node(page, 'millbrook')).tier).toBe(3);
    await setNode(page, 'millbrook', { tier: 0 });
  });

  test('razes the outpost at Broken Spire, but not the Heartland', async () => {
    await dev(page, { k: 'god', on: true });
    const kill = async (id: 'broken_spire' | 'cinder_throne', who: 'garrison' | 'commander') => {
      const n = NODES[id];
      await travel(page, n.x, n.z + 8);
      await expect(async () => {
        const left = await page.evaluate(({ x, z, r, who }) => {
          const d = window.__GAME_DEBUG__!;
          const mine = d.entities.filter((e) => e.hostile && e.state !== 'dead' && (e.def === 'commander') === (who === 'commander') && Math.hypot(e.x - x, e.z - z) < r);
          for (const e of mine) d.dev({ k: 'kill', id: e.id });
          return mine.length;
        }, { x: n.x, z: n.z, r: n.radius, who });
        expect(left).toBe(0);
      }).toPass({ timeout: 40_000, intervals: [500] });
    };
    expect(await node(page, 'broken_spire')).toMatchObject({ owner: 'ai', stronghold: 1 });
    await kill('broken_spire', 'garrison');
    expect((await node(page, 'broken_spire')).owner).toBe('ai');
    await kill('broken_spire', 'commander');
    await expect.poll(async () => (await node(page, 'broken_spire')).owner).toBe('neutral');
    expect((await node(page, 'broken_spire')).stronghold).toBe(0);
    await page.waitForTimeout(600);
    await snap(page, 'm4-razed');

    await kill('cinder_throne', 'garrison');
    await kill('cinder_throne', 'commander');
    await page.waitForTimeout(1500);
    expect(await node(page, 'cinder_throne')).toMatchObject({ owner: 'ai', stronghold: 3 });
    expect(errors.filter((e) => !/Failed to load resource|WebSocket connection to/.test(e))).toEqual([]);
  });
});
