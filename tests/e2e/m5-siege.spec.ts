import { expect, test, type Page } from '@playwright/test';
import { NODES, STAGES, effortValue, nodePoints, roadExits, type ContributionKind, type NodeId, type WireSiege } from '@frontier/shared';
import { approach, dev, inFrontier, newPlayer, node, photographFrom, travel, viewOf, walkTo } from './frontier.ts';
import { closeWindows, mark, read, snap, waitEvent, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/**
 * One siege from the first camps to the counter-offensive, and a second one that is lost. State is
 * set with dev commands; whatever moves the meter is done by hand, on foot, by one player.
 */
let game: PersistentGame;
let page: Page;
let errors: string[];
test.beforeAll(async ({ browser }) => {
  game = await startPersistentGame();
  page = await (await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1280, height: 720 } })).newPage();
  errors = watchErrors(page);
});
test.afterAll(async () => { await page?.close(); await game?.close(); });

/** So slow that the tide does not move while we look at what our own hands did. */
const FROZEN = 0.001;

/**
 * What the next deed of a lone defender must move the meter by: less once they have done a day's work
 * today. The wire rounds to a tenth, hence the slack.
 */
const worth = async (kind: ContributionKind): Promise<number> => effortValue(kind, (await siege())!.contributed.today) - 0.15;

const siege = (): Promise<WireSiege | null> => read(page, (d) => d.siege);
const meter = async (): Promise<number> => (await siege())!.meter;
let town: NodeId, source: NodeId;

async function setSiege(wish: { meter?: number; day?: number }): Promise<void> {
  await dev(page, { k: 'siegeSet', node: town, ...wish });
  await page.waitForFunction((w) => {
    const s = window.__GAME_DEBUG__!.siege;
    return s && (w.meter === undefined || Math.abs(s.meter - w.meter) < 1) && (w.day === undefined || s.days >= w.day - 0.01);
  }, wish);
}
const home = () => nodePoints(town).respawn;
const goHome = async () => { await travel(page, home().x, home().z); await expect.poll(() => read(page, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false); };

/** Talk to the elder and take the errand with this kind; returns its goal. */
async function takeErrand(kind: string): Promise<{ id: string; goal: { x: number; z: number; r: number } | null }> {
  await goHome();
  await approach(page, 'elder');
  await page.keyboard.press('KeyF');
  await expect(page.locator('.offers__name')).toBeVisible();
  const name = { siege_sabotage: 'Break Their Engines', siege_supply: 'Relief for' }[kind]!;
  await page.locator('.offer', { hasText: name }).click();
  await page.keyboard.press('Enter');
  await expect.poll(() => read(page, (d) => d.quests.log.map((q) => q.def.kind))).toContain(kind);
  await closeWindows(page);
  return page.evaluate((k) => { const q = window.__GAME_DEBUG__!.quests.log.find((x) => x.def.kind === k)!; return { id: q.def.id, goal: q.goal }; }, kind);
}

test.describe.serial('M5 a siege', () => {
  test('breaks over a town that shows its wounds', async () => {
    await newPlayer(page, 'wren.e2e', 'Wren', 'Warrior');
    await dev(page, { k: 'level', level: 12 });
    await dev(page, { k: 'god', on: true });
    await dev(page, { k: 'clock', scale: FROZEN });
    await page.evaluate(() => window.__GAME_DEBUG__!.scene('active_siege'));
    await expect.poll(siege).not.toBeNull();
    const s = (await siege())!;
    town = s.node; source = s.from;
    await expect.poll(async () => (await node(page, town)).damage).toBeGreaterThanOrEqual(1);

    const view = viewOf(town, 47, roadExits[town][0]! + 0.16, 0.12);
    for (const [damage, m] of [[1, -20], [2, -50], [3, -84]] as const) {
      await setSiege({ meter: m });
      await expect.poll(async () => (await node(page, town)).damage).toBe(damage);
      await photographFrom(page, view, `m5-damage-${damage}`, true, 2500);
    }
    await setSiege({ meter: -20 });
  });

  /** Bring down one of the besiegers with my own hands. Not a cinderling: what a champion calls up does not count. */
  async function slay(): Promise<void> {
    const n = NODES[town];
    const spot = await page.evaluate(({ x, z }) => {
      const d = window.__GAME_DEBUG__!;
      const e = d.entities.filter((f) => f.hostile && f.def !== 'cinderling' && f.state !== 'dead' && Math.hypot(f.x - x, f.z - z) < 58).sort((a, b) => a.maxHp - b.maxHp)[0];
      return e ? { id: e.id, x: e.x, z: e.z } : null;
    }, n);
    expect(spot, 'somebody of the army in sight').not.toBeNull();
    const t = await mark(page);
    await travel(page, spot!.x + 2.5, spot!.z);
    await expect(async () => {
      const dead = await page.evaluate((id) => {
        const d = window.__GAME_DEBUG__!, p = d.player!;
        if (d.events.some((x) => x.ev.e === 'death' && (x.ev as { id: number }).id === id)) return true;
        const e = d.entities.find((f) => f.id === id);
        if (!e || e.state === 'dead') return true;
        const dx = e.x - p.x, dz = e.z - p.z;
        if (d.target?.id !== id) d.setTarget(id);
        d.look(Math.atan2(dx, dz));
        if (e.distance > 2.4) d.setMove(dx / e.distance, dz / e.distance); else d.setMove(0, 0);
        if (!p.auto) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', bubbles: true }));
        for (const a of ['savage_strike', 'shield_slam', 'cleave']) if (!d.cooldowns[a] && d.gcdRemaining === 0) d.castAbility(a);
        return false;
      }, spot!.id);
      expect(dead).toBe(true);
    }).toPass({ timeout: 60_000, intervals: [120] });
    await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
    await waitEvent(page, t, 'the kill', (e) => e.e === 'death' && e.id === spot!.id);
  }

  test('is pushed back by a kill', async () => {
    const before = await meter(), gain = await worth('kill');
    await slay();
    await expect.poll(meter).toBeGreaterThan(before + gain / 2);
    expect((await siege())!.contributed.kills).toBeGreaterThan(0);
  });

  test('is pushed back by burning engines and by a supply run', async () => {
    const sabotage = await takeErrand('siege_sabotage');
    const start = await meter(), burning = await worth('sabotage'), had = (await siege())!.contributed.mine;
    for (let burned = 0; burned < 2; burned++) {
      const engines = () => page.evaluate(({ x, z }) => window.__GAME_DEBUG__!.entities.filter((e) => e.def === 'siege_engine' && e.meta.use === 'burn').map((e) => {
        // From the town side, where the crew is not.
        const d = Math.hypot(x - e.x, z - e.z);
        return { id: e.id, x: e.x + ((x - e.x) / d) * 4, z: e.z + ((z - e.z) / d) * 4 };
      }), NODES[town]);
      await expect.poll(async () => (await engines()).length, { message: 'an engine to burn' }).toBeGreaterThan(0);
      const goal = (await engines())[0]!;
      await travel(page, goal.x, goal.z);
      // The crew first: a blow breaks the fire off.
      await page.evaluate(({ x, z }) => { const d = window.__GAME_DEBUG__!; for (const e of d.entities) if (e.hostile && e.state !== 'dead' && Math.hypot(e.x - x, e.z - z) < 24) d.dev({ k: 'kill', id: e.id }); }, goal);
      await page.waitForTimeout(500);
      await approach(page, 'siege_engine');
      await page.keyboard.press('KeyF');
      expect(await read(page, (d) => d.cast?.abil)).toBe('use_engine');
      await expect.poll(() => page.evaluate((id) => window.__GAME_DEBUG__!.quests.log.find((q) => q.def.id === id)?.progress, sabotage.id), { timeout: 15_000 }).toBe(burned + 1);
    }
    await goHome();
    await approach(page, 'elder');
    await page.keyboard.press('KeyF');
    await expect(page.locator('.offers__name')).toContainText('Break Their Engines');
    await page.keyboard.press('Enter');
    await expect.poll(meter).toBeGreaterThan(start + burning);
    await closeWindows(page);

    const supply = await takeErrand('siege_supply');
    const between = await meter(), relief = await worth('supply');
    const from = await page.evaluate((id) => { const o = window.__GAME_DEBUG__!.quests.log.find((q) => q.def.id === id)!.def.objective; return o.t === 'deliver' ? o.from : null; }, supply.id) as NodeId;
    await travel(page, nodePoints(from).respawn.x, nodePoints(from).respawn.z);
    await approach(page, 'supply_crate');
    await page.keyboard.press('KeyF');
    await expect.poll(() => read(page, (d) => d.quests.carrying), { timeout: 15_000 }).toBe(supply.id);
    await goHome();
    await approach(page, 'storehouse_chest');
    await page.keyboard.press('KeyF');
    await expect.poll(meter).toBeGreaterThan(between + relief);
    expect((await siege())!.contributed.mine).toBeGreaterThan(had + burning + relief);
  });

  test('cannot be won on day two: the meter stops at the ceiling of its stage', async () => {
    for (const [day, stage] of [[2, 'skirmish'], [4, 'assault']] as const) {
      const { ceiling } = STAGES[stage];
      await setSiege({ day, meter: ceiling - 0.05 });
      expect((await siege())!.stage).toBe(stage);
      const mine = (await siege())!.contributed.mine;
      await slay();
      // It counts for me, but the week is not over.
      await expect.poll(async () => (await siege())!.contributed.mine).toBeGreaterThan(mine);
      expect(await meter()).toBeLessThanOrEqual(ceiling);
      expect(await meter()).toBeGreaterThan(ceiling - 0.11);
      expect(await siege()).toMatchObject({ stage, outcome: null });
    }
  });

  test('moves on with the clock, and at the climax the boss comes', async () => {
    await setSiege({ day: 2.98, meter: -20 });
    expect((await siege())!.stage).toBe('skirmish');
    // 0.02 days are 1.2 seconds at 60 days an hour.
    await dev(page, { k: 'clock', scale: 60 });
    await expect.poll(async () => (await siege())!.stage, { timeout: 15_000 }).toBe('assault');
    await dev(page, { k: 'clock', scale: FROZEN });
    await photographFrom(page, viewOf(town, 40, roadExits[town][0]! + 0.1, 0.2), 'm5-assault');

    await setSiege({ day: 5.6 });
    await expect.poll(async () => (await siege())!.boss?.alive).toBe(true);
    const boss = (await siege())!.boss!;
    const n = NODES[town], len = Math.hypot(boss.x - n.x, boss.z - n.z) || 1;
    const before = (m: number) => ({ x: boss.x + ((n.x - boss.x) / len) * m, z: boss.z + ((n.z - boss.z) / len) * m });
    // Nobody appears in a player's face, so watch him come from a distance and walk up afterwards.
    await travel(page, before(22).x, before(22).z);
    await page.waitForFunction(() => window.__GAME_DEBUG__!.entities.some((e) => e.def === 'worldboss' && e.hasView), null, { timeout: 30_000 });
    await travel(page, before(7).x, before(7).z);
    const id = await page.evaluate(() => { const d = window.__GAME_DEBUG__!, e = d.entities.find((x) => x.def === 'worldboss')!; d.setTarget(e.id); d.look(Math.atan2(e.x - d.player!.x, e.z - d.player!.z), 0.32); return e.id; });
    await page.waitForTimeout(1800);
    // Head and all in the picture, at the zoom a player happens to have.
    const head = await page.evaluate((i) => { const d = window.__GAME_DEBUG__!, e = d.entities.find((x) => x.id === i)!; d.look(Math.atan2(e.x - d.player!.x, e.z - d.player!.z)); return d.headOnScreen(i); }, id);
    expect(head!.y).toBeGreaterThan(0.02);
    expect(head!.x).toBeGreaterThan(0.1); expect(head!.x).toBeLessThan(0.9);
    await snap(page, 'm5-boss');
  });

  test('survives a server that crashes in the middle of it', async () => {
    const before = (await siege())!, wounds = (await node(page, town)).damage;
    // Saved with the next beat of the world.
    await page.waitForTimeout(6000);
    await game.killServer();
    await page.waitForFunction(() => !window.__GAME_DEBUG__!.net.connected, null, { timeout: 30_000 });
    await game.startServer();
    await inFrontier(page);
    await expect.poll(siege).not.toBeNull();
    const after = (await siege())!;
    expect(after).toMatchObject({ id: before.id, node: town, from: source, stage: 'climax' });
    expect(Math.abs(after.meter - before.meter)).toBeLessThan(2);
    expect(after.contributed.mine).toBeCloseTo(before.contributed.mine, 0);
    expect((await node(page, town)).damage).toBe(wounds);
    await expect.poll(async () => (await siege())!.boss?.alive).toBe(true);
  });

  test('won in the final push, by my own hands: a counter-offensive, and the stronghold behind it loses a level', async () => {
    const hold = (await node(page, source)).stronghold;
    await goHome();
    await setSiege({ meter: 99.9 });
    expect(await siege()).toMatchObject({ stage: 'climax', outcome: null });
    // After a day's work a kill counts a quarter, so the last tenth may take three of them.
    await expect(async () => {
      if ((await siege())?.outcome !== 'victory') await slay();
      await expect.poll(async () => (await siege())?.outcome, { timeout: 4000 }).toBe('victory');
    }).toPass({ timeout: 150_000 });
    await expect.poll(() => read(page, (d) => d.modifiers.map((m) => m.kind))).toContain('counter_offensive');
    if (NODES[source].kind === 'heartland') expect((await node(page, source)).stronghold).toBe(3);
    else await expect.poll(async () => (await node(page, source)).stronghold).toBe(hold - 1);
    await page.waitForTimeout(700);
    await snap(page, 'm5-victory');
  });

  test('lost: the town drops a tier and I keep everything I own', async () => {
    // Another town, so that this siege knows nothing of my earlier deeds.
    const other: NodeId = town === 'highmoor' ? 'stonewake' : 'highmoor';
    await dev(page, { k: 'setNode', node: other, tier: 2 });
    await dev(page, { k: 'siegeDeclare', node: other, intensity: 2 });
    await expect.poll(() => page.evaluate((n) => window.__GAME_DEBUG__!.world!.nodes[n]!.tier, other)).toBe(2);
    town = other;
    const own = () => read(page, (d) => ({ level: d.player!.level, xp: d.player!.xp, bag: d.inventory!.bag.map((i) => i.uid).sort(), gear: Object.values(d.inventory!.gear).map((i) => i?.uid ?? null) }));
    const view = viewOf(town, 47, roadExits[town][0]! + 0.16, 0.12);
    await travel(page, view.from.x, view.from.z);
    await page.waitForTimeout(500);
    await dev(page, { k: 'siegeSet', node: town, meter: -84 });
    const mine = await own();
    await dev(page, { k: 'siegeEnd', node: town, outcome: 'defeat' });
    await expect.poll(async () => (await node(page, town)).tier).toBe(1);
    expect((await node(page, town)).damage).toBe(3);
    await photographFrom(page, view, 'm5-defeat');
    expect(await own()).toEqual(mine);
    expect(errors.filter((e) => !/Failed to load resource|WebSocket connection to/.test(e))).toEqual([]);
  });
});
