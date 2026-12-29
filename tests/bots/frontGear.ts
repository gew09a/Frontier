import { pointsAt, school } from './school.ts';
import { pathToFileURL } from 'node:url';
import { AT_HOME, CLASS_IDS, ENEMIES, STAT_IDS, TREES, addStats, emptyGear, fillTree, fullSet, gearStats, hashString, mulberry32, talentPoints, taughtBy, type ClassId, type EnemyDef, type ItemStats, type WornGear } from '@frontier/shared';
import { crudeKit, strengthOf } from '@frontier/shared/frontline';
import { recalcStats, setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { refreshBuild } from '../../packages/server/src/world/talents.ts';
import { createArena, emptyField } from './arena.ts';
import { EVERYDAY, playGreedy, type Habits } from './greedy.ts';
import { sample } from './realmBalance.ts';

/**
 * How strong gear makes somebody in the second world, and how long its fights take, against the same fights as they are today.
 *   npx tsx tests/bots/frontGear.ts                     today: levels 12, 15 and 19 in ordinary clothes of their level
 *   WORLD=frontline npx tsx tests/bots/frontGear.ts     over there: crude, plain, good and the best, at rank 1 and at rank 12
 */
interface Dressed { name: string; level: number; rank?: number; two?: boolean; /** Held in the main hand, or in the other one: decides the kit. */ main?: string; off?: string }
const averages = new Map<string, WornGear>();
/** The average of many outfits as they are found: see `dress` in balance.ts. */
function average(c: ClassId, ilvl: number, two = false): WornGear {
  const key = `${c}:${ilvl}:${two}`, had = averages.get(key);
  if (had) return had;
  const sum: ItemStats = {}, N = 40;
  let worn = emptyGear();
  for (let i = 0; i < N; i++) { worn = fullSet(c, ilvl, 'uncommon', mulberry32(hashString(`${key}:${i}`)), (p) => p, c === 'warrior' && !AT_HOME ? { twoHanded: two } : {}); addStats(sum, gearStats(Object.values(worn))); }
  for (const k of STAT_IDS) if (sum[k]) sum[k] = Math.round(sum[k]! / N);
  for (const item of Object.values(worn)) if (item) item.stats = item.slot === 'chest' ? sum : {};
  averages.set(key, worn);
  return worn;
}
export function wear(p: PlayerEntity, d: Dressed): void {
  p.skills = taughtBy(p.classId, d.level);
  if (AT_HOME) { p.inv = { ...p.inv, gear: { ...average(p.classId, d.level) } }; p.talents = fillTree(TREES[p.classId][0]!, talentPoints(d.level)); return; }
  p.inv = { ...p.inv, gear: d.level === 12 && !d.two ? crudeKit(p.classId, () => 'x').gear : { ...average(p.classId, d.level, d.two) } };
  const g = { ...p.inv.gear } as Record<string, { base: string } | null>;
  if (d.main) g.mainhand = { ...p.inv.gear.mainhand!, base: d.main, slot: 'mainhand', stats: g.mainhand && !d.off ? p.inv.gear.mainhand!.stats : p.inv.gear.mainhand!.stats } as never;
  if (d.off) g.offhand = { ...p.inv.gear.mainhand!, base: d.off, slot: 'offhand', stats: {} } as never;
  else if (p.classId === 'mage') { g.mainhand = { ...p.inv.gear.mainhand!, base: 'staff', slot: 'twohand' } as never; g.offhand = null; } else if (p.classId === 'ranger' && !d.main) g.mainhand = { ...p.inv.gear.mainhand!, base: 'bow' } as never;
  p.inv = { ...p.inv, gear: g as never };
  school(p, d.rank ?? 1);
  p.talents = fillTree(TREES[p.classId][0]!, pointsAt(d.rank ?? 1));
  refreshBuild(p); recalcStats(p); p.hp = p.stats.maxHp;
}
const mean = (v: readonly number[]): number => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);
interface Fight { wins: number; kill: number; left: number; die: number }
/** `die`: how long he would last if he only stood there: what the enemy does to him in a second, against his health. */
function fight(c: ClassId, foe: EnemyDef, d: Dressed, habits: Habits | undefined, runs = 14): Fight {
  (ENEMIES as Record<string, EnemyDef>)[foe.id] = foe;
  const kill: number[] = [], left: number[] = [], die: number[] = [];
  let won = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const a = createArena(emptyField([{ enemy: foe.id, x: 0, z: 0, roam: 0, respawnMs: 1e9, level: foe.level }]), seed), s = a.join(c, 0, c === 'warrior' ? 6 : 16), e = a.enemy(foe.id);
    wear(s.p, d);
    if (AT_HOME) setLevel(a.zone, s.p, d.level);
    let from = 0;
    a.run(120_000, () => { playGreedy(a, s, e, 1, habits); if (from === 0 && (s.p.casting || a.events('fire').length > 0)) from = a.now; return e.state === 'dead' || s.p.state === 'dead'; });
    const lost = a.events('dmg').filter((x) => x.dst === s.p.id).reduce((n, x) => n + x.amt, 0), secs = (a.now - from) / 1000;
    if (lost > 0) die.push((s.p.stats.maxHp / lost) * secs);
    if (e.state === 'dead') { won++; kill.push(secs); left.push(s.p.hp / s.p.stats.maxHp); }
  }
  return { wins: won / runs, kill: mean(kill), left: mean(left), die: mean(die) };
}
const TODAY: Dressed[] = [{ name: 'level 12', level: 12 }, { name: 'level 15', level: 15 }, { name: 'level 19', level: 19 }];
const THERE: Dressed[] = [{ name: 'crude, rank 1', level: 12, rank: 1 }, { name: 'crude, rank 5', level: 12, rank: 5 }, { name: 'plain, rank 5', level: 14, rank: 5 }, { name: 'good, rank 10', level: 16, rank: 10 }, { name: 'best, rank 20', level: 19, rank: 20 }];
const AXE: Dressed[] = [{ name: 'axe 12, rank 1', level: 12, rank: 1, two: true }, { name: 'axe 16, rank 10', level: 16, rank: 10, two: true }, { name: 'axe 19, rank 20', level: 19, rank: 20, two: true }];

const OTHER: Partial<Record<ClassId, Dressed[]>> = {
  mage: [{ name: 'orb 12, rank 1', level: 12, rank: 1, main: 'wand', off: 'orb' }, { name: 'orb 16, rank 10', level: 16, rank: 10, main: 'wand', off: 'orb' }, { name: 'orb 19, rank 20', level: 19, rank: 20, main: 'wand', off: 'orb' }],
  ranger: [{ name: 'xbow 12, rank 1', level: 12, rank: 1, main: 'crossbow' }, { name: 'xbow 16, rank 10', level: 16, rank: 10, main: 'crossbow' }, { name: 'xbow 19, rank 20', level: 19, rank: 20, main: 'crossbow' }],
};
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const kinds = (process.argv[2] ?? 'fighter,caster').split(','), show = (f: Fight): string => (f.wins === 0 ? `dies  ${f.die.toFixed(0)}s` : `${f.kill.toFixed(1)}s ${Math.round(f.left * 100)}% (${f.die.toFixed(0)}s)${f.wins < 1 ? ` w${Math.round(f.wins * 100)}` : ''}`).padEnd(20);
  console.log(AT_HOME ? 'Today' : 'The second world', '\nseconds to kill, health left, (seconds he would last standing there)\n');
  for (const c of CLASS_IDS) {
    const all = AT_HOME ? TODAY : [...THERE, ...(c === 'warrior' ? AXE : []), ...OTHER[c] ?? []];
    let base: { hp: number; power: number } | null = null;
    for (const d of all) {
      const a = createArena(emptyField([]), 1), s = a.join(c, 0, 5);
      wear(s.p, d); if (AT_HOME) setLevel(a.zone, s.p, d.level);
      const { maxHp, power, armor, crit, haste, guard } = s.p.stats;
      base ??= { hp: maxHp, power };
      console.log(`${c.padEnd(8)}${d.name.padEnd(16)} str ${strengthOf(s.p.inv.gear)} hp ${String(maxHp).padStart(4)} (+${Math.round((maxHp / base.hp - 1) * 100)}%) power ${power.toFixed(0).padStart(3)} (+${Math.round((power / base.power - 1) * 100)}%) armour ${armor.toFixed(0)} crit ${(crit * 100).toFixed(0)}% haste ${(haste * 100).toFixed(0)}% guard ${(guard * 100).toFixed(0)}%`);
      if (AT_HOME) { for (const k of kinds) console.log(`    ${k.padEnd(9)}` + [12, 15, 19].map((l) => `vs ${l}: ${show(fight(c, sample(k, l), d, EVERYDAY))}`).join('')); }
      else for (const k of kinds) console.log(`    ${k.padEnd(9)}` + [12, 15, 19].map((l) => `vs ${l}: ${show(fight(c, sample(k, l), d, EVERYDAY))}`).join(''));
    }
  }
}
