import { CLASS_IDS } from '@frontier/shared';
import { ENEMIES, type EnemyId } from '@frontier/shared';
import { GREAT_FOR, GREAT_ONES, WILD_KINDS, greatId } from '@frontier/shared/frontline';
import { fight, groupOf, party, type Foe, type Result } from './frontPower.ts';

/**
 * What it costs to meet what lives in the country, a whole group of it at once, in gear as strong as it is: people as they are, one good, one new, one
 * who never steps aside (frontPower.ts). For one all three trades in turn; several are a party with a shield and somebody who mends.
 *   WORLD=frontline npx tsx tests/bots/frontWild.ts [power=110,140] [ids, ways, great, cave, last1..last3] [runs=6] [people=1]
 */
const powers = (process.argv[2] ?? '110,140').split(',').map(Number), only = (process.argv[3] ?? '').split(',').filter(Boolean), runs = Number(process.argv[4] ?? 6), people = Number(process.argv[5] ?? 1);
interface Kind { id: string; enemy: string; way: string; n: readonly [number, number]; mild: boolean }
const own: Kind[] = Object.keys(ENEMIES).filter((id) => id.startsWith('front:cave_')).map((enemy) => ({ id: enemy.slice(6), enemy, way: enemy.includes('_last') ? `last${enemy.at(-1)}` : 'cave', n: [1, 1], mild: false })), great: Kind[] = GREAT_ONES.map((g) => ({ id: `great_${g.id}`, enemy: greatId(g), way: 'great', n: [1, 1], mild: false }));
const rankFor = (power: number): number => (power <= 110 ? 1 : power <= 125 ? 3 : power <= 140 ? 6 : power <= 155 ? 11 : 16);
const show = (r: Result & { down?: number }): string => (r.wins === 0 ? `falls after ${r.lasts.toFixed(0)} s` : `${Math.round(r.wins * 100)}% ${r.seconds.toFixed(0)} s, ${Math.round(r.left * 100)}% left${r.down ? `, ${r.down.toFixed(1)} down` : ''}`).padEnd(24);
for (const k of only.length ? [...WILD_KINDS, ...own, ...great] : WILD_KINDS) {
  if (only.length && !only.includes(k.id) && !only.includes(k.way)) continue;
  const n = k.mild ? 1 : Math.round((k.n[0] + k.n[1]) / 2), foes = (power: number): Foe[] => Array.from({ length: n }, () => ({ id: k.enemy as EnemyId, power, ...(k.way === 'great' ? { for: Math.max(GREAT_FOR[0], Math.min(GREAT_FOR[1], people)) } : {}) })); let line = `${k.way.padEnd(7)}${ENEMIES[k.enemy as EnemyId].name.padEnd(22)}x${n} `;
  for (const power of powers) { const w = { power, rank: rankFor(power) }; line += people === 1 ? CLASS_IDS.map((c) => `${c.slice(0, 3)} ${show(fight(c, w, () => foes(power), runs))}`).join('') : show(party(groupOf(people), w, foes(power), runs)); }
  console.log(line);
}
process.exit(0);
