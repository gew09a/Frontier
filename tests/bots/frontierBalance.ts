import { pathToFileURL } from 'node:url';
import type { ClassId, EnemyId } from '@frontier/shared';
import { duel, raid, type RaidSetup } from './balance.ts';
import { CARELESS, GOOD } from './rotations.ts';

/**
 * Balance of the frontier: on-level raiders for one player, commanders for a group, everyone in
 * uncommon gear of their own level. Run: npx tsx tests/bots/frontierBalance.ts
 */
export const LEVELS = [5, 10, 15, 20] as const;
export const PARTIES: Readonly<Record<string, readonly ClassId[]>> = {
  three: ['warrior', 'mage', 'ranger'],
  four: ['warrior', 'mage', 'ranger', 'ranger'],
  five: ['warrior', 'mage', 'ranger', 'mage', 'ranger'],
};

function main(): void {
  const classes: ClassId[] = ['warrior', 'mage', 'ranger'];
  const pct = (v: number): string => `${Math.round(v * 100)}%`;
  console.log('\nOne player against one raider of the same level: seconds, health left, wins\n');
  for (const enemy of ['skirmisher', 'cultist', 'brute'] as EnemyId[]) {
    for (const c of classes) {
      console.log(`${enemy.padEnd(11)} ${c.padEnd(8)}`, LEVELS.map((level) => {
        const d = duel(c, enemy, GOOD, 12, level);
        return `L${level}: ${d.seconds.toFixed(1)} s ${pct(d.hpLeft)}${d.kills < 1 ? ` (wins ${pct(d.kills)})` : ''}`.padEnd(28);
      }).join(''));
    }
  }
  console.log('\nCommander of the same level as the group (goal: 90-150 s for 3 to 5 players)\n');
  for (const level of [11, 13, 15, 20]) {
    for (const [size, party] of Object.entries(PARTIES)) {
      const setup: RaidSetup = { boss: 'commander', level, party };
      const good = raid(GOOD, 12, setup), bad = raid(CARELESS, 6, setup);
      console.log(`L${level} ${size.padEnd(6)} careful: ${good.seconds.toFixed(0)} s, wins ${pct(good.wins)}, ${good.deaths.toFixed(1)} deaths   careless: wins ${pct(bad.wins)}`);
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
