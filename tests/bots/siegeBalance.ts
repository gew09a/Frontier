import { pathToFileURL } from 'node:url';
import { bossHpScale, bossPowerScale, enemyStats, type ClassId } from '@frontier/shared';
import { recalcStats, setLevel } from '../../packages/server/src/sim/combat/progression.ts';
import { createArena, emptyField } from './arena.ts';
import { dress, fitForGroup } from './balance.ts';
import { CARELESS, GOOD, PLAY, type Skill } from './rotations.ts';

/**
 * Morghul against crowds of every size, everyone in uncommon gear and one level below him.
 * Run: node --import tsx tests/bots/siegeBalance.ts [sizes] [levels] [runs]
 */
export interface BossFight { won: boolean; seconds: number; left: number; deaths: number }

/** Of every five: a warrior, two mages, two rangers. */
export const crowd = (n: number): ClassId[] => Array.from({ length: n }, (_, i) => (['warrior', 'mage', 'ranger', 'mage', 'ranger'] as const)[i % 5]!);

export function fightMorghul(party: readonly ClassId[], level: number, seed: number, skill: Skill, play?: (typeof PLAY)[ClassId]): BossFight {
  const a = createArena(emptyField([{ enemy: 'worldboss', x: 0, z: 0, roam: 0, respawnMs: 0, level: level + 1 }]), seed), boss = a.enemy('worldboss'), n = party.length;
  const stats = enemyStats(boss.def, boss.level);
  boss.stats = { ...stats, maxHp: Math.round(stats.maxHp * bossHpScale(n)), power: stats.power * bossPowerScale(n) };
  boss.hp = boss.stats.maxHp;
  const team = party.map((c, i) => a.join(c, i === 0 ? 0 : Math.sin(i * 2.4) * (8 + (i % 5) * 2), i === 0 ? 9 : 17 + Math.cos(i * 2.4) * 4));
  for (const s of team) { dress(s.p, level); setLevel(a.zone, s.p, level); if (n > 1) { fitForGroup(s.p); recalcStats(s.p); } }
  const add = () => [...a.zone.enemies.values()].find((e) => e.summoner === boss.id && e.state !== 'dead') ?? null;
  const up = () => (boss.state === 'dead' ? null : boss);
  const from = a.now;
  a.run(15 * 60_000, () => {
    team.forEach((s, i) => {
      // The tank opens, the others follow.
      if (s.p.state === 'dead' || (i > 0 && a.now - from < 3500)) return;
      (play ?? PLAY[party[i]!])(a, s, { target: i % 4 === 2 ? () => add() ?? up() : up, tank: i === 0, ...(n > 1 && i > 0 ? { friends: () => team } : {}) }, skill);
    });
    return boss.state === 'dead' || team.every((s) => s.p.state === 'dead') || (a.now - from > 8000 && boss.state !== 'combat');
  });
  return { won: boss.state === 'dead', seconds: (a.now - from) / 1000, left: boss.hp / boss.stats.maxHp, deaths: team.filter((s) => s.p.state === 'dead').length };
}

function main(): void {
  const list = (i: number, or: string): number[] => (process.argv[i] ?? or).split(',').map(Number);
  const sizes = list(2, '1,2,3,5,15,25'), levels = list(3, '5,8,14'), runs = Number(process.argv[4] ?? 2);
  for (const level of levels) for (const n of sizes) for (const [name, skill] of [['careful', GOOD], ['careless', CARELESS]] as const) {
    const fights = Array.from({ length: runs }, (_, i) => fightMorghul(crowd(n), level, i + 1, skill));
    console.log(`level ${String(level).padEnd(3)} ${String(n).padStart(2)} players, ${name.padEnd(9)}`, fights.map((f) => `${f.won ? 'win' : `loss, ${Math.round(f.left * 100)}% left`} ${f.seconds.toFixed(0)} s, ${f.deaths} dead`).join(' | '));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
