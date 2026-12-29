import { execFileSync } from 'node:child_process';
import { describe, expect, it, vi } from 'vitest';
import { boot, cleanup, createDatabase, createHero, play, sql, until } from './support.ts';

/** Whoever leaves the second world in the middle of a fight: what he has fought until then is on his gear in the database, and not forgotten because he has pulled the plug. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
describe('leaving the Far Shore', () => {
  it('writes down what a fight has taken from his gear, and what his hands have learned', async () => {
    const { worldUrl } = await import('../../packages/server/src/db/worldSchema.ts'), { rollItem, mulberry32 } = await import('@frontier/shared');
    const plain = await createDatabase('frontleave');
    execFileSync(process.execPath, ['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { env: { ...process.env, WORLD: '', DATABASE_URL: plain }, stdio: 'pipe' });
    const s = await boot(worldUrl(plain)!, { zones: undefined, lingerMs: 200, devCommands: true }), hero = await createHero(s.api), bot = await play(s.url, hero, { joinTimeoutMs: 30_000 }), zone = s.world.startZone;
    const p = [...zone.players.values()][0]!; p.god = true;
    p.inv = { ...p.inv, gear: { ...p.inv.gear, mainhand: rollItem('sword', 15, 'rare', mulberry32(1), '00000000-0000-4000-8000-000000000001') } };
    // Blow after blow, as far as his own state is concerned: who strikes them is not what this is about.
    const blows = setInterval(() => { p.lastCombatAt = zone.now; }, 40); cleanup(() => { clearInterval(blows); });
    await until('the fight', () => p.self.combat, 60_000); await new Promise((r) => { setTimeout(r, 1500); });
    await bot.close();
    clearInterval(blows);
    await until('him to be gone', () => zone.players.size === 0, 20_000);
    await until('it to be written down', async () => (await sql(plain, "select (made ->> 'worn')::float as worn from frontline.character_items where slot = 'mainhand' and gear_place = 'mainhand'"))[0]?.worn > 500, 10_000);
    expect(Object.values((await sql(plain, 'select mastery from frontline.front_people'))[0]!.mastery as Record<string, number>).some((ms) => ms > 500)).toBe(true);
  }, 120_000);
});
