import { expect, test, type Page } from '@playwright/test';
import { createBot, type Bot } from '../bots/client.ts';
import { closeWindows, join, mark, photograph, pick, read, since, snap, stage, waitEvent, watchErrors, wsUrl } from './helpers.ts';
import { partner } from './partners.ts';

test.describe.serial('M2 telegraphs at 120 ms round trip', () => {
  let page: Page;
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    await join(page, { classId: 'warrior', name: 'Hale', lag: true });
  });
  test.afterAll(() => page.close());

  /**
   * Stay on the Brute until a Ground Slam starts with me well inside its circle, then either walk
   * out after a human reaction time or stand there. Both tests need the first half to be true, or
   * "not hurt" would prove nothing.
   */
  async function slam(dodge: boolean): Promise<{ hurt: boolean; inside: number; after: number; radius: number }> {
    // In the open: there must be room to walk away in any direction.
    await stage(page, 0, 7, { level: 10 });
    const brute = await pick(page, 'brute');
    const t = await mark(page);
    await page.keyboard.press('Digit4');
    const r = await page.evaluate(({ id, from, dodge }) => new Promise<{ at: number; end: number; start: number; inside: number; after: number; radius: number }>((done, fail) => {
      const d = window.__GAME_DEBUG__!;
      const give = performance.now() + 40_000;
      const seen = new Set<number>();
      const loop = setInterval(() => {
        const me = d.player!, e = d.entities.find((x) => x.id === id);
        if (!e || performance.now() > give) { clearInterval(loop); fail(new Error('no slam came')); return; }
        for (const x of d.events) {
          if (x.at < from || x.ev.e !== 'tele' || x.ev.abil !== 'e_ground_slam' || seen.has(x.ev.id)) continue;
          seen.add(x.ev.id);
          const c = x.ev, gap = () => Math.hypot(d.player!.x - c.x, d.player!.z - c.z);
          const inside = gap();
          if (inside > 3.6 || c.shape.k !== 'circle') continue;
          clearInterval(loop);
          d.setMove(0, 0);
          const radius = c.shape.r;
          if (dodge) setTimeout(() => { const l = gap() || 1; d.setMove((d.player!.x - c.x) / l, (d.player!.z - c.z) / l); setTimeout(() => d.setMove(0, 0), 1000); }, 300);
          setTimeout(() => done({ at: x.at, start: c.start, end: c.end, inside, after: gap(), radius }), c.end - c.start);
          return;
        }
        if (d.gcdRemaining === 0 && e.target !== me.id) d.castAbility('taunt');
        const l = e.distance;
        d.setMove(l > 2.6 ? (e.x - me.x) / l : 0, l > 2.6 ? (e.z - me.z) / l : 0);
      }, 50);
    }), { id: brute, from: t, dodge });
    // Judgement travels: a round trip, a tick, and the server's own allowance for lag.
    await page.waitForTimeout(700);
    const self = await read(page, (d) => d.player!.id);
    const hurt = (await since(page, r.at)).some((x) => x.ev.e === 'dmg' && x.ev.abil === 'e_ground_slam' && x.ev.dst === self);
    return { hurt, inside: r.inside, after: r.after, radius: r.radius };
  }

  test('standing in the circle hurts', async () => {
    const r = await slam(false);
    expect(r.hurt).toBe(true);
  });
  test('walking out of it 300 ms after the warning saves you', async () => {
    const r = await slam(true);
    expect(r.inside).toBeLessThan(3.6);
    expect(r.after).toBeGreaterThan(r.radius);
    expect(r.hurt).toBe(false);
  });
});

test.describe.serial('M2 world rules', () => {
  let page: Page;
  let errors: string[];
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    errors = watchErrors(page);
    await join(page, { classId: 'warrior', name: 'Brakka' });
  });
  test.afterAll(async () => { expect(errors).toEqual([]); await page.close(); });
  const me = () => read(page, (d) => d.player!.id);

  test('picture: a telegraph on the ground', async () => {
    await stage(page, 2, 6, { level: 10 });
    await pick(page, 'brute');
    // Two thirds in: the fill is well under way and the body is wound up.
    await photograph(page, 'm2-telegraph', 'tele', () => page.keyboard.press('Digit5'), 'e_ground_slam', 1100);
  });

  test('a right click starts the fight, and after the kill Tab finds the one still on me', async () => {
    await stage(page, 2, 6, { level: 10 });
    const first = await pick(page, 'skirmisher');
    await page.evaluate(() => window.__GAME_DEBUG__!.setTarget(null));
    await page.waitForTimeout(300);
    const t = await mark(page);
    await expect(async () => {
      const at = await page.evaluate((id) => window.__GAME_DEBUG__!.screenPos(id), first);
      expect(at).not.toBeNull();
      await page.mouse.click(at!.x, at!.y, { button: 'right' });
      await page.waitForTimeout(250);
      expect(await read(page, (d) => d.target?.id ?? null)).toBe(first);
    }).toPass({ timeout: 8000, intervals: [100] });
    const self = await me();
    await waitEvent(page, t, 'an auto-attack', (e) => e.e === 'dmg' && e.kind === 'auto' && e.src === self && e.dst === first);
    expect(await read(page, (d) => d.player!.auto)).toBe(true);

    // The Brute joins from far away; when the first one dies it must be next, ahead of closer idlers.
    const brute = await read(page, (d) => d.entities.find((e) => e.def === 'brute')!.id);
    await expect(async () => {
      await page.evaluate((id) => { const d = window.__GAME_DEBUG__!; d.setTarget(id); d.castAbility('taunt'); d.setTarget(null); }, brute);
      expect(await read(page, (d) => d.entities.find((e) => e.def === 'brute')!.target)).toBe(self);
    }).toPass({ timeout: 12_000, intervals: [500] });
    await expect.poll(() => read(page, (d) => d.entities.find((e) => e.def === 'brute')!.distance), { timeout: 10_000 }).toBeLessThan(5);
    await page.evaluate((id) => { const d = window.__GAME_DEBUG__!; if (d.entities.some((e) => e.id === id && e.state !== 'dead')) d.dev({ k: 'kill', id }); }, first);
    await page.evaluate((id) => { const d = window.__GAME_DEBUG__!, b = d.entities.find((e) => e.id === id)!; d.look(Math.atan2(b.x - d.player!.x, b.z - d.player!.z)); }, brute);
    await page.waitForTimeout(300);
    await page.keyboard.press('Tab');
    await expect.poll(() => read(page, (d) => d.target?.id ?? null)).toBe(brute);
  });

  test('an enemy dragged too far lets go, walks home and heals', async () => {
    await stage(page, -9, 3.5, { level: 4 });
    const id = await read(page, (d) => d.entities.filter((e) => e.def === 'skirmisher').sort((a, b) => a.x - b.x)[0]!.id);
    const self = await me();
    const t = await mark(page);
    // Taunt, not damage: it has to live long enough to be dragged.
    await expect(async () => {
      const target = await page.evaluate((i) => { const d = window.__GAME_DEBUG__!; d.setTarget(i); d.castAbility('taunt'); return d.entities.find((e) => e.id === i)!.target; }, id);
      expect(target).toBe(self);
    }).toPass({ timeout: 15_000, intervals: [300] });
    await page.evaluate(() => window.__GAME_DEBUG__!.setTarget(null));
    // South first, around the boulder, then along the wall to the far corner.
    for (const [x, z, ms] of [[0, 1, 1500], [1, 0.05, 4300]] as const) {
      await page.evaluate(([dx, dz]) => window.__GAME_DEBUG__!.setMove(dx!, dz!), [x, z]);
      await page.waitForTimeout(ms);
    }
    await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
    await waitEvent(page, t, 'an evade', (e) => e.e === 'evade' && e.id === id, 15_000);
    await expect.poll(() => page.evaluate((i) => { const e = window.__GAME_DEBUG__!.entities.find((x) => x.id === i); return e && { state: e.state, full: e.hp === e.maxHp }; }, id), { timeout: 20_000 }).toEqual({ state: 'idle', full: true });
  });

  test('a kill gives experience and frees the target; loot, wear, and the numbers change', async () => {
    await stage(page, 0, -8, { level: 8, god: true });
    const champion = await pick(page, 'champion');
    const t = await mark(page);
    await page.evaluate((id) => window.__GAME_DEBUG__!.dev({ k: 'kill', id }), champion);
    await waitEvent(page, t, 'the death', (e) => e.e === 'death' && e.id === champion);
    await waitEvent(page, t, 'experience', (e) => e.e === 'xp' && Number(e.amt) > 0);
    // The corpse stops being the target by itself, so the next Tab finds a living enemy.
    await expect.poll(() => read(page, (d) => d.target?.id ?? null), { timeout: 5000 }).not.toBe(champion);
    await expect.poll(() => read(page, (d) => d.entities.find((e) => e.def === 'champion')?.lootable ?? false)).toBe(true);
    await page.evaluate((id) => { const d = window.__GAME_DEBUG__!, e = d.entities.find((x) => x.id === id)!; d.dev({ k: 'teleport', x: e.x, z: e.z + 2.2 }); }, champion);
    await page.waitForTimeout(900);
    await page.keyboard.press('KeyF');
    const loot = await waitEvent(page, t, 'loot', (e) => e.e === 'loot');
    expect((loot.ev.items as unknown[]).length).toBeGreaterThan(0);
    await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBeGreaterThan(0);
    await page.waitForTimeout(400);
    await snap(page, 'm2-loot');

    const before = await read(page, (d) => ({ hp: d.player!.maxHp, ...d.player!.stats! }));
    // Nobody changes armour in a fight, and not everything that drops is for a warrior.
    await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.dev({ k: 'resetZone' }); d.dev({ k: 'giveItem', base: 'mail_head', ilvl: 8, rarity: 'rare' }); d.dev({ k: 'teleport', x: 0, z: 30 }); });
    await expect.poll(() => page.evaluate(() => window.__GAME_DEBUG__!.inventory!.bag.some((i) => i.base === 'mail_head'))).toBe(true);
    const slot = await page.evaluate(() => {
      const d = window.__GAME_DEBUG__!;
      const item = d.inventory!.bag.find((i) => i.base === 'mail_head')!;
      d.equip(item.uid);
      return item.uid;
    });
    await expect.poll(() => page.evaluate((s) => Object.values(window.__GAME_DEBUG__!.inventory!.gear).some((i) => i?.uid === s), slot)).toBe(true);
    await expect.poll(async () => JSON.stringify(await read(page, (d) => ({ hp: d.player!.maxHp, ...d.player!.stats! })))).not.toBe(JSON.stringify(before));
    await page.keyboard.press('KeyB');
    await page.keyboard.press('KeyC');
    await page.waitForTimeout(500);
    await snap(page, 'm2-bags');
    await closeWindows(page);
  });

  test('the character still walks while Settings is open and a slider has the focus', async () => {
    await stage(page, 0, 10, { level: 8, god: true });
    await page.evaluate(() => window.__GAME_DEBUG__!.setTarget(null));
    await page.keyboard.press('Escape');
    const volume = page.getByRole('slider').first();
    await expect(volume).toBeVisible({ timeout: 5000 });
    await volume.focus();
    const z = await read(page, (d) => d.player!.z);
    await page.keyboard.down('KeyS');
    await expect.poll(() => read(page, (d) => d.player!.z), { timeout: 3000 }).toBeGreaterThan(z + 0.8);
    await page.keyboard.up('KeyS');
    await closeWindows(page);
  });

  test('dying pulls the camera back; rising again puts me at the safe spot with full health', async () => {
    await stage(page, 9.2, -4.6, { level: 1 });
    await pick(page, 'brute');
    const zoom = await read(page, (d) => d.camera.distance);
    const self = await me();
    const t = await mark(page);
    await waitEvent(page, t, 'my death', (e) => e.e === 'death' && e.id === self, 40_000);
    await expect(page.getByRole('dialog', { name: 'You died' })).toBeVisible();
    await expect.poll(() => read(page, (d) => d.camera.distance), { timeout: 8000 }).toBeGreaterThan(zoom + 1.5);
    await snap(page, 'm2-death');
    await page.keyboard.press('KeyR');
    await expect.poll(() => read(page, (d) => d.player!.state !== 'dead' && d.player!.hp === d.player!.maxHp)).toBe(true);
    const p = await read(page, (d) => d.player!);
    expect(Math.hypot(p.x, p.z - 13.2)).toBeLessThan(4);
    // And the controls are mine again.
    await page.keyboard.down('KeyS');
    await expect.poll(() => read(page, (d) => d.player!.z), { timeout: 3000 }).toBeGreaterThan(p.z + 0.8);
    await page.keyboard.up('KeyS');
  });

  test('three players bring down the champion', async ({ baseURL }) => {
    await stage(page, 0, -4, { level: 9 });
    const bots: Bot[] = [];
    const stops: (() => void)[] = [];
    try {
      const champion = await read(page, (d) => d.entities.find((e) => e.def === 'champion')!.id);
      for (const [name, classId, x] of [['Isolde', 'mage', -2.5], ['Tess', 'ranger', 2.5]] as const) {
        const bot = await createBot({ url: wsUrl(baseURL), name, classId });
        bots.push(bot);
        bot.send({ t: 'dev', cmd: { k: 'level', level: 9 } });
        bot.send({ t: 'dev', cmd: { k: 'teleport', x, z: 4 } });
      }
      const t = await mark(page);
      // I tank: stay on it, use everything, and step out of what glows.
      await page.evaluate((id) => {
        const d = window.__GAME_DEBUG__!;
        d.setTarget(id);
        const w = window as unknown as { tank: number };
        w.tank = window.setInterval(() => {
          const e = d.entities.find((x) => x.id === id);
          if (d.frozen || !e || e.state === 'dead' || !d.player || d.player.state === 'dead') { d.setMove(0, 0); return; }
          d.setTarget(id);
          d.look(Math.atan2(e.x - d.player.x, e.z - d.player.z));
          const l = e.distance;
          d.setMove(l > 3 ? (e.x - d.player.x) / l : 0, l > 3 ? (e.z - d.player.z) / l : 0);
          if (d.gcdRemaining > 250) return;
          if (e.target !== d.player.id && !d.cooldowns.taunt) d.castAbility('taunt');
          if (e.cast?.interruptible) d.castAbility('shield_bash');
          d.castAbility(!d.cooldowns.savage_strike ? 'savage_strike' : !d.cooldowns.shield_slam ? 'shield_slam' : 'cleave');
        }, 80);
      }, champion);
      await page.waitForTimeout(1200);
      const join = () => bots.forEach((b, i) => stops.push(partner(b, i === 0 ? 'mage' : 'ranger', () => champion)));
      join();

      const self = await me();
      await waitEvent(page, t, 'a champion telegraph', (e) => e.e === 'tele' && String(e.abil).startsWith('e_'), 40_000);
      // The picture holds this page still, for half a minute without a graphics card: nobody dies of that, on either side.
      const rest = async (on: boolean) => {
        if (on) for (const stop of stops.splice(0)) { stop(); }
        await page.evaluate((v) => window.__GAME_DEBUG__!.dev({ k: 'god', on: v }), on);
        for (const b of bots) { b.stop(); b.send({ t: 'dev', cmd: { k: 'god', on } }); }
        if (!on) join();
      };
      await rest(true);
      await photograph(page, 'm2-champion', 'dmg', async () => {}, 'savage_strike');
      await rest(false);
      await waitEvent(page, t, "the champion's death", (e) => e.e === 'death' && e.id === champion, 90_000);
      const all = await since(page, t);
      const hitters = new Set(all.filter((x) => x.ev.e === 'dmg' && x.ev.dst === champion).map((x) => x.ev.src));
      expect(hitters.has(self)).toBe(true);
      for (const b of bots) expect(b.events.some((e) => e.e === 'dmg' && e.src === b.id && e.dst === champion)).toBe(true);
      // At half health it calls for help.
      expect(bots[0]!.events.some((e) => e.e === 'fire' && e.abil === 'e_call_cinders')).toBe(true);
      const refused = (await read(page, (d) => d.refusals.filter((r) => r.rolledBack).map((r) => ({ at: r.at, abil: r.rolledBack, why: r.reason })))).filter((r) => r.at >= t);
      const casts = all.filter((x) => x.ev.e === 'local:cast').length;
      console.log(`    champion down; I cast ${casts}, rolled back: ${refused.map((r) => `${r.abil}:${r.why}`).join(', ') || 'none'}`);
      // A target dying under the blow is nobody's fault.
      expect(refused.filter((r) => r.why !== 'badTarget').length).toBeLessThanOrEqual(1);
    } finally {
      await page.evaluate(() => { clearInterval((window as unknown as { tank?: number }).tank); window.__GAME_DEBUG__!.setMove(0, 0); });
      for (const s of stops) s();
      for (const b of bots) await b.close();
    }
  });
});
