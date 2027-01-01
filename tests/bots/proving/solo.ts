import { CLASS_IDS, TREES, type TreeId } from '@frontier/shared';
import { GROUPS, USUAL_FOES, type BotSkill, type GroupId, type Kit } from '@frontier/shared/proving';
import { fieldFights, mean, pct, type FieldFight } from './field.ts';

/**
 * Every tree alone against each group of enemies made for one person: how many of so many fights it wins, how long they take and how much health is left.
 *   WORLD=frontline npx tsx tests/bots/proving/solo.ts [fights each 20] [power 100,130,160]
 *   ONLY=one,pack (groups)  TREES=bulwark,deadeye  SKILL=new|good|best  RANK=16
 */
const runs = Number(process.argv[2] ?? 20), powers = (process.argv[3] ?? '100,130,160').split(',').map(Number), skill = (process.env.SKILL ?? 'good') as BotSkill, rank = Number(process.env.RANK ?? 16), at = performance.now();
const groups = (process.env.ONLY?.split(',') ?? GROUPS.map((g) => g.id).filter((g) => g !== 'any')) as GroupId[], trees = (process.env.TREES?.split(',') ?? CLASS_IDS.flatMap((c) => TREES[c].map((t) => t.id))) as TreeId[];
const kit = (tree: TreeId, power: number): Kit => ({ classId: CLASS_IDS.find((c) => TREES[c].some((t) => t.id === tree))!, tree, power, rank });
const asked = powers.flatMap((power) => groups.flatMap((group) => trees.flatMap((tree) => Array.from({ length: runs }, (_, i) => ({ power, group, tree, fight: { mode: 'alone', line: [kit(tree, power)], power, foes: { ...USUAL_FOES, group, power }, seed: i + 1, skill } satisfies FieldFight })))));
const all = await fieldFights(asked.map((a) => a.fight));
console.log(`${runs} fights each, bots: ${skill}, rank ${rank}. Won, seconds, health left when won${groups.includes('waves') ? '; for the waves how many of ten were reached' : ''}`);
for (const power of powers) {
  console.log(`\nPower ${power}\n${''.padEnd(14)}${groups.map((g) => g.padStart(20)).join('')}`);
  for (const tree of [...trees, null]) console.log((tree ?? 'all').padEnd(14) + groups.map((g) => {
    const mine = all.filter((_, i) => asked[i]!.power === power && asked[i]!.group === g && (tree === null || asked[i]!.tree === tree)), won = mine.filter((o) => o.won);
    return `${pct(won.length / mine.length)} ${mean(mine.map((o) => o.seconds)).toFixed(0).padStart(4)} s ${g === 'waves' ? mean(mine.map((o) => o.wave)).toFixed(1).padStart(5) : pct(mean(won.map((o) => o.healthLeft)))}`.padStart(20);
  }).join(''));
}
console.log(`${((performance.now() - at) / 1000).toFixed(0)} s`);
