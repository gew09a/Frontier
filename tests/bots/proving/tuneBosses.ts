import { BOSSES, BOSS_SIZES, USUAL_FOES, bossOf, sizeFor, type BossId, type BotSkill, type ModeId } from '@frontier/shared/proving';
import { fieldFights, mean, pct } from './field.ts';

/**
 * Looks for the blows at which so many of the fights are won, and the health at which a fight lasts so long; the table is written by hand.
 *   WORLD=frontline npx tsx tests/bots/proving/tuneBosses.ts [won 0.6] [seconds 190] [fights each 10]; ONLY, SIZES, SKILL as for bosses.ts
 */
const aim = Number(process.argv[2] ?? 0.6), secs = Number(process.argv[3] ?? 190), runs = Number(process.argv[4] ?? 10), skill = (process.env.SKILL ?? 'good') as BotSkill;
const ids = (process.env.ONLY?.split(',') ?? BOSSES.map((b) => b.id)) as BossId[], sizes = process.env.SIZES?.split(',').map(Number) ?? [...BOSS_SIZES];
const cells = ids.flatMap((boss) => sizes.map((people) => { const s = sizeFor(bossOf(boss), people); return { boss, people, blows: s.blows, health: s.health, low: 0, high: Infinity, said: '' }; }));
for (let round = 0; round < 6; round++) {
  const out = await fieldFights(cells.flatMap((c) => Array.from({ length: runs }, (_, i) => ({ mode: `boss_${c.people}` as ModeId, power: 140, foes: { ...USUAL_FOES, boss: c.boss }, seed: round * 100 + i + 1, skill, blows: c.blows, health: c.health }))));
  for (const [i, c] of cells.entries()) {
    const mine = out.slice(i * runs, (i + 1) * runs), won = mean(mine.map((o) => (o.won ? 1 : 0))), t = mean(mine.filter((o) => o.won).map((o) => o.seconds));
    c.said = `blows ${c.blows.toFixed(2)} health ${c.health.toFixed(1)}: won ${pct(won)} in ${t.toFixed(0)} s`;
    console.log(`${round} ${c.boss} ${c.people} ${c.said}`);
    if (won >= aim) c.low = Math.max(c.low, c.blows); else c.high = Math.min(c.high, c.blows);
    if (t > 0 && round < 2) c.health *= Math.max(0.7, Math.min(1.4, secs / t));
    c.blows = c.high === Infinity ? c.blows * 1.2 : c.low === 0 ? c.blows * 0.82 : (c.low + c.high) / 2;
  }
}
