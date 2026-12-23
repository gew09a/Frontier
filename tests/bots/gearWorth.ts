import { pathToFileURL } from 'node:url';
import { BUDGET_PER_LEVEL, CLASS_IDS, PER_POINT, RARITY_MULT, capShare, playerStats, ratingsAt, type ClassId, type ItemStats } from '@frontier/shared';
import { setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import { createArena, emptyField } from './arena.ts';
import { GOOD, PLAY } from './rotations.ts';

/**
 * What a point of the item budget is worth in each stat, measured: the same third of a full uncommon set, spent on one thing
 * at a time, against something that never dies. The prices in items/budget.ts come from here.
 * Run: npx tsx tests/bots/gearWorth.ts
 */
const SPENT = 0.33;
/** The other two thirds, as people have them: what is measured comes on top, because the first point of power is worth more than the hundredth. */
const under = (points: number): ItemStats => ({ power: Math.round(points * 0.55), hp: Math.round(points * 0.45 * PER_POINT.hp) });
export function output(c: ClassId, level: number, extra: ItemStats, seconds = 40, runs = 12): number {
  let sum = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0, level }]), seed), e = a.enemy('skirmisher');
    e.stats = { ...e.stats, maxHp: 1e9 };
    e.hp = 1e9;
    e.def = { ...e.def, abilities: [], speed: 0, auto: { ...e.def.auto, range: 50, intervalMs: 1700 }, leashRadius: 1e9 };
    const s = a.join(c, 0, c === 'warrior' ? 2.4 : 16);
    s.p.god = true;
    setLevel(a.zone, s.p, level);
    const bare = playerStats(c, level), r = ratingsAt(extra, level);
    s.p.stats = { ...bare, power: bare.power + (extra.power ?? 0), crit: capShare('crit', bare.crit + r.crit), haste: capShare('haste', r.haste), spirit: capShare('spirit', r.spirit) };
    a.run(seconds * 1000, () => { PLAY[c](a, s, { target: () => e }, GOOD); return false; });
    sum += (1e9 - e.hp) / seconds;
  }
  return sum / runs;
}

function main(): void {
  console.log('gain in damage for a third of a full uncommon set, spent on one stat. `worth`: against the same points in power.\n');
  for (const c of CLASS_IDS) for (const level of [5, 10, 20, 35, 50]) {
    const points = BUDGET_PER_LEVEL * (level + 1) * RARITY_MULT.uncommon * SPENT, base = under((points / SPENT) * (1 - SPENT)), none = output(c, level, base), gain = (k: 'power' | 'crit' | 'haste' | 'spirit'): number => output(c, level, { ...base, [k]: (base[k] ?? 0) + Math.round(points * PER_POINT[k]) }) / none - 1;
    const p = gain('power'), show = (k: 'crit' | 'haste' | 'spirit'): string => { const g = gain(k), r = ratingsAt({ [k]: Math.round(points * PER_POINT[k]) }, level)[k]; return `${k} ${(r * 100).toFixed(1)}% → +${(g * 100).toFixed(1)}% (worth ${(g / p).toFixed(2)})`; };
    console.log(`${c.padEnd(8)} ${String(level).padStart(2)}  power +${(p * 100).toFixed(1)}%   ${show('crit')}   ${show('haste')}   ${show('spirit')}`);
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
